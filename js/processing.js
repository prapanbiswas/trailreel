import { distKm, segmentDistKm } from './geo.js';
const MAX_DRAW_POINTS = 6000;
const FLIGHT_KM = 300;
const d = (a, b) => distKm(a.lat, a.lng, b.lat, b.lng);
const kmh = (a, b) => d(a, b) / Math.max((b.t - a.t) / 3.6e6, 1 / 3600);
/** Drops impossible speeds and out-and-back spikes. */
export function rejectSpikes(pts) {
    const out = [];
    for (let i = 0; i < pts.length; i++) {
        const p = pts[i], prev = out[out.length - 1], next = pts[i + 1];
        if (prev) {
            const ab = d(prev, p);
            if (ab > 50 && kmh(prev, p) > 1200)
                continue;
            if (next && ab > 5) {
                const bc = d(p, next), ac = d(prev, next);
                if (bc > 5 && ac < 0.3 * Math.min(ab, bc) && kmh(prev, p) > 250)
                    continue;
            }
        }
        out.push(p);
    }
    return out;
}
export function smooth(pts) {
    return pts.map((p, i) => {
        const a = pts[i - 1], b = pts[i + 1];
        if (!a || !b || d(a, p) > 0.5 || d(p, b) > 0.5)
            return p;
        return { ...p, lat: (a.lat + 2 * p.lat + b.lat) / 4, lng: (a.lng + 2 * p.lng + b.lng) / 4 };
    });
}
export function dedupe(pts) {
    const out = [];
    for (const p of pts) {
        const last = out[out.length - 1];
        if (!last || d(last, p) > 0.015)
            out.push(p);
    }
    return out;
}
const hidden = (lat, lng, zones) => zones.some(z => distKm(lat, lng, z.lat, z.lng) <= z.km);
function topPlaces(visits) {
    const places = [];
    for (const v of visits) {
        const hit = places.find(p => distKm(p.lat, p.lng, v.lat, v.lng) < 0.2);
        if (hit) {
            hit.count++;
            hit.name ??= v.name;
        }
        else
            places.push({ lat: v.lat, lng: v.lng, count: 1, name: v.name });
    }
    return places.sort((a, b) => b.count - a.count).slice(0, 5);
}
/** Reduces drawing cost while keeping every gap marker. */
function decimate(pts, max) {
    if (pts.length <= max)
        return pts;
    let tol = 0.02;
    let out = pts;
    for (let pass = 0; pass < 24 && out.length > max; pass++, tol *= 1.6) {
        const next = [];
        for (let i = 0; i < pts.length; i++) {
            const p = pts[i], last = next[next.length - 1];
            if (!last || p.brk || pts[i + 1]?.brk || i === pts.length - 1 || distKm(last.lat, last.lng, p.lat, p.lng) >= tol)
                next.push(p);
        }
        out = next;
    }
    return out;
}
export function buildTrack(raw, o) {
    const inRange = raw.points.filter(p => p.t >= o.from && p.t <= o.to).sort((a, b) => a.t - b.t);
    // Clean and smooth BEFORE masking so no later step can move a point into a hidden zone.
    const clean = dedupe(smooth(rejectSpikes(inRange)));
    const pts = [];
    let km = 0, gap = true, prev = null, offset = 0, lastLng = null;
    for (const p of clean) {
        if (hidden(p.lat, p.lng, o.zones)) {
            gap = true;
            prev = null;
            continue;
        }
        let brk = gap;
        if (prev) {
            const step = d(prev, p);
            if (o.zones.some(z => segmentDistKm(z.lat, z.lng, prev.lat, prev.lng, p.lat, p.lng) <= z.km))
                brk = true;
            else if (o.hideFlights && (p.fly || step > FLIGHT_KM))
                brk = true;
            else
                km += step;
        }
        if (lastLng !== null) {
            while (p.lng + offset - lastLng > 180)
                offset -= 360;
            while (p.lng + offset - lastLng < -180)
                offset += 360;
        }
        lastLng = p.lng + offset;
        pts.push({ lat: p.lat, lng: lastLng, t: p.t, km, brk });
        prev = p;
        gap = false;
    }
    const visits = raw.visits.filter(v => v.start >= o.from && v.start <= o.to && !hidden(v.lat, v.lng, o.zones));
    const days = new Set(pts.map(p => new Date(p.t).toDateString()));
    return {
        pts: decimate(pts, MAX_DRAW_POINTS),
        visits,
        stats: { distanceKm: km, activeDays: days.size, stops: visits.length, top: topPlaces(visits) },
    };
}
