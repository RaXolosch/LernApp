import { useEffect, useState } from 'react';
import { alleArbeiten } from '../lib/content';
import { letzteProbe, speichereArbeit, speichereNote, type Profil } from '../lib/db';
import { SeitenKopf } from '../components/SeitenKopf';
import { fachVars } from '../lib/faecher';
import { datumLang } from '../lib/kalender';
import { istVorbei } from '../lib/klassenarbeit';
import type { Klassenarbeit } from '../lib/types';
import { Knopf } from '../components/Knopf';

type Props = { profil: Profil; onZurueck: () => void };

const NOTEN = [1, 2, 3, 4, 5, 6];

/** Durchschnitt mit Komma, eine Nachkommastelle: 2,3 */
const schnittText = (noten: number[]) => (noten.reduce((s, n) => s + n, 0) / noten.length).toFixed(1).replace('.', ',');

/** Alle geschriebenen Arbeiten mit Note – eintragen, sobald die Arbeit zurück ist. */
export function Noten({ profil, onZurueck }: Props) {
  const [, setStand] = useState(0);
  const [offen, setOffen] = useState<string | null>(null);
  // Note der letzten Probearbeit pro Arbeit – zum Vergleich mit der echten Note
  const [probe, setProbe] = useState<Map<string, number>>(new Map());

  const jetzt = Date.now();
  const geschrieben = alleArbeiten()
    .filter((a) => istVorbei(a, jetzt))
    .sort((a, b) => b.datum.localeCompare(a.datum));
  const ohneNote = geschrieben.filter((a) => !a.note);
  const mitNote = geschrieben.filter((a) => a.note);

  useEffect(() => {
    Promise.all(geschrieben.map(async (a) => [a.id, (await letzteProbe(profil.id, `arbeit:${a.id}`))?.note] as const)).then((liste) =>
      setProbe(new Map(liste.filter((x): x is readonly [string, number] => x[1] !== undefined))),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profil.id]);

  const setzen = async (a: Klassenarbeit, note: number | undefined) => {
    if (a.eigen) {
      const { eigen: _, ...rest } = a;
      await speichereArbeit(profil.id, { ...rest, note });
    } else await speichereNote(profil.id, a.id, note);
    setOffen(null);
    setStand((x) => x + 1);
  };

  const notenWahl = (a: Klassenarbeit) => (
    <div className="c-noten-wahl" role="group" aria-label={`Note für ${a.titel}`}>
      {NOTEN.map((n) => (
        <Knopf
          key={n}
          k={'sm' + (a.note === n ? ' sel' : '')}
          className="c-note-knopf"
          aria-pressed={a.note === n}
          onClick={() => setzen(a, n)}
        >
          {n}
        </Knopf>
      ))}
      {a.note && (
        <Knopf type="button" k="nc" onClick={() => setzen(a, undefined)}>
          Note löschen
        </Knopf>
      )}
    </div>
  );

  const zeile = (a: Klassenarbeit) => {
    const p = probe.get(a.id);
    return (
      <article key={a.id} className="c-karte noten-arbeit fach-thema" style={fachVars(a.fach)}>
        <div className="noten-arbeit-kopf">
          <div>
            <span className="cap ell noten-fach"><i className="fdot" /> {a.fach}</span>
            <h3 className="disp noten-titel ell">{a.titel}</h3>
            <p className="c-label-text c-ohne-rand">
              geschrieben am {datumLang(a.datum)}
              {p !== undefined && ` · letzte Probearbeit: ${p}`}
            </p>
          </div>
          {a.note ? (
            <button
              type="button"
              className={`noten-kreis note-${a.note}`}
              aria-expanded={offen === a.id}
              aria-label={`Note ${a.note} – ändern`}
              onClick={() => setOffen(offen === a.id ? null : a.id)}
            >
              {a.note}
            </button>
          ) : null}
        </div>
        {(!a.note || offen === a.id) && notenWahl(a)}
      </article>
    );
  };

  // Durchschnitt pro Fach
  const proFach = new Map<string, number[]>();
  for (const a of mitNote) proFach.set(a.fach, [...(proFach.get(a.fach) ?? []), a.note!]);

  return (
    <main className="seite c-seite schmal noten-seite">
      <SeitenKopf label="Klassenarbeiten" titel="Noten" onZurueck={onZurueck} />
      <p className="small muted">Trag die Note ein, sobald die Arbeit zurück ist – ganz in Ruhe, auch eine Woche später.</p>

      {geschrieben.length === 0 && <p className="c-karte c-muted">Noch keine Arbeit geschrieben. Arbeiten trägst du im Kalender ein.</p>}

      {proFach.size > 0 && (
        <section className="noten-schnitt" aria-label="Durchschnitt pro Fach">
          {[...proFach.entries()].map(([fach, noten]) => (
            <div key={fach} className="c-karte c-stat-kachel noten-schnitt-fach fach-thema" style={fachVars(fach)}>
              <span className="cap ell noten-fach"><i className="fdot" /> {fach}</span>
              <strong className="num">Ø {schnittText(noten)}</strong>
              <span className="c-label-text">
                {noten.length} {noten.length === 1 ? 'Arbeit' : 'Arbeiten'}
              </span>
            </div>
          ))}
        </section>
      )}

      {ohneNote.length > 0 && (
        <section>
          <div className="abschnitt"><h2 className="cap o">Note fehlt noch</h2></div>
          {ohneNote.map(zeile)}
        </section>
      )}

      {mitNote.length > 0 && (
        <section>
          <div className="abschnitt"><h2 className="cap">Eingetragen</h2></div>
          {mitNote.map(zeile)}
        </section>
      )}
    </main>
  );
}
