const R = 6371.0088;
const D = Math.PI / 180;
export function distKm(aLat, aLng, bLat, bLng) {
    const s = Math.sin(((bLat - aLat) * D) / 2) ** 2
        + Math.cos(aLat * D) * Math.cos(bLat * D) * Math.sin(((bLng - aLng) * D) / 2) ** 2;
    return 2 * R * Math.asin(Math.min(1, Math.sqrt(s)));
}
/** Web Mercator in world units 0..1. Longitudes may be unwrapped beyond +-180. */
export const mercX = (lng) => (lng + 180) / 360;
export const mercY = (lat) => {
    const s = Math.sin(Math.max(-85, Math.min(85, lat)) * D);
    return 0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI);
};
export const lngFromX = (x) => x * 360 - 180;
export const latFromY = (y) => Math.atan(Math.sinh(Math.PI * (1 - 2 * y))) / D;
/** Distance in km from a zone centre to the segment a-b (local flat approximation). */
export function segmentDistKm(lat, lng, aLat, aLng, bLat, bLng) {
    const k = 111.32 * Math.cos(lat * D);
    const wrap = (d) => ((d + 540) % 360) - 180;
    const ax = wrap(aLng - lng) * k, ay = (aLat - lat) * 111.32;
    const bx = wrap(bLng - lng) * k, by = (bLat - lat) * 111.32;
    const dx = bx - ax, dy = by - ay;
    const len = dx * dx + dy * dy;
    const u = len ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / len)) : 0;
    return Math.hypot(ax + u * dx, ay + u * dy);
}
