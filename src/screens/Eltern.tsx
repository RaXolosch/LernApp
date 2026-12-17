// Eltern-Bereich: hinter einer 4-stelligen PIN. Übersicht pro Kind und Einstellungen.
import { useEffect, useState } from 'react';
import { findeModul, module as alleModule } from '../lib/content';
import {
  alleAntworten,
  arbeitenVon,
  db,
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
  PIN_LAENGE,
  pinZuEinfach,
  pruefeErsatz,
  pruefePin,
  schutzAnlegen,
  speichereSchutz,
  type ElternSchutz,
} from '../lib/elternpin';
import { letzteTage, prozent, quoteProFach, schwierigeRegeln } from '../lib/elternstatistik';
import { fachStil, fachVars } from '../lib/faecher';
import { FOKUS_AUSWAHL, fokusMinuten, setzeFokusMinuten } from '../lib/fokus';
import { datumLang } from '../lib/kalender';
import { dauerText, tagIso, zeitFuerModule, type LernEintrag } from '../lib/lernzeit';
import { serieBis, tagesziel, zeitProTag, zielTage } from '../lib/belohnung';
import type { Klassenarbeit } from '../lib/types';

type Props = { profil: Profil; onSicherung: () => void; onZurueck: () => void };

const TAG = 86_400_000;

// ---------- PIN-Tastenfeld ----------

