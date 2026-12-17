// Konfetti für den Ergebnis-Bildschirm (Farben aus den Design-Tokens).
import { useMemo, type CSSProperties } from 'react';

const FARBEN = ['var(--accent)', 'var(--fach-deutsch)', 'var(--fach-mathe)', 'var(--fach-englisch)', 'var(--fach-musik)', 'var(--warning)'];

export function Konfetti() {
  const teile = useMemo(
    () =>
      Array.from({ length: 70 }, (_, i) => ({
        links: Math.random() * 100,
        verzoegerung: Math.random() * 0.6,
        dauer: 2.2 + Math.random() * 1.6,
        drehung: Math.random() * 720 - 360,
        farbe: FARBEN[i % FARBEN.length],
        breite: 6 + Math.random() * 6,
      })),
    [],
  );
  return (
    <div className="konfetti" aria-hidden="true">
      {teile.map((t, i) => (
        <span
          key={i}
          style={
            {
              left: `${t.links}%`,
              width: t.breite,
              height: t.breite * 1.6,
              background: t.farbe,
              animationDelay: `${t.verzoegerung}s`,
              animationDuration: `${t.dauer}s`,
              '--drehung': `${t.drehung}deg`,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}
