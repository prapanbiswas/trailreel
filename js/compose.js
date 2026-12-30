import { headAt } from './journey.js';
import { drawTrail, drawVignette } from './trailRenderer.js';
import { drawHud, captionAt } from './hudRenderer.js';
import { effective } from './tiles.js';

/** Draws vignette, trail and overlays for one instant. The map is drawn first by the caller. */
export function composeOverlay(stage, journey, settings, f) {
  const s = effective(settings);
  const head = headAt(journey, f.p);
  drawVignette(stage, s);
  drawTrail(stage, journey, s, head, f.view, f.time, f.outro);
  let caption = null;
  const c = f.outro === 0 ? captionAt(journey, f.p) : null;
  if (c) {
    const v = journey.track.visits[c.index];
    caption = { name: v.name || '', t: v.start, alpha: c.alpha };
  }
  drawHud(stage, journey, s, head, caption);
}