function PinFeld({ titel, hinweis, fehler, gesperrt, onFertig }: { titel: string; hinweis?: string; fehler?: string; gesperrt?: boolean; onFertig: (pin: string) => void }) {
  const [pin, setPin] = useState('');

  const tippe = (z: string) => {
    if (gesperrt || pin.length >= PIN_LAENGE) return;
    const neu = pin + z;
    setPin(neu);
    // kurz alle Punkte zeigen, dann prüfen
    if (neu.length === PIN_LAENGE)
      setTimeout(() => {
        setPin('');
        onFertig(neu);
      }, 150);
  };

  useEffect(() => {
    const taste = (e: KeyboardEvent) => {
      if (/^\d$/.test(e.key)) tippe(e.key);
      else if (e.key === 'Backspace') setPin((alt) => alt.slice(0, -1));
    };
    window.addEventListener('keydown', taste);
    return () => window.removeEventListener('keydown', taste);
  });

  return (
    <section className="karte pin-karte" aria-label={titel}>
      <h2>{titel}</h2>
      {hinweis && <p className="feld-hinweis">{hinweis}</p>}
      <div className="pin-punkte" aria-label={`${pin.length} von ${PIN_LAENGE} Ziffern`}>
        {Array.from({ length: PIN_LAENGE }, (_, i) => (
          <span key={i} className={'pin-punkt' + (i < pin.length ? ' voll' : '')} />
        ))}
      </div>
      <p className="pin-fehler" role="alert">
        {fehler ?? ' '}
      </p>
      <div className="pin-tasten">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((z) => (
          <button key={z} type="button" className="knopf pin-taste" onClick={() => tippe(z)} disabled={gesperrt}>
            {z}
          </button>
        ))}
        <span />
        <button type="button" className="knopf pin-taste" onClick={() => tippe('0')} disabled={gesperrt}>
          0
        </button>
        <button type="button" className="knopf pin-taste leise" onClick={() => setPin((a) => a.slice(0, -1))} aria-label="Löschen" disabled={gesperrt}>
          ⌫
        </button>
      </div>
    </section>
  );
}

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
    <header className="kopf">
      <button type="button" className="knopf klein leise" onClick={onZurueck}>
        ← Zurück
      </button>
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
      <section className="karte">
        <h2>🔑 Ersatz-Code aufschreiben</h2>
        <p>Falls ihr die PIN vergesst, kommt ihr mit diesem Code wieder hinein. Er wird nur jetzt angezeigt.</p>
        <p className="ersatz-code">{ersatzCode}</p>
        <p className="feld-hinweis">Am besten aufschreiben und nicht beim iPad aufbewahren.</p>
        <button type="button" className="knopf haupt gross" onClick={() => setZugang('offen')}>
          Aufgeschrieben – weiter
        </button>
      </section>
    );
  } else if (zugang === 'pin' && schutz) {
    inhalt = (
      <>
        <PinFeld
          titel="🔒 Eltern-PIN"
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
        <button type="button" className="knopf klein leise" onClick={() => setZugang('vergessen')}>
          PIN vergessen?
        </button>
      </>
    );
  } else if (zugang === 'vergessen' && schutz) {
    inhalt = (
      <form
        className="karte"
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
        <h2>🔑 Ersatz-Code eingeben</h2>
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
        <button type="button" className="knopf klein leise" onClick={() => setZugang('offen')}>
          Abbrechen
        </button>
      </>
    );
  } else {
    inhalt = <ElternInhalt startProfil={profil} onSicherung={onSicherung} onPinAendern={() => setZugang('aendern')} />;
  }

  return (
    <main className="seite schmal eltern-seite">
      {zurueck}
      <h1>👪 Eltern-Bereich</h1>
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
    Promise.all([lernzeitEintraege(p.id), alleAntworten(p.id), arbeitenVon(p.id), probearbeitenVon(p.id)]).then(([eintraege, antworten, arbeiten, probe]) => {
      if (aktiv) setDaten({ profilId: p.id, eintraege, antworten, arbeiten, probe });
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
        <div className="knopf-reihe eltern-profile" role="group" aria-label="Kind auswählen">
          {profile.map((x) => (
            <button key={x.id} type="button" className={'knopf' + (x.id === p.id ? ' haupt' : '')} aria-pressed={x.id === p.id} onClick={() => {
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
        <p className="feld-hinweis">Lädt …</p>
      )}

      <h2>⚙️ Einstellungen</h2>
      <FokusEinstellung />
      {d && <ModulZuruecksetzen key={p.id} p={p} antworten={d.antworten} onFertig={() => setNeuLaden((n) => n + 1)} />}
      <section className="karte">
        <h3>Sicherheit und Daten</h3>
        <div className="knopf-reihe">
          <button type="button" className="knopf" onClick={onPinAendern}>
            🔒 PIN ändern
          </button>
          <button type="button" className="knopf" onClick={onSicherung}>
            💾 Datensicherung
          </button>
        </div>
        <p className="feld-hinweis">Profile bearbeiten oder löschen: auf der Startseite „Profil wechseln“ → „⚙️ Bearbeiten“.</p>
      </section>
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

  const kommend = d.arbeiten.filter((a) => a.datum >= heute);
  const benotet = d.arbeiten.filter((a) => a.datum < heute && typeof a.note === 'number').reverse();
  const ab14 = tagIso(jetzt - 14 * TAG);

  return (
    <>
      <div className="stat-kacheln">
        <div className="karte stat-kachel">
          <span className="stat-label">Lernzeit diese 7 Tage</span>
          <span className="stat-wert">{dauerText(woche)}</span>
        </div>
        <div className="karte stat-kachel">
          <span className="stat-label">Übungstage (letzte 14)</span>
          <span className="stat-wert">{geuebteTage} von 14</span>
        </div>
        <div className="karte stat-kachel">
          <span className="stat-label">Serie (Ziel {tagesziel(p, heute)} Min/Tag)</span>
          <span className="stat-wert">
            🔥 {serie.laenge} {serie.laenge === 1 ? 'Tag' : 'Tage'}
          </span>
        </div>
      </div>

      <section className="karte stat-woche">
        <h2>Lernzeit der letzten 14 Tage</h2>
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

      <section className="karte">
        <h2>Trefferquote pro Fach</h2>
        <p className="feld-hinweis">Letzte 30 Tage, alle Übungsrunden und Probearbeiten.</p>
        {faecher.length === 0 ? (
          <p>Noch keine Antworten in den letzten 30 Tagen.</p>
        ) : (
          <ul className="quote-liste">
            {faecher.map(([fach, q]) => (
              <li key={fach} className="fach-thema" style={fachVars(fach)}>
                <span className="quote-fach">
                  {fachStil(fach).icon} {fach}
                </span>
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

      <section className="karte">
        <h2>Da hakt es noch</h2>
        {schwer.length === 0 ? (
          <p className="feld-hinweis">Keine Regel mit auffällig vielen Fehlern in den letzten 30 Tagen. 👍</p>
        ) : (
          <ul className="schwer-liste">
            {schwer.map((r) => {
              const m = findeModul(r.modulId);
              const regel = m?.regeln.find((x) => x.id === r.regelId);
              return (
                <li key={`${r.modulId}|${r.regelId}`}>
                  <span>
                    {m ? fachStil(m.fach).icon : ''} <strong>{regel?.titel ?? r.regelId}</strong>
                    <br />
                    <span className="feld-hinweis">{m?.titel ?? r.modulId}</span>
                  </span>
                  <span className="schwer-wert">
                    {r.richtig} von {r.gesamt} richtig
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="karte">
        <h2>Klassenarbeiten</h2>
        {kommend.length === 0 && benotet.length === 0 && <p className="feld-hinweis">Noch keine Arbeiten im Kalender eingetragen.</p>}
        {kommend.map((a) => {
          const ms = zeitFuerModule(d.eintraege, a.module, ab14);
          return (
            <p key={a.id} className="eltern-arbeit">
              <span>
                {fachStil(a.fach).icon} <strong>{a.titel}</strong> · {datumLang(a.datum)}
              </span>
              <span className="feld-hinweis">{ms > 0 ? `in 14 Tagen ${dauerText(ms)} geübt` : 'noch nicht geübt'}</span>
            </p>
          );
        })}
        {benotet.map((a) => (
          <p key={a.id} className="eltern-arbeit">
            <span>
              {fachStil(a.fach).icon} {a.titel} · {datumLang(a.datum)}
            </span>
            <strong>Note {a.note}</strong>
          </p>
        ))}
        {d.probe.length > 0 && (
          <>
            <h3>Letzte Probearbeiten</h3>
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
    </>
  );
}

function probeTitel(ziel: string): string {
  const [art, id] = ziel.split(':');
  return art === 'modul' ? (findeModul(id)?.titel ?? id) : 'Klassenarbeit';
}

function FokusEinstellung() {
  const [min, setMin] = useState(fokusMinuten());
  return (
    <section className="karte">
      <h3>⏱️ Fokus-Timer</h3>
      <p className="feld-hinweis">Nach so vielen Minuten Üben kommt eine kurze Pause (2 Min). Gilt für dieses Gerät.</p>
      <div className="knopf-reihe" role="group" aria-label="Minuten bis zur Pause">
        {FOKUS_AUSWAHL.map((n) => (
          <button
            key={n}
            type="button"
            className={'knopf' + (min === n ? ' haupt' : '')}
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

function ModulZuruecksetzen({ p, antworten, onFertig }: { p: Profil; antworten: Antwort[]; onFertig: () => void }) {
  const [modulId, setModulId] = useState('');
  const [fragen, setFragen] = useState(false);
  const [erledigt, setErledigt] = useState<string | null>(null);
  const geuebt = new Set(antworten.map((a) => a.modulId));
  const auswahl = alleModule.filter((m) => geuebt.has(m.id));
  const modul = findeModul(modulId);

  return (
    <section className="karte">
      <h3>↺ Modul zurücksetzen</h3>
      <p className="feld-hinweis">
        Löscht Fortschritt, Fehlerheft, Lernzeit und Probearbeiten eines Themas für {p.avatar} {p.name}. Kann nicht rückgängig gemacht werden.
      </p>
      {erledigt && <p className="zuruecksetzen-ok">✓ „{erledigt}“ wurde zurückgesetzt.</p>}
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
