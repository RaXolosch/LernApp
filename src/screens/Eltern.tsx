// Eltern-Bereich: hinter einer 4-stelligen PIN. Übersicht pro Kind und Einstellungen.
import { useEffect, useState } from 'react';
import { Icon } from '../components/Icon';
import { PinFeld } from '../components/PinFeld';
import { findeModul, module as alleModule } from '../lib/content';
import {
  alleAntworten,
  arbeitenVon,
  db,
  erledigteAbende,
  ersterAbend,
  lernzeitEintraege,
  probearbeitenVon,
  setzeModulZurueck,
  type Antwort,
  type ProbeErgebnis,
  type Profil,
} from '../lib/db';
import {
  ersatzNormal,
  leseSchutz,
  neuerErsatzCode,
  pinAendern,
  pinZuEinfach,
  pruefeErsatz,
  pruefePin,
  schutzAnlegen,
  speichereSchutz,
  type ElternSchutz,
} from '../lib/elternpin';
import { letzteTage, prozent, quoteProFach, schwierigeRegeln } from '../lib/elternstatistik';
import { fachVars } from '../lib/faecher';
import { FOKUS_AUSWAHL, fokusMinuten, setzeFokusMinuten } from '../lib/fokus';
import { setzeTippWarten, TIPP_WARTEN_AUSWAHL, tippWarten } from '../lib/tipps';
import { datumLang } from '../lib/kalender';
import { dauerText, tagIso, zeitFuerModule, type LernEintrag } from '../lib/lernzeit';
import { serieBis, tagesziel, zeitProTag, zielTage } from '../lib/belohnung';
import { abendSerie, letzteSchulabende } from '../lib/abendcheck';
import type { Klassenarbeit } from '../lib/types';

type Props = { profil: Profil; onSicherung: () => void; onZurueck: () => void };

const TAG = 86_400_000;

// ---------- PIN anlegen / ändern ----------

function PinNeu({ titel, onFertig }: { titel: string; onFertig: (pin: string) => void }) {
  const [erste, setErste] = useState<string | null>(null);
  const [fehler, setFehler] = useState<string>();
  if (erste === null)
    return (
      <PinFeld
        key="eins"
        titel={titel}
        hinweis="4 Ziffern, die die Kinder nicht kennen. Nicht 1234 oder 0000."
        fehler={fehler}
        onFertig={(p) => {
          if (pinZuEinfach(p)) setFehler('Zu leicht zu erraten – bitte eine andere PIN.');
          else {
            setFehler(undefined);
            setErste(p);
          }
        }}
      />
    );
  return (
    <PinFeld
      key="zwei"
      titel="PIN noch einmal eingeben"
      onFertig={(p) => {
        if (p === erste) onFertig(p);
        else {
          setErste(null);
          setFehler('Die beiden PINs waren verschieden. Bitte noch einmal.');
        }
      }}
    />
  );
}

// ---------- Zugang ----------

type Zugang = 'pin' | 'vergessen' | 'neu' | 'code' | 'offen' | 'aendern';

