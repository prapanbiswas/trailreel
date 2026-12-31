// Upload dialog content: where to find the location file, with simple SVG pictures.
import { h } from './dom.js';

const art = (body) => `<svg viewBox="0 0 48 48" width="44" height="44" fill="none" stroke="url(#tr-grad)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
const PICTURES = {
  settings: '<rect x="12" y="4" width="24" height="40" rx="5"/><circle cx="24" cy="23" r="5"/><path d="M24 14v3m0 12v3m-9-9h3m12 0h3"/>',
  pin: '<path d="M24 42s13-11 13-22a13 13 0 0 0-26 0c0 11 13 22 13 22z"/><circle cx="24" cy="20" r="5"/>',
  clock: '<circle cx="24" cy="24" r="17"/><path d="M24 14v10l7 5"/>',
  person: '<circle cx="24" cy="17" r="8"/><path d="M8 42c2-10 9-13 16-13s14 3 16 13"/>',
  export: '<path d="M14 6h14l8 8v28H14z"/><path d="M25 34V22m-5 5 5-5 5 5"/>',
  watch: '<rect x="13" y="13" width="22" height="22" rx="7"/><path d="M18 13l2-8h8l2 8M18 35l2 8h8l2-8M19 27l4-5 3 3 4-5"/>',
};
const GUIDES = {
  Android: { file: 'Timeline.json', steps: [
    ['settings', 'Open Settings', 'Use the phone settings, not the Maps app.'],
    ['pin', 'Location, then Location services', 'Some phones place this under Privacy.'],
    ['clock', 'Open Timeline', 'This is your visit and route history.'],
    ['export', 'Export Timeline data', 'Save the file, then choose it here.'],
  ] },
  iPhone: { file: 'location-history.json', steps: [
    ['pin', 'Open Google Maps', 'Sign in to the account that has your Timeline.'],
    ['person', 'Tap your profile picture', 'Then open Settings.'],
    ['settings', 'Personal content', 'Find the Timeline section.'],
    ['export', 'Export Timeline data', 'Save to Files, then choose it here.'],
  ] },
  'GPX / Other': { file: '.gpx, Records.json', steps: [
    ['watch', 'Open your watch or tracking app', 'Most fitness apps can export a GPX file.'],
    ['export', 'Export as GPX', 'The points need timestamps to animate.'],
    ['clock', 'Old Google Takeout files work too', 'Records.json and monthly history files.'],
  ] },
};

export function uploadGuide() {
  const names = Object.keys(GUIDES);
  const list = h('ol', { class: 'steps' });
  const note = h('p', { class: 'hint' });
  const tabs = names.map((n) => h('button', { type: 'button', onclick: () => show(n) }, n));
  function show(name) {
    const g = GUIDES[name];
    tabs.forEach((t) => t.setAttribute('aria-pressed', String(t.textContent === name)));
    list.replaceChildren(...g.steps.map(([picture, title, text]) => h('li', {}, h('span', { html: art(PICTURES[picture]) }), h('div', {}, h('b', {}, title), h('small', {}, text)))));
    note.textContent = `Look for: ${g.file}. Menu names vary by phone and app version.`;
  }
  const phone = /iPhone|iPad/.test(navigator.userAgent) ? 'iPhone' : 'Android';
  show(phone);
  return h('div', { class: 'guide' }, h('h3', {}, 'How to get your file'), h('div', { class: 'seg' }, ...tabs), list, note,
    h('p', { class: 'hint' }, h('a', { href: 'https://support.google.com/maps/answer/14169818', target: '_blank', rel: 'noopener noreferrer' }, 'Google help on Timeline'), ' · ', h('a', { href: './guide.html', target: '_blank' }, 'Full guide')));
}

/** Phone, file and video: what happens to the data. */
export const FLOW_ART = `<svg class="flow" viewBox="0 0 320 76" aria-hidden="true" fill="none" stroke="url(#tr-grad)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
  <rect x="24" y="8" width="34" height="60" rx="7"/><path d="M41 25c6 0 9 4 9 8 0 6-9 14-9 14s-9-8-9-14c0-4 3-8 9-8z"/>
  <path d="M74 38h52m-8-6 8 6-8 6" stroke-dasharray="4 5"/>
  <path d="M142 10h26l12 12v44h-38z"/><path d="M153 34q-5 0-4 6-1 4-4 4 3 0 4 4-1 8 4 6m16-20q5 0 4 6 1 4 4 4-3 0-4 4 1 8-4 6"/>
  <path d="M196 38h46m-8-6 8 6-8 6" stroke-dasharray="4 5"/>
  <rect x="258" y="14" width="42" height="48" rx="8"/><path d="M273 29l14 9-14 9z"/>
</svg>`;
