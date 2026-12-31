// Each entry is one "mood": map colours, trail colours and optional extras.
export const THEMES = [
  {"id": "midnight", "name": "Midnight Neon", "mood": "Night", "dark": true, "land": "#0b0f1c", "water": "#16213d", "tint": "#9db2e8", "colors": ["#22e4ff", "#9a5cff"], "trailA": "#22e4ff", "trailB": "#9a5cff", "gradient": true, "glow": 0.75, "width": 3, "hudText": "#ffffff", "hudPanel": false, "extra": {}},
  {"id": "solar", "name": "Solar Flare", "mood": "Warm", "dark": true, "land": "#171310", "water": "#0e0d0d", "tint": "#d0bba8", "colors": ["#ff7a1a", "#ffd24a"], "trailA": "#ff7a1a", "trailB": "#ffd24a", "gradient": true, "glow": 0.7, "width": 3.2, "hudText": "#fff4e2", "hudPanel": false, "extra": {}},
  {"id": "paper", "name": "Minimal Paper", "mood": "Calm", "dark": false, "land": "#f3eee3", "water": "#cfdcdd", "tint": "#e8dcc4", "colors": ["#b5482a"], "trailA": "#b5482a", "trailB": "#b5482a", "gradient": false, "glow": 0.12, "width": 2.8, "hudText": "#1f2430", "hudPanel": true, "extra": {"font": "serif"}},
  {"id": "emerald", "name": "Emerald Night", "mood": "Nature", "dark": true, "land": "#0b1a15", "water": "#081110", "tint": "#8fd9c0", "colors": ["#5dffc0", "#b6ff7a"], "trailA": "#5dffc0", "trailB": "#b6ff7a", "gradient": true, "glow": 0.65, "width": 3, "hudText": "#eafff6", "hudPanel": false, "extra": {}},
  {"id": "synth", "name": "Synthwave", "mood": "Neon", "dark": true, "land": "#1a1040", "water": "#0c0824", "tint": "#b59cff", "colors": ["#ff2bd6", "#ff8ab8"], "trailA": "#ff2bd6", "trailB": "#ff8ab8", "gradient": true, "glow": 1, "width": 3.4, "hudText": "#ffe9fb", "hudPanel": false, "extra": {}},
  {"id": "arctic", "name": "Arctic Ice", "mood": "Calm", "dark": false, "land": "#dfe9f1", "water": "#0b2340", "tint": "#bcd4ee", "colors": ["#38bdf8", "#2563eb"], "trailA": "#38bdf8", "trailB": "#2563eb", "gradient": true, "glow": 0.6, "width": 3.2, "hudText": "#0b2340", "hudPanel": true, "extra": {}},
  {"id": "aurora", "name": "Aurora", "mood": "Night", "dark": true, "land": "#06131c", "water": "#0a2233", "tint": "#9bd8d0", "colors": ["#3dffb5", "#22d3ee", "#818cf8", "#e879f9"], "trailA": "#3dffb5", "trailB": "#e879f9", "gradient": true, "glow": 0.85, "width": 3.4, "hudText": "#f0fffb", "hudPanel": false, "extra": {}},
  {"id": "rainbow", "name": "Rainbow Road", "mood": "Neon", "dark": true, "land": "#101018", "water": "#171726", "tint": "#b8b8d8", "colors": ["#ff4d6d", "#ffb703", "#80ed57", "#2ec5ff", "#b15cff"], "trailA": "#ff4d6d", "trailB": "#b15cff", "gradient": true, "glow": 0.7, "width": 3.6, "hudText": "#ffffff", "hudPanel": false, "extra": {}},
  {"id": "sunset", "name": "Golden Hour", "mood": "Warm", "dark": true, "land": "#241326", "water": "#331a3a", "tint": "#e0b3a8", "colors": ["#ffd166", "#ff7b54", "#e8458b", "#7b4dff"], "trailA": "#ffd166", "trailB": "#7b4dff", "gradient": true, "glow": 0.6, "width": 3.2, "hudText": "#fff3ea", "hudPanel": false, "extra": {}},
  {"id": "lava", "name": "Lava Flow", "mood": "Warm", "dark": true, "land": "#140808", "water": "#230c0c", "tint": "#d6a196", "colors": ["#ffea00", "#ff6d00", "#e5093f"], "trailA": "#ffea00", "trailB": "#e5093f", "gradient": true, "glow": 0.95, "width": 3.6, "hudText": "#fff0ea", "hudPanel": false, "extra": {}},
  {"id": "ocean", "name": "Deep Ocean", "mood": "Nature", "dark": true, "land": "#03111f", "water": "#062a47", "tint": "#8fc4ea", "colors": ["#a7f3ff", "#22b8cf", "#2563eb"], "trailA": "#a7f3ff", "trailB": "#2563eb", "gradient": true, "glow": 0.7, "width": 3, "hudText": "#e8f7ff", "hudPanel": false, "extra": {}},
  {"id": "forest", "name": "Forest Trail", "mood": "Nature", "dark": false, "land": "#e7ecdd", "water": "#b9d3cf", "tint": "#d5e0bd", "colors": ["#2f6b3a", "#8a5a2b"], "trailA": "#2f6b3a", "trailB": "#8a5a2b", "gradient": true, "glow": 0.1, "width": 3, "hudText": "#1f3324", "hudPanel": true, "extra": {"lineStyle": "dashed"}},
  {"id": "candy", "name": "Cotton Candy", "mood": "Calm", "dark": false, "land": "#fdeef6", "water": "#cfe6fb", "tint": "#f6d5ea", "colors": ["#ff7ab6", "#a78bfa", "#60c8ff"], "trailA": "#ff7ab6", "trailB": "#60c8ff", "gradient": true, "glow": 0.45, "width": 3.6, "hudText": "#3b2354", "hudPanel": true, "extra": {"font": "rounded"}},
  {"id": "retro", "name": "Retro Atlas", "mood": "Retro", "dark": false, "land": "#efe2c2", "water": "#a9c3bd", "tint": "#e4cf9c", "colors": ["#8c2f1b", "#c2661d", "#3f5e4e"], "trailA": "#8c2f1b", "trailB": "#3f5e4e", "gradient": true, "glow": 0, "width": 2.8, "hudText": "#3a2a17", "hudPanel": true, "extra": {"font": "serif", "lineStyle": "dashed", "beacon": "ring"}},
  {"id": "arcade", "name": "Arcade 84", "mood": "Retro", "dark": true, "land": "#090014", "water": "#16002e", "tint": "#a48cff", "colors": ["#00fff0", "#f8ff3c", "#ff3cac"], "trailA": "#00fff0", "trailB": "#ff3cac", "gradient": true, "glow": 0.9, "width": 3.4, "hudText": "#f8ff3c", "hudPanel": false, "extra": {"font": "mono", "lineStyle": "dotted", "beacon": "ring"}},
  {"id": "noir", "name": "Film Noir", "mood": "Mono", "dark": true, "land": "#0c0c0c", "water": "#151515", "tint": "#bdbdbd", "colors": ["#ffffff"], "trailA": "#ffffff", "trailB": "#ffffff", "gradient": false, "glow": 0.5, "width": 2.4, "hudText": "#ffffff", "hudPanel": false, "extra": {"font": "serif"}},
  {"id": "ink", "name": "Ink Sketch", "mood": "Mono", "dark": false, "land": "#f7f7f4", "water": "#dcdcd8", "tint": "#e2e2de", "colors": ["#111111"], "trailA": "#111111", "trailB": "#111111", "gradient": false, "glow": 0, "width": 2.4, "hudText": "#111111", "hudPanel": true, "extra": {"font": "mono", "beacon": "dot"}},
  {"id": "blueprint", "name": "Blueprint", "mood": "Mono", "dark": true, "land": "#0a2a66", "water": "#0d3580", "tint": "#7fa8ff", "colors": ["#ffffff", "#9fe8ff"], "trailA": "#ffffff", "trailB": "#9fe8ff", "gradient": true, "glow": 0.3, "width": 2.4, "hudText": "#eaf3ff", "hudPanel": false, "extra": {"font": "mono", "lineStyle": "dashed", "beacon": "arrow"}},
  {"id": "earth", "name": "From Orbit", "mood": "Nature", "dark": true, "land": "#0b1018", "water": "#0a1626", "tint": "#cfd8e6", "colors": ["#fff36d", "#ff9f1c"], "trailA": "#fff36d", "trailB": "#ff9f1c", "gradient": true, "glow": 0.8, "width": 3.2, "hudText": "#ffffff", "hudPanel": false, "extra": {"layer": "satellite", "mapLook": "original"}},
  {"id": "explorer", "name": "Explorer", "mood": "Retro", "dark": false, "land": "#ece6d4", "water": "#bcd6dc", "tint": "#e6dbb8", "colors": ["#d6204f", "#5b2be0"], "trailA": "#d6204f", "trailB": "#5b2be0", "gradient": true, "glow": 0.2, "width": 3.4, "hudText": "#1d2230", "hudPanel": true, "extra": {"layer": "terrain", "mapLook": "original", "beacon": "arrow"}},
];
export const MOODS = ['All', ...new Set(THEMES.map((t) => t.mood))];

