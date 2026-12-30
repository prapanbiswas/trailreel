/** Accepts "23.1°, 89.5°", "geo:23.1,89.5" and plain "23.1, 89.5". */
export function parseLatLng(v) {
    if (typeof v !== 'string')
        return null;
    const m = v.replace(/^geo:/, '').replace(/°/g, '').split(/[,;]/);
    const lat = parseFloat(m[0] ?? ''), lng = parseFloat(m[1] ?? '');
    return valid(lat, lng) ? [lat, lng] : null;
}
function valid(lat, lng) {
    return Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180 && !(lat === 0 && lng === 0);
}
function time(v) {
    if (typeof v === 'number')
        return v;
    if (typeof v !== 'string')
        return NaN;
    return /^\d+$/.test(v) ? Number(v) : Date.parse(v);
}
const e7 = (o, a = 'latitudeE7', b = 'longitudeE7') => {
    if (!o)
        return null;
    const lat = o[a] / 1e7, lng = o[b] / 1e7;
    return valid(lat, lng) ? [lat, lng] : null;
};
class Sink {
    points = [];
    visits = [];
    pt(ll, t, fly = false) {
        if (ll && Number.isFinite(t))
            this.points.push({ lat: ll[0], lng: ll[1], t, fly });
    }
    visit(ll, start, end, name) {
        if (!ll || !Number.isFinite(start))
            return;
        const e = Number.isFinite(end) ? end : start;
        this.visits.push({ lat: ll[0], lng: ll[1], start, end: e, name });
        this.pt(ll, start);
        this.pt(ll, e);
    }
}
const isFlight = (type) => /FLY|FLIGHT/i.test(String(type ?? ''));
/** One entry in the Android semanticSegments or iOS array layouts. */
function segment(s, out, ios) {
    const t0 = time(s.startTime), t1 = time(s.endTime);
    if (s.visit) {
        const loc = s.visit.topCandidate?.placeLocation;
        out.visit(parseLatLng(ios ? loc : loc?.latLng ?? loc), t0, t1);
    }
    if (s.activity) {
        const a = s.activity;
        const fly = isFlight(a.topCandidate?.type);
        out.pt(parseLatLng(a.start?.latLng ?? a.start), t0);
        out.pt(parseLatLng(a.end?.latLng ?? a.end), t1, fly);
    }
    for (const p of s.timelinePath ?? []) {
        const offset = Number(p.durationMinutesOffsetFromStartTime);
        out.pt(parseLatLng(p.point), p.time ? time(p.time) : t0 + (Number.isFinite(offset) ? offset * 60000 : 0));
    }
}
function legacyObject(o, out) {
    const v = o.placeVisit;
    if (v) {
        out.visit(e7(v.location), time(v.duration?.startTimestamp ?? v.duration?.startTimestampMs), time(v.duration?.endTimestamp ?? v.duration?.endTimestampMs), v.location?.name);
    }
    const a = o.activitySegment;
    if (a) {
        const t0 = time(a.duration?.startTimestamp ?? a.duration?.startTimestampMs);
        const t1 = time(a.duration?.endTimestamp ?? a.duration?.endTimestampMs);
        const fly = isFlight(a.activityType);
        out.pt(e7(a.startLocation), t0);
        const raw = a.simplifiedRawPath?.points;
        const way = a.waypointPath?.waypoints;
        if (raw?.length)
            for (const p of raw)
                out.pt(e7(p, 'latE7', 'lngE7'), time(p.timestamp ?? p.timestampMs), fly);
        else if (way?.length)
            way.forEach((p, i) => out.pt(e7(p, 'latE7', 'lngE7'), t0 + ((t1 - t0) * (i + 1)) / (way.length + 1), fly));
        out.pt(e7(a.endLocation), t1, fly);
    }
}
export function parseTimeline(json) {
    const out = new Sink();
    let format = '';
    if (Array.isArray(json)) {
        format = 'iOS location-history';
        for (const s of json)
            if (s && typeof s === 'object')
                segment(s, out, true);
    }
    else if (Array.isArray(json?.semanticSegments)) {
        format = 'Android Timeline';
        for (const s of json.semanticSegments)
            segment(s, out, false);
    }
    else if (Array.isArray(json?.locations)) {
        format = 'Takeout Records';
        for (const r of json.locations) {
            if (r.accuracy > 2000)
                continue;
            out.pt(e7(r), time(r.timestamp ?? r.timestampMs));
        }
    }
    else if (Array.isArray(json?.timelineObjects)) {
        format = 'Takeout Semantic History';
        for (const o of json.timelineObjects)
            legacyObject(o, out);
    }
    else {
        throw new Error('Unrecognised file. Expected Timeline.json, location-history.json, Records.json or a monthly Semantic Location History file.');
    }
    if (!out.points.length)
        throw new Error('No usable location points were found in this file.');
    return { points: out.points, visits: out.visits, format };
}
export function mergeRaw(parts) {
    const points = parts.flatMap(p => p.points).sort((a, b) => a.t - b.t);
    const visits = parts.flatMap(p => p.visits).sort((a, b) => a.start - b.start);
    return { points, visits, format: [...new Set(parts.map(p => p.format))].join(' + ') };
}
