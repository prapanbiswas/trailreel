import { h } from './dom.js';
import { state, set } from '../uiState.js';
import { withColors } from '../themes.js';
export const syncers = [];
const bind = (fn) => { syncers.push(fn); fn(); };
export function slider(label, get, put, min, max, step, fmt) {
    const out = h('output');
    const input = h('input', { type: 'range', min, max, step, 'aria-label': label, oninput: () => put(Number(input.value)) });
    bind(() => { input.value = String(get()); out.textContent = fmt(get()); });
    return h('label', { class: 'field' }, h('span', {}, label, out), input);
}
export function toggle(label, key) {
    const input = h('input', { type: 'checkbox', role: 'switch', onchange: () => set({ [key]: input.checked }) });
    bind(() => { input.checked = !!state[key]; });
    return h('label', { class: 'switch' }, h('span', {}, label), input);
}
export function segmented(label, options, get, put) {
    const buttons = options.map(([value, text]) => h('button', { type: 'button', onclick: () => put(value) }, text));
    bind(() => buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(options[i][0] === get()))));
    return h('div', { class: 'field' }, label ? h('span', {}, label) : null, h('div', { class: 'seg', role: 'group', 'aria-label': label || 'Options' }, ...buttons));
}
export function styleColor(label, key) {
    const input = h('input', { type: 'color', 'aria-label': label, oninput: () => set({ style: { ...state.style, [key]: input.value } }) });
    bind(() => { input.value = state.style[key]; });
    return h('label', { class: 'swatch' }, input, h('span', {}, label));
}
export function styleSlider(label, key, min, max, step, fmt) {
    return slider(label, () => state.style[key], v => set({ style: { ...state.style, [key]: v } }), min, max, step, fmt);
}
export function textField(label, key) {
    const input = h('input', { type: 'text', maxlength: 48, oninput: () => set({ [key]: input.value }) });
    bind(() => { if (document.activeElement !== input)
        input.value = state[key]; });
    return h('label', { class: 'field' }, h('span', {}, label), input);
}
export function textColor() {
    const input = h('input', { type: 'color', 'aria-label': 'Text colour', oninput: () => set({ textColor: input.value }) });
    bind(() => { input.value = state.textColor || state.style.hudText; });
    return h('label', { class: 'swatch' }, input, h('span', {}, 'Text'));
}

const PALETTES = [['#22e4ff', '#9a5cff'], ['#ff4d6d', '#ffb703', '#80ed57', '#2ec5ff'], ['#ffd166', '#ff7b54', '#e8458b'], ['#3dffb5', '#22d3ee', '#818cf8'], ['#ffea00', '#ff6d00', '#e5093f'], ['#ffffff'], ['#111111'], ['#ff7ab6', '#a78bfa', '#60c8ff']];
/** One to six trail colours, plus ready-made palettes. */
export function colorStops() {
    const apply = (colors) => set({ style: { ...withColors(state.style, colors), gradient: colors.length > 1 } });
    const list = h('div', { class: 'swatches' });
    const add = h('button', { type: 'button', class: 'btn small', onclick: () => apply([...state.style.colors, '#ffffff']) }, '+ Add colour');
    bind(() => {
        const { colors } = state.style;
        add.disabled = colors.length >= 6;
        // Rebuild only when the count changes, so an open colour picker is not closed.
        if (list.children.length !== colors.length) {
            list.replaceChildren(...colors.map((_, i) => {
                const input = h('input', { type: 'color', 'aria-label': `Trail colour ${i + 1}`, oninput: () => apply(state.style.colors.map((c, n) => (n === i ? input.value : c))) });
                const remove = h('button', { type: 'button', class: 'remove', 'aria-label': `Remove colour ${i + 1}`, onclick: () => apply(state.style.colors.filter((_, n) => n !== i)) }, '×');
                return h('div', { class: 'stop' }, input, remove);
            }));
        }
        [...list.children].forEach((el, i) => { el.firstChild.value = colors[i]; el.lastChild.hidden = colors.length < 2; });
    });
    const palettes = h('div', { class: 'palettes' }, ...PALETTES.map((p, i) => h('button', { type: 'button', 'aria-label': `Palette ${i + 1}`,
        style: `background:linear-gradient(90deg,${p.length > 1 ? p.join(',') : `${p[0]},${p[0]}`})`, onclick: () => apply([...p]) })));
    return h('div', {}, list, add, palettes);
}
