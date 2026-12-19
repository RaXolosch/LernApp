// Abzeichen-Grafik (SVG als Text), übernommen aus der Vorlage docs/design/abzeichen/vitrine.html (Funktion art(),
// Rahmen-Deko Variante H „Energiering“). Material = Stufe, Kern = eigene Farbe, Symbol weiß und plastisch.
import type { Stufe } from './abzeichen';

export type BildDaten = { stufe: Stufe; icon: string; farbe: string; stufeNr?: number };

const CX = 80;
const CY = 60;

type Symbol = { d: string; x?: string; rule?: 'evenodd' };

const sonne = (() => {
  let d = 'M12 7.6a4.4 4.4 0 1 0 .001 0z';
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const b = 0.28;
    const p = (r: number, o: number) => `${(12 + Math.cos(a + o) * r).toFixed(2)} ${(12 + Math.sin(a + o) * r).toFixed(2)}`;
    d += `M${p(6.2, -b)}L${p(11, 0)}L${p(6.2, b)}z`;
  }
  return d;
})();

const KREIS = 'M12 1.8a10.2 10.2 0 1 0 .001 0z';
const DUNKEL = '#14171E';

export const SYMBOLE: Record<string, Symbol> = {
  star: { d: 'M12 1.8l3.1 6.6 7.2.9-5.3 5 1.4 7.1L12 17.9l-6.4 3.5 1.4-7.1-5.3-5 7.2-.9z', x: '<path d="M12 5.5l1.6 3.6-1.6 1.2-1.6-1.2z" fill="#fff" opacity=".7"/>' },
  flame: {
    d: 'M12 1.5c1.6 3.8 6.6 6.4 6.6 12.4A6.6 6.6 0 0 1 5.4 13.9c0-3.3 1.8-5.3 3.3-6.6.2 2.7 1.3 4.4 3 4.7C12.6 8.5 10.7 5.8 12 1.5z',
    x: '<path d="M12 12.6c1.1 1.5 2.9 2.6 2.9 4.9a2.9 2.9 0 0 1-5.8 0c0-1.6 1-2.6 1.8-3.3.3.9.6 1.3 1.1 1.4-.2-1.1-.1-2 0-3z" fill="#fff" opacity=".85"/>',
  },
  comma: { d: 'M8.6 8.2a3.6 3.6 0 1 1 6.6 2.1c-.6 4-2.8 7-6.4 8.8l-1-1.6c2.1-1.3 3.4-3.1 3.9-5.3A3.6 3.6 0 0 1 8.6 8.2z', x: '<circle cx="11" cy="7" r="1.1" fill="#fff" opacity=".7"/>' },
  sun: { d: sonne, x: '<circle cx="10.7" cy="10.7" r="1.4" fill="#fff" opacity=".7"/>' },
  target: {
    d: 'M12 2a10 10 0 1 0 .001 0zM12 5.4a6.6 6.6 0 1 1-.001 0zM12 8.2a3.8 3.8 0 1 0 .001 0zM12 10.6a1.4 1.4 0 1 1-.001 0z',
    rule: 'evenodd',
    x: '<path d="M12 12L21 3M17.5 2.5L21.5 2.5 21.5 6.5" stroke="#fff" stroke-width="1.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
  },
  crown: {
    d: 'M2.5 7.5l5 4.3L12 4l4.5 7.8 5-4.3-2.2 10.8H4.7zM4.7 19.5h14.6V22H4.7z',
    x: '<circle cx="12" cy="14.6" r="1.6" fill="#fff"/><circle cx="7.6" cy="15.4" r="1.1" fill="#fff" opacity=".8"/><circle cx="16.4" cy="15.4" r="1.1" fill="#fff" opacity=".8"/><circle cx="12" cy="4" r="1.3" fill="#fff"/><circle cx="2.5" cy="7.5" r="1.1" fill="#fff"/><circle cx="21.5" cy="7.5" r="1.1" fill="#fff"/>',
  },
  layers: { d: 'M12 2l10 5.5-10 5.5L2 7.5zM4.6 12.1L12 16.2l7.4-4.1 2.6 1.4-10 5.5-10-5.5z', x: '<path d="M12 4.3l5.8 3.2-1.6.9L12 6.1z" fill="#fff" opacity=".6"/>' },
  bolt: { d: 'M13.8 1.2L3.6 13.6h6.8L8.8 22.8 20.4 9.8h-6.8z', x: '<path d="M12.6 3.8L7 11h2.2z" fill="#fff" opacity=".75"/>' },
  clock: { d: KREIS, x: `<circle cx="12" cy="12" r="7.6" fill="${DUNKEL}" opacity=".55"/><path d="M12 6.4v5.8l3.8 2.4" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round"/><circle cx="12" cy="12" r="1.3" fill="#fff"/>` },
  book: {
    d: 'M1.5 4.6c3.2-1.6 6.8-1.5 9.8.6v16c-3.1-2.1-6.7-2.2-9.8-.6zM22.5 4.6c-3.2-1.6-6.8-1.5-9.8.6v16c3.1-2.1 6.7-2.2 9.8-.6z',
    x: `<path d="M4 8.5c1.8-.6 3.6-.5 5.3.3M4 11.5c1.8-.6 3.6-.5 5.3.3M14.7 8.8c1.7-.8 3.5-.9 5.3-.3M14.7 11.8c1.7-.8 3.5-.9 5.3-.3" stroke="${DUNKEL}" stroke-width="1" opacity=".5" fill="none" stroke-linecap="round"/>`,
  },
  check: { d: 'M2.6 12.6l3.2-3.2 4.3 4.3 8.2-8.8 3.2 3.2L10.1 20z', x: '<path d="M5.8 10.6l1.2-1.2 3.1 3.1-1 1.1z" fill="#fff" opacity=".7"/>' },
  // ab hier für die App ergänzt, im selben Stil
  clipboard: { d: 'M8 2.5h8v2.2h3V22H5V4.7h3zM9.5 4v2h5V4zM8 10h8v1.8H8zM8 13.6h8v1.8H8zM8 17.2h5v1.8H8z', rule: 'evenodd' },
  lupe: { d: 'M10 2.5a7.5 7.5 0 1 0 .001 0zM10 5.3a4.7 4.7 0 1 1-.001 0zM15.6 17.4l1.8-1.8 5.2 5.2-1.8 1.8z', rule: 'evenodd', x: '<path d="M7.6 7.4a3.2 3.2 0 0 1 2.4-1" stroke="#fff" stroke-width="1.3" fill="none" stroke-linecap="round" opacity=".7"/>' },
  shield: { d: 'M12 1.8l8.5 3.2v6.4c0 5.4-3.6 9.3-8.5 11-4.9-1.7-8.5-5.6-8.5-11V5z', x: '<path d="M12 4.2v16.3c3.6-1.5 6.2-4.6 6.2-9.1V6.6z" fill="#000" opacity=".12"/>' },
  shieldCheck: { d: 'M12 1.8l8.5 3.2v6.4c0 5.4-3.6 9.3-8.5 11-4.9-1.7-8.5-5.6-8.5-11V5z', x: `<path d="M8 12l3 3 5.2-6" stroke="${DUNKEL}" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round" opacity=".6"/>` },
  undo: { d: 'M9 3.5L2.5 9 9 14.5V11c4.6 0 8 1.4 10.5 6.5C19 11 15.5 7 9 7z' },
  mountain: { d: 'M1.5 20.5L9 7l3.6 6.2L15.5 9l7 11.5z', x: '<path d="M9 7l2.1 3.7-1.2-.6-.9 1-1-1.1-1 .7z" fill="#fff"/>' },
  notebook: { d: 'M5 2h13a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H5zM8 6.5v2h8v-2zM8 11v2h6v-2z', rule: 'evenodd' },
  trophy: {
    d: 'M6 2.5h12v2h3.5v2.5c0 3-2.2 5.2-5 5.6-.8 1.6-2 2.6-3.3 3V18h3.3v3.5H7.5V18h3.3v-2.4c-1.3-.4-2.5-1.4-3.3-3-2.8-.4-5-2.6-5-5.6V4.5H6zM3.8 6.5v.5c0 1.6 1 2.9 2.5 3.4A12 12 0 0 1 6 6.5zM20.2 6.5H18c0 1.4-.1 2.7-.3 3.9 1.5-.5 2.5-1.8 2.5-3.4z',
    rule: 'evenodd',
    x: '<path d="M9 4.5v4.5c0 1.4.6 2.5 1.5 3.2" stroke="#fff" stroke-width="1.3" fill="none" stroke-linecap="round" opacity=".6"/>',
  },
  arrowUp: { d: 'M12 2l8 9h-5v11H9V11H4z', x: '<path d="M12 4.8l-4 4.6h2.2z" fill="#fff" opacity=".6"/>' },
  medal: {
    d: 'M6.5 1.5H11l2.5 6.5H9zM13 1.5h4.5L15 8h-4.5zM12 8a7 7 0 1 0 .001 0z',
    x: '<path d="M12 11l1.2 2.4 2.6.4-1.9 1.8.5 2.6L12 17l-2.4 1.2.5-2.6-1.9-1.8 2.6-.4z" fill="#fff"/>',
  },
  rocket: { d: 'M12 1.5c3.6 2.2 5.5 6 5.5 10.5L19.8 15v4.5l-3.6-2.3h-1.4L12 21.5l-2.8-4.3H7.8l-3.6 2.3V15l2.3-3C6.5 7.5 8.4 3.7 12 1.5z', x: `<circle cx="12" cy="9" r="2.2" fill="${DUNKEL}" opacity=".55"/>` },
  hourglass: {
    d: 'M5 2h14v2.5c0 3-2.3 5.5-4.8 7.5 2.5 2 4.8 4.5 4.8 7.5V22H5v-2.5c0-3 2.3-5.5 4.8-7.5C7.3 10 5 7.5 5 4.5z',
    x: `<path d="M8.5 19.5h7c-.6-1.8-2-3-3.5-4-1.5 1-2.9 2.2-3.5 4z" fill="${DUNKEL}" opacity=".45"/>`,
  },
  calendar: {
    d: 'M3 5h18v17H3zM7 1.5h2.5v5H7zM14.5 1.5H17v5h-2.5z',
    x: `<rect x="3" y="5" width="18" height="4" fill="${DUNKEL}" opacity=".35"/><path d="M7 12h2v2H7zM11 12h2v2h-2zM15 12h2v2h-2zM7 16h2v2H7zM11 16h2v2h-2z" fill="${DUNKEL}" opacity=".5"/>`,
  },
  bulb: { d: 'M12 1.5a7.5 7.5 0 0 1 4.5 13.5V18h-9v-3A7.5 7.5 0 0 1 12 1.5zM8.5 19.5h7V21a1.5 1.5 0 0 1-1.5 1.5h-4A1.5 1.5 0 0 1 8.5 21z', x: '<path d="M9.2 7.2a3.6 3.6 0 0 1 2.8-2" stroke="#fff" stroke-width="1.4" fill="none" stroke-linecap="round" opacity=".7"/>' },
  diamond: { d: 'M6 3h12l4.5 6L12 22 1.5 9z', x: `<path d="M1.5 9h21M8.5 3L7 9l5 13M15.5 3L17 9l-5 13" stroke="${DUNKEL}" stroke-width=".9" opacity=".4" fill="none"/>` },
  moon: { d: 'M15.5 2.2A10 10 0 1 0 21.8 15 8 8 0 0 1 15.5 2.2z', x: '<circle cx="8.5" cy="9" r="1.1" fill="#fff" opacity=".7"/><circle cx="11" cy="15.5" r=".8" fill="#fff" opacity=".6"/>' },
  palm: {
    d: 'M11 10.5h2.2l1.3 11.5h-4.8zM12 9C9 5 5 4.5 1.8 6.5 5 6.4 7.8 7.6 10 10zM12 9c3-4 7-4.5 10.2-2.5-3.2-.1-6 1.1-8.2 3.5zM12 9.5C11.5 5 9 2.3 5.5 1.8c2.6 1.6 4.4 4.3 5 8zM12 9.5c.5-4.5 3-7.2 6.5-7.7-2.6 1.6-4.4 4.3-5 8z',
  },
  cake: {
    d: 'M3.5 13h17v9h-17zM5.5 9h13v4h-13zM11 4h2v5h-2zM12 .8c1 1.2 1.5 2 1.5 2.7a1.5 1.5 0 0 1-3 0c0-.7.5-1.5 1.5-2.7z',
    x: '<path d="M3.5 15.5c1.4 1.4 2.8 1.4 4.2 0s2.8-1.4 4.3 0 2.8 1.4 4.3 0 2.8-1.4 4.2 0" stroke="#fff" stroke-width="1.4" fill="none"/>',
  },
  dice: {
    d: 'M4 2h16a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z',
    x: `<circle cx="7.5" cy="7.5" r="1.8" fill="${DUNKEL}" opacity=".6"/><circle cx="12" cy="12" r="1.8" fill="${DUNKEL}" opacity=".6"/><circle cx="16.5" cy="16.5" r="1.8" fill="${DUNKEL}" opacity=".6"/>`,
  },
  bag: {
    d: 'M6 6a6 4 0 0 1 12 0h1.5A2.5 2.5 0 0 1 22 8.5V21a1.5 1.5 0 0 1-1.5 1.5h-17A1.5 1.5 0 0 1 2 21V8.5A2.5 2.5 0 0 1 4.5 6zM8.5 6h7a3.5 2.2 0 0 0-7 0z',
    rule: 'evenodd',
    x: `<path d="M2 12h20" stroke="${DUNKEL}" stroke-width="1.2" opacity=".45"/><rect x="10" y="11" width="4" height="3" rx=".8" fill="#fff"/>`,
  },
  compass: { d: KREIS, x: `<path d="M15.5 8.5l-2 5-5 2 2-5z" fill="${DUNKEL}" opacity=".55"/><circle cx="12" cy="12" r="1.2" fill="#fff"/>` },
  pen: { d: 'M19.5 2.2c1.4 1.4 1.4 3 0 4.4L9 17.1 4.8 18l.9-4.2L16.2 3.3c1-1 2.3-1.1 3.3-1.1zM3 20.5h9V22H3z', x: '<path d="M15.2 5.6l3 3" stroke="#000" stroke-width="1" opacity=".25"/>' },
  bubble: {
    d: 'M4 3h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-8l-5.5 4.5V17H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z',
    x: `<circle cx="8" cy="10" r="1.4" fill="${DUNKEL}" opacity=".5"/><circle cx="12" cy="10" r="1.4" fill="${DUNKEL}" opacity=".5"/><circle cx="16" cy="10" r="1.4" fill="${DUNKEL}" opacity=".5"/>`,
  },
  leaf: {
    d: 'M20.5 2.5C10 2.5 3.5 7.5 3.5 15.5c0 1.6.4 3 1 4.2L2.5 21.8l1.3 1L6 20.7c1.2.6 2.6.8 4 .8 8 0 10.5-8 10.5-19z',
    x: `<path d="M5.5 19.5C9 14 13 10 17.5 6" stroke="${DUNKEL}" stroke-width="1.1" opacity=".4" fill="none"/>`,
  },
  note: { d: 'M9 4.5l11-2.5v13.5a3.2 3.2 0 1 1-2.2-3V6.8L11.2 8.3v9.4A3.2 3.2 0 1 1 9 14.7z' },
  frage: { d: 'M12 2.5c3.6 0 6.3 2.3 6.3 5.6 0 2.6-1.6 3.9-3.3 5-1.3.8-1.8 1.4-1.8 2.7v.7H9.6v-.9c0-2.3 1-3.5 2.6-4.5 1.4-.9 2.3-1.5 2.3-2.8 0-1.4-1.1-2.4-2.6-2.4-1.6 0-2.7 1-2.9 2.6H5.6C5.8 4.8 8.4 2.5 12 2.5zM9.4 18.6h3.9v3.6H9.4z' },
  globe: { d: KREIS, x: `<path d="M2 12h20M12 2c3 3 3 17 0 20M12 2c-3 3-3 17 0 20M4 7h16M4 17h16" stroke="${DUNKEL}" stroke-width="1" opacity=".4" fill="none"/>` },
};

