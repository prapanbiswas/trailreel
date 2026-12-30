import { h } from './dom.js';
import { state, set } from '../uiState.js';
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