export const isHex = (c) => typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c);
/** Keeps the first and last colour fields in step with the colour list. */
export const withColors = (style, colors) => ({ ...style, colors, trailA: colors[0], trailB: colors[colors.length - 1] });

/** The settings a preset applies. Anything it does not mention goes back to the default. */
export function presetPatch(t) {
  const { extra = {}, mood, name, ...style } = t;
  const patch = { themeId: t.id, style: { ...style, colors: [...t.colors] }, textColor: '', mapLook: 'theme', lineStyle: 'solid', beacon: 'glow', font: 'inter', flow: false, ...extra };
  if (!extra.layer) patch.layer = 'street';
  return patch;
}

/** Small SVG picture of a look. Colours are checked, so the markup is safe to insert. */
let uid = 0;
export function themePreview(look) {
  const s = look.style || look;
  const c = (v, fallback) => (isHex(v) ? v : fallback);
  const colors = (s.colors || [s.trailA, s.trailB]).filter(isHex);
  if (!colors.length) colors.push('#22e4ff');
  const id = `g${++uid}`;
  const stops = (s.gradient === false ? [colors[0], colors[0]] : colors.length > 1 ? colors : [colors[0], colors[0]])
    .map((v, i, a) => `<stop offset="${i / (a.length - 1)}" stop-color="${v}"/>`).join('');
  const lineStyle = look.lineStyle || look.extra?.lineStyle;
  const dash = lineStyle === 'dashed' ? 'stroke-dasharray="7 5"' : lineStyle === 'dotted' ? 'stroke-dasharray="0.1 6"' : '';
  const route = 'M12 58C30 56 27 34 46 33S66 47 78 36 86 16 106 14';
  const glow = Math.min(1.5, Number(s.glow) || 0);
  return `<svg viewBox="0 0 120 72" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs><linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="12" y1="58" x2="106" y2="14">${stops}</linearGradient></defs>
    <rect width="120" height="72" fill="${c(s.land, '#0b0f1c')}"/>
    <path d="M78 72c2-18 16-20 20-30s12-9 22-12v42z" fill="${c(s.water, '#16213d')}"/>
    <path d="M0 22l48 9 30-31M20 72l18-40M0 48l120-4" stroke="${s.dark ? '#ffffff' : '#000000'}" stroke-opacity=".09" stroke-width="1.5" fill="none"/>
    <path d="${route}" fill="none" stroke="url(#${id})" stroke-width="10" stroke-linecap="round" opacity="${0.22 * glow}"/>
    <path d="${route}" fill="none" stroke="url(#${id})" stroke-width="3" stroke-linecap="round" ${dash}/>
    <circle cx="106" cy="14" r="7" fill="${colors[colors.length - 1]}" opacity=".3"/>
    <circle cx="106" cy="14" r="3" fill="${s.dark ? '#ffffff' : colors[colors.length - 1]}"/>
  </svg>`;
}