const hex = (r: number, cy = CY, cx = CX) =>
  [0, 1, 2, 3, 4, 5]
    .map((i) => {
      const a = -Math.PI / 2 + (i * Math.PI) / 3;
      return `${(cx + Math.cos(a) * r).toFixed(1)},${(cy + Math.sin(a) * r).toFixed(1)}`;
    })
    .join(' ');

/** Farbe zu Weiß (w) oder Schwarz (b) mischen. */
export function mische(c: string, w: 'w' | 'b', k: number): string {
  const h = (x: number) => parseInt(c.slice(x, x + 2), 16);
  const t = w === 'w' ? 255 : 0;
  return '#' + [1, 3, 5].map((i) => Math.round(h(i) + (t - h(i)) * k).toString(16).padStart(2, '0')).join('');
}

const STERNE: Record<Stufe, number> = { bronze: 0, silber: 2, gold: 3, legendaer: 5 };
const ROEMISCH = ['', 'I', 'II', 'III', 'IV', 'V'];

function sternPunkte(x: number, y: number, r: number) {
  const p: string[] = [];
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 ? r * 0.45 : r;
    p.push(`${(x + Math.cos(a) * rr).toFixed(1)},${(y + Math.sin(a) * rr).toFixed(1)}`);
  }
  return p.join(' ');
}

