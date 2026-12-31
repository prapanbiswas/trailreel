import { h } from './components/dom.js';
import { icons } from './components/icons.js';
import { segmented, syncers } from './components/controls.js';
import { buildPanels } from './components/panels.js';
import { modal, licenses } from './components/modals.js';
import { uploadGuide, FLOW_ART } from './components/guide.js';
import { exportDialog } from './components/exportDialog.js';
import { state, set, subscribe, LOGICAL, SAFE } from './uiState.js';
import { drawMap, onTiles, layerFor, effective } from './tiles.js';
import { buildJourney, frameAt, headAt } from './journey.js';
import { composeOverlay } from './compose.js';
import { projector, drawTrail } from './trailRenderer.js';
import { mercX, mercY, latFromY, lngFromX } from './geo.js';
const app = document.getElementById('app');
let extent = { min: 0, max: 0 };
let track = null, journey = null;
let time = 0, playing = true, dirty = true, pinMode = false, manual = null;
// ---- worker ----
const worker = new Worker(new URL('./parser.worker.js', import.meta.url), { type: 'module' });
let nextId = 0;
const pending = new Map();
worker.onmessage = e => {
    const p = pending.get(e.data.id);
    pending.delete(e.data.id);
    if (e.data.ok)
        p?.resolve(e.data.result);
    else
        p?.reject(new Error(e.data.error));
};
worker.onerror = () => toast('The background parser failed to start. Serve the app over http, not from a file.');
const call = (msg) => new Promise((resolve, reject) => {
    const id = ++nextId;
    pending.set(id, { resolve, reject });
    worker.postMessage({ ...msg, id });
});
// ---- layout ----
const overlay = h('canvas', { class: 'overlay' });
const safe = h('div', { class: 'safe', hidden: true }, h('span', { class: 'safe-top' }, 'App header'), h('span', { class: 'safe-right' }, 'Icons'), h('span', { class: 'safe-bottom' }, 'Caption and username'));
const frame = h('div', { class: 'frame' }, overlay, safe);
const toastBox = h('div', { class: 'toasts', role: 'status' });
function toast(message) {
    const el = h('div', { class: 'toast glass' }, message);
    toastBox.append(el);
    setTimeout(() => el.remove(), 6000);
}
const sourcePill = h('button', { type: 'button', class: 'btn pill', onclick: () => uploadDialog() });
function setSource(label) { sourcePill.innerHTML = icons.upload; sourcePill.append(h('span', {}, label)); }
setSource('Sample');
sourcePill.setAttribute('aria-label', 'Upload your file');
const exportButton = h('button', { type: 'button', class: 'btn primary', disabled: true, onclick: () => {
        if (!journey)
            return;
        playing = false;
        syncPlay();
        exportDialog(() => journey);
    } }, h('span', { html: icons.film }), h('span', {}, 'Export', h('em', {}, ' Video')));
const safeButton = h('button', { type: 'button', class: 'icon', 'aria-label': 'Toggle safe-zone guides', html: icons.frame, onclick: () => set({ safeZones: !state.safeZones }) });
const top = h('header', { class: 'top glass' }, h('div', { class: 'brand' }, h('span', { html: icons.logo }), h('strong', {}, 'Trailreel')), sourcePill, h('div', { class: 'aspect' }, segmented('', [['9:16', '9:16'], ['1:1', '1:1'], ['16:9', '16:9']], () => state.aspect, v => set({ aspect: v })), safeButton), h('button', { type: 'button', class: 'btn pill privacy', 'aria-label': 'Privacy settings', onclick: () => { panels.open('trim'); setSheet(Math.max(sheet, 1)); } }, h('span', { html: icons.shield }), h('span', {}, 'On-device')), h('button', { type: 'button', class: 'icon', 'aria-label': 'About and licenses', html: icons.info, onclick: () => aboutDialog() }), exportButton);
const playButton = h('button', { type: 'button', class: 'icon play', onclick: () => { if (pinMode)
        setPinMode(false); playing = !playing; if (playing && time >= state.duration)
        time = 0; syncPlay(); } });
