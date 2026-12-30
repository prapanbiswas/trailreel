import { h } from './dom.js';
import { icons } from './icons.js';
import { modal } from './modals.js';
import { segmented, syncers } from './controls.js';
import { state, set, EXPORT_SIZE } from '../uiState.js';
import { exportVideo, exportPoster, pickCodec, recorderType, bitrate } from '../videoExporter.js';
const clock = (s) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
/** `journey` is read at start time, because changing the aspect in this dialog rebuilds it. */
export function exportDialog(journey) {
    const body = h('div', {});
    const abort = new AbortController();
    let url = '', running = false, forceRecorder = false;
    const before = syncers.length;
    const info = h('p', { class: 'hint' });
    const notice = h('p', { class: 'notice', hidden: true });
    const start = h('button', { type: 'button', class: 'btn primary wide', onclick: () => run() }, 'Start export');
    async function describe() {
        const [w, hh] = EXPORT_SIZE[state.aspect];
        const mb = (bitrate(state) * state.duration) / 8e6;
        info.textContent = `${w} × ${hh} · ${state.fps} fps · ${state.duration}s · up to about ${Math.ceil(mb)} MB`;
        const config = await pickCodec(w, hh, state.fps, bitrate(state));
        forceRecorder = !config;
        notice.hidden = !!config;
        start.disabled = !config && !recorderType();
        if (!config)
            notice.textContent = recorderType()
                ? 'This browser cannot encode H.264 directly, so the video is recorded in real time. It takes at least as long as the video, and the file may be WebM.'
                : 'This browser can neither encode nor record video. Try a current version of Chrome, Edge or Safari.';
    }
    const poster = h('button', { type: 'button', class: 'btn wide', onclick: async () => {
            const j = journey();
            if (!j)
                return;
            poster.disabled = true;
            try {
                const href = URL.createObjectURL(await exportPoster(j, state));
                h('a', { href, download: `my-journey-${state.aspect.replace(':', 'x')}.png` }).click();
                setTimeout(() => URL.revokeObjectURL(href), 10000);
            }
            catch (err) {
                notice.hidden = false;
                notice.textContent = err.message;
            }
            poster.disabled = false;
        } }, 'Save as picture (PNG)');
    body.append(segmented('Frame rate', [[30, '30 fps'], [60, '60 fps']], () => state.fps, v => set({ fps: v })), segmented('Quality', [['standard', 'Standard'], ['high', 'High']], () => state.quality, v => set({ quality: v })), segmented('Aspect', [['9:16', '9:16'], ['1:1', '1:1'], ['16:9', '16:9']], () => state.aspect, v => set({ aspect: v })), info, notice, start, poster);
    syncers.push(() => { if (!running)
        void describe(); });
    void describe();
    const dialog = modal('Export video', body, { onClose: () => { abort.abort(); syncers.length = before; if (url)
            URL.revokeObjectURL(url); } });
    async function run() {
        const j = journey();
        if (!j)
            return;
        running = true;
        const thumb = h('canvas', { class: 'thumb' });
        const bar = h('progress', { max: 1, value: 0 });
        const counter = h('p', { class: 'stat', role: 'status' }, 'Preparing map…');
        body.replaceChildren(thumb, bar, counter, h('p', { class: 'hint' }, 'Keep this tab open and in front until the export finishes.'), notice, h('button', { type: 'button', class: 'btn wide', onclick: () => dialog.close() }, 'Cancel'));
        try {
            const result = await exportVideo(j, state, abort.signal, p => {
                thumb.width = 270;
                thumb.height = Math.round((270 * p.canvas.height) / p.canvas.width);
                thumb.getContext('2d').drawImage(p.canvas, 0, 0, thumb.width, thumb.height);
                bar.value = p.frame / p.total;
                counter.textContent = `${p.frame} / ${p.total} · about ${clock(p.eta)} left`;
            }, forceRecorder);
            url = URL.createObjectURL(result.blob);
            const name = `my-journey-${state.aspect.replace(':', 'x')}.${result.ext}`;
            const file = new File([result.blob], name, { type: result.blob.type });
            const canShare = !!navigator.canShare?.({ files: [file] });
            body.replaceChildren(...(result.recorded && !forceRecorder ? [h('p', { class: 'notice' }, 'The MP4 library could not be downloaded, so this video was recorded in real time instead.')] : []), h('video', { class: 'result', src: url, controls: true, autoplay: true, loop: true, muted: true, playsinline: true }), h('p', { class: 'stat' }, `${(result.blob.size / 1e6).toFixed(1)} MB · ${result.ext.toUpperCase()}`), ...(result.lateFrames ? [h('p', { class: 'notice' }, `${result.lateFrames} frames were captured before all map tiles arrived. Check the video, then export again if needed.`)] : []), h('a', { class: 'btn primary wide', href: url, download: name }, h('span', { html: icons.download }), 'Download'), ...(canShare ? [h('button', { type: 'button', class: 'btn wide', onclick: () => navigator.share({ files: [file] }).catch(() => { }) }, h('span', { html: icons.share }), 'Share')] : []));
        }
        catch (err) {
            if (err.name === 'AbortError')
                return;
            body.replaceChildren(h('p', { class: 'notice', role: 'alert' }, `Export failed: ${err.message}`), h('button', { type: 'button', class: 'btn wide', onclick: () => dialog.close() }, 'Close'));
        }
    }
}