function glanz(x: number, y: number, r: number) {
  return `<polygon points="${x},${y - r} ${x + r * 0.18},${y - r * 0.18} ${x + r},${y} ${x + r * 0.18},${y + r * 0.18} ${x},${y + r} ${x - r * 0.18},${y + r * 0.18} ${x - r},${y} ${x - r * 0.18},${y - r * 0.18}" fill="#fff"/><circle cx="${x}" cy="${y}" r="${r * 0.35}" fill="#fff" opacity=".9"/>`;
}

const pol = (r: number, deg: number) => {
  const a = (deg * Math.PI) / 180;
  return [CX + Math.cos(a) * r, CY + Math.sin(a) * r];
};

/** Rahmen-Deko „Energiering“: Silber 1 Ring (steht), Gold 2 (drehen gegenläufig), Legendär 3 + kreisende Lichtpunkte. */
function energiering(t: Stufe, farbe: string, bewegt: boolean): string {
  if (t === 'bronze') return '';
  const L = t === 'legendaer';
  const G = t === 'gold';
  const c = L ? '#3BC8FF' : G ? '#FFC233' : mische(farbe, 'w', 0.3);
  const c2 = L ? '#FF5FB0' : c;
  const ring = (r: number, dash: string, w: number, dauer: number, rueck: boolean, cc: string) =>
    `<g><circle cx="${CX}" cy="${CY}" r="${r}" fill="none" stroke="${cc}" stroke-width="${w * 3}" stroke-dasharray="${dash}" opacity=".22"/><circle cx="${CX}" cy="${CY}" r="${r}" fill="none" stroke="${cc}" stroke-width="${w}" stroke-dasharray="${dash}" stroke-linecap="round"/>${
      dauer && bewegt ? `<animateTransform attributeName="transform" type="rotate" values="${rueck ? 360 : 0} ${CX} ${CY};${rueck ? 0 : 360} ${CX} ${CY}" dur="${dauer}s" repeatCount="indefinite"/>` : ''
    }</g>`;
  let s = `<circle cx="${CX}" cy="${CY}" r="${L ? 66 : 58}" fill="${c}" opacity=".08"/>`;
  s += ring(55, '28 9', 3, G || L ? 9 : 0, false, c);
  if (G || L) s += ring(61, '2 6', 2.2, 14, true, c2);
  if (L) {
    s += ring(67, '60 30 10 30', 1.6, 6, false, '#B84BFF');
    if (bewegt)
      s += [0, 1, 2]
        .map((i) => `<circle r="3" fill="#fff" stroke="${c}" stroke-width="2"><animateMotion dur="${3 + i}s" repeatCount="indefinite" begin="${-i}s" path="M${CX} ${CY - 61} a61 61 0 1 1 -.01 0"/></circle>`)
        .join('');
  }
  for (let i = 0; i < 6; i++) {
    const [x1, y1] = pol(50, i * 60);
    const [x2, y2] = pol(G || L ? 70 : 64, i * 60);
    s += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${c}" stroke-width="2" opacity=".7" stroke-linecap="round"/>`;
  }
  return s;
}