function syncPlay() { playButton.innerHTML = playing ? icons.pause : icons.play; playButton.setAttribute('aria-label', playing ? 'Pause' : 'Play'); dirty = true; }
const scrub = h('input', { type: 'range', min: 0, max: 1000, value: 0, 'aria-label': 'Timeline', oninput: () => { playing = false; time = (Number(scrub.value) / 1000) * state.duration; syncPlay(); } });
const timeLabel = h('output');
const playbar = h('div', { class: 'playbar glass' }, playButton, scrub, timeLabel);
const zoomBox = h('div', { class: 'zoom glass', hidden: true }, h('span', {}, 'Tap the map to drop a pin. Drag to pan.'), h('button', { type: 'button', class: 'btn small', 'aria-label': 'Zoom in', onclick: () => zoomBy(1) }, '+'), h('button', { type: 'button', class: 'btn small', 'aria-label': 'Zoom out', onclick: () => zoomBy(-1) }, '−'), h('button', { type: 'button', class: 'btn small', onclick: () => setPinMode(false) }, 'Done'));
const attribution = h('div', { class: 'attribution' });
function syncCredit() {
    const layer = layerFor(state);
    attribution.replaceChildren(layer.link ? h('a', { href: layer.link, target: '_blank', rel: 'noopener noreferrer' }, layer.credit) : h('span', {}, layer.credit));
}
const mapError = h('div', { class: 'map-error', hidden: true, role: 'alert' });
frame.append(mapError);
const panels = buildPanels({
    pinMode: () => pinMode, setPinMode, track: () => track, extent: () => extent,
    onTab: () => { dirty = true; },
});
app.replaceChildren(frame, top, panels.root, playbar, zoomBox, attribution, toastBox);
// ---- mobile sheet ----
let sheet = 1;
const sheetHeight = (n) => [86, Math.round(innerHeight * 0.4), Math.round(innerHeight * 0.74)][n];
function setSheet(n) {
    sheet = Math.max(0, Math.min(2, n));
    document.documentElement.style.setProperty('--sheet', `${sheetHeight(sheet)}px`);
    layout();
}
let dragY = null, dragged = false;
panels.handle.addEventListener('pointerdown', e => { dragY = e.clientY; dragged = false; panels.handle.setPointerCapture(e.pointerId); });
panels.handle.addEventListener('pointermove', e => {
    if (dragY === null || Math.abs(e.clientY - dragY) < 6)
        return;
    dragged = true;
    document.documentElement.style.setProperty('--sheet', `${Math.max(86, Math.min(innerHeight * 0.74, sheetHeight(sheet) + dragY - e.clientY))}px`);
});
panels.handle.addEventListener('pointerup', e => {
    if (dragY !== null && dragged)
        setSheet(sheet + (e.clientY < dragY ? 1 : -1));
    dragY = null;
});
panels.handle.addEventListener('click', () => { if (!dragged)
    setSheet((sheet + 1) % 3); dragged = false; });
