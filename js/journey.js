import { mercX, mercY, distKm } from './geo.js';
import { LOGICAL, SAFE } from './uiState.js';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, u) => a + (b - a) * u;
export const smoothstep = (u) => u * u * (3 - 2 * u);
const mix = (a, b, u) => ({ x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u), zoom: lerp(a.zoom, b.zoom, u), bearing: lerp(a.bearing, b.bearing, u) });
function indexAt(w, p) {
    let lo = 0, hi = w.length - 1;
    while (lo < hi) {
        const m = (lo + hi + 1) >> 1;
        if (w[m] <= p)
            lo = m;
        else
            hi = m - 1;
    }
    return lo;
}
export function headAt(j, p) {
    const pts = j.track.pts;
    const i = indexAt(j.w, p);
    const a = pts[i], b = pts[i + 1] ?? a;
    const span = (j.w[i + 1] ?? j.w[i]) - j.w[i];
    const f = span > 0 ? clamp((p - j.w[i]) / span, 0, 1) : 0;
    const move = b.brk ? 0 : f; // the beacon never travels across a hidden or skipped stretch
    return {
        i, f: move, progress: p,
        x: lerp(j.x[i], j.x[i + 1] ?? j.x[i], move), y: lerp(j.y[i], j.y[i + 1] ?? j.y[i], move),
        t: lerp(a.t, b.t, f), km: lerp(a.km, b.km, move),
    };
}
/** Area (logical units) left free for the route once HUD and platform UI are allowed for. */
function freeArea(s) {
    const [W, H] = LOGICAL[s.aspect];
    const [t, r, b, l] = SAFE[s.aspect];
    return { w: Math.max(120, W - l - r - 40), h: Math.max(120, H - t - b - (s.layout === 'none' ? 20 : 90)) };
}
function viewFor(j, from, to, area, maxZoom) {
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (let i = from; i <= to; i++) {
        const x = j.x[i], y = j.y[i];
        if (x < minX)
            minX = x;
        if (x > maxX)
            maxX = x;
        if (y < minY)
            minY = y;
        if (y > maxY)
            maxY = y;
    }
    const zoom = Math.log2(Math.min(area.w / (512 * Math.max(maxX - minX, 1e-6)), area.h / (512 * Math.max(maxY - minY, 1e-6))));
    return { x: (minX + maxX) / 2, y: (minY + maxY) / 2, zoom: clamp(zoom, 1, maxZoom), bearing: 0 };
}
export function buildJourney(track, s) {
    const pts = track.pts, n = pts.length;
    if (n < 2)
        return null;
    const x = new Float64Array(n), y = new Float64Array(n), w = new Float64Array(n);
    for (let i = 0; i < n; i++) {
        x[i] = mercX(pts[i].lng);
        y[i] = mercY(pts[i].lat);
    }
    for (let i = 1; i < n; i++) {
        const a = pts[i - 1], b = pts[i];
        // Skip idle: screen time follows distance (square root, so long hauls do not dominate). Otherwise the clock.
        const step = s.skipIdle ? (b.brk ? 0.5 : Math.sqrt(distKm(a.lat, a.lng, b.lat, b.lng))) : Math.max(0, b.t - a.t);
        w[i] = w[i - 1] + step;
    }
    const total = w[n - 1] || 1;
    for (let i = 0; i < n; i++)
        w[i] = w[i] / total;
    const area = freeArea(s);
    const fit = viewFor({ x, y }, 0, n - 1, area, 14);
    const j = { track, x, y, w, fit, keys: null };
    if (s.camera === 'follow') {
        // Precomputed and filtered, so preview, scrubbing and export are identical.
        const K = 480;
        let keys = [];
        for (let k = 0; k <= K; k++) {
            const p = k / K;
            const h = headAt(j, p);
            const from = indexAt(w, Math.max(0, p - 0.035)), to = Math.min(n - 1, indexAt(w, Math.min(1, p + 0.035)) + 1);
            const v = viewFor(j, from, to, { w: area.w * 0.7, h: area.h * 0.7 }, 12.5);
            keys.push({ x: h.x, y: h.y, zoom: Math.max(v.zoom, fit.zoom), bearing: 0 });
        }
        const blur = (src, r, field) => src.map((_, i) => {
            let sum = 0, weight = 0;
            for (let d = -r; d <= r; d++) {
                const g = Math.exp(-(d * d) / (2 * (r / 2) ** 2));
                sum += src[clamp(i + d, 0, src.length - 1)][field] * g;
                weight += g;
            }
            return sum / weight;
        });
        const zx = blur(keys, 14, 'x'), zy = blur(keys, 14, 'y'), zz = blur(keys, 36, 'zoom');
        keys = keys.map((_, i) => ({ x: zx[i], y: zy[i], zoom: zz[i], bearing: 0 }));
        j.keys = keys;
    }
    return j;
}
export function cameraAt(j, s, p) {
    if (s.camera === 'fit')
        return j.fit;
    if (s.camera === 'drift') {
        const u = smoothstep(p), h = headAt(j, p);
        return {
            x: lerp(lerp(h.x, j.fit.x, 0.6), j.fit.x, u), y: lerp(lerp(h.y, j.fit.y, 0.6), j.fit.y, u),
            zoom: j.fit.zoom + lerp(0.9, -0.05, u), bearing: lerp(-9, 7, u),
        };
    }
    const keys = j.keys;
    const pos = p * (keys.length - 1), i = Math.floor(pos);
    const view = mix(keys[i], keys[Math.min(keys.length - 1, i + 1)], pos - i);
    // Keep the beacon on screen when a long jump outruns the filtered camera.
    const h = headAt(j, p), area = freeArea(s);
    const limX = area.w * 0.4 / (512 * 2 ** view.zoom), limY = area.h * 0.4 / (512 * 2 ** view.zoom);
    view.x = clamp(view.x, h.x - limX, h.x + limX);
    view.y = clamp(view.y, h.y - limY, h.y + limY);
    return view;
}
/** Video time (seconds) to route progress and camera, including the outro. */
export function frameAt(j, s, time) {
    const hold = Math.min(s.hold, s.duration * 0.6);
    const run = s.duration - hold;
    const u = clamp(time / run, 0, 1);
    const p = s.easing === 'smooth' ? smoothstep(u) : u;
    const outro = hold > 0 ? clamp((time - run) / Math.min(1.2, hold * 0.7), 0, 1) : 0;
    let view = cameraAt(j, s, p);
    if (outro > 0)
        view = mix(view, j.fit, smoothstep(outro));
    return { p, view, outro, time };
}
