/** Server-generated 4-character captcha as an SVG data-URI (SH-01). */
import { SESSION } from '@contracts/constants';

/** No 0/O, 1/I/L: unambiguous on low-end phone screens. */
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

export function randomCaptchaText(): string {
  const values = crypto.getRandomValues(new Uint32Array(SESSION.CAPTCHA_LENGTH));
  return Array.from(values, (v) => ALPHABET[v % ALPHABET.length]).join('');
}

const rand = (min: number, max: number): number => min + Math.random() * (max - min);

/** Renders text with jitter, rotation and noise lines. Returns a `data:image/svg+xml` URI. */
export function captchaSvgDataUri(text: string): string {
  const glyphs = [...text]
    .map((ch, i) => {
      const x = 18 + i * 26;
      const y = rand(30, 38);
      const rot = rand(-18, 18).toFixed(1);
      return `<text x="${x}" y="${y.toFixed(1)}" transform="rotate(${rot} ${x} ${y.toFixed(1)})" font-family="monospace" font-size="26" font-weight="700" fill="#0A3F7F">${ch}</text>`;
    })
    .join('');
  const noise = Array.from({ length: 5 }, () => {
    const pts = [rand(0, 130), rand(0, 48), rand(0, 130), rand(0, 48)].map((n) => n.toFixed(1));
    return `<line x1="${pts[0]}" y1="${pts[1]}" x2="${pts[2]}" y2="${pts[3]}" stroke="#3FC1F2" stroke-width="1.4" opacity=".7"/>`;
  }).join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="130" height="48" viewBox="0 0 130 48"><rect width="130" height="48" rx="8" fill="#F3FAFE"/>${noise}${glyphs}</svg>`;
  return `data:image/svg+xml;base64,${btoa(svg)}`;
}