export function Eltern({ profil, onSicherung, onZurueck }: Props) {
  const [schutz, setSchutz] = useState<ElternSchutz | null>(() => leseSchutz());
  const [zugang, setZugang] = useState<Zugang>(() => (leseSchutz() ? 'pin' : 'neu'));
  const [fehler, setFehler] = useState<string>();
  const [ersatzCode, setErsatzCode] = useState('');
  const [ersatzEingabe, setErsatzEingabe] = useState('');
  const [jetzt, setJetzt] = useState(Date.now());

  const gesperrt = !!schutz && jetzt < schutz.gesperrtBis;
  useEffect(() => {
    if (!gesperrt) return;
    const t = setInterval(() => setJetzt(Date.now()), 1000);
    return () => clearInterval(t);
  }, [gesperrt]);

  const merke = (s: ElternSchutz) => {
    speichereSchutz(s);
    setSchutz(s);
  };

  const zurueck = (
    <header className="c-seiten-kopf">
      <button type="button" className="c-neben c-icon-knopf" onClick={onZurueck} aria-label="Zurück zur App">
        <Icon name="zurueck" />
      </button>
      {zugang === 'offen' ? (
        <div className="c-kopf-text">
          <span className="c-label">Eltern-Bereich</span>
          <h1 className="c-seiten-titel">Übersicht</h1>
        </div>
      ) : (
        <span className="c-label-text">Zurück zur App</span>
      )}
    </header>
  );

  let inhalt;
  if (zugang === 'neu') {
    inhalt = (
      <>
        <p>Hier sehen Eltern, wie es beim Lernen läuft, und können Einstellungen ändern. Zuerst eine PIN festlegen, damit die Kinder hier nichts verstellen.</p>
        <PinNeu
          titel="Eltern-PIN festlegen"
          onFertig={async (pin) => {
            if (schutz) {
              merke(await pinAendern(schutz, pin));
              setZugang('offen');
            } else {
              const code = neuerErsatzCode();
              merke(await schutzAnlegen(pin, code));
              setErsatzCode(code);
              setZugang('code');
            }
          }}
        />
      </>
    );
  } else if (zugang === 'code') {
    inhalt = (
      <section className="c-karte c-pin-mitte">
        <h2 className="c-ueberschrift">Ersatz-Code aufschreiben</h2>
        <p>Falls ihr die PIN vergesst, kommt ihr mit diesem Code wieder hinein. Er wird nur jetzt angezeigt.</p>
        <p className="ersatz-code">{ersatzCode}</p>
        <p className="feld-hinweis">Am besten aufschreiben und nicht beim iPad aufbewahren.</p>
        <button type="button" className="knopf haupt c-fuss-haupt" onClick={() => setZugang('offen')}>
          Aufgeschrieben – weiter
        </button>
      </section>
    );
  } else if (zugang === 'pin' && schutz) {
    inhalt = (
      <>
        <PinFeld
          titel="Eltern-Bereich"
          hinweis="PIN eingeben"
          gesperrt={gesperrt}
          fehler={gesperrt ? `Zu viele Versuche. Bitte ${Math.ceil((schutz.gesperrtBis - jetzt) / 1000)} s warten.` : fehler}
          onFertig={async (pin) => {
            const r = await pruefePin(schutz, pin, Date.now());
            merke(r.schutz);
            setJetzt(Date.now());
            if (r.ok) {
              setFehler(undefined);
              setZugang('offen');
            } else setFehler('Falsche PIN.');
          }}
        />
        <button type="button" className="c-leise c-pin-link" onClick={() => setZugang('vergessen')}>
          PIN vergessen?
        </button>
      </>
    );
  } else if (zugang === 'vergessen' && schutz) {
    inhalt = (
      <form
        className="c-karte c-pin-mitte"
        onSubmit={async (e) => {
          e.preventDefault();
          const r = await pruefeErsatz(schutz, ersatzEingabe, Date.now());
          merke(r.schutz);
          setJetzt(Date.now());
          if (r.ok) {
            setFehler(undefined);
            setZugang('neu');
          } else setFehler(Date.now() < r.schutz.gesperrtBis ? 'Zu viele Versuche. Bitte kurz warten.' : 'Der Code stimmt nicht.');
        }}
      >
        <h2 className="c-ueberschrift">Ersatz-Code eingeben</h2>
        <p className="feld-hinweis">Den Code habt ihr beim Festlegen der PIN aufgeschrieben (z. B. K7QM-3XWD).</p>
        <input
          className="eingabe ersatz-eingabe"
          value={ersatzEingabe}
          onChange={(e) => setErsatzEingabe(e.target.value)}
          autoCapitalize="characters"
          autoComplete="off"
          spellCheck={false}
          aria-label="Ersatz-Code"
        />
        <p className="pin-fehler" role="alert">
          {fehler ?? ' '}
        </p>
        <div className="knopf-reihe">
          <button type="submit" className="knopf haupt" disabled={ersatzNormal(ersatzEingabe).length !== 8}>
            Prüfen
          </button>
          <button
            type="button"
            className="knopf"
            onClick={() => {
              setFehler(undefined);
              setZugang('pin');
            }}
          >
            Abbrechen
          </button>
        </div>
      </form>
    );
  } else if (zugang === 'aendern') {
    inhalt = (
      <>
        <PinNeu
          titel="Neue PIN"
          onFertig={async (pin) => {
            merke(await pinAendern(schutz!, pin));
            setZugang('offen');
          }}
        />
        <button type="button" className="c-leise c-pin-link" onClick={() => setZugang('offen')}>
          Abbrechen
        </button>
      </>
    );
  } else {
    inhalt = <ElternInhalt startProfil={profil} onSicherung={onSicherung} onPinAendern={() => setZugang('aendern')} />;
  }

  return (
    <main className="seite c-seite eltern-seite">
      {zurueck}
      {inhalt}
    </main>
  );
}

