// Zeichnet ein Notensystem mit Schlüssel und ganzen Noten (für Musik-Aufgaben).
import { leseNote, position, type Notenbild } from '../lib/noten';

const ABSTAND = 12; // Abstand der Linien
const UNTEN = 100; // y der untersten Linie
const SCHLUESSEL_BREITE = 52;
const NOTEN_ABSTAND = 44;

const y = (p: number) => UNTEN - (p * ABSTAND) / 2;

export function Notenzeile({ bild, klein = false }: { bild: Notenbild; klein?: boolean }) {
  const noten = bild.noten.map((n) => leseNote(n)).filter((n) => n !== null);
  const breite = SCHLUESSEL_BREITE + noten.length * NOTEN_ABSTAND + 16;
  const name = bild.schluessel === 'violin' ? 'Violinschlüssel' : 'Bassschlüssel';
  return (
    <svg
      className={'notenzeile' + (klein ? ' klein' : '')}
      viewBox={`0 14 ${breite} 124`}
      style={{ width: `${breite * (klein ? 1.4 : 2.5)}px` }}
      role="img"
      aria-label={`${name} mit ${noten.length === 1 ? 'einer Note' : `${noten.length} Noten`}`}
    >
      {[0, 2, 4, 6, 8].map((p) => (
        <line key={p} x1={2} x2={breite - 2} y1={y(p)} y2={y(p)} className="notenlinie" />
      ))}
      {bild.schluessel === 'violin' ? (
        // Selbst gezeichnet (nicht als Schriftzeichen), damit die Schnecke auf jedem Gerät um die g1-Linie liegt
        <g className="violinschluessel">
          <path
            d={`M 25 ${y(2.3)} C 17 ${y(2.3)}, 16 ${y(4)}, 23 ${y(4.4)} C 33 ${y(4.8)}, 37 ${y(2.4)}, 31 ${y(0.9)}
               C 25 ${y(-0.4)}, 11 ${y(0)}, 10 ${y(2.2)} C 9 ${y(4.8)}, 27 ${y(6.4)}, 30 ${y(8.6)}
               C 32 ${y(10.6)}, 30 ${y(12.2)}, 25 ${y(11.8)} C 19 ${y(11.2)}, 20 ${y(8.6)}, 23 ${y(6)} L 28 ${y(-1.8)}
               C 29 ${y(-3.2)}, 21 ${y(-3.6)}, 19 ${y(-2.4)}`}
          />
          <circle cx={20} cy={y(-2.3)} r={3.4} />
        </g>
      ) : (
        // Selbst gezeichnet, damit die zwei Punkte auf jedem Gerät genau die f-Linie (4. Linie) umschließen
        <g className="bassschluessel">
          <circle cx={13} cy={y(6)} r={4.6} />
          <path d={`M 10 ${y(6)} C 10 ${y(9.2)}, 37 ${y(9.6)}, 37 ${y(5.6)} C 37 ${y(2.4)}, 24 ${y(0.6)}, 8 ${y(-0.6)}`} />
          <circle cx={45} cy={y(7)} r={2.7} />
          <circle cx={45} cy={y(5)} r={2.7} />
        </g>
      )}
      {noten.map((note, i) => {
        const p = position(note, bild.schluessel);
        const x = SCHLUESSEL_BREITE + 22 + i * NOTEN_ABSTAND;
        const hilfslinien: number[] = [];
        for (let q = -2; q >= p; q -= 2) hilfslinien.push(q);
        for (let q = 10; q <= p; q += 2) hilfslinien.push(q);
        return (
          <g key={i}>
            {hilfslinien.map((q) => (
              <line key={q} x1={x - 12} x2={x + 12} y1={y(q)} y2={y(q)} className="notenlinie" />
            ))}
            {note.vorzeichen && (
              <text x={x - 22} y={y(p) + (note.vorzeichen === '♭' ? 4 : 6)} className="vorzeichen">
                {note.vorzeichen}
              </text>
            )}
            <ellipse cx={x} cy={y(p)} rx={7.8} ry={5.4} transform={`rotate(-20 ${x} ${y(p)})`} className="notenkopf" />
          </g>
        );
      })}
    </svg>
  );
}
