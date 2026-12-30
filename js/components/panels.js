import { h } from './dom.js';
import { icons } from './icons.js';
import { slider, toggle, segmented, styleColor, styleSlider, textField, textColor, syncers } from './controls.js';
import { state, set } from '../uiState.js';
import { THEMES } from '../themes.js';
import { LAYERS } from '../tiles.js';
const DAY = 86400000;
const pct = (v) => `${Math.round(v * 100)}%`;
const iso = (t) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const fromIso = (v, end) => { const [y, m, d] = v.split('-').map(Number); return new Date(y, m - 1, d, end ? 23 : 0, end ? 59 : 0, end ? 59 : 0).getTime(); };
const heading = (t) => h('h3', {}, t);
export function buildPanels(hooks) {
    const presets = h('div', { class: 'presets' }, ...THEMES.map(t => {
        const card = h('button', { type: 'button', class: 'preset', onclick: () => set({ themeId: t.id, style: { ...t }, mapLook: 'theme', textColor: '' }) }, h('span', { class: 'chip', style: `background:${t.land}` }, h('i', { style: `background:linear-gradient(90deg,${t.trailA},${t.gradient ? t.trailB : t.trailA});box-shadow:0 0 ${10 * t.glow}px ${t.trailA}` }), h('b', { style: `background:${t.water}` })), t.name);
        syncers.push(() => card.setAttribute('aria-pressed', String(state.themeId === t.id)));
        return card;
    }));
    const colors = h('div', {}, heading('Trail'), h('div', { class: 'swatches' }, styleColor('Start', 'trailA'), styleColor('End', 'trailB')), segmented('Colour', [['g', 'Time gradient'], ['s', 'Solid']], () => (state.style.gradient ? 'g' : 's'), v => set({ style: { ...state.style, gradient: v === 'g' } })), styleSlider('Thickness', 'width', 1, 8, 0.2, v => v.toFixed(1)), slider('Core opacity', () => state.coreOpacity, v => set({ coreOpacity: v }), 0.2, 1, 0.05, pct), styleSlider('Glow', 'glow', 0, 1.5, 0.05, pct), segmented('Persistence', [['full', 'Keep full route'], ['comet', 'Comet tail']], () => (state.comet ? 'comet' : 'full'), v => set({ comet: v === 'comet' })), slider('Tail length', () => state.tail, v => set({ tail: v, comet: true }), 0.03, 0.6, 0.01, pct), toggle('Headlight beacon', 'headlight'), toggle('Edge vignette', 'vignette'));
    const urlInput = h('input', { type: 'text', 'aria-label': 'Tile URL', placeholder: 'https://host/{z}/{x}/{y}.png' });
    const creditInput = h('input', { type: 'text', 'aria-label': 'Map credit', placeholder: 'Credit line required by the provider' });
    const problem = h('p', { class: 'notice', hidden: true });
    const useCustom = h('button', { type: 'button', class: 'btn wide', onclick: () => {
            const url = urlInput.value.trim(), credit = creditInput.value.trim();
            const ok = url.startsWith('https://') && ['{z}', '{x}', '{y}'].every(k => url.includes(k)) && credit;
            problem.hidden = !!ok;
            problem.textContent = 'Enter an https address containing {z}, {x} and {y}, plus the credit line.';
            if (ok)
                set({ customUrl: url, customCredit: credit, layer: 'custom' });
        } }, 'Use this tile layer');
    const map = h('div', {}, heading('Map layer'), segmented('', ['street', 'satellite', 'terrain', 'plain'].map(k => [k, LAYERS[k].label]), () => state.layer, v => set({ layer: v })), segmented('Map colours', [['original', 'Original'], ['theme', 'Match theme']], () => state.mapLook, v => set({ mapLook: v })), slider('Darken', () => state.mapDim, v => set({ mapDim: v }), 0, 0.7, 0.05, pct), slider('Colour strength', () => state.mapSaturation, v => set({ mapSaturation: v }), 0, 1, 0.05, pct), heading('Your own layer'), urlInput, creditInput, useCustom, problem, h('p', { class: 'hint' }, 'Only use a provider whose terms allow video. The map host can see which areas you view.'));
    const text = h('div', {}, textField('Title', 'title'), textField('Subtitle', 'subtitle'), segmented('Layout', [['top', 'Top'], ['bottom', 'Bottom left'], ['corner', 'Corner'], ['none', 'None']], () => state.layout, v => set({ layout: v })), segmented('Units', [['km', 'Kilometres'], ['mi', 'Miles']], () => state.units, v => set({ units: v })), toggle('Date indicator', 'showDate'), toggle('Distance counter', 'showDistance'), toggle('Stops and days', 'showCounts'), toggle('Visit captions', 'showCaptions'), h('div', { class: 'swatches' }, textColor()));
    const motion = h('div', {}, segmented('Camera', [['follow', 'Auto-follow'], ['fit', 'Full fit'], ['drift', 'Cinematic drift']], () => state.camera, v => set({ camera: v })), segmented('Duration', [[10, '10s'], [15, '15s'], [30, '30s'], [60, '60s']], () => state.duration, v => set({ duration: v })), slider('Custom duration', () => state.duration, v => set({ duration: v }), 5, 180, 1, v => `${v}s`), segmented('Speed curve', [['smooth', 'Ease in-out'], ['linear', 'Linear']], () => state.easing, v => set({ easing: v })), slider('Outro hold', () => state.hold, v => set({ hold: v }), 0, 3, 0.5, v => `${v}s`));
    // Trim and privacy
    const fromInput = h('input', { type: 'date', 'aria-label': 'From date', onchange: () => fromInput.value && set({ from: Math.min(fromIso(fromInput.value, false), state.to) }) });
    const toInput = h('input', { type: 'date', 'aria-label': 'To date', onchange: () => toInput.value && set({ to: Math.max(fromIso(toInput.value, true), state.from) }) });
    syncers.push(() => { if (state.to) {
        fromInput.value = iso(state.from);
        toInput.value = iso(state.to);
    } });
    const span = () => Math.max(1, Math.ceil((hooks.extent().max - hooks.extent().min) / DAY));
    const rangeSlider = (label, end) => {
        const input = h('input', { type: 'range', min: 0, step: 1, 'aria-label': label, oninput: () => {
                const t = fromIso(iso(hooks.extent().min + Number(input.value) * DAY), end);
                set(end ? { to: Math.max(t, state.from) } : { from: Math.min(t, state.to) });
            } });
        syncers.push(() => { input.max = String(span()); input.value = String(Math.round(((end ? state.to : state.from) - hooks.extent().min) / DAY)); });
        return input;
    };
    const chips = h('div', { class: 'chips' });
    const zoneList = h('div', { class: 'list' });
    const summary = h('div', { class: 'list' });
    const pinButton = h('button', { type: 'button', class: 'btn wide', onclick: () => hooks.setPinMode(!hooks.pinMode()) });
    syncers.push(() => {
        pinButton.innerHTML = icons.pin;
        pinButton.append(hooks.pinMode() ? 'Done placing pins' : 'Drop a hide-zone pin');
        pinButton.setAttribute('aria-pressed', String(hooks.pinMode()));
    });
    let chipKey = '', zoneKey = -1;
    let lastZones, lastTrack;
    syncers.push(() => {
        const { min, max } = hooks.extent();
        if (chipKey !== `${min}:${max}`) {
            chipKey = `${min}:${max}`;
            const range = (label, a, b) => h('button', { type: 'button', onclick: () => set({ from: Math.max(min, a), to: Math.min(max, b) }) }, label);
            const years = [];
            for (let y = new Date(min).getFullYear(); y <= new Date(max).getFullYear() && max > 0; y++)
                years.push(range(String(y), new Date(y, 0, 1).getTime(), new Date(y + 1, 0, 1).getTime() - 1));
            chips.replaceChildren(range('Everything', min, max), ...years.slice(-4), range('Last 30 days', max - 30 * DAY, max), h('button', { type: 'button', onclick: () => fromInput.focus() }, 'Custom'));
        }
        if (lastZones !== state.zones || zoneKey !== state.zones.length) {
            lastZones = state.zones;
            zoneKey = state.zones.length;
            zoneList.replaceChildren(...state.zones.map((z, i) => {
                const value = h('output', {}, `${z.km.toFixed(1)} km`);
                const radius = h('input', { type: 'range', min: 0.2, max: 5, step: 0.1, value: z.km, 'aria-label': `Radius of zone ${i + 1}`,
                    oninput: () => { value.textContent = `${Number(radius.value).toFixed(1)} km`; },
                    onchange: () => set({ zones: state.zones.map((o, n) => (n === i ? { ...o, km: Number(radius.value) } : o)) }) });
                return h('div', { class: 'row' }, h('span', {}, `Zone ${i + 1}`), radius, value, h('button', { type: 'button', class: 'icon', 'aria-label': `Remove zone ${i + 1}`, html: icons.close, onclick: () => set({ zones: state.zones.filter((_, n) => n !== i) }) }));
            }));
        }
        const track = hooks.track();
        if (track && lastTrack !== track) {
            lastTrack = track;
            const { stats } = track;
            summary.replaceChildren(h('p', { class: 'stat' }, `${Math.round(stats.distanceKm).toLocaleString('en-US')} km · ${stats.activeDays} active days · ${stats.stops} visits`), ...stats.top.map(p => h('div', { class: 'row' }, h('span', {}, p.name ?? `${p.lat.toFixed(3)}, ${p.lng.toFixed(3)}`), h('output', {}, `${p.count}×`), h('button', { type: 'button', class: 'btn small', onclick: () => set({ zones: [...state.zones, { lat: p.lat, lng: p.lng, km: 1 }] }) }, 'Hide'))));
        }
    });
    const trim = h('div', {}, heading('Date range'), chips, h('div', { class: 'dates' }, fromInput, toInput), rangeSlider('Range start', false), rangeSlider('Range end', true), toggle('Skip long idle periods', 'skipIdle'), toggle('Leave out flights and straight jumps', 'hideFlights'), heading('Hide zones'), h('p', { class: 'hint' }, 'Points inside a zone are removed from preview and export. Offset pins from the real address and use a generous radius, because a line that stops at a circle can hint at its centre. Pins are not saved.'), pinButton, zoneList, heading('Journey summary'), summary);
    const tabs = [
        ['presets', 'Presets', icons.grid, presets], ['colors', 'Colors & Glow', icons.drop, colors], ['map', 'Map', icons.map, map],
        ['text', 'Text/HUD', icons.text, text], ['motion', 'Motion', icons.motion, motion], ['trim', 'Trim & Privacy', icons.shield, trim],
    ];
    const bodies = tabs.map(([id, , , body]) => { body.className = `tab-body ${body.className}`; body.id = `tab-${id}`; return body; });
    const buttons = tabs.map(([id, label, icon]) => h('button', { type: 'button', role: 'tab', 'data-tab': id, onclick: () => open(id) }, h('span', { html: icon }), h('small', {}, label)));
    function open(id) {
        bodies.forEach(b => { b.hidden = b.id !== `tab-${id}`; });
        buttons.forEach(b => b.setAttribute('aria-selected', String(b.dataset.tab === id)));
        hooks.onTab(id);
    }
    const handle = h('button', { type: 'button', class: 'handle', 'aria-label': 'Resize panel' });
    const root = h('aside', { class: 'panel glass' }, handle, h('nav', { role: 'tablist' }, ...buttons), h('div', { class: 'scroll' }, ...bodies, h('p', { class: 'credit' }, 'Developed by ', h('a', { href: 'https://prapan.is-a.dev/', target: '_blank', rel: 'author noopener' }, 'Prapan Biswas'), ' · ', h('a', { href: './developer.html', target: '_blank' }, 'Credits'))));
    return { root, handle, open, sync: () => syncers.forEach(f => f()) };
}
