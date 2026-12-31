// Mood presets with previews, and looks saved by the visitor.
import { h } from './dom.js';
import { modal } from './modals.js';
import { syncers } from './controls.js';
import { state, set, myStyles, storeStyles, currentLook, DEFAULT_LOOK } from '../uiState.js';
import { THEMES, MOODS, presetPatch, themePreview } from '../themes.js';

function card(theme) {
  return h('button', { type: 'button', class: 'preset', 'data-theme': theme.id, 'aria-pressed': String(state.themeId === theme.id), onclick: () => set(presetPatch(theme)) },
    h('span', { class: 'chip', html: themePreview(theme) }), h('b', {}, theme.name), h('small', {}, theme.mood));
}

function moodGrid() {
  const grid = h('div', { class: 'presets' });
  let mood = 'All';
  const chips = h('div', { class: 'chips moods' }, ...MOODS.map((m) => h('button', { type: 'button', onclick: () => { mood = m; fill(); } }, m)));
  function fill() {
    grid.replaceChildren(...THEMES.filter((t) => mood === 'All' || t.mood === mood).map(card));
    [...chips.children].forEach((c) => c.setAttribute('aria-pressed', String(c.textContent === mood)));
  }
  fill();
  return { chips, grid };
}

const mark = (root) => root.querySelectorAll('[data-theme]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.theme === state.themeId)));

export function stylesTab() {
  const { chips, grid } = moodGrid();
  const mine = h('div', { class: 'presets' });
  const name = h('input', { type: 'text', maxlength: 24, placeholder: 'Name this look', 'aria-label': 'Style name' });
  const note = h('p', { class: 'hint' }, 'Your current look is remembered in this browser. Save named looks to switch between them.');

  function drawMine() {
    const list = myStyles();
    mine.replaceChildren(...list.map((item, i) => h('div', { class: 'mine' },
      h('button', { type: 'button', class: 'preset', onclick: () => set({ ...item.look }) },
        h('span', { class: 'chip', html: themePreview({ ...DEFAULT_LOOK, ...item.look }) }), h('b', {}, item.name)),
      h('button', { type: 'button', class: 'remove', 'aria-label': `Delete ${item.name}`, onclick: () => { storeStyles(list.filter((_, n) => n !== i)); drawMine(); } }, '×'))));
  }
  const save = h('button', { type: 'button', class: 'btn wide', onclick: () => {
    const list = myStyles();
    const ok = storeStyles([{ name: name.value.trim() || `My look ${list.length + 1}`, look: currentLook() }, ...list]);
    note.textContent = ok ? 'Saved in this browser.' : 'This browser is blocking storage, so the look cannot be saved.';
    name.value = '';
    drawMine();
  } }, 'Save current look');
  drawMine();

  const seeAll = h('button', { type: 'button', class: 'btn wide', onclick: () => {
    const big = moodGrid();
    const body = h('div', { class: 'gallery' }, big.chips, big.grid);
    const sync = () => mark(body);
    syncers.push(sync);
    modal('All moods', body, { wide: true, onClose: () => { const i = syncers.indexOf(sync); if (i >= 0) syncers.splice(i, 1); } });
  } }, 'Open large previews');
  const reset = h('button', { type: 'button', class: 'btn wide', onclick: () => set(structuredClone(DEFAULT_LOOK)) }, 'Reset to default look');

  const root = h('div', {}, h('h3', {}, 'Moods'), chips, grid, seeAll, h('h3', {}, 'My styles'), name, save, note, mine, reset);
  syncers.push(() => mark(root));
  return root;
}
