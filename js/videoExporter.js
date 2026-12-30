import { frameAt } from './journey.js';
import { composeOverlay } from './compose.js';
import { drawMap, ensureTiles } from './tiles.js';
import { LOGICAL, EXPORT_SIZE } from './uiState.js';

// Loaded only when exporting. If it cannot be fetched, the recorder fallback is used.
const MUXER_URL = 'https://cdn.jsdelivr.net/npm/mediabunny@1.66.4/+esm';
const abortIf = (sig) => { if (sig.aborted)
    throw new DOMException('Export cancelled', 'AbortError'); };
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
export const bitrate = (s) => Math.round((s.quality === 'high' ? 16e6 : 8e6) * (s.fps === 60 ? 1.5 : 1));
export async function pickCodec(w, h, fps, rate) {
    if (typeof VideoEncoder === 'undefined')
        return null;
    for (const codec of ['avc1.64002a', 'avc1.4d002a', 'avc1.42002a', 'avc1.640033']) {
        for (const hardwareAcceleration of ['prefer-hardware', 'no-preference']) {
            const config = { codec, width: w, height: h, framerate: fps, bitrate: rate, hardwareAcceleration, avc: { format: 'avc' } };
            try {
                if ((await VideoEncoder.isConfigSupported(config)).supported)
                    return config;
            }
            catch { /* try the next one */ }
        }
    }
    return null;
}
export const recorderType = () => typeof MediaRecorder === 'undefined' ? undefined :
    ['video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'].find(t => MediaRecorder.isTypeSupported(t));
/** Offscreen compositor at the exact export resolution. */
function createRig(j, s) {
    const [lw] = LOGICAL[s.aspect], [w, h] = EXPORT_SIZE[s.aspect];
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d', { alpha: false });
    const scale = w / lw;
    return {
        canvas,
        async render(time, sig) {
            abortIf(sig);
            const f = frameAt(j, s, time);
            const complete = await ensureTiles(f.view, w, h, scale, s, sig);
            drawMap(ctx, w, h, f.view, scale, s);
            composeOverlay({ ctx, width: w, height: h, scale }, j, s, f);
            return complete;
        },
    };
}
export async function exportVideo(j, settings, sig, progress, forceRecorder = false) {
    const s = { ...settings, style: { ...settings.style } };
    const [w, h] = EXPORT_SIZE[s.aspect];
    const total = Math.round(s.duration * s.fps);
    let config = forceRecorder ? null : await pickCodec(w, h, s.fps, bitrate(s));
    let muxer = null;
    if (config) {
        try {
            muxer = await import(MUXER_URL);
        }
        catch {
            config = null;
        }
    }
    const mime = config ? undefined : recorderType();
    if (!config && !mime)
        throw new Error('This browser can neither encode nor record video.');
    const rig = createRig(j, s);
    let lock = null;
    try {
        lock = await navigator.wakeLock?.request('screen');
    }
    catch { /* optional */ }
    const began = performance.now();
    let late = 0;
    const report = (frame) => progress({ frame, total, eta: ((performance.now() - began) / frame) * (total - frame) / 1000, canvas: rig.canvas });
    try {
        if (config) {
            const { Output, Mp4OutputFormat, BufferTarget, EncodedVideoPacketSource, EncodedPacket } = muxer;
            const source = new EncodedVideoPacketSource('avc');
            const output = new Output({ format: new Mp4OutputFormat(), target: new BufferTarget() });
            output.addVideoTrack(source, { frameRate: s.fps });
            await output.start();
            let failure = null;
            let writes = Promise.resolve();
            const encoder = new VideoEncoder({
                output: (chunk, meta) => { writes = writes.then(() => source.add(EncodedPacket.fromEncodedChunk(chunk), meta)).catch(e => { failure = e; }); },
                error: e => { failure = e; },
            });
            try {
                encoder.configure(config);
                for (let i = 0; i < total; i++) {
                    abortIf(sig);
                    if (!(await rig.render(i / s.fps, sig)))
                        late++;
                    if (failure)
                        throw failure;
                    const frame = new VideoFrame(rig.canvas, { timestamp: Math.round((i * 1e6) / s.fps), duration: Math.round(1e6 / s.fps) });
                    try {
                        encoder.encode(frame, { keyFrame: i % (s.fps * 2) === 0 });
                    }
                    finally {
                        frame.close();
                    }
                    while (encoder.encodeQueueSize > 4 && !failure)
                        await sleep(4);
                    report(i + 1);
                }
                await encoder.flush();
                await writes;
                if (failure)
                    throw failure;
                await output.finalize();
            }
            catch (e) {
                await output.cancel();
                throw e;
            }
            finally {
                if (encoder.state !== 'closed')
                    encoder.close();
            }
            return { blob: new Blob([output.target.buffer], { type: 'video/mp4' }), ext: 'mp4', lateFrames: late, recorded: false };
        }
        // Fallback: record the canvas in real time, pausing while each frame's tiles load.
        await rig.render(0, sig);
        let stream = rig.canvas.captureStream(0);
        let track = stream.getVideoTracks()[0];
        let push;
        if (track.requestFrame)
            push = () => track.requestFrame();
        else if (stream.requestFrame)
            push = () => stream.requestFrame();
        else {
            stream = rig.canvas.captureStream(s.fps);
            track = stream.getVideoTracks()[0];
            push = () => { };
        }
        const recorder = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: bitrate(s) });
        const chunks = [];
        recorder.ondataavailable = e => { if (e.data.size)
            chunks.push(e.data); };
        const stopped = new Promise((res, rej) => { recorder.onstop = () => res(); recorder.onerror = () => rej(new Error('Recording failed')); });
        recorder.start();
        recorder.pause();
        try {
            for (let i = 0; i < total; i++) {
                abortIf(sig);
                if (!(await rig.render(i / s.fps, sig)))
                    late++;
                recorder.resume();
                push();
                await sleep(1000 / s.fps);
                recorder.pause();
                report(i + 1);
            }
            recorder.stop();
            await stopped;
        }
        finally {
            if (recorder.state !== 'inactive')
                recorder.stop();
            track.stop();
        }
        return { blob: new Blob(chunks, { type: mime.split(';')[0] }), ext: mime.startsWith('video/mp4') ? 'mp4' : 'webm', lateFrames: late, recorded: true };
    }
    finally {
        lock?.release?.();
    }
}
/** The finished route as a still PNG, at the export resolution. */
export async function exportPoster(j, settings) {
    const s = { ...settings, style: { ...settings.style } };
    const rig = createRig(j, s);
    await rig.render(s.duration, new AbortController().signal);
    return new Promise((res, rej) => rig.canvas.toBlob(b => (b ? res(b) : rej(new Error('Could not create the picture'))), 'image/png'));
}
