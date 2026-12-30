// Raster map layers drawn straight onto a canvas. Preview and export share this code.
export const LAYERS = {
  street: { label: 'Street', url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png', max: 19, detail: 0.6, light: true,
    credit: '© OpenStreetMap contributors', link: 'https://www.openstreetmap.org/copyright' },
  satellite: { label: 'Satellite', url: 'https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/{z}/{y}/{x}.jpg', max: 14, detail: 1.2, light: false,
    credit: 'Sentinel-2 cloudless by EOX IT Services GmbH (Contains modified Copernicus Sentinel data 2016)', link: 'https://s2maps.eu' },
  terrain: { label: 'Terrain', url: 'https://tile.opentopomap.org/{z}/{x}/{y}.png', max: 17, detail: 0.6, light: true,
    credit: '© OpenStreetMap contributors, SRTM. Style © OpenTopoMap (CC-BY-SA)', link: 'https://opentopomap.org' },
  plain: { label: 'No map', url: '', max: 0, detail: 0, light: false, credit: '', link: '' },
  custom: { label: 'Custom', url: '', max: 19, detail: 0.6, light: true, credit: '', link: '' },
};

export function layerFor(s) {
  const base = LAYERS[s.layer] || LAYERS.street;
  return s.layer === 'custom' ? { ...base, url: s.customUrl, credit: s.customCredit } : base;
}

/** Overlay colours that stay readable on the chosen map. */
export function effective(s) {
  const layer = layerFor(s);
  const original = s.mapLook === 'original' && s.layer !== 'plain';
  const dark = original ? !layer.light : s.style.dark;
  const hudText = s.textColor || (original ? (dark ? '#ffffff' : '#141925') : s.style.hudText);
  return { ...s, style: { ...s.style, dark, hudText, hudPanel: original || s.style.hudPanel } };
}

const cache = new Map();
const queue = [];
let active = 0;
const listeners = { tile: () => {}, error: () => {} };
export const onTiles = (handlers) => Object.assign(listeners, handlers);

function pump() {
  while (active < 6 && queue.length) {
    const entry = queue.pop();
    active++;
    const img = new Image();
    img.crossOrigin = 'anonymous'; // keeps the canvas exportable
    const finish = (ok) => {
      clearTimeout(timer);
      img.onload = img.onerror = null;
      active--;
      entry.state = ok ? 'ok' : 'error';
      entry.img = ok ? img : null;
      entry.at = Date.now();
      entry.resolve(ok);
      if (ok) listeners.tile(); else listeners.error(new URL(entry.url).host);
      pump();
    };
    const timer = setTimeout(() => finish(false), 15000);
    img.onload = () => finish(true);
    img.onerror = () => finish(false);
    img.src = entry.url;
  }
}

function request(url) {
  let entry = cache.get(url);
  if (entry && !(entry.state === 'error' && Date.now() - entry.at > 10000)) return entry;
  entry = { url, state: 'loading', img: null, at: 0 };
  entry.done = new Promise((resolve) => { entry.resolve = resolve; });
  cache.set(url, entry);
  queue.push(entry);
  if (cache.size > 700) {
    for (const [key, value] of cache) { if (value.state !== 'loading') cache.delete(key); if (cache.size <= 600) break; }
  }
  pump();
  return entry;
}

const fill = (layer, z, x, y) => layer.url.replace('{z}', z).replace('{x}', x).replace('{y}', y);

/** Tiles needed for a view. Zoom is chosen in layout units, so preview and export pick the same tiles. */
function cover(view, w, h, scale, layer) {
  const world = 512 * 2 ** view.zoom * scale;
  const z = Math.max(0, Math.min(layer.max, Math.round(view.zoom + 1 + layer.detail)));
  const n = 2 ** z;
  const rx = view.bearing ? Math.hypot(w, h) / 2 : w / 2;
  const ry = view.bearing ? rx : h / 2;
  const tiles = [];
  for (let ty = Math.max(0, Math.floor((view.y - ry / world) * n)); ty <= Math.min(n - 1, Math.floor((view.y + ry / world) * n)); ty++) {
    for (let tx = Math.floor((view.x - rx / world) * n); tx <= Math.floor((view.x + rx / world) * n); tx++) {
      tiles.push({ tx, ty, x: ((tx % n) + n) % n });
    }
  }
  return { z, n, world, tiles };
}

