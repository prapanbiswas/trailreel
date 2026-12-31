export function projector(view, st) {
    const size = 512 * 2 ** view.zoom * st.scale;
    const a = (-view.bearing * Math.PI) / 180, cos = Math.cos(a), sin = Math.sin(a);
    return (x, y) => {
        const dx = (x - view.x) * size, dy = (y - view.y) * size;
        return [st.width / 2 + dx * cos - dy * sin, st.height / 2 + dx * sin + dy * cos];
    };
}
function hex(c) {
    const n = parseInt(c.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
export function rgba(a, b, u, alpha) {
    const x = hex(a), y = hex(b);
    return `rgba(${x.map((v, i) => Math.round(v + (y[i] - v) * u)).join(',')},${alpha})`;
}
const BANDS = 48;

/** Colour at position u (0..1) along any number of colour stops. */
export function colorAt(colors, u, alpha) {
    if (colors.length === 1)
        return rgba(colors[0], colors[0], 0, alpha);
    const x = Math.max(0, Math.min(1, u)) * (colors.length - 1), i = Math.min(colors.length - 2, Math.floor(x));
    return rgba(colors[i], colors[i + 1], x - i, alpha);
}
export function drawTrail(st, j, s, head, view, time, outro) {
    const { ctx, scale } = st;
    const t = s.style, pts = j.track.pts;
    const project = projector(view, st);
    const comet = s.comet && outro === 0;
    const start = comet ? head.progress - s.tail : -Infinity;
    const t0 = pts[0].t, span = pts[pts.length - 1].t - t0 || 1;
    // Group segments into a few colour/alpha bands so each band is a single stroke.
    const paths = new Map();
    const add = (i, ax, ay, bx, by) => {
        let u = t.gradient ? (pts[i].t - t0) / span : 0;
        if (s.flow && t.gradient)
            u = 1 - Math.abs(((((j.w[i] * 3 - time * 0.25) % 1) + 1) % 1) * 2 - 1); // colours travel along the route
        const a = comet ? Math.max(0, Math.min(1, (j.w[i] - start) / s.tail)) : 1;
        const key = Math.round(u * BANDS) * 100 + Math.round(a * 12);
        let band = paths.get(key);
        if (!band)
            paths.set(key, (band = { path: new Path2D(), u: Math.round(u * BANDS) / BANDS, a: Math.round(a * 12) / 12, x: NaN, y: NaN }));
        const p = project(ax, ay), q = project(bx, by);
        if (band.x !== ax || band.y !== ay)
            band.path.moveTo(p[0], p[1]);
        band.path.lineTo(q[0], q[1]);
        band.x = bx;
        band.y = by;
    };
    for (let i = 1; i <= head.i; i++) {
        if (pts[i].brk || j.w[i] < start)
            continue;
        add(i, j.x[i - 1], j.y[i - 1], j.x[i], j.y[i]);
    }
    if (head.f > 0)
        add(head.i, j.x[head.i], j.y[head.i], head.x, head.y);
    ctx.save();
    ctx.lineCap = 'butt';
    ctx.lineJoin = 'round';
    const w = t.width * scale;
    const colors = t.colors?.length ? t.colors : [t.trailA, t.trailB];
    const dash = s.lineStyle === 'dashed' ? [w * 2.6, w * 2] : s.lineStyle === 'dotted' ? [0.01, w * 2.1] : [];
    if (s.lineStyle === 'dotted')
        ctx.lineCap = 'round';
    const passes = t.glow > 0
        ? [[1 + 9 * t.glow, 0.05 * t.glow], [1 + 4.5 * t.glow, 0.12 * t.glow], [1 + 1.8 * t.glow, 0.28 * t.glow]]
        : [];
    passes.push([1, s.coreOpacity]);
    if (!t.dark) {
        ctx.setLineDash(dash);
        ctx.strokeStyle = 'rgba(20,24,40,.7)';
        ctx.lineWidth = w + 3 * scale;
        for (const band of paths.values()) {
            ctx.globalAlpha = band.a;
            ctx.stroke(band.path);
        }
        ctx.globalAlpha = 1;
    }
    for (const [mult, alpha] of passes) {
        ctx.globalCompositeOperation = t.dark && mult > 1 ? 'lighter' : 'source-over';
        ctx.lineWidth = w * mult;
        ctx.setLineDash(mult === 1 ? dash : []);
        for (const band of paths.values()) {
            if (band.a <= 0)
                continue;
            ctx.strokeStyle = colorAt(colors, band.u, alpha * band.a);
            ctx.stroke(band.path);
        }
    }
    if (s.headlight && outro < 1) {
        ctx.globalAlpha = 1 - outro;
        const [hx, hy] = project(head.x, head.y);
        const color = t.gradient ? t.trailB : t.trailA;
        const pulse = 0.5 + 0.5 * Math.sin(time * Math.PI * 2);
        const [px, py] = project(j.x[Math.max(0, head.i - 1)], j.y[Math.max(0, head.i - 1)]);
        const angle = Math.atan2(hy - py, hx - px);
        const circle = (r) => { ctx.beginPath(); ctx.arc(hx, hy, r, 0, 7); };
        ctx.setLineDash([]);
        ctx.globalCompositeOperation = t.dark ? 'lighter' : 'source-over';
        if (s.beacon === 'glow') {
            if (Math.hypot(hx - px, hy - py) > 1) {
                const reach = 34 * scale;
                const cone = ctx.createRadialGradient(hx, hy, 0, hx, hy, reach);
                cone.addColorStop(0, rgba(color, color, 0, 0.45));
                cone.addColorStop(1, rgba(color, color, 0, 0));
                ctx.fillStyle = cone;
                ctx.beginPath();
                ctx.moveTo(hx, hy);
                ctx.arc(hx, hy, reach, angle - 0.45, angle + 0.45);
                ctx.fill();
            }
            const r = (11 + 6 * pulse) * scale;
            const halo = ctx.createRadialGradient(hx, hy, 0, hx, hy, r);
            halo.addColorStop(0, rgba(color, color, 0, 0.85));
            halo.addColorStop(1, rgba(color, color, 0, 0));
            ctx.fillStyle = halo;
            circle(r);
            ctx.fill();
        }
        ctx.globalCompositeOperation = 'source-over';
        ctx.fillStyle = t.dark ? '#ffffff' : color;
        ctx.strokeStyle = color;
        if (s.beacon === 'ring') {
            const wave = (time % 1);
            ctx.lineWidth = 2 * scale;
            ctx.globalAlpha = (1 - outro) * (1 - wave);
            circle((5 + 16 * wave) * scale);
            ctx.stroke();
            ctx.globalAlpha = 1 - outro;
            circle(7 * scale);
            ctx.stroke();
        }
        if (s.beacon === 'arrow') {
            ctx.translate(hx, hy);
            ctx.rotate(angle);
            ctx.beginPath();
            ctx.moveTo(11 * scale, 0);
            ctx.lineTo(-7 * scale, -7 * scale);
            ctx.lineTo(-3 * scale, 0);
            ctx.lineTo(-7 * scale, 7 * scale);
            ctx.closePath();
            ctx.lineWidth = 2 * scale;
            ctx.stroke();
            ctx.fill();
        }
        else {
            circle((s.beacon === 'dot' ? 5 : 3.6) * scale);
            ctx.fill();
        }
    }
    ctx.restore();
}
export function drawVignette(st, s) {
    if (!s.vignette)
        return;
    const { ctx, width: w, height: h } = st;
    const g = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.hypot(w, h) / 2);
    const edge = s.style.dark ? '0,0,0' : s.style.land === '#dfe9f1' ? '11,35,64' : '90,70,40';
    g.addColorStop(0, `rgba(${edge},0)`);
    g.addColorStop(1, `rgba(${edge},${s.style.dark ? 0.6 : 0.22})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
}
