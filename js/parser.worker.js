import { parseTimeline, mergeRaw } from './parse.js';
import { parseGpx } from './gpx.js';
import { buildTrack } from './processing.js';
import { sampleData } from './sample.js';
let raw = null;
const post = (m) => self.postMessage(m);
const loaded = (id) => {
    let min = Infinity, max = -Infinity;
    for (const p of raw.points) {
        if (p.t < min)
            min = p.t;
        if (p.t > max)
            max = p.t;
    }
    post({ id, ok: true, result: { extent: { min, max }, format: raw.format, count: raw.points.length } });
};
self.onmessage = async (e) => {
    const { id, type } = e.data;
    try {
        if (type === 'sample') {
            raw = sampleData();
            loaded(id);
        }
        else if (type === 'parse') {
            const parts = [];
            const errors = [];
            for (const f of e.data.files) {
                try {
                    const text = await f.text();
                    parts.push(text.trimStart().startsWith('<') ? parseGpx(text) : parseTimeline(JSON.parse(text)));
                }
                catch (err) {
                    errors.push(`${f.name}: ${err instanceof SyntaxError ? 'not valid JSON' : err.message}`);
                }
            }
            if (!parts.length)
                throw new Error(errors.join(' | '));
            raw = mergeRaw(parts);
            loaded(id);
        }
        else if (type === 'process') {
            if (!raw)
                throw new Error('No data loaded');
            post({ id, ok: true, result: buildTrack(raw, e.data.options) });
        }
    }
    catch (err) {
        post({ id, ok: false, error: err.message });
    }
};
