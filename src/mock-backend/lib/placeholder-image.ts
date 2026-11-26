/** Synthetic placeholder images for seed data (no real photos or artwork, 00 §1.5). */

const PALETTE = ['#0B4F9E', '#3FC1F2', '#16A34A', '#F59E0B', '#0284C7', '#0A3F7F'];

/** A labelled SVG "photo" used for seeded activity / attendance photos. */
export function placeholderPhotoSvg(label: string, seed: number): string {
  const bg = PALETTE[seed % PALETTE.length] ?? '#0B4F9E';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="420" viewBox="0 0 640 420"><rect width="640" height="420" fill="${bg}"/><circle cx="520" cy="90" r="46" fill="#ffffff" opacity=".25"/><path d="M0 330 L170 200 L300 300 L420 220 L640 360 L640 420 L0 420 Z" fill="#ffffff" opacity=".22"/><text x="32" y="390" font-family="Inter, Arial, sans-serif" font-size="26" fill="#ffffff">${label}</text></svg>`;
}

/** A handwritten-looking signature placeholder for doctors and counsellors. */
export function placeholderSignatureSvg(name: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="90" viewBox="0 0 320 90"><path d="M10 60 C 60 10, 90 90, 140 40 S 220 70, 300 30" stroke="#0F1B2D" stroke-width="3" fill="none" stroke-linecap="round"/><text x="12" y="84" font-family="Georgia, serif" font-style="italic" font-size="14" fill="#4B5A70">${name}</text></svg>`;
}

/** Brand logo placeholder (text in a rounded badge) — partners/sponsors are re-brandable via config. */
export function placeholderLogoSvg(text: string, color: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="64" viewBox="0 0 240 64"><rect x="1" y="1" width="238" height="62" rx="14" fill="#ffffff" stroke="${color}" stroke-width="2"/><circle cx="34" cy="32" r="16" fill="${color}"/><text x="60" y="40" font-family="Inter, Arial, sans-serif" font-size="20" font-weight="700" fill="${color}">${text}</text></svg>`;
}

export function svgDataUri(svg: string): string {
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}