// ---------- Übersicht und Einstellungen ----------

type Daten = {
  profilId: number;
  eintraege: LernEintrag[];
  antworten: Antwort[];
  arbeiten: Klassenarbeit[];
  probe: ProbeErgebnis[];
  abende: Set<string>;
  ersterAbend?: string;
};

function ElternInhalt({ startProfil, onSicherung, onPinAendern }: { startProfil: Profil; onSicherung: () => void; onPinAendern: () => void }) {
  const [profile, setProfile] = useState<Profil[]>([]);
  const [p, setP] = useState<Profil>(startProfil);
  const [daten, setDaten] = useState<Daten | null>(null);
  const [neuLaden, setNeuLaden] = useState(0);
  const [tagGewaehlt, setTagGewaehlt] = useState<number | null>(null);

  useEffect(() => {
    db.profile.toArray().then(setProfile);
  }, []);

  useEffect(() => {
    let aktiv = true;
    Promise.all([lernzeitEintraege(p.id), alleAntworten(p.id), arbeitenVon(p.id), probearbeitenVon(p.id), erledigteAbende(p.id), ersterAbend(p.id)]).then(([eintraege, antworten, arbeiten, probe, abende, erster]) => {
      if (aktiv) setDaten({ profilId: p.id, eintraege, antworten, arbeiten, probe, abende, ersterAbend: erster });
    });
    return () => {
      aktiv = false;
    };
  }, [p, neuLaden]);
  // Daten eines anderen Kindes nicht kurz anzeigen, während die neuen laden
  const d = daten?.profilId === p.id ? daten : null;

  return (
    <>
      {profile.length > 1 && (
        <div className="c-umschalter c-kinder" role="group" aria-label="Kind auswählen">
          {profile.map((x) => (
            <button key={x.id} type="button" className={x.id === p.id ? 'an' : ''} aria-pressed={x.id === p.id} onClick={() => {
                setP(x);
                setTagGewaehlt(null);
              }}>
              {x.avatar} {x.name}
            </button>
          ))}
        </div>
      )}

      {d ? (
        <Uebersicht p={p} d={d} tagGewaehlt={tagGewaehlt} onTag={setTagGewaehlt} />
      ) : (
        <p className="c-muted">Lädt …</p>
      )}

      <h2 className="c-ueberschrift-h2">Einstellungen</h2>
      <div className="c-eltern-raster">
        <FokusEinstellung />
        <TippEinstellung />
        {d && <ModulZuruecksetzen key={p.id} p={p} antworten={d.antworten} onFertig={() => setNeuLaden((n) => n + 1)} />}
        <section className="c-karte">
          <span className="c-label">Sicherheit und Daten</span>
          <div className="c-knoepfe">
            <button type="button" className="c-neben" onClick={onPinAendern}>
              <Icon name="schloss" className="c-icon-akzent" /> PIN ändern
            </button>
            <button type="button" className="c-neben" onClick={onSicherung}>
              <Icon name="speichern" className="c-icon-akzent" /> Datensicherung
            </button>
          </div>
          <p className="c-label-text c-ohne-rand">Profile bearbeiten oder löschen: auf der Startseite „Profil wechseln“ → „Bearbeiten“.</p>
        </section>
      </div>
    </>
  );
}

