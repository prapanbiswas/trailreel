import { h } from './dom.js';
import { icons } from './icons.js';
import { LAYERS } from '../tiles.js';
export function modal(title, body, opts = {}) {
    const opener = document.activeElement;
    const close = () => { if (!back.isConnected)
        return; back.remove(); removeEventListener('keydown', onKey); opener?.focus?.(); opts.onClose?.(); };
    const onKey = (e) => { if (e.key === 'Escape' && !opts.locked)
        close(); };
    const x = h('button', { type: 'button', class: 'icon', 'aria-label': 'Close', html: icons.close, onclick: close });
    const card = h('div', { class: 'modal glass', role: 'dialog', 'aria-modal': 'true', 'aria-label': title, tabindex: -1 }, h('header', {}, h('h2', {}, title), opts.locked ? null : x), body);
    const back = h('div', { class: 'backdrop', onclick: (e) => { if (e.target === back && !opts.locked)
            close(); } }, card);
    document.body.append(back);
    addEventListener('keydown', onKey);
    card.focus();
    return { close };
}
export const EXPORT_HELP = () => h('div', { class: 'hint' }, h('p', {}, h('b', {}, 'Android: '), 'Settings, Location, Location services, Timeline, then Export Timeline data.'), h('p', {}, h('b', {}, 'iPhone: '), 'Google Maps, your profile picture, Settings, Personal content, then Export Timeline data.'), h('p', {}, 'Menu names vary by version. ', h('a', { href: 'https://support.google.com/maps/answer/14169818', target: '_blank', rel: 'noopener noreferrer' }, 'Google help on Timeline')));
export function licenses() {
    const link = (text, href) => h('a', { href, target: '_blank', rel: 'noopener noreferrer' }, text);
    const ofl = h('pre', {}, 'Copyright 2016-2023 The Inter Project Authors.');
    void fetch('./fonts/OFL.txt').then(r => (r.ok ? r.text() : '')).then(t => { if (t) ofl.textContent = t; }).catch(() => { });
    modal('Open Source Licenses', h('div', { class: 'licenses' },
        h('details', {}, h('summary', {}, 'Mediabunny (MPL-2.0)'), h('pre', {}, 'Copyright (c) Vanilagy and Mediabunny contributors.\nThis Source Code Form is subject to the terms of the Mozilla Public License, v. 2.0. If a copy of the MPL was not distributed with this file, you can obtain one at https://mozilla.org/MPL/2.0/.\nLoaded unmodified from jsDelivr when you export.'), link('Source and full licence', 'https://github.com/Vanilagy/mediabunny')),
        h('details', {}, h('summary', {}, 'Inter typeface (SIL OFL 1.1)'), ofl, link('Source', 'https://github.com/rsms/inter')),
        h('h3', {}, 'Map data'),
        ...['street', 'satellite', 'terrain'].map(k => h('p', { class: 'hint' }, `${LAYERS[k].label}: ${LAYERS[k].credit}. `, link('Terms and licence', LAYERS[k].link)))));
}
