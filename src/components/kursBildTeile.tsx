// Gemeinsame Bausteine der Kurs-Bilder (KursBild.tsx, KursBilderMehr.tsx).
import type { ReactNode } from 'react';

export const W = 160;
export const H = 100;
export const c = (name: string) => `var(--bild-${name})`;

export const stern = (x: number, y: number, r: number) =>
  Array.from({ length: 10 }, (_, i) => {
    const w = (Math.PI / 5) * i - Math.PI / 2;
    const l = i % 2 ? r * 0.4 : r;
    return `${(x + l * Math.cos(w)).toFixed(2)},${(y + l * Math.sin(w)).toFixed(2)}`;
  }).join(' ');

export function Wort({ x, y, children, gross = 7, farbe = 'schrift', dreh }: { x: number; y: number; children: ReactNode; gross?: number; farbe?: string; dreh?: number }) {
  return (
    <text x={x} y={y} textAnchor="middle" fontSize={gross} fontWeight={700} fill={c(farbe)} transform={dreh ? `rotate(${dreh} ${x} ${y})` : undefined}>
      {children}
    </text>
  );
}


export const Himmel = ({ boden = 'wiese' }: { boden?: string }) => (
  <>
    <rect width={W} height={H} fill={c('himmel')} />
    <rect y={84} width={W} height={16} fill={c(boden)} />
  </>
);