// ---- frame geometry ----
let rect = { left: 0, top: 0, width: 360, height: 640 };
function layout() {
    const mobile = innerWidth < 860;
    const area = mobile
        ? { x: 8, y: 108, w: innerWidth - 16, h: innerHeight - 108 - sheetHeight(sheet) - 86 }
        : { x: 16, y: 76, w: innerWidth - 380, h: innerHeight - 76 - 96 };
    const [lw, lh] = LOGICAL[state.aspect];
    const k = Math.max(0.2, Math.min(area.w / lw, area.h / lh));
    rect = { width: lw * k, height: lh * k, left: area.x + (area.w - lw * k) / 2, top: area.y + (area.h - lh * k) / 2 };
    Object.assign(frame.style, { left: `${rect.left}px`, top: `${rect.top}px`, width: `${rect.width}px`, height: `${rect.height}px` });
    const dpr = Math.min(2, devicePixelRatio || 1);
    overlay.width = Math.round(rect.width * dpr);
    overlay.height = Math.round(rect.height * dpr);
    const [t, r, b, l] = SAFE[state.aspect];
    safe.style.setProperty('--t', `${(t / lh) * 100}%`);
    safe.style.setProperty('--r', `${(r / lw) * 100}%`);
    safe.style.setProperty('--b', `${(b / lh) * 100}%`);
    safe.style.setProperty('--l', `${(l / lw) * 100}%`);
    dirty = true;
}
const previewScale = () => rect.width / LOGICAL[state.aspect][0];
// ---- drawing ----
function draw() {
    const ctx = overlay.getContext('2d');
    timeLabel.textContent = `${time.toFixed(1)}s / ${state.duration}s`;
    scrub.value = String(Math.round((time / state.duration) * 1000));
    const stage = { ctx, width: overlay.width, height: overlay.height, scale: overlay.width / LOGICAL[state.aspect][0] };
    if (!journey) {
        ctx.clearRect(0, 0, overlay.width, overlay.height);
        return;
    }
    const f = frameAt(journey, state, Math.min(time, state.duration));
    const view = pinMode && manual ? manual : f.view;
    drawMap(ctx, overlay.width, overlay.height, view, stage.scale, state);
    if (pinMode)
        drawTrail(stage, journey, { ...effective(state), comet: false, headlight: false }, headAt(journey, 1), view, 0, 1);
    else
        composeOverlay(stage, journey, state, f);
    if (pinMode || !document.getElementById('tab-trim').hidden) {
        const project = projector(view, stage);
        for (const z of state.zones) {
            const [x, y] = project(mercX(z.lng), mercY(z.lat));
            const r = (z.km / (40075 * Math.cos((z.lat * Math.PI) / 180))) * 512 * 2 ** view.zoom * stage.scale;
            ctx.beginPath();
            ctx.arc(x, y, Math.max(5, r), 0, 7);
            ctx.fillStyle = 'rgba(255,80,110,.18)';
            ctx.strokeStyle = '#ff506e';
            ctx.lineWidth = 2;
            ctx.fill();
            ctx.stroke();
        }
    }
}
let last = performance.now();
function tick(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (playing && journey && !document.querySelector('.backdrop')) {
        time += dt;
        if (time > state.duration + 0.4)
            time = 0;
        dirty = true;
    }
    if (dirty) {
        dirty = false;
        draw();
    }
    requestAnimationFrame(tick);
}
// ---- pin placement ----
function setPinMode(on) {
    pinMode = on && !!journey;
    manual = pinMode ? { ...journey.fit } : null;
    if (pinMode) {
        playing = false;
        syncPlay();
        if (innerWidth < 860)
            setSheet(0);
    }
    zoomBox.hidden = !pinMode;
    frame.classList.toggle('placing', pinMode);
    panels.sync();
    dirty = true;
}
function zoomBy(d) { if (manual) {
    manual.zoom = Math.max(1, Math.min(17, manual.zoom + d));
    dirty = true;
} }
let down = null;
frame.addEventListener('pointerdown', e => {
    if (!manual)
        return;
    down = { x: e.clientX, y: e.clientY, vx: manual.x, vy: manual.y, moved: false };
    frame.setPointerCapture(e.pointerId);
});
frame.addEventListener('pointermove', e => {
    if (!manual || !down)
        return;
    const dx = e.clientX - down.x, dy = e.clientY - down.y;
    if (Math.hypot(dx, dy) > 6)
        down.moved = true;
    if (!down.moved)
        return;
    const size = 512 * 2 ** manual.zoom * previewScale();
    manual.x = down.vx - dx / size;
    manual.y = down.vy - dy / size;
    dirty = true;
});
frame.addEventListener('pointerup', e => {
    if (!manual || !down)
        return;
    if (!down.moved) {
        const size = 512 * 2 ** manual.zoom * previewScale();
        const x = manual.x + (e.clientX - rect.left - rect.width / 2) / size;
        const y = manual.y + (e.clientY - rect.top - rect.height / 2) / size;
        const lng = ((lngFromX(x) + 540) % 360) - 180;
        set({ zones: [...state.zones, { lat: latFromY(y), lng, km: 1 }] });
    }
    down = null;
});
frame.addEventListener('pointercancel', () => { down = null; });
frame.addEventListener('wheel', e => { if (manual) {
    e.preventDefault();
    zoomBy(-e.deltaY / 300);
} }, { passive: false });
// ---- data ----
function rebuild() {
    journey = track ? buildJourney(track, state) : null;
    exportButton.disabled = !journey;
    dirty = true;
}
let processing = 0, timer = 0;
async function reprocess() {
    const mine = ++processing;
    exportButton.disabled = true;
    const result = await call({ type: 'process', options: { from: state.from, to: state.to, zones: state.zones, hideFlights: state.hideFlights } });
    if (mine !== processing)
        return;
    track = result;
    rebuild();
    panels.sync();
    if (!journey)
        toast('Fewer than two points are left. Widen the date range or shrink the hide zones.');
}
async function useData(message, label) {
    try {
        const info = await call(message);
        extent = info.extent;
        let from = extent.min;
        // A multi-year export opens on its most recent year.
        const newest = new Date(extent.max).getFullYear();
        if (new Date(from).getFullYear() < newest)
            from = new Date(newest, 0, 1).getTime();
        time = 0;
        playing = true;
        syncPlay();
        setSource(label);
        set({ from, to: extent.max, zones: [], ...(label === 'Sample' ? {} : { title: `My ${newest} Journey` }) });
        if (label !== 'Sample')
            toast(`Loaded ${info.count.toLocaleString('en-US')} points (${info.format}). Set hide zones before exporting.`);
    }
    catch (err) {
        toast(err.message);
    }
}
const loadFiles = (files) => { if (files?.length)
    void useData({ type: 'parse', files: [...files] }, 'Your data'); };
