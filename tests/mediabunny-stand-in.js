// TEST STAND-IN for Mediabunny: concatenates the encoded H.264 packets instead of muxing MP4.
export class Mp4OutputFormat {} export class BufferTarget { buffer = null; }
export class EncodedPacket { static fromEncodedChunk(c) { const data = new Uint8Array(c.byteLength); c.copyTo(data); return { data }; } }
// Rewrites length-prefixed H.264 as Annex B so ffmpeg can decode and check the frames.
const START = new Uint8Array([0, 0, 0, 1]);
export class EncodedVideoPacketSource {
  packets = []; count = 0;
  async add(p, meta) {
    const d = meta?.decoderConfig?.description;
    if (d) {
      globalThis.__decoder = meta.decoderConfig.codec;
      const b = new Uint8Array(d.buffer ?? d, d.byteOffset ?? 0, d.byteLength);
      let i = 5;
      for (const mask of [31, 255]) for (let n = b[i++] & mask; n > 0; n--) { const len = (b[i] << 8) | b[i + 1]; this.packets.push(START, b.slice(i + 2, i + 2 + len)); i += 2 + len; }
    }
    for (let i = 0; i + 4 <= p.data.length;) {
      const len = new DataView(p.data.buffer).getUint32(i);
      this.packets.push(START, p.data.slice(i + 4, i + 4 + len)); i += 4 + len;
    }
    this.count++;
  }
}
export class Output {
  constructor(o) { this.target = o.target; }
  addVideoTrack(s) { this.s = s; } async start() {} async cancel() { globalThis.__cancelled = true; }
  async finalize() { globalThis.__packets = this.s.count; this.target.buffer = await new Blob(this.s.packets).arrayBuffer(); }
}
