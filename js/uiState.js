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
const listeners = [];
export const state = initial;
export function set(patch) {
    Object.assign(state, patch);
    const keys = Object.keys(patch);
    for (const l of listeners)
        l(keys);
}
export const subscribe = (l) => { listeners.push(l); };
/** Layout units. Preview and export both draw in these, so they match. */
export const LOGICAL = { '9:16': [360, 640], '1:1': [540, 540], '16:9': [640, 360] };
export const EXPORT_SIZE = { '9:16': [1080, 1920], '1:1': [1080, 1080], '16:9': [1920, 1080] };
/** Approximate platform UI areas in logical units: top, right, bottom, left. */
export const SAFE = { '9:16': [70, 56, 130, 16], '1:1': [20, 20, 20, 20], '16:9': [18, 20, 22, 20] };