const SCHLOSS =
  '<div class="abz-schloss"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg></div>';

/** Das Abzeichen als HTML (div.abz-art mit SVG). `gesperrt` = grau mit Schloss, `bewegt` = SVG-Animationen an. */
export function abzeichenSvg(b: BildDaten, { gesperrt = false, gross = false, bewegt = true }: { gesperrt?: boolean; gross?: boolean; bewegt?: boolean } = {}): string {
  stelleVerlaeufeBereit(b.farbe);
  const t = b.stufe;
  const g = `url(#abz-g-${t})`;
  const gr = `url(#abz-g-${t}-r)`;
  const ic = SYMBOLE[b.icon] ?? SYMBOLE.star;
  const hoch = t === 'gold' || t === 'legendaer';
  const col = b.farbe;
  const kern = 'abz-kern-' + col.slice(1);
  let hinten = energiering(t, col, bewegt && !gesperrt);
  let vorn = '';
  if (t !== 'bronze') {
    const d = mische(col, 'b', 0.35);
    const l = mische(col, 'w', 0.15);
    hinten += `<path d="M60 ${CY + 24} H75 V${CY + 70} L67.5 ${CY + 62} L60 ${CY + 70}Z" fill="${d}" stroke="rgba(0,0,0,.5)" stroke-width="1"/>
      <path d="M85 ${CY + 24} H100 V${CY + 70} L92.5 ${CY + 62} L85 ${CY + 70}Z" fill="${d}" stroke="rgba(0,0,0,.5)" stroke-width="1"/>
      <path d="M62 ${CY + 24} H66 V${CY + 66} L62 ${CY + 69}Z M87 ${CY + 24} H91 V${CY + 66} L87 ${CY + 69}Z" fill="${l}" opacity=".6"/>`;
    const y = CY + 40;
    vorn += `<polygon points="30,${y - 3} 48,${y - 3} 48,${y + 15} 30,${y + 15} 36,${y + 6}" fill="${gr}" stroke="rgba(0,0,0,.55)" stroke-width=".8"/>
      <polygon points="130,${y - 3} 112,${y - 3} 112,${y + 15} 130,${y + 15} 124,${y + 6}" fill="${gr}" stroke="rgba(0,0,0,.55)" stroke-width=".8"/>
      <path d="M42 ${y - 5} Q80 ${y - 11} 118 ${y - 5} L118 ${y + 13} Q80 ${y + 7} 42 ${y + 13}Z" fill="${g}" stroke="rgba(0,0,0,.6)" stroke-width="1"/>
      <path d="M42 ${y - 5} Q80 ${y - 11} 118 ${y - 5} L118 ${y - 2} Q80 ${y - 8} 42 ${y - 2}Z" fill="#fff" opacity=".35"/>`;
    if (b.stufeNr)
      vorn += `<text x="${CX}" y="${y + 7.5}" text-anchor="middle" font-family="Oxanium,Inter,sans-serif" font-weight="800" font-size="13" fill="${mische(col, 'b', 0.45)}" stroke="#fff" stroke-width=".5" paint-order="stroke">${ROEMISCH[b.stufeNr]}</text>`;
    else {
      const n = STERNE[t];
      for (let i = 0; i < n; i++) {
        const x = CX + (i - (n - 1) / 2) * 10.5;
        vorn += `<polygon points="${sternPunkte(x, y + 3, 4.4)}" fill="${mische(col, 'b', 0.2)}" stroke="rgba(0,0,0,.5)" stroke-width=".6"/>`;
      }
    }
  } else if (b.stufeNr) {
    // Bronze-Stufe I: kleine römische Zahl unten
    vorn += `<text x="${CX}" y="${CY + 44}" text-anchor="middle" font-family="Oxanium,Inter,sans-serif" font-weight="800" font-size="11" fill="#FFE2C4" stroke="rgba(0,0,0,.6)" stroke-width="1.6" paint-order="stroke">${ROEMISCH[b.stufeNr]}</text>`;
  }
  if (hoch) {
    const gy = CY - 47;
    vorn += `<polygon points="${CX},${gy - 11} ${CX + 10},${gy} ${CX},${gy + 11} ${CX - 10},${gy}" fill="url(#abz-gem-${t})" stroke="rgba(0,0,0,.65)" stroke-width="1"/>
    <polygon points="${CX},${gy - 11} ${CX + 10},${gy} ${CX},${gy - 1}" fill="#fff" opacity=".45"/><polygon points="${CX - 10},${gy} ${CX},${gy + 11} ${CX},${gy - 1}" fill="#000" opacity=".22"/>`;
  }
  if (t === 'bronze' || t === 'silber') {
    vorn += [0, 1, 2, 3, 4, 5]
      .map((i) => {
        const a = -Math.PI / 2 + (i * Math.PI) / 3;
        const x = CX + Math.cos(a) * 42;
        const y = CY + Math.sin(a) * 42;
        return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2.3" fill="url(#abz-niete-${t})" stroke="rgba(0,0,0,.55)" stroke-width=".6"/>`;
      })
      .join('');
  }
  const S = 2.05;
  const icx = CX - 12 * S;
  const icy = CY - 12 * S;
  const det = (ic.x ?? '').replaceAll('#fff', mische(col, 'b', 0.15)).replaceAll(DUNKEL, mische(col, 'b', 0.3));
  const regel = ic.rule ?? 'nonzero';
  const funkeln =
    !gesperrt && t === 'legendaer' && bewegt
      ? [
          [8, 12, 0],
          [90, 20, 0.8],
          [86, 66, 1.6],
          [10, 62, 0.4],
          [50, 2, 1.1],
        ]
          .map(([x, y, d]) => `<i class="abz-funke" style="left:${x}%;top:${y}%;animation-delay:${d}s"></i>`)
          .join('')
      : '';
  return `<div class="abz-art t-${t} ${gesperrt ? 'gesperrt' : 'da'}">
    <svg viewBox="0 0 160 140" aria-hidden="true">
      ${hinten}
      <polygon points="${hex(49, CY + 4)}" fill="#000" opacity=".5"/>
      <polygon points="${hex(49)}" fill="${g}" stroke="rgba(0,0,0,.7)" stroke-width="1.3"/>
      <polygon points="${hex(46.5)}" fill="none" stroke="rgba(255,255,255,.55)" stroke-width="1"/>
      <polygon points="${hex(40)}" fill="${gr}" stroke="rgba(0,0,0,.35)" stroke-width="1"/>
      <polygon points="${hex(36)}" fill="url(#${kern})" stroke="rgba(0,0,0,.75)" stroke-width="1.6"/>
      <rect x="40" y="20" width="80" height="80" filter="url(#abz-tex)" clip-path="url(#abz-kernclip)" opacity=".22"/>
      <ellipse cx="${CX}" cy="${CY + 40}" rx="40" ry="26" fill="#000" opacity=".25" clip-path="url(#abz-kernclip)"/>
      <g transform="translate(${icx} ${icy + 2.2}) scale(${S})" opacity=".55"><path d="${ic.d}" fill="#000" fill-rule="${regel}"/></g>
      <g transform="translate(${icx} ${icy}) scale(${S})">
        <path d="${ic.d}" fill="url(#abz-ic-weiss)" fill-rule="${regel}" stroke="${mische(col, 'b', 0.6)}" stroke-width=".6" stroke-linejoin="round"/>
        <path d="${ic.d}" fill="url(#abz-ic-schatten)" fill-rule="${regel}"/>
        ${det}
      </g>
      <path d="M${CX - 31} ${CY - 17} L${CX} ${CY - 35} L${CX + 31} ${CY - 17} L${CX + 31} ${CY - 6} Q${CX} ${CY - 20} ${CX - 31} ${CY - 6}Z" fill="#fff" opacity=".2"/>
      ${vorn}
      ${gesperrt ? '' : glanz(CX - 30, CY - 30, 7)}
    </svg>
    ${gesperrt ? '' : '<div class="abz-clip abz-glanz"></div>'}
    ${!gesperrt && t === 'legendaer' ? '<div class="abz-clip abz-holo"></div>' : ''}
    ${funkeln}${gesperrt && !gross ? SCHLOSS : ''}
  </div>`;
}

// ---------- Verläufe (einmal pro Seite, unsichtbar im <body>) ----------

const METALL: Record<Stufe, string[]> = {
  bronze: ['#FFE2C4', '#E0965A', '#8A4A22', '#F2B07A', '#6A3418'],
  silber: ['#FFFFFF', '#C3CAD6', '#6E7686', '#EEF1F6', '#7C8596'],
  gold: ['#FFF6C4', '#FFCF4A', '#B07400', '#FFE58A', '#8A5A00'],
  legendaer: ['#FFFFFF', '#FFC266', '#F28C28', '#FF5FB0', '#B84BFF', '#3BC8FF'],
};

function metall(id: string, farben: string[], rueck: boolean, leg: boolean) {
  const [x1, y1, x2, y2] = rueck ? [0, 1, leg ? 1 : 0.3, 0] : [0, 0, leg ? 1 : 0.3, 1];
  return `<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${farben
    .map((c, i) => `<stop offset="${(i / (farben.length - 1)).toFixed(2)}" stop-color="${c}"/>`)
    .join('')}</linearGradient>`;
}

const GRUND = () =>
  (Object.keys(METALL) as Stufe[]).map((t) => metall(`abz-g-${t}`, METALL[t], false, t === 'legendaer') + metall(`abz-g-${t}-r`, METALL[t], true, t === 'legendaer')).join('') +
  `<radialGradient id="abz-niete-bronze" cx=".35" cy=".35"><stop offset="0" stop-color="#FFE0C2"/><stop offset="1" stop-color="#6A3418"/></radialGradient>
  <radialGradient id="abz-niete-silber" cx=".35" cy=".35"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#5E6676"/></radialGradient>
  <linearGradient id="abz-gem-gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FF8A8A"/><stop offset=".5" stop-color="#D0202A"/><stop offset="1" stop-color="#5A0008"/></linearGradient>
  <linearGradient id="abz-gem-legendaer" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#C8F4FF"/><stop offset=".5" stop-color="#3BC8FF"/><stop offset="1" stop-color="#5B1E9C"/></linearGradient>
  <linearGradient id="abz-ic-weiss" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".55" stop-color="#E9EDF3"/><stop offset="1" stop-color="#A9B2C2"/></linearGradient>
  <linearGradient id="abz-ic-schatten" x1="0" y1="0" x2="1" y2="0"><stop offset=".5" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".18"/></linearGradient>
  <filter id="abz-tex" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency=".05" numOctaves="2" seed="7"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 -2.2 1.25"/></filter>
  <clipPath id="abz-kernclip" clipPathUnits="userSpaceOnUse"><polygon points="${hex(36)}"/></clipPath>`;

let defs: SVGDefsElement | null = null;
const kerne = new Set<string>();

function stelleVerlaeufeBereit(farbe: string) {
  if (typeof document === 'undefined') return;
  if (!defs || !defs.isConnected) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('width', '0');
    svg.setAttribute('height', '0');
    svg.setAttribute('aria-hidden', 'true');
    svg.style.position = 'absolute';
    svg.innerHTML = `<defs>${GRUND()}</defs>`;
    document.body.appendChild(svg);
    defs = svg.querySelector('defs');
    kerne.clear();
  }
  if (kerne.has(farbe) || !defs) return;
  kerne.add(farbe);
  defs.insertAdjacentHTML(
    'beforeend',
    `<radialGradient id="abz-kern-${farbe.slice(1)}" cx=".5" cy=".32" r=".75"><stop offset="0" stop-color="${mische(farbe, 'w', 0.45)}"/><stop offset=".45" stop-color="${farbe}"/><stop offset="1" stop-color="${mische(farbe, 'b', 0.55)}"/></radialGradient>`,
  );
}

/** Farben der Stufen (für Texte, Punkte, Effekte) – wie in der Vorlage. */
export const STUFEN_FARBE: Record<Stufe, string> = { bronze: '#D98A4E', silber: '#C9CFDA', gold: '#F5C04A', legendaer: '#F28C28' };
export const STUFEN_FUNKEN: Record<Stufe, string[]> = {
  bronze: ['#F2B07A', '#D98A4E', '#FFD2A8'],
  silber: ['#FFFFFF', '#C9CFDA', '#F28C28'],
  gold: ['#FFF0B0', '#F5C04A', '#F28C28', '#FFFFFF'],
  legendaer: ['#F28C28', '#FFB347', '#B84BFF', '#3BC8FF', '#FFFFFF', '#FF5FB0'],
};
