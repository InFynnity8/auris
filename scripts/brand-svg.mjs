// Source of truth for the Auris brand artwork (piano theme). Generates SVGs in assets/brand.
// Keep src/components/brand/logo.tsx in sync with these shapes.
import { writeFileSync } from 'node:fs';

export const EAR_OUTER = 'M 67 38 C 66 25 56 18 46 19 C 33 20 25 30 25 42 C 25 52 31 57 35 62 C 39 67 38 75 45 80 C 51 84 59 81 61 75';
export const EAR_INNER = 'M 56 42 C 56 34 50 30 45 31 C 39 32 36 37 36 42 C 36 48 41 50 44 53';
const IVORY = '#F6F1E7', EBONY = '#0A0A0A', ORANGE = '#FF8A1F';

// The ear, scaled into the upper part of the tile, with two orange "sound" dots.
const ear = (ink = IVORY, dot = ORANGE) =>
  `<g transform="translate(8 -7.2) scale(0.8)"><path d="${EAR_OUTER}" stroke="${ink}" stroke-width="8.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path d="${EAR_INNER}" stroke="${ink}" stroke-width="8.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/><circle cx="73" cy="55" r="5.5" fill="${dot}"/><circle cx="82" cy="44" r="4" fill="${dot}" opacity="0.75"/></g>`;

// One octave of keys along the bottom edge; the E key is "lit" orange.
export function keys(y = 72, h = 28) {
  const w = 100 / 7;
  let s = '';
  for (let i = 0; i < 7; i++) s += `<rect x="${(i * w + 0.6).toFixed(2)}" y="${y}" width="${(w - 1.2).toFixed(2)}" height="${h}" fill="${i === 2 ? ORANGE : IVORY}"/>`;
  for (const i of [1, 2, 4, 5, 6]) s += `<rect x="${(i * w - 4.2).toFixed(2)}" y="${y}" width="8.4" height="${(h * 0.58).toFixed(2)}" rx="1.2" fill="${EBONY}"/>`;
  return s;
}
// A compact keyboard (one octave) placed anywhere; used by the Android adaptive icon.
function miniKeys(x, y, w, h, lit = ORANGE, ink = IVORY, gap = EBONY) {
  const kw = w / 7;
  let s = `<clipPath id="mk"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${(h * 0.18).toFixed(2)}"/></clipPath><g clip-path="url(#mk)">`;
  for (let i = 0; i < 7; i++) s += `<rect x="${(x + i * kw + 0.5).toFixed(2)}" y="${y}" width="${(kw - 1).toFixed(2)}" height="${h}" fill="${i === 2 ? lit : ink}"/>`;
  if (gap) for (const i of [1, 2, 4, 5, 6]) s += `<rect x="${(x + i * kw - kw * 0.3).toFixed(2)}" y="${y}" width="${(kw * 0.6).toFixed(2)}" height="${(h * 0.6).toFixed(2)}" rx="0.8" fill="${gap}"/>`;
  return s + '</g>';
}
// Adaptive-icon artwork, kept inside the central safe circle (radius ~30 of 100) so no mask crops it.
// Scaled to 0.78 about the centre so launchers show a margin like neighbouring icons.
const adaptiveArt = (ink = IVORY, dot = ORANGE, gap = EBONY) =>
  `<g transform="translate(50 50) scale(0.78) translate(-50 -48.5)"><g transform="translate(16.4 17.5) scale(0.64)">${ear(ink, dot)}</g>${miniKeys(31, 62, 38, 13, dot, ink, gap)}</g>`;
const tileBg = `<linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#232323"/><stop offset="1" stop-color="#0A0A0A"/></linearGradient>`;
const tile = (rx) => `<defs>${tileBg}<clipPath id="c"><rect width="100" height="100" rx="${rx}"/></clipPath></defs><g clip-path="url(#c)"><rect width="100" height="100" fill="url(#bg)"/>${keys()}</g>${ear()}`;

export const svgs = {
  'logo.svg': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">${tile(24)}</svg>`,
  'icon-square.svg': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">${tile(0)}</svg>`,
  'adaptive-background.svg': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs>${tileBg}</defs><rect width="100" height="100" fill="url(#bg)"/></svg>`,
  // Android adaptive foreground: ear above a mini keyboard, centred in the safe zone
  'adaptive-foreground.svg': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">${adaptiveArt()}</svg>`,
  'adaptive-monochrome.svg': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">${adaptiveArt('#000', '#000', null)}</svg>`,
  // Android status-bar notification icon: white glyph on transparency, no safe-zone padding
  'notification.svg': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><g transform="translate(-28.3 0.4) scale(1.55)">${ear('#fff', '#fff')}</g></svg>`,
  'wordmark.svg': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 440 100"><g>${tile(24)}</g><text x="124" y="70" font-family="Space Grotesk, Inter, Segoe UI, sans-serif" font-weight="700" font-size="60" letter-spacing="-2" fill="${IVORY}">auris</text></svg>`,
  'wordmark-dark-text.svg': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 440 100"><g>${tile(24)}</g><text x="124" y="70" font-family="Space Grotesk, Inter, Segoe UI, sans-serif" font-weight="700" font-size="60" letter-spacing="-2" fill="${EBONY}">auris</text></svg>`,
};
for (const [name, svg] of Object.entries(svgs)) writeFileSync(new URL(`../assets/brand/${name}`, import.meta.url), svg);
console.log('wrote', Object.keys(svgs).length, 'svgs');
