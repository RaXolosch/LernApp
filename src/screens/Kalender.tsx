import { useEffect, useState } from 'react';
import { alleArbeiten, module as alleModule, nachFach, sichtbareModule } from '../lib/content';
import { lerntage, loescheArbeit, speichereArbeit, speichereNote, type Profil } from '../lib/db';
import { fachStil, fachVars } from '../lib/faecher';
import { MONATE, WOCHENTAGE, datumLang, heuteIso, monatsRaster, regelnDerArbeit, themenAusRegeln } from '../lib/kalender';
import type { Klassenarbeit } from '../lib/types';

type Props = { profil: Profil; onSpickzettel: (arbeitId: string) => void; onZurueck: () => void };

type Formular = { id?: string; fach: string; titel: string; datum: string; regeln: Set<string>; note?: number };

const NOTEN = [1, 2, 3, 4, 5, 6];

export function Kalender({ profil, onSpickzettel, onZurueck }: Props) {
  const heute = heuteIso(Date.now());
  const [jahr, setJahr] = useState(() => new Date().getFullYear());
  const [monat, setMonat] = useState(() => new Date().getMonth());
  const [gewaehlt, setGewaehlt] = useState<string | null>(heute);
  const [formular, setFormular] = useState<Formular | null>(null);
  const [loeschenFragen, setLoeschenFragen] = useState(false);
  const [lernTage, setLernTage] = useState<Set<string>>(new Set());
  const [, setStand] = useState(0);
  // Arbeit aus einer Datei, bei der gerade die Note gewählt wird
  const [noteFuer, setNoteFuer] = useState<string | null>(null);

  useEffect(() => {
    lerntage(profil.id).then(setLernTage);
  }, [profil.id]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [formular === null]);

  const arbeiten = alleArbeiten();
  const proTag = new Map<string, Klassenarbeit[]>();
  for (const a of arbeiten) proTag.set(a.datum, [...(proTag.get(a.datum) ?? []), a]);
  const faecher = nachFach().map(([fach]) => fach);

  const blaettern = (schritt: number) => {
    const d = new Date(jahr, monat + schritt, 1);
    setJahr(d.getFullYear());
    setMonat(d.getMonth());
  };

  const zeigeTag = (iso: string) => {
    const [j, m] = iso.split('-').map(Number);
    setJahr(j);
    setMonat(m - 1);
    setGewaehlt(iso);
  };

  const neueArbeit = (datum: string) => {
    const fach = faecher[0] ?? '';
    setLoeschenFragen(false);
    setFormular({ fach, titel: '', datum, regeln: new Set() });
  };

  const bearbeiten = (a: Klassenarbeit) => {
    setLoeschenFragen(false);
    setFormular({ id: a.id, fach: a.fach, titel: a.titel, datum: a.datum, regeln: regelnDerArbeit(a, alleModule), note: a.note });
  };

  if (formular) {
    // Themen der eigenen Klasse – plus die, die in einer gespeicherten Arbeit schon angehakt sind (z. B. nach einem Klassenwechsel)
    const sichtbar = new Set(sichtbareModule().map((m) => m.id));
    const fachModule = alleModule.filter(
      (m) => m.fach === formular.fach && (sichtbar.has(m.id) || m.regeln.some((r) => formular.regeln.has(`${m.id}/${r.id}`))),
    );
    const umschalten = (schluessel: string[], an: boolean) => {
      const neu = new Set(formular.regeln);
      for (const s of schluessel) if (an) neu.add(s);
      else neu.delete(s);
      setFormular({ ...formular, regeln: neu });
    };
    const vorbei = formular.datum <= heute;
    const kannSpeichern = formular.regeln.size > 0 && /^\d{4}-\d{2}-\d{2}$/.test(formular.datum);

    const speichern = async () => {
      const gewaehlteModule = fachModule.filter((m) => m.regeln.some((r) => formular.regeln.has(`${m.id}/${r.id}`)));
      const arbeit: Klassenarbeit = {
        id: formular.id ?? `eigen-${Date.now()}`,
        fach: formular.fach,
        titel: formular.titel.trim() || `Klassenarbeit ${formular.fach}`,
        datum: formular.datum,
        module: gewaehlteModule.map((m) => m.id),
        themen: themenAusRegeln(gewaehlteModule, formular.regeln),
        note: vorbei ? formular.note : undefined,
      };
      await speichereArbeit(profil.id, arbeit);
      setFormular(null);
      zeigeTag(arbeit.datum);
      setStand((n) => n + 1);
    };

    const loeschen = async () => {
      if (!formular.id) return;
      await loescheArbeit(profil.id, formular.id);
      setFormular(null);
      setStand((n) => n + 1);
    };

    return (
      <main className="seite schmal fach-thema kalender-formular" style={fachVars(formular.fach)}>
        <header className="kopf">
          <button type="button" className="knopf klein leise" onClick={() => setFormular(null)}>
            ← Abbrechen
          </button>
        </header>
        <h1>{formular.id ? 'Arbeit ändern' : 'Arbeit eintragen'}</h1>

        <label className="feld">
          <span className="feld-label">Fach</span>
          <select
            value={formular.fach}
            onChange={(e) => setFormular({ ...formular, fach: e.target.value, regeln: new Set() })}
          >
            {(formular.fach && !faecher.includes(formular.fach) ? [formular.fach, ...faecher] : faecher).map((f) => (
              <option key={f} value={f}>
                {fachStil(f).icon} {f}
              </option>
            ))}
          </select>
        </label>

        <label className="feld">
          <span className="feld-label">Datum</span>
          <input type="date" value={formular.datum} onChange={(e) => setFormular({ ...formular, datum: e.target.value })} />
        </label>

        <label className="feld">
          <span className="feld-label">Name (freiwillig)</span>
          <input
            type="text"
            value={formular.titel}
            placeholder={`Klassenarbeit ${formular.fach}`}
            onChange={(e) => setFormular({ ...formular, titel: e.target.value })}
          />
        </label>

        <section className="kalender-themen">
          <h2>Was kommt dran?</h2>
          {fachModule.length > 0 ? (
            <p className="feld-hinweis">Hak die Themen an. Daraus entstehen Spickzettel, Tagesplan und Probearbeit.</p>
          ) : (
            <p className="karte">Für deine Klasse gibt es hier noch keine Themen – deshalb kann man noch keine Arbeit eintragen. Die Themen kommen bald!</p>
          )}
          {fachModule.map((m) => {
            const alle = m.regeln.map((r) => `${m.id}/${r.id}`);
            const an = alle.filter((s) => formular.regeln.has(s)).length;
            return (
              <div key={m.id} className="karte kalender-modul">
                <label className="haken haken-modul">
                  <input
                    type="checkbox"
                    checked={an === alle.length}
                    ref={(el) => {
                      if (el) el.indeterminate = an > 0 && an < alle.length;
                    }}
                    onChange={(e) => umschalten(alle, e.target.checked)}
                  />
                  <span>{m.titel}</span>
                </label>
                <div className="kalender-regeln">
                  {m.regeln.map((r) => {
                    const s = `${m.id}/${r.id}`;
                    return (
                      <label key={s} className="haken">
                        <input type="checkbox" checked={formular.regeln.has(s)} onChange={(e) => umschalten([s], e.target.checked)} />
                        <span>{r.titel}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </section>

        {formular.id && vorbei && (
          <section className="karte kalender-note">
            <h2>🎓 Welche Note gab es?</h2>
            <div className="noten-wahl">
              {NOTEN.map((n) => (
                <button
                  key={n}
                  type="button"
                  className={'knopf note-knopf' + (formular.note === n ? ' haupt' : '')}
                  aria-pressed={formular.note === n}
                  onClick={() => setFormular({ ...formular, note: formular.note === n ? undefined : n })}
                >
                  {n}
                </button>
              ))}
            </div>
          </section>
        )}

        <div className="knopf-reihe kalender-speichern">
          <button type="button" className="knopf haupt gross" onClick={speichern} disabled={!kannSpeichern}>
            Speichern
          </button>
          <button type="button" className="knopf gross" onClick={() => setFormular(null)}>
            Abbrechen
          </button>
        </div>
        {!kannSpeichern && <p className="feld-hinweis">Wähl mindestens ein Thema aus.</p>}

        {formular.id && (
          <section className="zuruecksetzen">
            {!loeschenFragen ? (
              <button type="button" className="knopf klein leise" onClick={() => setLoeschenFragen(true)}>
                🗑 Arbeit löschen
              </button>
            ) : (
              <div className="karte zuruecksetzen-frage" role="alertdialog" aria-label="Arbeit löschen?">
                <p>
                  <strong>Arbeit wirklich löschen?</strong> Was schon geübt wurde, bleibt erhalten.
                </p>
                <div className="knopf-reihe">
                  <button type="button" className="knopf gefahr" onClick={loeschen}>
                    Ja, löschen
                  </button>
                  <button type="button" className="knopf" onClick={() => setLoeschenFragen(false)} autoFocus>
                    Abbrechen
                  </button>
                </div>
              </div>
            )}
          </section>
        )}
      </main>
    );
  }

  const tagArbeiten = gewaehlt ? (proTag.get(gewaehlt) ?? []) : [];
  const demnaechst = arbeiten.filter((a) => a.datum >= heute).slice(0, 5);

  return (
    <main className="seite schmal kalender">
      <header className="kopf">
        <button type="button" className="knopf klein leise" onClick={onZurueck}>
          ← Zurück
        </button>
      </header>
      <h1>📅 Klassenarbeiten</h1>

      <div className="kalender-monat">
        <button type="button" className="knopf leise kalender-pfeil" onClick={() => blaettern(-1)} aria-label="Voriger Monat">
          ‹
        </button>
        <h2>
          {MONATE[monat]} {jahr}
        </h2>
        <button type="button" className="knopf leise kalender-pfeil" onClick={() => blaettern(1)} aria-label="Nächster Monat">
          ›
        </button>
      </div>

      <div className="kalender-raster" role="grid">
        {WOCHENTAGE.map((w) => (
          <span key={w} className="kalender-wochentag" role="columnheader">
            {w}
          </span>
        ))}
        {monatsRaster(jahr, monat)
          .flat()
          .map((iso, i) => {
            if (!iso) return <span key={`leer-${i}`} className="kalender-leer" />;
            const liste = proTag.get(iso) ?? [];
            let k = 'kalender-tag';
            if (iso === heute) k += ' heute';
            if (iso === gewaehlt) k += ' gewaehlt';
            if (iso < heute) k += ' vorbei';
            if (liste.length) k += ' hat-arbeit';
            const tag = Number(iso.slice(8));
            const name = `${tag}. ${MONATE[monat]}${liste.length ? ', ' + liste.map((a) => a.titel).join(', ') : ''}${lernTage.has(iso) ? ', geübt' : ''}`;
            return (
              <button key={iso} type="button" className={k} onClick={() => setGewaehlt(iso)} aria-label={name} aria-pressed={iso === gewaehlt}>
                <span className="kalender-zahl">{tag}</span>
                <span className="kalender-marken">
                  {liste.map((a) => (
                    <span key={a.id} className="kalender-marke fach-thema" style={fachVars(a.fach)} aria-hidden="true">
                      {fachStil(a.fach).icon}
                    </span>
                  ))}
                </span>
                {lernTage.has(iso) && <span className="kalender-lernpunkt" aria-hidden="true" />}
              </button>
            );
          })}
      </div>
      <p className="kalender-legende">
        <span className="kalender-lernpunkt" aria-hidden="true" /> = an dem Tag geübt
      </p>

      {gewaehlt && (
        <section className="kalender-tagbox">
          <h2>{datumLang(gewaehlt)}</h2>
          {tagArbeiten.length === 0 && <p className="feld-hinweis">Keine Arbeit an diesem Tag.</p>}
          {tagArbeiten.map((a) => (
            <article key={a.id} className="karte kalender-arbeit fach-thema" style={fachVars(a.fach)}>
              <div>
                <span className="countdown-label">
                  {fachStil(a.fach).icon} {a.fach}
                </span>
                <h3>{a.titel}</h3>
                <p className="feld-hinweis">{a.themen.map((t) => t.titel).join(' · ')}</p>
                {a.note && <p className="kalender-note-text">🎓 Note {a.note}</p>}
              </div>
              <div className="knopf-reihe">
                <button type="button" className="knopf haupt" onClick={() => onSpickzettel(a.id)}>
                  📝 Spickzettel
                </button>
                {a.eigen ? (
                  <button type="button" className="knopf" onClick={() => bearbeiten(a)}>
                    {a.datum <= heute && !a.note ? '🎓 Note / Ändern' : '✏️ Ändern'}
                  </button>
                ) : a.datum <= heute ? (
                  <button type="button" className="knopf" aria-expanded={noteFuer === a.id} onClick={() => setNoteFuer(noteFuer === a.id ? null : a.id)}>
                    {a.note ? '🎓 Note ändern' : '🎓 Note eintragen'}
                  </button>
                ) : null}
              </div>
              {noteFuer === a.id && (
                <div className="noten-wahl kalender-note-schnell" role="group" aria-label="Welche Note gab es?">
                  {NOTEN.map((n) => (
                    <button
                      key={n}
                      type="button"
                      className={'knopf note-knopf' + (a.note === n ? ' haupt' : '')}
                      aria-pressed={a.note === n}
                      onClick={async () => {
                        await speichereNote(profil.id, a.id, a.note === n ? undefined : n);
                        setNoteFuer(null);
                        setStand((x) => x + 1);
                      }}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              )}
            </article>
          ))}
          <button type="button" className="knopf gross kalender-neu" onClick={() => neueArbeit(gewaehlt)}>
            ＋ Arbeit am {Number(gewaehlt.slice(8))}.{Number(gewaehlt.slice(5, 7))}. eintragen
          </button>
        </section>
      )}

      {demnaechst.length > 0 && (
        <section className="kalender-demnaechst">
          <h2>Demnächst</h2>
          <ul>
            {demnaechst.map((a) => (
              <li key={a.id}>
                <button type="button" className="kalender-zeile fach-thema" style={fachVars(a.fach)} onClick={() => zeigeTag(a.datum)}>
                  <span className="kalender-zeile-icon" aria-hidden="true">
                    {fachStil(a.fach).icon}
                  </span>
                  <span className="kalender-zeile-text">
                    <strong>{a.titel}</strong>
                    <span>{datumLang(a.datum)}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
