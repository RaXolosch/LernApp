// Alle Fächer (Vorlage docs/design/seiten/02-alle-faecher.html): Fächer mit Lernstoff, sortierbar,
// dazu Fächer aus dem Stundenplan, für die es noch keine Module gibt.
import { useState } from 'react';
import { FachKachel, FachKachelLeer, ModulListe, mittel } from '../components/FachKachel';
import { SeitenKopf } from '../components/SeitenKopf';
import { alleArbeiten, kursFuer, nachFach } from '../lib/content';
import type { Profil } from '../lib/db';
import { fachSchluessel } from '../lib/faecher';
import { istVorbei, tageBis } from '../lib/klassenarbeit';
import { tagIso } from '../lib/lernzeit';
import { useModulStatus } from '../lib/useModulStatus';

type Sortierung = 'arbeit' | 'az' | 'fortschritt';
const SORTIERUNGEN: { wert: Sortierung; text: string }[] = [
  { wert: 'arbeit', text: 'Nach nächster Arbeit' },
  { wert: 'az', text: 'A–Z' },
  { wert: 'fortschritt', text: 'Nach Fortschritt' },
];

type Props = { profil: Profil; onModul: (id: string) => void; onZurueck: () => void };

export function AlleFaecher({ profil, onModul, onZurueck }: Props) {
  const { status } = useModulStatus(profil.id);
  const [sortierung, setSortierung] = useState<Sortierung>('arbeit');
  const [offenesFach, setOffenesFach] = useState<string | null>(null);

  const jetzt = Date.now();
  const heute = tagIso(jetzt);
  const kommend = alleArbeiten().filter((a) => a.datum >= heute && !istVorbei(a, jetzt));
  const faecher = nachFach().map(([fach, liste]) => {
    const arbeit = kommend.find((a) => fachSchluessel(a.fach) === fachSchluessel(fach));
    return { fach, liste, arbeit, tage: arbeit ? tageBis(arbeit.datum, jetzt) : 9999, wert: mittel(liste, status) ?? -1 };
  });
  const az = (a: { fach: string }, b: { fach: string }) => a.fach.localeCompare(b.fach, 'de');
  faecher.sort(sortierung === 'az' ? az : sortierung === 'fortschritt' ? (a, b) => b.wert - a.wert || az(a, b) : (a, b) => a.tage - b.tage || az(a, b));

  const mitModulen = new Set(faecher.map((f) => fachSchluessel(f.fach)));
  const ohne = [...new Map((profil.stundenplan ?? []).flat().filter((f) => !mitModulen.has(fachSchluessel(f))).map((f) => [fachSchluessel(f), f])).values()].sort((a, b) =>
    a.localeCompare(b, 'de'),
  );
  const offen = faecher.find((f) => f.fach === offenesFach);

  return (
    <main className="seite c-seite alle-faecher">
      <SeitenKopf label={`Fächer · Klasse ${profil.klasse ?? ''}`} titel="Alle Fächer" onZurueck={onZurueck}>
        <div className="row alle-sortieren" role="group" aria-label="Sortieren">
          {SORTIERUNGEN.map((s) => (
            <button key={s.wert} type="button" className={'chip' + (sortierung === s.wert ? ' on' : '')} aria-pressed={sortierung === s.wert} onClick={() => setSortierung(s.wert)}>
              {s.text}
            </button>
          ))}
        </div>
      </SeitenKopf>

      <div className="abschnitt">
        <span className="cap">Mit Lernstoff</span>
        <span className="tag o">{faecher.length}</span>
      </div>
      {faecher.length === 0 && <p className="card muted">Für Klasse {profil.klasse} gibt es noch keine Themen – die kommen bald!</p>}
      <div className="g4 alle-raster">
        {faecher.map(({ fach, liste, arbeit }) => (
          <FachKachel
            key={fach}
            fach={fach}
            liste={liste}
            status={status}
            arbeit={arbeit}
            jetzt={jetzt}
            offen={offenesFach === fach}
            onClick={() => (liste.length === 1 || kursFuer(fach) ? onModul(liste[0].id) : setOffenesFach(offenesFach === fach ? null : fach))}
          />
        ))}
      </div>
      {offen && <ModulListe fach={offen.fach} liste={offen.liste} status={status} onModul={onModul} onSchliessen={() => setOffenesFach(null)} />}

      {ohne.length > 0 && (
        <>
          <div className="abschnitt">
            <span className="cap">Noch ohne Module</span>
            <span className="tag">{ohne.length}</span>
          </div>
          <p className="small muted alle-hinweis">Aus deinem Stundenplan. Fotografiere einen Lernzettel, dann wird daraus ein eigenes Modul.</p>
          <div className="g4 alle-raster">
            {ohne.map((f) => (
              <FachKachelLeer key={f} fach={f} />
            ))}
          </div>
        </>
      )}
    </main>
  );
}
