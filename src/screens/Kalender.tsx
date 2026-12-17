import { useEffect, useState } from 'react';
import { alleArbeiten, module as alleModule, nachFach, sichtbareModule } from '../lib/content';
import { lerntage, loescheArbeit, speichereArbeit, speichereNote, type Profil } from '../lib/db';
import { Icon } from '../components/Icon';
import { fachVars } from '../lib/faecher';
import { tageBis } from '../lib/klassenarbeit';
import { MONATE, WOCHENTAGE, datumLang, heuteIso, monatsRaster, regelnDerArbeit, themenAusRegeln } from '../lib/kalender';
import type { Klassenarbeit } from '../lib/types';

type Props = { profil: Profil; onSpickzettel: (arbeitId: string) => void; onFoto: (arbeitId: string) => void; onZurueck: () => void };

type Formular = { id?: string; fach: string; titel: string; datum: string; regeln: Set<string>; note?: number };

const NOTEN = [1, 2, 3, 4, 5, 6];

export function Kalender({ profil, onSpickzettel, onFoto, onZurueck }: Props) {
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
  // Nach dem Eintragen einer neuen Arbeit: gleich die Lerninhalte fotografieren?
  const [fotoFrage, setFotoFrage] = useState<Klassenarbeit | null>(null);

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
      setFotoFrage(formular.id || vorbei ? null : arbeit);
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
      <main className="seite c-seite schmal fach-thema kalender-formular" style={fachVars(formular.fach)}>
        <header className="c-seiten-kopf">
          <button type="button" className="c-neben c-icon-knopf" onClick={() => setFormular(null)} aria-label="Abbrechen">
            <Icon name="zurueck" />
          </button>
          <div className="c-kopf-text">
            <span className="c-label c-akzent">Kalender</span>
            <h1 className="c-seiten-titel">{formular.id ? 'Arbeit ändern' : 'Arbeit eintragen'}</h1>
          </div>
        </header>
        <section className="c-karte c-formular">

        <label className="feld">
          <span className="feld-label">Fach</span>
          <select
            value={formular.fach}
            onChange={(e) => setFormular({ ...formular, fach: e.target.value, regeln: new Set() })}
          >
            {(formular.fach && !faecher.includes(formular.fach) ? [formular.fach, ...faecher] : faecher).map((f) => (
              <option key={f} value={f}>
                {f}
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

        </section>
        <section className="kalender-themen">
          <h2 className="c-ueberschrift-h2">Was kommt dran?</h2>
          {fachModule.length > 0 ? (
            <p className="feld-hinweis">Hak die Themen an. Daraus entstehen Spickzettel, Tagesplan und Probearbeit.</p>
          ) : (
            <p className="c-karte">Für deine Klasse gibt es hier noch keine Themen – deshalb kann man noch keine Arbeit eintragen. Die Themen kommen bald!</p>
          )}
          {fachModule.map((m) => {
            const alle = m.regeln.map((r) => `${m.id}/${r.id}`);
            const an = alle.filter((s) => formular.regeln.has(s)).length;
            return (
              <div key={m.id} className="c-karte kalender-modul">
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
          <section className="c-karte kalender-note">
            <span className="c-label">Welche Note gab es?</span>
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

        <div className="c-runde-fuss">
          <button type="button" className="c-neben" onClick={() => setFormular(null)}>
            Abbrechen
          </button>
          <button type="button" className="knopf haupt c-fuss-haupt" onClick={speichern} disabled={!kannSpeichern}>
            Speichern
          </button>
        </div>
        {!kannSpeichern && <p className="feld-hinweis">Wähl mindestens ein Thema aus.</p>}

        {formular.id && (
          <section className="zuruecksetzen">
            {!loeschenFragen ? (
              <button type="button" className="knopf gefahr" onClick={() => setLoeschenFragen(true)}>
                Arbeit löschen
              </button>
            ) : (
              <div className="c-karte c-hinweis" role="alertdialog" aria-label="Arbeit löschen?">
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
  const geschrieben = arbeiten.filter((a) => a.datum < heute).slice(-5).reverse();
  const kurz = (iso: string) => `${Number(iso.slice(8))}.${Number(iso.slice(5, 7))}.`;
  const wann = (iso: string) => {
    const t = tageBis(iso, Date.now());
    return t === 0 ? 'heute' : t === 1 ? 'morgen' : t > 1 ? `in ${t} Tagen` : t === -1 ? 'gestern' : `vor ${-t} Tagen`;
  };

  const noteWahl = (a: Klassenarbeit) =>
    noteFuer === a.id && (
      <div className="noten-wahl c-noten-wahl" role="group" aria-label="Welche Note gab es?">
        {NOTEN.map((n) => (
          <button
            key={n}
            type="button"
            className={'c-neben c-note-knopf' + (a.note === n ? ' an' : '')}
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
    );

  const noteKnopf = (a: Klassenarbeit) =>
    a.eigen ? (
      <button type="button" className={a.note ? 'c-leise' : 'c-neben c-akzent-rand'} onClick={() => bearbeiten(a)}>
        {a.note ? `Note ${a.note} · ändern` : 'Note eintragen'}
      </button>
    ) : (
      <button type="button" className={a.note ? 'c-leise' : 'c-neben c-akzent-rand'} aria-expanded={noteFuer === a.id} onClick={() => setNoteFuer(noteFuer === a.id ? null : a.id)}>
        {a.note ? `Note ${a.note} · ändern` : 'Note eintragen'}
      </button>
    );

  return (
    <main className="seite c-seite kalender">
      <header className="c-seiten-kopf">
        <button type="button" className="c-neben c-icon-knopf" onClick={onZurueck} aria-label="Zurück">
          <Icon name="zurueck" />
        </button>
        <h1 className="c-seiten-titel">Kalender</h1>
        <div className="c-monat-wahl">
          <button type="button" className="c-neben c-icon-knopf" onClick={() => blaettern(-1)} aria-label="Voriger Monat">
            <Icon name="zurueck" />
          </button>
          <h2 className="c-monat-name">
            {MONATE[monat]} {jahr}
          </h2>
          <button type="button" className="c-neben c-icon-knopf" onClick={() => blaettern(1)} aria-label="Nächster Monat">
            <Icon name="zurueck" className="c-gespiegelt" />
          </button>
        </div>
        <div className="c-kopf-knoepfe">
          <button type="button" className="knopf haupt" onClick={() => neueArbeit(gewaehlt ?? heute)}>
            + Arbeit eintragen
          </button>
        </div>
      </header>

      {fotoFrage && (
        <section className="c-karte c-hinweis kalender-foto-frage fach-thema" style={fachVars(fotoFrage.fach)} role="status">
          <Icon name="kamera" className="c-icon-akzent" />
          <p className="c-ohne-rand">
            <strong>„{fotoFrage.titel}“ ist eingetragen.</strong> Möchtest du gleich ein Foto von den Lerninhalten machen?
          </p>
          <div className="knopf-reihe">
            <button type="button" className="c-neben" onClick={() => onFoto(fotoFrage.id)}>
              <Icon name="kamera" /> Ja, Foto machen
            </button>
            <button type="button" className="c-leise" onClick={() => setFotoFrage(null)}>
              Nein, danke
            </button>
          </div>
        </section>
      )}

      <div className="c-kalender-spalten">
        <div className="c-kalender-links">
          <div className="c-kalender-raster" role="grid">
            {WOCHENTAGE.map((w) => (
              <span key={w} className="c-label c-wochentag" role="columnheader">
                {w}
              </span>
            ))}
            {monatsRaster(jahr, monat)
              .flat()
              .map((iso, i) => {
                if (!iso) return <span key={`leer-${i}`} />;
                const liste = proTag.get(iso) ?? [];
                let k = 'c-tag';
                if (iso === gewaehlt) k += ' gewaehlt';
                if (iso < heute) k += ' vorbei';
                const tag = Number(iso.slice(8));
                const name = `${tag}. ${MONATE[monat]}${liste.length ? ', ' + liste.map((a) => a.titel).join(', ') : ''}${lernTage.has(iso) ? ', geübt' : ''}`;
                return (
                  <button key={iso} type="button" className={k} onClick={() => setGewaehlt(iso)} aria-label={name} aria-pressed={iso === gewaehlt}>
                    <span className={'c-tag-zahl' + (iso === heute ? ' heute' : '')}>{tag}</span>
                    {liste.map((a) => (
                      <span key={a.id} className={'c-tag-arbeit fach-thema' + (iso < heute ? ' vorbei' : '')} style={fachVars(a.fach)} aria-hidden="true">
                        <span className="c-quadrat" />
                        {a.fach}
                      </span>
                    ))}
                    {lernTage.has(iso) && <span className="c-tag-gelernt" aria-hidden="true" />}
                  </button>
                );
              })}
          </div>
          <p className="c-kalender-legende c-klein c-muted">
            <span>
              <span className="c-quadrat" style={{ background: 'var(--fach-deutsch)' }} /> Arbeit (Fachfarbe)
            </span>
            <span>
              <span className="c-quadrat" style={{ background: 'var(--border-strong)' }} /> geschrieben
            </span>
            <span>
              <span className="c-strich" /> gelernt
            </span>
          </p>
        </div>

        <aside className="c-kalender-rechts">
          {gewaehlt && tagArbeiten.length === 0 && (
            <section className="c-karte">
              <span className="c-label">{datumLang(gewaehlt)}</span>
              <p className="c-muted c-ohne-rand">Keine Arbeit an diesem Tag.</p>
              <button type="button" className="c-neben" onClick={() => neueArbeit(gewaehlt)}>
                + Arbeit am {kurz(gewaehlt)} eintragen
              </button>
            </section>
          )}
          {tagArbeiten.map((a) => {
            const kommt = a.datum >= heute;
            return (
              <section key={a.id} className={'c-karte c-tag-karte fach-thema' + (kommt ? ' kommt' : '')} style={fachVars(a.fach)} aria-label={a.titel}>
                <span className={'c-label' + (kommt ? ' c-akzent' : '')}>
                  {datumLang(a.datum)} · {wann(a.datum)}
                </span>
                <span className="c-ueberschrift">{a.titel}</span>
                <span className="c-label-text">{a.fach} · Themen</span>
                <span className="c-chips">
                  {a.themen.map((t) => (
                    <span key={t.titel} className="c-chip">
                      {t.titel}
                    </span>
                  ))}
                </span>
                {a.note && <span className="c-erfolg-zeile">Note {a.note} eingetragen</span>}
                {kommt && (
                  <button type="button" className="knopf haupt c-voll" onClick={() => onSpickzettel(a.id)}>
                    Spickzettel
                  </button>
                )}
                <div className="c-modul-knoepfe">
                  {!kommt && (
                    <button type="button" className="c-neben" onClick={() => onSpickzettel(a.id)}>
                      Spickzettel
                    </button>
                  )}
                  {a.eigen && kommt && (
                    <button type="button" className="c-neben" onClick={() => bearbeiten(a)}>
                      Bearbeiten
                    </button>
                  )}
                  {!kommt && noteKnopf(a)}
                </div>
                {noteWahl(a)}
              </section>
            );
          })}

          {demnaechst.length > 0 && (
            <section className="c-karte c-liste-karte" aria-label="Demnächst">
              <span className="c-label">Demnächst</span>
              {demnaechst.map((a) => (
                <button key={a.id} type="button" className="c-liste-zeile fach-thema" style={fachVars(a.fach)} onClick={() => zeigeTag(a.datum)}>
                  <span className="c-quadrat" />
                  <span className="c-liste-text">
                    {a.titel}
                    <span className="c-label-text">
                      {kurz(a.datum)} · {wann(a.datum)}
                    </span>
                  </span>
                </button>
              ))}
            </section>
          )}

          {geschrieben.length > 0 && (
            <section className="c-karte c-liste-karte" aria-label="Geschrieben">
              <span className="c-label">Geschrieben</span>
              {geschrieben.map((a) => (
                <div key={a.id} className="c-geschrieben">
                  <div className="c-liste-zeile-statisch">
                    <button type="button" className="c-link" onClick={() => zeigeTag(a.datum)}>
                      {a.fach} · {kurz(a.datum)}
                    </button>
                    {noteKnopf(a)}
                  </div>
                  {noteWahl(a)}
                </div>
              ))}
            </section>
          )}
        </aside>
      </div>
    </main>
  );
}