function Uebersicht({ p, d, tagGewaehlt, onTag }: { p: Profil; d: Daten; tagGewaehlt: number | null; onTag: (i: number) => void }) {
  const jetzt = Date.now();
  const heute = tagIso(jetzt);
  const proTag = zeitProTag(d.eintraege);
  const tage = letzteTage(proTag, heute, 14);
  const woche = tage.slice(-7).reduce((s, t) => s + t.ms, 0);
  const geuebteTage = tage.filter((t) => t.ms > 0).length;
  const serie = serieBis(
    zielTage(proTag, (tag) => tagesziel(p, tag)),
    heute,
  );
  const max = Math.max(...tage.map((t) => t.ms), 1);
  const zeige = tagGewaehlt ?? tage.length - 1;

  const seit30 = jetzt - 30 * TAG;
  const fachVon = (id: string) => findeModul(id)?.fach;
  const faecher = [...quoteProFach(d.antworten, fachVon, seit30).entries()].sort((a, b) => b[1].gesamt - a[1].gesamt);
  const schwer = schwierigeRegeln(d.antworten, seit30);
  const gesamtQuote = faecher.reduce((s, [, q]) => ({ richtig: s.richtig + q.richtig, gesamt: s.gesamt + q.gesamt }), { richtig: 0, gesamt: 0 });

  const kommend = d.arbeiten.filter((a) => a.datum >= heute);
  const benotet = d.arbeiten.filter((a) => a.datum < heute && typeof a.note === 'number').reverse();
  const ab14 = tagIso(jetzt - 14 * TAG);

  return (
    <>
      <div className="c-stat-kacheln">
        <section className="c-karte c-stat-kachel">
          <span className="c-label">Diese 7 Tage</span>
          <span className="c-stat-wert">{dauerText(woche)}</span>
          <span className="c-label-text">Lernzeit</span>
        </section>
        <section className="c-karte c-stat-kachel">
          <span className="c-label">Richtig</span>
          <span className="c-stat-wert">{gesamtQuote.gesamt ? `${prozent(gesamtQuote)} %` : '–'}</span>
          <span className="c-label-text">ohne Hilfe, letzte 30 Tage</span>
        </section>
        <section className="c-karte c-stat-kachel">
          <span className="c-label">Übungstage</span>
          <span className="c-stat-wert">{geuebteTage} von 14</span>
          <span className="c-label-text">letzte 14 Tage</span>
        </section>
        <section className="c-karte c-stat-kachel">
          <span className="c-label">Serie</span>
          <span className="c-stat-wert">
            <span className="c-akzent-text">{serie.laenge}</span> <span className="c-stat-einheit">{serie.laenge === 1 ? 'Tag' : 'Tage'}</span>
          </span>
          <span className="c-label-text">Ziel {tagesziel(p, heute)} Min. pro Tag</span>
        </section>
      </div>

      <div className="c-eltern-raster">
      <section className="c-karte stat-woche">
        <span className="c-label">Lernzeit der letzten 14 Tage</span>
        <p className="stat-auswahl" aria-live="polite">
          <strong>{datumLang(tage[zeige].datum)}:</strong> {tage[zeige].ms > 0 ? dauerText(tage[zeige].ms) : 'nicht geübt'}
        </p>
        <div className="stat-balken vierzehn" role="list" aria-label="Lernzeit pro Tag">
          {tage.map((t, i) => (
            <button
              key={t.datum}
              type="button"
              role="listitem"
              className={'stat-spalte' + (i === zeige ? ' gewaehlt' : '')}
              onClick={() => onTag(i)}
              aria-label={`${datumLang(t.datum)}: ${t.ms > 0 ? dauerText(t.ms) : 'nicht geübt'}`}
            >
              <span className="stat-saeule-platz">
                <span className="stat-saeule" style={{ height: t.ms > 0 ? `${Math.max(4, (t.ms / max) * 100)}%` : 0 }} />
              </span>
              <span className={'stat-tag' + (t.datum === heute ? ' heute' : '')}>{Number(t.datum.slice(8))}.</span>
            </button>
          ))}
        </div>
      </section>

      <section className="c-karte">
        <span className="c-label">Trefferquote pro Fach</span>
        <p className="c-label-text c-ohne-rand">Letzte 30 Tage, ohne Hilfe richtig beantwortet (mit Tipp zählt nicht).</p>
        {faecher.length === 0 ? (
          <p>Noch keine Antworten in den letzten 30 Tagen.</p>
        ) : (
          <ul className="quote-liste">
            {faecher.map(([fach, q]) => (
              <li key={fach} className="fach-thema" style={fachVars(fach)}>
                <span className="quote-fach">{fach}</span>
                <span className="quote-balken" aria-hidden="true">
                  <span style={{ width: `${prozent(q)}%` }} />
                </span>
                <span className="quote-wert">
                  <strong>{prozent(q)} %</strong> <span className="feld-hinweis">({q.gesamt})</span>
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="c-karte">
        <span className="c-label">Da hakt es noch</span>
        {schwer.length === 0 ? (
          <p className="feld-hinweis">Keine Regel mit auffällig vielen Fehlern in den letzten 30 Tagen.</p>
        ) : (
          <ul className="schwer-liste">
            {schwer.map((r) => {
              const m = findeModul(r.modulId);
              const regel = m?.regeln.find((x) => x.id === r.regelId);
              return (
                <li key={`${r.modulId}|${r.regelId}`}>
                  <span>
                    <strong>{regel?.titel ?? r.regelId}</strong>
                    <br />
                    <span className="feld-hinweis">{m?.titel ?? r.modulId}</span>
                  </span>
                  <span className="schwer-wert">
                    {r.richtig} von {r.gesamt} richtig
                    {r.tipps > 0 && <span className="feld-hinweis"> · {r.tipps}× Hilfe</span>}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <AbendUebersicht p={p} abende={d.abende} erster={d.ersterAbend} heute={heute} />

      <section className="c-karte">
        <span className="c-label">Klassenarbeiten</span>
        {kommend.length === 0 && benotet.length === 0 && <p className="feld-hinweis">Noch keine Arbeiten im Kalender eingetragen.</p>}
        {kommend.map((a) => {
          const ms = zeitFuerModule(d.eintraege, a.module, ab14);
          return (
            <p key={a.id} className="eltern-arbeit">
              <span>
                <strong>{a.titel}</strong> · {datumLang(a.datum)}
              </span>
              <span className="feld-hinweis">{ms > 0 ? `in 14 Tagen ${dauerText(ms)} geübt` : 'noch nicht geübt'}</span>
            </p>
          );
        })}
        {benotet.map((a) => (
          <p key={a.id} className="eltern-arbeit">
            <span>
              {a.titel} · {datumLang(a.datum)}
            </span>
            <strong>Note {a.note}</strong>
          </p>
        ))}
        {d.probe.length > 0 && (
          <>
            <span className="c-label">Letzte Probearbeiten</span>
            {d.probe.slice(0, 5).map((x) => (
              <p key={x.id} className="eltern-arbeit">
                <span>
                  {x.titel ?? probeTitel(x.ziel)} · {new Date(x.zeit).toLocaleDateString('de-DE')}
                </span>
                <span>
                  {x.richtig}/{x.gesamt} · <strong>Note {x.note}</strong>
                </span>
              </p>
            ))}
          </>
        )}
      </section>
      </div>
    </>
  );
}

/** Abend-Check: Serie und die Schulabende der letzten 14 Tage. */
function AbendUebersicht({ p, abende, erster, heute }: { p: Profil; abende: Set<string>; erster?: string; heute: string }) {
  const liste = letzteSchulabende(abende, p.stundenplan, heute, 14, erster ?? heute);
  const serie = abendSerie(abende, p.stundenplan, heute).laenge;
  const gemacht = liste.filter((a) => a.erledigt).length;
  return (
    <section className="c-karte">
      <span className="c-label">Abend-Check</span>
      {!p.stundenplan ? (
        <p className="feld-hinweis">Erscheint erst, wenn ein Stundenplan eingetragen ist.</p>
      ) : liste.length === 0 ? (
        <p className="feld-hinweis">Noch keine Abende. Der Check erscheint ab 16 Uhr vor jedem Schultag auf der Startseite.</p>
      ) : (
        <>
          <p className="c-ohne-rand">
            <strong>
              {gemacht} von {liste.length}
            </strong>{' '}
            Schulabenden in den letzten 14 Tagen erledigt · Serie: <strong>{serie}</strong> {serie === 1 ? 'Abend' : 'Abende'}
          </p>
          <ul className="abend-eltern" aria-label="Schulabende der letzten 14 Tage">
            {liste.map((a) => (
              <li key={a.datum} className={a.erledigt ? 'ja' : 'nein'} title={datumLang(a.datum)}>
                <span aria-hidden="true">{a.erledigt ? <Icon name="haken" groesse={16} /> : <Icon name="kreuz" groesse={16} />}</span>
                <span className="abend-eltern-tag">{Number(a.datum.slice(8))}.</span>
                <span className="sr-only">{datumLang(a.datum)}: {a.erledigt ? 'erledigt' : 'nicht gemacht'}</span>
              </li>
            ))}
          </ul>
          <p className="feld-hinweis">Erscheint ab 16 Uhr vor jedem Schultag. Ein verpasster Abend pro Woche lässt die Serie nicht reißen.</p>
        </>
      )}
    </section>
  );
}

function probeTitel(ziel: string): string {
  const [art, id] = ziel.split(':');
  return art === 'modul' ? (findeModul(id)?.titel ?? id) : 'Klassenarbeit';
}

function FokusEinstellung() {
  const [min, setMin] = useState(fokusMinuten());
  return (
    <section className="c-karte">
      <span className="c-label">Fokus-Timer</span>
      <p className="c-label-text c-ohne-rand">Nach so vielen Minuten Üben kommt eine kurze Pause (2 Min). Gilt für dieses Gerät.</p>
      <div className="c-umschalter" role="group" aria-label="Minuten bis zur Pause">
        {FOKUS_AUSWAHL.map((n) => (
          <button
            key={n}
            type="button"
            className={min === n ? 'an' : ''}
            aria-pressed={min === n}
            onClick={() => {
              setzeFokusMinuten(n);
              setMin(n);
            }}
          >
            {n === 0 ? 'Aus' : `${n} Min`}
          </button>
        ))}
      </div>
    </section>
  );
}

function TippEinstellung() {
  const [s, setS] = useState(tippWarten());
  return (
    <section className="c-karte">
      <span className="c-label">Tipps</span>
      <p className="c-label-text c-ohne-rand">
        Erst selbst nachdenken: So lange muss eine Aufgabe offen sein, bevor es den ersten Tipp gibt. Jeder weitere Tipp und die Lösung kommen nach der Hälfte der Zeit. Gilt für dieses Gerät.
      </p>
      <div className="c-umschalter" role="group" aria-label="Wartezeit bis zum ersten Tipp">
        {TIPP_WARTEN_AUSWAHL.map((n) => (
          <button
            key={n}
            type="button"
            className={s === n ? 'an' : ''}
            aria-pressed={s === n}
            onClick={() => {
              setzeTippWarten(n);
              setS(n);
            }}
          >
            {n === 0 ? 'Sofort' : `${n} s`}
          </button>
        ))}
      </div>
    </section>
  );
}

function ModulZuruecksetzen({ p, antworten, onFertig }: { p: Profil; antworten: Antwort[]; onFertig: () => void }) {
  const [modulId, setModulId] = useState('');
  const [fragen, setFragen] = useState(false);
  const [erledigt, setErledigt] = useState<string | null>(null);
  const geuebt = new Set(antworten.map((a) => a.modulId));
  const auswahl = alleModule.filter((m) => geuebt.has(m.id));
  const modul = findeModul(modulId);

  return (
    <section className="c-karte">
      <span className="c-label">Modul zurücksetzen</span>
      <p className="c-label-text c-ohne-rand">
        Löscht Fortschritt, Fehlerheft, Lernzeit und Probearbeiten eines Themas für {p.avatar} {p.name}. Kann nicht rückgängig gemacht werden.
      </p>
      {erledigt && <p className="c-erfolg-zeile c-ohne-rand">„{erledigt}“ wurde zurückgesetzt.</p>}
      {auswahl.length === 0 ? (
        <p>Noch kein Thema geübt.</p>
      ) : (
        <>
          <select
            className="eingabe"
            value={modulId}
            onChange={(e) => {
              setModulId(e.target.value);
              setFragen(false);
              setErledigt(null);
            }}
            aria-label="Thema"
          >
            <option value="">Thema wählen …</option>
            {auswahl.map((m) => (
              <option key={m.id} value={m.id}>
                {m.fach}: {m.titel}
              </option>
            ))}
          </select>
          {modul && !fragen && (
            <div className="knopf-reihe">
              <button type="button" className="knopf gefahr" onClick={() => setFragen(true)}>
                Zurücksetzen …
              </button>
            </div>
          )}
          {modul && fragen && (
            <div className="zuruecksetzen-frage" role="alertdialog" aria-label="Wirklich zurücksetzen?">
              <p>
                <strong>Wirklich „{modul.titel}“ zurücksetzen?</strong>
              </p>
              <div className="knopf-reihe">
                <button
                  type="button"
                  className="knopf gefahr"
                  onClick={async () => {
                    await setzeModulZurueck(p.id, modul.id);
                    setErledigt(modul.titel);
                    setModulId('');
                    setFragen(false);
                    onFertig();
                  }}
                >
                  Ja, zurücksetzen
                </button>
                <button type="button" className="knopf" onClick={() => setFragen(false)} autoFocus>
                  Abbrechen
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
}
