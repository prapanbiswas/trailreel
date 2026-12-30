import { THEMES } from './themes.js';
const initial = {
    themeId: THEMES[0].id, style: { ...THEMES[0] },
    layer: 'street', mapLook: 'original', mapDim: 0, mapSaturation: 1, customUrl: '', customCredit: '', textColor: '',
    coreOpacity: 1, comet: false, tail: 0.2, headlight: true, vignette: true,
    camera: 'follow', aspect: '9:16', safeZones: false,
    title: 'My 2026 Journey', subtitle: 'A year on the move', layout: 'top', units: 'km',
    showDate: true, showDistance: true, showCounts: true, showCaptions: true,
    from: 0, to: 0, zones: [], hideFlights: false, skipIdle: true,
    duration: 15, easing: 'smooth', hold: 2,
    fps: 30, quality: 'standard',
};
// The look is remembered on this device. Dates, hide zones, titles and custom tile addresses are not.
const SAVED = ['themeId', 'style', 'layer', 'mapLook', 'mapDim', 'mapSaturation', 'textColor', 'coreOpacity', 'comet', 'tail', 'headlight', 'vignette', 'camera', 'aspect', 'layout', 'units', 'showDate', 'showDistance', 'showCounts', 'showCaptions', 'skipIdle', 'duration', 'easing', 'hold', 'fps', 'quality'];
const KEY = 'trailreel.look.v1';
try {
    const old = JSON.parse(localStorage.getItem(KEY) ?? '{}');
    for (const k of SAVED)
        if (typeof old[k] === typeof initial[k])
            initial[k] = k === 'style' ? { ...initial.style, ...old[k] } : old[k];
}
catch { /* storage blocked or damaged */ }
function remember() {
    try {
        const look = Object.fromEntries(SAVED.map(k => [k, initial[k]]));
        if (look.layer === 'custom')
            delete look.layer;
        localStorage.setItem(KEY, JSON.stringify(look));
    }
    catch { /* optional */ }
}
const listeners = [];
export const state = initial;
export function set(patch) {
    Object.assign(state, patch);
    const keys = Object.keys(patch);
    if (keys.some(k => SAVED.includes(k)))
        remember();
    for (const l of listeners)
        l(keys);
}
export const subscribe = (l) => { listeners.push(l); };
/** Layout units. Preview and export both draw in these, so they match. */
export const LOGICAL = { '9:16': [360, 640], '1:1': [540, 540], '16:9': [640, 360] };
export const EXPORT_SIZE = { '9:16': [1080, 1920], '1:1': [1080, 1080], '16:9': [1920, 1080] };
/** Approximate platform UI areas in logical units: top, right, bottom, left. */
export const SAFE = { '9:16': [70, 56, 130, 16], '1:1': [20, 20, 20, 20], '16:9': [18, 20, 22, 20] };
