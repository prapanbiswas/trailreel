// GPX from watches, phones and tracking apps. Runs in the worker, which has no DOMParser.
const attr = (s, name) => Number(new RegExp(`\\b${name}\\s*=\\s*["']([^"']*)["']`).exec(s)?.[1] ?? NaN);
const tag = (s, name) => new RegExp(`<${name}\\b[^>]*>([\\s\\S]*?)</${name}>`).exec(s ?? '')?.[1]?.trim();
const plain = (s) => s?.replace(/^<!\[CDATA\[|\]\]>$/g, '')
    .replace(/&(lt|gt|quot|apos|amp);/g, (_, e) => ({ lt: '<', gt: '>', quot: '"', apos: "'", amp: '&' })[e]);

export function parseGpx(text) {
    const points = [], visits = [];
    for (const m of text.matchAll(/<(trkpt|rtept|wpt)\b([^>]*?)(?:\/>|>([\s\S]*?)<\/\1>)/g)) {
        const [, kind, attrs, body] = m;
        const lat = attr(attrs, 'lat'), lng = attr(attrs, 'lon'), t = Date.parse(tag(body, 'time'));
        if (!(Math.abs(lat) <= 90 && Math.abs(lng) <= 180 && Number.isFinite(t)))
            continue;
        points.push({ lat, lng, t, fly: false });
        if (kind === 'wpt')
            visits.push({ lat, lng, start: t, end: t, name: plain(tag(body, 'name')) });
    }
    if (!points.length)
        throw new Error('No GPX points with a time were found. A planned route without timestamps cannot be animated.');
    return { points, visits, format: 'GPX' };
}
