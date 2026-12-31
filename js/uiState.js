import { THEMES, isHex, withColors, presetPatch } from './themes.js';
const initial = {
    themeId: THEMES[0].id, style: presetPatch(THEMES[0]).style,
    lineStyle: 'solid', beacon: 'glow', font: 'inter', flow: false,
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
export const SAVED = ['lineStyle', 'beacon', 'font', 'flow', 'themeId', 'style', 'layer', 'mapLook', 'mapDim', 'mapSaturation', 'textColor', 'coreOpacity', 'comet', 'tail', 'headlight', 'vignette', 'camera', 'aspect', 'layout', 'units', 'showDate', 'showDistance', 'showCounts', 'showCaptions', 'skipIdle', 'duration', 'easing', 'hold', 'fps', 'quality'];
const KEY = 'trailreel.look.v1';
export const DEFAULT_LOOK = Object.fromEntries(SAVED.map(k => [k, structuredClone(initial[k])]));

/** Accepts a stored look only field by field, so damaged storage cannot break the app. */
export function cleanLook(old) {
    const out = {};
    for (const k of SAVED)
        if (typeof old?.[k] === typeof initial[k])
            out[k] = old[k];
    if (out.style) {
        const style = { ...DEFAULT_LOOK.style, ...out.style };
        for (const k of ['land', 'water', 'tint', 'trailA', 'trailB', 'hudText'])
            if (!isHex(style[k]))
                style[k] = DEFAULT_LOOK.style[k];
        const list = Array.isArray(out.style.colors) ? out.style.colors.filter(isHex).slice(0, 6) : [];
        out.style = withColors(style, list.length ? list : [style.trailA, style.trailB]);
    }
    return out;
}
try {
    Object.assign(initial, cleanLook(JSON.parse(localStorage.getItem(KEY) ?? '{}')));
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

// Looks the visitor saves by name, kept in this browser only.
const MINE = 'trailreel.mystyles.v1';
export function myStyles() {
    try {
        const list = JSON.parse(localStorage.getItem(MINE) ?? '[]');
        return list.filter(x => typeof x?.name === 'string').map(x => ({ name: x.name, look: cleanLook(x.look) }));
    }
    catch {
        return [];
    }
}
export function storeStyles(list) {
    try {
        localStorage.setItem(MINE, JSON.stringify(list.slice(0, 24)));
        return true;
    }
    catch {
        return false;
    }
}
export function currentLook() {
    const look = structuredClone(Object.fromEntries(SAVED.map(k => [k, state[k]])));
    if (look.layer === 'custom')
        delete look.layer;
    return look;
}
