// Sterne und Konfetti für den Ergebnis-Bildschirm.
import { useMemo, type CSSProperties } from 'react';

export function Sterne({ anzahl }: { anzahl: number }) {
  return (
    <div className="sterne" aria-label={`${anzahl} von 3 Sternen`}>
      {[0, 1, 2].map((i) => (
        <span key={i} className={'stern' + (i < anzahl ? ' an' : '')} style={{ animationDelay: `${0.15 + i * 0.2}s` }}>
          ★
        </span>
      ))}
    </div>
  );
}

const FARBEN = ['#ffcc33', '#ff6b6b', '#4ecdc4', '#5b8def', '#b57bff', '#5fd59a'];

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