/** Waits until every tile for the view has loaded or failed. Resolves false if any is missing. */
export async function ensureTiles(view, w, h, scale, s, signal) {
  const layer = layerFor(s);
  if (!layer.url) return true;
  const { z, tiles } = cover(view, w, h, scale, layer);
  const all = Promise.all(tiles.map((t) => request(fill(layer, z, t.x, t.ty)).done));
  let timer, onAbort;
  const stop = new Promise((resolve, reject) => {
    timer = setTimeout(() => resolve(null), 20000);
    onAbort = () => reject(new DOMException('Export cancelled', 'AbortError'));
    signal?.addEventListener('abort', onAbort, { once: true });
  });
  try {
    const result = await Promise.race([all, stop]);
    return !!result && result.every(Boolean);
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', onAbort);
  }
}

function recolor(ctx, w, h, s) {
  const paint = (mode, color, alpha = 1) => {
    ctx.globalCompositeOperation = mode; ctx.globalAlpha = alpha; ctx.fillStyle = color; ctx.fillRect(0, 0, w, h);
  };
  ctx.save();
  if (s.mapSaturation < 1) paint('saturation', '#808080', 1 - s.mapSaturation);
  if (s.mapLook === 'theme' && s.layer !== 'plain') {
    const t = s.style;
    if (s.layer === 'satellite') {
      paint('saturation', '#808080', 0.6);
      paint('multiply', t.tint);
    } else if (t.dark) {
      paint('difference', '#ffffff');
      paint('saturation', '#808080');
      // Inverted street tiles are very dim, so add the picture to itself to double the contrast.
      ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 1; ctx.drawImage(ctx.canvas, 0, 0);
      paint('multiply', t.tint);
      paint('screen', t.land);
    } else {
      paint('saturation', '#808080', 0.75);
      paint('multiply', t.land);
    }
  }
  if (s.mapDim > 0) paint('source-over', '#000000', s.mapDim);
  ctx.restore();
}

export function drawMap(ctx, w, h, view, scale, s) {
  const layer = layerFor(s);
  ctx.save();
  ctx.fillStyle = s.style.land;
  ctx.fillRect(0, 0, w, h);
  if (!layer.url) { ctx.restore(); return; }
  // Neutral ground under the tiles, so themed recolouring starts from the same place everywhere.
  ctx.fillStyle = layer.light ? '#e8e6e0' : '#20252b';
  ctx.fillRect(0, 0, w, h);
  const { z, n, world, tiles } = cover(view, w, h, scale, layer);
  const size = world / n;
  ctx.translate(w / 2, h / 2);
  if (view.bearing) ctx.rotate((-view.bearing * Math.PI) / 180);
  for (const t of tiles) {
    const dx = (t.tx / n - view.x) * world, dy = (t.ty / n - view.y) * world;
    const entry = request(fill(layer, z, t.x, t.ty));
    if (entry.img) { ctx.drawImage(entry.img, dx, dy, size + 0.7, size + 0.7); continue; }
    // While a tile loads, stretch the matching part of a lower-zoom tile we already have.
    for (let up = 1; up <= Math.min(5, z); up++) {
      const k = 2 ** up;
      const parent = cache.get(fill(layer, z - up, Math.floor(t.x / k), Math.floor(t.ty / k)));
      if (!parent?.img) continue;
      const sw = parent.img.width / k, sh = parent.img.height / k;
      ctx.drawImage(parent.img, (t.x % k) * sw, (t.ty % k) * sh, sw, sh, dx, dy, size + 0.7, size + 0.7);
      break;
    }
  }
  ctx.restore();
  recolor(ctx, w, h, s);
}
