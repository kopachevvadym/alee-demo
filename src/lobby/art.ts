/**
 * Inline SVG artwork for the lobby, coloured from CSS variables so it follows the brand.
 * Everything here is original and drawn from simple shapes.
 */
export function robotSvg(size = 160): string {
  return `
<svg viewBox="0 0 200 200" width="${size}" height="${size}" aria-hidden="true">
  <ellipse cx="100" cy="182" rx="70" ry="10" fill="rgb(0 0 0 / .3)"/>
  <rect x="98" y="18" width="4" height="50" rx="2" fill="#c9d6d4"/>
  <path d="M102 18 L134 27 L102 37 Z" fill="var(--c-accent)"/>
  <rect x="28" y="60" width="144" height="34" rx="14" fill="color-mix(in srgb, var(--c-primary) 60%, black)"/>
  <rect x="34" y="80" width="132" height="92" rx="20" fill="var(--c-primary)"/>
  <rect x="34" y="138" width="132" height="10" fill="var(--c-accent)"/>
  <rect x="52" y="94" width="84" height="40" rx="10" fill="#0b1416"/>
  <rect x="66" y="104" width="12" height="20" rx="6" fill="#bff3ee"/>
  <rect x="104" y="104" width="12" height="20" rx="6" fill="#bff3ee"/>
  <rect x="142" y="100" width="16" height="14" rx="3" fill="var(--c-accent)"/>
  <circle cx="58" cy="172" r="15" fill="#1a1f24"/><circle cx="58" cy="172" r="6" fill="#59636b"/>
  <circle cx="100" cy="172" r="15" fill="#1a1f24"/><circle cx="100" cy="172" r="6" fill="#59636b"/>
  <circle cx="142" cy="172" r="15" fill="#1a1f24"/><circle cx="142" cy="172" r="6" fill="#59636b"/>
</svg>`;
}

/** Simple abstract motif per placeholder game, so cards don't look empty. */
export function motifSvg(kind: string): string {
  const shapes: Record<string, string> = {
    gem: `<path d="M50 14 L82 40 L50 88 L18 40 Z" fill="rgb(255 255 255 / .85)"/><path d="M18 40 H82 L50 88 Z" fill="rgb(255 255 255 / .55)"/>`,
    dice: `<rect x="20" y="20" width="60" height="60" rx="14" fill="rgb(255 255 255 / .9)"/><g fill="#1b2a30"><circle cx="36" cy="36" r="6"/><circle cx="64" cy="64" r="6"/><circle cx="50" cy="50" r="6"/><circle cx="64" cy="36" r="6"/><circle cx="36" cy="64" r="6"/></g>`,
    cards: `<rect x="22" y="20" width="40" height="58" rx="7" fill="rgb(255 255 255 / .6)" transform="rotate(-12 42 50)"/><rect x="38" y="22" width="40" height="58" rx="7" fill="rgb(255 255 255 / .95)" transform="rotate(8 58 50)"/>`,
    rocket: `<path d="M50 10 C68 26 70 54 62 72 H38 C30 54 32 26 50 10 Z" fill="rgb(255 255 255 / .9)"/><circle cx="50" cy="40" r="8" fill="#1b2a30"/><path d="M40 72 L50 92 L60 72 Z" fill="var(--c-accent)"/>`,
    fruit: `<circle cx="38" cy="58" r="20" fill="rgb(255 255 255 / .9)"/><circle cx="64" cy="54" r="18" fill="rgb(255 255 255 / .65)"/><path d="M48 36 C50 22 60 18 66 18" stroke="rgb(255 255 255 / .9)" stroke-width="5" fill="none" stroke-linecap="round"/>`,
    wheel: `<circle cx="50" cy="50" r="34" fill="none" stroke="rgb(255 255 255 / .9)" stroke-width="10"/><g stroke="rgb(255 255 255 / .6)" stroke-width="4"><line x1="50" y1="16" x2="50" y2="84"/><line x1="16" y1="50" x2="84" y2="50"/><line x1="26" y1="26" x2="74" y2="74"/><line x1="74" y1="26" x2="26" y2="74"/></g><circle cx="50" cy="50" r="8" fill="rgb(255 255 255 / .95)"/>`,
    mines: `<g fill="rgb(255 255 255 / .9)"><rect x="18" y="18" width="28" height="28" rx="6"/><rect x="54" y="18" width="28" height="28" rx="6"/><rect x="18" y="54" width="28" height="28" rx="6"/></g><circle cx="68" cy="68" r="12" fill="#1b2a30"/>`,
    plinko: `<g fill="rgb(255 255 255 / .9)"><circle cx="50" cy="22" r="5"/><circle cx="38" cy="40" r="5"/><circle cx="62" cy="40" r="5"/><circle cx="26" cy="58" r="5"/><circle cx="50" cy="58" r="5"/><circle cx="74" cy="58" r="5"/></g><circle cx="44" cy="78" r="8" fill="var(--c-accent)"/>`,
    star: `<path d="M50 12 L60 38 L88 40 L66 58 L74 86 L50 70 L26 86 L34 58 L12 40 L40 38 Z" fill="rgb(255 255 255 / .9)"/>`,
  };
  return `<svg viewBox="0 0 100 100" aria-hidden="true">${shapes[kind] ?? shapes.star}</svg>`;
}
