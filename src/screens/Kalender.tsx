import { useEffect, useState } from 'react';
import { alleArbeiten, module as alleModule, kursFuer, nachFach, sichtbareModule } from '../lib/content';
import { lerntage, loescheArbeit, speichereArbeit, speichereNote, type Profil } from '../lib/db';
import { Icon } from '../components/Icon';
import { fachVars } from '../lib/faecher';
import { tageBis } from '../lib/klassenarbeit';
import { MONATE, WOCHENTAGE, datumLang, heuteIso, monatsRaster, regelnDerArbeit, themenAusRegeln } from '../lib/kalender';
import type { Klassenarbeit } from '../lib/types';
import { Knopf } from '../components/Knopf';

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
  const faecher = nachFach().map(([fach]) => fach).filter((f) => !kursFuer(f));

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
        <header className="card hdr c-seiten-kopf">
          <Knopf k="sm nc" onClick={() => setFormular(null)}>
            <Icon name="zurueck" groesse={18} />
            Zurück
          </Knopf>
          <div className="t">
            <div className="cap o ell">Kalender</div>
            <h1 className="ell">{formular.id ? 'Arbeit ändern' : 'Arbeit eintragen'}</h1>
          </div>
        </header>
        <section className="card ae-karte">
          <div>
            <div className="lbl">Fach</div>
            <div className="row ae-faecher" role="radiogroup" aria-label="Fach">
              {(formular.fach && !faecher.includes(formular.fach) ? [formular.fach, ...faecher] : faecher).map((f) => (
                <button
                  key={f}
                  type="button"
                  role="radio"
                  aria-checked={formular.fach === f}
                  className={'chip fach-thema' + (formular.fach === f ? ' on' : '')}
                  style={fachVars(f)}
                  onClick={() => f !== formular.fach && setFormular({ ...formular, fach: f, regeln: new Set() })}
                >
                  <i className="fdot" />
                  {f}
                </button>
              ))}
            </div>
          </div>
          <div className="g2 ae-felder">
            <label>
              <span className="lbl">Datum</span>
              <input className="inp" type="date" value={formular.datum} onChange={(e) => setFormular({ ...formular, datum: e.target.value })} />
            </label>
            <label>
              <span className="lbl">Name (freiwillig)</span>
              <input
                className="inp"
                type="text"
                value={formular.titel}
                placeholder={`Klassenarbeit ${formular.fach}`}
                onChange={(e) => setFormular({ ...formular, titel: e.target.value })}
              />
            </label>
          </div>
        </section>
        <section className="col kalender-themen">
          <div className="abschnitt"><span className="cap">Was kommt dran?</span></div>
          {fachModule.length > 0 ? (
            <p className="small dim">Hak die Themen an. Daraus entstehen Spickzettel, Tagesplan und Probearbeit.</p>
          ) : (
            <p className="card">Für deine Klasse gibt es hier noch keine Themen – deshalb kann man noch keine Arbeit eintragen. Die Themen kommen bald!</p>
          )}
          {fachModule.map((m) => {
            const alle = m.regeln.map((r) => `${m.id}/${r.id}`);
            const an = alle.filter((s) => formular.regeln.has(s)).length;
            return (
              <div key={m.id} className="card tight kalender-modul">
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
          <section className="card kalender-note">
            <div className="cap">Welche Note gab es?</div>
            <div className="noten-wahl">
              {NOTEN.map((n) => (
                <Knopf
                  key={n}
                  k={'sm' + (formular.note === n ? ' sel' : '')}
                  className="note-knopf"
                  aria-pressed={formular.note === n}
                  onClick={() => setFormular({ ...formular, note: formular.note === n ? undefined : n })}
                >
                  {n}
                </Knopf>
              ))}
            </div>
          </section>
        )}

        <div className="row ae-fuss">
          <Knopf k="sm" onClick={() => setFormular(null)}>
            Abbrechen
          </Knopf>
          <span className="sp" />
          {!kannSpeichern && <span className="small dim">Wähl mindestens ein Thema aus.</span>}
          <Knopf k="pri" onClick={speichern} disabled={!kannSpeichern}>
            <Icon name="haken" /> Speichern
          </Knopf>
        </div>

        {formular.id && (
          <section className="zuruecksetzen">
            {!loeschenFragen ? (
              <Knopf k="sm nc badb" onClick={() => setLoeschenFragen(true)}>
                <Icon name="loeschen" />
                Arbeit löschen
              </Knopf>
            ) : (
              <div className="card badc" role="alertdialog" aria-label="Arbeit löschen?">
                <p>
                  <strong>Arbeit wirklich löschen?</strong> Was schon geübt wurde, bleibt erhalten.
                </p>
                <div className="row">
                  <Knopf k="sm badb" onClick={loeschen}>
                    Ja, löschen
                  </Knopf>
                  <Knopf k="sm" onClick={() => setLoeschenFragen(false)} autoFocus>
                    Abbrechen
                  </Knopf>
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
          <Knopf
            key={n}
            k={'sm' + (a.note === n ? ' sel' : '')}
            className="c-note-knopf"
            aria-pressed={a.note === n}
            onClick={async () => {
              await speichereNote(profil.id, a.id, a.note === n ? undefined : n);
              setNoteFuer(null);
              setStand((x) => x + 1);
            }}
          >
            {n}
          </Knopf>
        ))}
      </div>
    );

  const noteKnopf = (a: Klassenarbeit) =>
    a.eigen ? (
      <Knopf k={a.note ? 'nc xs' : 'xs'} onClick={() => bearbeiten(a)}>
        {a.note ? `Note ${a.note} · ändern` : 'Note eintragen'}
      </Knopf>
    ) : (
      <Knopf k={a.note ? 'nc xs' : 'xs'} aria-expanded={noteFuer === a.id} onClick={() => setNoteFuer(noteFuer === a.id ? null : a.id)}>
        {a.note ? `Note ${a.note} · ändern` : 'Note eintragen'}
      </Knopf>
    );

  return (
    <main className="seite c-seite kalender">
      <header className="card hdr c-seiten-kopf kal-kopf">
        <Knopf k="sm nc" onClick={onZurueck}>
          <Icon name="zurueck" groesse={18} />
          Zurück
        </Knopf>
        <div className="t">
          <h1 className="ell">Kalender</h1>
        </div>
        <div className="acts">
          <div className="row kal-monat">
            <Knopf k="iconly sm" onClick={() => blaettern(-1)} aria-label="Voriger Monat">
              <Icon name="zurueck" />
            </Knopf>
            <h2 className="disp kal-monat-name">
              {MONATE[monat]} {jahr}
            </h2>
            <Knopf k="iconly sm" onClick={() => blaettern(1)} aria-label="Nächster Monat">
              <Icon name="weiter" />
            </Knopf>
          </div>
          <Knopf k="pri" onClick={() => neueArbeit(gewaehlt ?? heute)} aria-label="Arbeit eintragen">
            <Icon name="plus" />
            <span className="lab">Arbeit eintragen</span>
          </Knopf>
        </div>
      </header>

      {fotoFrage && (
        <section className="card hot fach-thema kal-foto-frage" style={fachVars(fotoFrage.fach)} role="status">
          <div className="row">
            <Icon name="kamera" />
            <p className="grow">
              <strong>„{fotoFrage.titel}“ ist eingetragen.</strong> Möchtest du gleich ein Foto von den Lerninhalten machen?
            </p>
          </div>
          <div className="row">
            <Knopf k="sm" onClick={() => onFoto(fotoFrage.id)}>
              <Icon name="kamera" /> Ja, Foto machen
            </Knopf>
            <Knopf k="sm nc" onClick={() => setFotoFrage(null)}>
              Nein, danke
            </Knopf>
          </div>
        </section>
      )}

      <div className="side kal-spalten">
        <div className="kal-links">
          <div className="kal-wochentage" aria-hidden="true">
            {WOCHENTAGE.map((w) => (
              <span key={w} className="cap">
                {w}
              </span>
            ))}
          </div>
          <div className="kal-raster" role="grid" aria-label={`${MONATE[monat]} ${jahr}`}>
            {monatsRaster(jahr, monat)
              .flat()
              .map((iso, i) => {
                if (!iso) return <span key={`leer-${i}`} />;
                const liste = proTag.get(iso) ?? [];
                const wt = (i % 7) + 1;
                let k = 'tile kal-tag';
                if (wt >= 6) k += ' we';
                if (iso === heute) k += ' heute';
                if (iso === gewaehlt) k += ' gewaehlt';
                if (iso < heute) k += ' vorbei';
                const tag = Number(iso.slice(8));
                const name = `${tag}. ${MONATE[monat]}${liste.length ? ', ' + liste.map((a) => a.titel).join(', ') : ''}${lernTage.has(iso) ? ', geübt' : ''}`;
                return (
                  <Knopf
                    key={iso}
                    k={k}
                    className={liste[0] ? 'fach-thema' : ''}
                    style={liste[0] ? fachVars(liste[0].fach) : undefined}
                    onClick={() => setGewaehlt(iso)}
                    aria-label={name}
                    aria-pressed={iso === gewaehlt}
                  >
                    <span className="kal-zahl">{tag}</span>
                    {iso === heute && liste.length === 0 && <span className="small o">heute</span>}
                    {liste.slice(0, 2).map((a) => (
                      <span key={a.id} className="tag fach-thema kal-fach" style={fachVars(a.fach)} aria-hidden="true">
                        {a.fach.slice(0, 3)}
                      </span>
                    ))}
                    {liste.length > 2 && <span className="small dim">+{liste.length - 2}</span>}
                    {lernTage.has(iso) && <i className="kal-gelernt" aria-hidden="true" />}
                  </Knopf>
                );
              })}
          </div>
          <p className="row small dim kal-legende">
            <span className="fach-thema" style={fachVars('Deutsch')}>
              <i className="fdot" /> Arbeit (Fachfarbe)
            </span>
            <span>
              <i className="kal-gelernt" /> gelernt
            </span>
          </p>
        </div>

        <aside className="col kal-rechts">
          {gewaehlt && tagArbeiten.length === 0 && (
            <section className="card">
              <div className="cap">{datumLang(gewaehlt)}</div>
              <p className="muted">Keine Arbeit an diesem Tag.</p>
              <Knopf k="sm" onClick={() => neueArbeit(gewaehlt)}>
                <Icon name="plus" /> Arbeit am {kurz(gewaehlt)} eintragen
              </Knopf>
            </section>
          )}
          {tagArbeiten.map((a) => {
            const kommt = a.datum >= heute;
            return (
              <section key={a.id} className={'card fach-thema kal-arbeit' + (kommt ? ' hot' : '')} style={fachVars(a.fach)} aria-label={a.titel}>
                <div className={'cap ell' + (kommt ? ' o' : '')}>
                  {datumLang(a.datum)} · {wann(a.datum)}
                </div>
                <h2 className="disp kal-titel clamp2">{a.titel}</h2>
                <div className="cap">{a.fach} · Themen</div>
                <div className="row kal-themen">
                  {a.themen.slice(0, 4).map((t) => (
                    <span key={t.titel} className="tag">
                      {t.titel}
                    </span>
                  ))}
                  {a.themen.length > 4 && <span className="tag more">+{a.themen.length - 4}</span>}
                </div>
                {a.note && <div className="small ok">Note {a.note} eingetragen ✓</div>}
                {kommt && (
                  <Knopf k="pri wide" onClick={() => onSpickzettel(a.id)}>
                    <Icon name="spickzettel" /> Spickzettel
                  </Knopf>
                )}
                <div className="g2 kal-knoepfe">
                  {!kommt && (
                    <Knopf k="sm" onClick={() => onSpickzettel(a.id)}>
                      <Icon name="spickzettel" /> Spickzettel
                    </Knopf>
                  )}
                  {kommt && (
                    <Knopf k="sm" onClick={() => onFoto(a.id)}>
                      <Icon name="kamera" /> Foto
                    </Knopf>
                  )}
                  {a.eigen && kommt && (
                    <Knopf k="sm" onClick={() => bearbeiten(a)}>
                      <Icon name="stift" /> Bearbeiten
                    </Knopf>
                  )}
                  {!kommt && noteKnopf(a)}
                </div>
                {noteWahl(a)}
              </section>
            );
          })}

          {demnaechst.length > 0 && (
            <section className="card" aria-label="Demnächst">
              <div className="cap">Demnächst</div>
              <div>
                {demnaechst.map((a) => (
                  <button key={a.id} type="button" className="li kal-zeile fach-thema" style={fachVars(a.fach)} onClick={() => zeigeTag(a.datum)}>
                    <i className="fdot" />
                    <span className="grow ell">{a.titel}</span>
                    <span className="small dim">
                      {kurz(a.datum)} · {wann(a.datum)}
                    </span>
                  </button>
                ))}
              </div>
            </section>
          )}

          {geschrieben.length > 0 && (
            <section className="card" aria-label="Geschrieben">
              <div className="cap">Geschrieben</div>
              <div>
                {geschrieben.map((a) => (
                  <div key={a.id}>
                    <div className="li">
                      <button type="button" className="grow ell kal-link" onClick={() => zeigeTag(a.datum)}>
                        {a.fach} · {kurz(a.datum)}
                      </button>
                      {noteKnopf(a)}
                    </div>
                    {noteWahl(a)}
                  </div>
                ))}
              </div>
            </section>
          )}
        </aside>
      </div>
    </main>
  );
}