// ---- dialogs ----
function uploadDialog() {
    const input = h('input', { type: 'file', accept: '.json,.gpx,application/json,application/gpx+xml', multiple: true, hidden: true, onchange: () => { loadFiles(input.files); dialog.close(); } });
    const dialog = modal('Add your Timeline', h('div', {}, h('div', { html: FLOW_ART }), h('button', { type: 'button', class: 'dropzone', onclick: () => input.click() }, h('span', { html: icons.upload }), h('b', {}, 'Choose or drop a Timeline or GPX file'), h('small', {}, 'Timeline.json, location-history.json, Takeout or .gpx')), input, h('p', { class: 'badge' }, h('span', { html: icons.shield }), 'Processed locally on your device — never uploaded'), uploadGuide(), h('button', { type: 'button', class: 'btn wide', onclick: () => { dialog.close(); set({ title: 'My 2026 Journey' }); void useData({ type: 'sample' }, 'Sample'); } }, 'Use the sample trip')));
}
function aboutDialog() {
    const dialog = modal('About', h('div', {}, h('p', {}, 'Your location file is read, drawn and encoded in this browser. It is never uploaded.'), h('p', { class: 'hint' }, 'Map tiles are downloaded from the provider of the layer you choose, so its servers can see your IP address and which map areas you view, including areas along your route.'), h('button', { type: 'button', class: 'btn wide', onclick: () => { dialog.close(); document.getElementById('about-page').showModal(); } }, 'What is Trailreel? Questions and answers'), h('a', { class: 'btn wide', href: './guide.html', target: '_blank' }, 'How to use'), h('a', { class: 'btn wide', href: './developer.html', target: '_blank' }, 'Developer: Prapan Biswas'), h('button', { type: 'button', class: 'btn wide', onclick: () => { dialog.close(); licenses(); } }, 'Open Source Licenses')));
}
const drop = h('div', { class: 'drop', hidden: true }, h('div', { class: 'glass' }, h('b', {}, 'Drop to load'), h('p', { class: 'badge' }, 'Processed locally on your device — never uploaded')));
document.body.append(drop);
const hasFiles = (e) => !!e.dataTransfer?.types.includes('Files');
addEventListener('dragover', e => { if (hasFiles(e)) {
    e.preventDefault();
    drop.hidden = false;
} });
addEventListener('dragleave', e => { if (!e.relatedTarget)
    drop.hidden = true; });
addEventListener('drop', e => {
    if (!hasFiles(e))
        return;
    e.preventDefault();
    drop.hidden = true;
    document.querySelector('.backdrop header button')?.click();
    loadFiles(e.dataTransfer?.files);
});
// ---- state changes ----
subscribe((keys) => {
    const has = (...k) => k.some(x => keys.includes(x));
    if (has('style'))
        document.documentElement.style.setProperty('--accent', state.style.trailA);
    if (has('layer', 'customUrl')) {
        mapError.hidden = true;
        syncCredit();
    }
    if (has('from', 'to', 'zones', 'hideFlights')) {
        clearTimeout(timer);
        timer = window.setTimeout(reprocess, 120);
        exportButton.disabled = true;
    }
    if (has('aspect'))
        layout();
    if (has('camera', 'aspect', 'layout', 'skipIdle'))
        rebuild();
    if (has('safeZones')) {
        safe.hidden = !state.safeZones;
        safeButton.setAttribute('aria-pressed', String(state.safeZones));
    }
    if (has('duration'))
        time = Math.min(time, state.duration);
    syncers.forEach(f => f());
    dirty = true;
});
// ---- start ----
addEventListener('resize', () => setSheet(sheet));
document.documentElement.style.setProperty('--accent', state.style.trailA);
panels.open('presets');
setSheet(1);
syncPlay();
void document.fonts.load('700 20px Inter').then(() => { dirty = true; });
void useData({ type: 'sample' }, 'Sample');
requestAnimationFrame(tick);
syncCredit();
onTiles({
    tile: () => { mapError.hidden = true; dirty = true; },
    error: host => { mapError.textContent = `Map tiles from ${host} are not loading. Check your connection or ad blocker, or choose another layer on the Map tab.`; mapError.hidden = false; },
});
