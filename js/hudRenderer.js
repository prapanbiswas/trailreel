import { LOGICAL, SAFE } from './uiState.js';
import { layerFor } from './tiles.js';
export const FONTS = {
    inter: "Inter, system-ui, -apple-system, 'Segoe UI', sans-serif",
    serif: "Georgia, 'Times New Roman', serif",
    mono: "ui-monospace, 'SFMono-Regular', Menlo, Consolas, monospace",
    rounded: "ui-rounded, 'SF Pro Rounded', 'Nunito', Inter, sans-serif",
};
const month = (t) => new Date(t).toLocaleDateString('en-US', { month: 'short', year: 'numeric' }).toUpperCase();
export const day = (t) => new Date(t).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
export function captionAt(j, progress) {
    const pts = j.track.pts, visits = j.track.visits;
    // Window in route progress during which a visit badge is visible.
    const WINDOW = 0.045;
    let best = null;
    let k = 0;
    for (let i = 0; i < visits.length; i++) {
        while (k < pts.length - 1 && pts[k].t < visits[i].start)
            k++;
        const age = progress - j.w[k];
        if (age >= 0 && age < WINDOW)
            best = { index: i, alpha: Math.min(1, age / 0.008, (WINDOW - age) / 0.012) };
    }
    return best;
}
export function drawHud(st, j, s, head, caption) {
    const { ctx, scale } = st;
    const [W, H] = LOGICAL[s.aspect];
    const [sTop, sRight, sBottom, sLeft] = SAFE[s.aspect];
    const FONT = FONTS[s.font] || FONTS.inter;
    const color = s.style.hudText, shadow = s.style.dark ? 'rgba(0,0,0,.75)' : 'rgba(255,255,255,.85)';
    ctx.save();
    ctx.scale(scale, scale);
    ctx.textBaseline = 'alphabetic';
    ctx.shadowColor = shadow;
    ctx.shadowBlur = 8 * scale;
    const text = (str, x, y, size, weight = 400, alpha = 1, max = W - 32) => {
        ctx.font = `${weight} ${size}px ${FONT}`;
        ctx.globalAlpha = alpha;
        ctx.fillStyle = color;
        ctx.fillText(str, x, y, max);
        ctx.globalAlpha = 1;
    };
    const panel = (x, y, w, h) => {
        ctx.save();
        ctx.shadowBlur = 0;
        ctx.fillStyle = s.style.dark ? 'rgba(8,10,18,.55)' : 'rgba(255,255,255,.78)';
        ctx.beginPath();
        ctx.roundRect(x, y, w, h, 14);
        ctx.fill();
        ctx.restore();
    };
    if (s.layout !== 'none') {
        const pts = j.track.pts;
        const km = s.units === 'km' ? head.km : head.km * 0.621371;
        const distance = `${Math.round(km).toLocaleString('en-US')} ${s.units}`;
        const stops = j.track.visits.filter(v => v.start <= head.t).length;
        const days = new Set();
        for (let i = 0; i <= head.i; i++)
            days.add(new Date(pts[i].t).toDateString());
        const range = `${month(pts[0].t)} → ${month(pts[pts.length - 1].t)}`;
        const stats = [];
        if (s.showDistance)
            stats.push([distance, 'DISTANCE']);
        if (s.showCounts)
            stats.push([String(stops), 'STOPS'], [String(days.size), 'DAYS']);
        if (s.layout === 'corner') {
            const bw = 156, rows = [s.title ? 18 : 0, s.subtitle ? 14 : 0, s.showDate ? 16 : 0, s.showDistance ? 26 : 0, s.showCounts ? 15 : 0];
            const bh = rows.reduce((a, b) => a + b, 0) + 18;
            const x = W - sRight - bw, y = sTop;
            if (bh > 18) {
                panel(x, y, bw, bh);
                let cy = y + 8;
                const line = (str, i, size, weight, alpha = 1) => { if (rows[i]) {
                    cy += rows[i];
                    text(str, x + 12, cy, size, weight, alpha, bw - 24);
                } };
                line(s.title, 0, 13, 700);
                line(s.subtitle, 1, 10, 400, 0.75);
                line(month(head.t), 2, 10, 600, 0.9);
                line(distance, 3, 21, 700);
                line(`${stops} stops · ${days.size} days`, 4, 10, 400, 0.8);
            }
        }
        else {
            const top = s.layout === 'top';
            const x = top ? W / 2 : sLeft + 8;
            ctx.textAlign = top ? 'center' : 'left';
            const height = (s.title ? 30 : 0) + (s.subtitle ? 17 : 0) + (s.showDate ? 30 : 0) + (stats.length ? 40 : 0);
            let y = top ? sTop : H - sBottom - height;
            const width = top ? W - 40 : W - sLeft - sRight - 16;
            if (s.style.hudPanel && height)
                panel(top ? (W - width) / 2 : sLeft, y - 6, width, height + 14);
            if (s.title) {
                y += 26;
                text(s.title, x, y, 25, 700, 1, width - 16);
                y += 4;
            }
            if (s.subtitle) {
                y += 14;
                text(s.subtitle, x, y, 12, 400, 0.8, width - 16);
                y += 3;
            }
            if (s.showDate) {
                y += 17;
                text(month(head.t), x, y, 14, 700, 1, width - 16);
                y += 11;
                text(range, x, y, 8.5, 600, 0.65, width - 16);
                y += 2;
            }
            if (stats.length) {
                y += 24;
                const col = Math.min(92, (width - 16) / stats.length);
                ctx.textAlign = 'center';
                const x0 = top ? W / 2 - (col * stats.length) / 2 : x;
                stats.forEach(([value, label], i) => {
                    const cx = x0 + col * (i + 0.5);
                    // Fixed-width digits so the odometer does not jitter.
                    ctx.font = `700 18px ${FONT}`;
                    const cell = ctx.measureText('0').width;
                    const chars = [...value];
                    const widths = chars.map(c => (/\d/.test(c) ? cell : ctx.measureText(c).width));
                    const total = widths.reduce((a, b) => a + b, 0), fit = Math.min(1, (col - 4) / total);
                    let px = cx - (total * fit) / 2;
                    chars.forEach((c, n) => { text(c, px + (widths[n] * fit) / 2, y, 18 * fit, 700); px += widths[n] * fit; });
                    text(label, cx, y + 11, 7.5, 600, 0.65);
                });
            }
            ctx.textAlign = 'left';
        }
    }
    if (s.showCaptions && caption) {
        ctx.save();
        ctx.globalAlpha = caption.alpha;
        ctx.font = `700 13px ${FONT}`;
        const label = caption.name ? `${caption.name}  ·  ${day(caption.t)}` : day(caption.t);
        const w = Math.min(W - 40, ctx.measureText(label).width + 26);
        const y = s.layout === 'bottom' ? sTop + 4 : H - sBottom - 34;
        ctx.shadowBlur = 0;
        ctx.fillStyle = s.style.dark ? 'rgba(8,10,18,.72)' : 'rgba(255,255,255,.9)';
        ctx.beginPath();
        ctx.roundRect((W - w) / 2, y, w, 28, 14);
        ctx.fill();
        ctx.fillStyle = color;
        ctx.textAlign = 'center';
        ctx.fillText(label, W / 2, y + 18.5, w - 20);
        ctx.restore();
    }
    // Attribution is always burned in, whatever the HUD settings.
    ctx.textAlign = 'right';
    ctx.shadowBlur = 4 * scale;
    const credit = layerFor(s).credit;
    if (credit) text(credit, W - 6, H - 6, 7, 400, 0.8, W - 12);
    ctx.restore();
}
