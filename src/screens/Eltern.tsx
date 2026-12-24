// Eltern-Bereich: hinter einer 4-stelligen PIN. Übersicht pro Kind und Einstellungen.
import { sterneFuer } from '../lib/wochencheck';
import { useEffect, useRef, useState } from 'react';
import { Icon } from '../components/Icon';
import { PinFeld } from '../components/PinFeld';
import { findeModul, module as alleModule } from '../lib/content';
import {
  alleAntworten,
  aendereProfil,
  arbeitenVon,
  db,
  letzteSicherung,
  setzeNoteFuer,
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
  elternPauseVorbei,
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
import { FOKUS_AUSWAHL, fokusMinuten } from '../lib/fokus';
import { setzeTippWarten, TIPP_WARTEN_AUSWAHL, tippWarten } from '../lib/tipps';
import { datumLang, heuteIso } from '../lib/kalender';
import { buecherFuer } from '../lib/content';
import { leseSeiten, themenFuerSeiten, unbekannteKuerzel, wochenplanAktiv } from '../lib/buecher';
import { dauerText, tagIso, zeitFuerModule, type LernEintrag } from '../lib/lernzeit';
import { serieBis, tagesziel, TAGESZIEL_AUSWAHL, zielAendern, zeitProTag, zielTage } from '../lib/belohnung';
import { abendSerie, letzteSchulabende } from '../lib/abendcheck';
import { istSchulfrei } from '../lib/ferien';
import { setzeTon, tonAn } from '../lib/freischalten';
import { gesamtSchnitt, notenProFach, schnittText } from '../lib/notenschnitt';
import { ProfilFormular } from '../components/ProfilFormular';
import { istGrundschule, schuljahr } from '../lib/profil';
import type { Klassenarbeit } from '../lib/types';
import { Knopf } from '../components/Knopf';
import { TicketEinstellungen, TicketEltern } from '../components/TicketEltern';

type Props = { profil: Profil; onSicherung: () => void; onZurueck: () => void; onProfilAendern?: (p: Profil) => void };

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

export function Eltern({ profil, onSicherung, onZurueck, onProfilAendern }: Props) {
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

  // Nach 5 Minuten ohne Eingabe wieder nach der PIN fragen (auch wenn die App solange im Hintergrund war)
  const offen = zugang === 'offen' || zugang === 'aendern';
  const letzteEingabe = useRef(0);
  useEffect(() => {
    if (!offen) return;
    letzteEingabe.current = Date.now();
    const pruefe = () => {
      if (!elternPauseVorbei(letzteEingabe.current, Date.now())) return false;
      setFehler(undefined);
      setZugang('pin');
      return true;
    };
    const eingabe = () => {
      if (!pruefe()) letzteEingabe.current = Date.now();
    };
    const arten = ['pointerdown', 'keydown', 'scroll'];
    for (const a of arten) window.addEventListener(a, eingabe, { capture: true, passive: true });
    document.addEventListener('visibilitychange', pruefe);
    const t = setInterval(pruefe, 10_000);
    return () => {
      for (const a of arten) window.removeEventListener(a, eingabe, { capture: true });
      document.removeEventListener('visibilitychange', pruefe);
      clearInterval(t);
    };
  }, [offen]);

  const merke = (s: ElternSchutz) => {
    speichereSchutz(s);
    setSchutz(s);
  };

  const zurueck = (
    <div className="row">
      <Knopf k="sm nc" onClick={onZurueck}>
        <Icon name="zurueck" groesse={18} />
        Zurück zur App
      </Knopf>
    </div>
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
        <Knopf type="button" k="pri" className="c-fuss-haupt" onClick={() => setZugang('offen')}>
          Aufgeschrieben – weiter
        </Knopf>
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
        <Knopf type="button" k="nc" className="c-pin-link" onClick={() => setZugang('vergessen')}>
          PIN vergessen?
        </Knopf>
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
          <Knopf type="submit" k="pri" disabled={ersatzNormal(ersatzEingabe).length !== 8}>
            Prüfen
          </Knopf>
          <Knopf
            type="button"
           
            onClick={() => {
              setFehler(undefined);
              setZugang('pin');
            }}
          >
            Abbrechen
          </Knopf>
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
        <Knopf type="button" k="nc" className="c-pin-link" onClick={() => setZugang('offen')}>
          Abbrechen
        </Knopf>
      </>
    );
  } else {
    inhalt = (
      <ElternInhalt startProfil={profil} onSicherung={onSicherung} onPinAendern={() => setZugang('aendern')} onSperren={onZurueck} onProfilAendern={onProfilAendern} />
    );
  }

  return (
    <main className="seite c-seite eltern-seite">
      {zugang !== 'offen' && zurueck}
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

const REITER = ['Übersicht', 'Noten', 'Arbeiten', 'Profile', 'Daten'] as const;
type Reiter = (typeof REITER)[number];

function ElternInhalt({
  startProfil,
  onSicherung,
  onPinAendern,
  onSperren,
  onProfilAendern,
}: {
  startProfil: Profil;
  onSicherung: () => void;
  onPinAendern: () => void;
  onSperren: () => void;
  onProfilAendern?: (p: Profil) => void;
}) {
  const [profile, setProfile] = useState<Profil[]>([]);
  const [p, setP] = useState<Profil>(startProfil);
  const [daten, setDaten] = useState<Daten | null>(null);
  const [neuLaden, setNeuLaden] = useState(0);
  const [tagGewaehlt, setTagGewaehlt] = useState<number | null>(null);
  const [reiter, setReiter] = useState<Reiter>('Übersicht');

  useEffect(() => {
    db.profile.toArray().then(setProfile);
  }, [neuLaden]);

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
  const neu = () => setNeuLaden((n) => n + 1);

  const reiterKnoepfe = (
    <>
      {REITER.map((r) => (
        <Knopf key={r} k={'sm nc' + (r === reiter ? ' sel' : '')} aria-pressed={r === reiter} onClick={() => setReiter(r)}>
          {r}
        </Knopf>
      ))}
    </>
  );

  return (
    <>
      <header className="card hdr c-seiten-kopf el-kopf">
        <Knopf k="sm nc" onClick={onSperren}>
          <Icon name="zurueck" groesse={18} />
          Zurück
        </Knopf>
        <div className="t">
          <div className="cap ell">Eltern-Bereich · {p.name}</div>
          <h1 className="ell">{reiter === 'Daten' ? 'Daten & Sicherung' : reiter}</h1>
        </div>
        <div className="acts">
          <div className="row pq el-reiter" role="group" aria-label="Bereich">
            {reiterKnoepfe}
          </div>
          <Knopf k="sm nc" onClick={onSperren} aria-label="Sperren">
            <Icon name="schloss" />
            <span className="lab">Sperren</span>
          </Knopf>
        </div>
      </header>
      <div className="ph row el-reiter el-reiter-unten" role="group" aria-label="Bereich">
        {reiterKnoepfe}
      </div>

      {profile.length > 1 && (
        <div className="row el-kinder" role="group" aria-label="Kind auswählen">
          {profile.map((x) => (
            <button
              key={x.id}
              type="button"
              className={'chip' + (x.id === p.id ? ' on' : '')}
              aria-pressed={x.id === p.id}
              onClick={() => {
                setP(x);
                setTagGewaehlt(null);
              }}
            >
              <span aria-hidden="true">{x.avatar}</span> {x.name}
            </button>
          ))}
        </div>
      )}

      {!d ? (
        <p className="muted">Lädt …</p>
      ) : reiter === 'Übersicht' ? (
        <>
          <Uebersicht p={p} d={d} tagGewaehlt={tagGewaehlt} onTag={setTagGewaehlt} onReiter={setReiter} />
          {istGrundschule(p) && (
            <WochenplanEingabe
              key={p.id}
              p={p}
              onGespeichert={(x) => {
                if (x.id === startProfil.id) onProfilAendern?.(x);
                setP(x);
                neu();
              }}
            />
          )}
          <section className="card el-einstellungen">
            <div className="cap">Einstellungen</div>
            <TageszielEinstellung
              p={p}
              onGespeichert={(x) => {
                if (x.id === startProfil.id) onProfilAendern?.(x);
                setP(x);
                neu();
              }}
            />
            <FokusEinstellung
              p={p}
              onGespeichert={(x) => {
                if (x.id === startProfil.id) onProfilAendern?.(x);
                setP(x);
                neu();
              }}
            />
            <TicketEinstellungen
              p={p}
              onGespeichert={(x) => {
                if (x.id === startProfil.id) onProfilAendern?.(x);
                setP(x);
                neu();
              }}
            />
            <TippEinstellung />
            <TonEinstellung />
            <div className="row el-knoepfe">
              <Knopf k="sm" onClick={onPinAendern}>
                <Icon name="schloss" /> PIN ändern
              </Knopf>
              <Knopf k="sm" onClick={onSicherung}>
                <Icon name="speichern" /> Jetzt sichern
              </Knopf>
            </div>
          </section>
        </>
      ) : reiter === 'Noten' ? (
        <NotenReiter p={p} aktivId={startProfil.id} arbeiten={d.arbeiten} onGeaendert={neu} />
      ) : reiter === 'Arbeiten' ? (
        <ArbeitenReiter d={d} />
      ) : reiter === 'Profile' ? (
        <ProfileReiter
          profile={profile}
          aktivId={startProfil.id}
          onGeaendert={(x) => {
            if (x && x.id === startProfil.id) onProfilAendern?.(x);
            if (x && x.id === p.id) setP(x);
            neu();
          }}
        />
      ) : (
        <DatenReiter p={p} d={d} onSicherung={onSicherung} onFertig={neu} />
      )}
    </>
  );
}

function Uebersicht({ p, d, tagGewaehlt, onTag, onReiter }: { p: Profil; d: Daten; tagGewaehlt: number | null; onTag: (i: number) => void; onReiter: (r: Reiter) => void }) {
  const jetzt = Date.now();
  const heute = tagIso(jetzt);
  const proTag = zeitProTag(d.eintraege);
  const tage = letzteTage(proTag, heute, 14);
  const woche = tage.slice(-7).reduce((s, t) => s + t.ms, 0);
  const serie = serieBis(
    zielTage(proTag, (tag) => tagesziel(p, tag)),
    heute,
    (tag) => istSchulfrei(tag, p.bundesland),
  );
  const max = Math.max(...tage.map((t) => t.ms), 1);
  const zeige = tagGewaehlt ?? tage.length - 1;

  const seit30 = jetzt - 30 * TAG;
  const fachVon = (id: string) => findeModul(id)?.fach;
  const faecher = [...quoteProFach(d.antworten, fachVon, seit30).entries()].sort((a, b) => b[1].gesamt - a[1].gesamt);
  const schwer = schwierigeRegeln(d.antworten, seit30);
  const gesamtQuote = faecher.reduce((s, [, q]) => ({ richtig: s.richtig + q.richtig, gesamt: s.gesamt + q.gesamt }), { richtig: 0, gesamt: 0 });

  const offen = d.arbeiten.filter((a) => a.datum < heute && typeof a.note !== 'number');
  const sicherung = letzteSicherung();

  return (
    <>
      <div className="g4 el-kacheln">
        <section className="card tight">
          <div className="cap">Diese Woche</div>
          <div className="num ell">{dauerText(woche)}</div>
          <div className="small dim">
            an {tage.slice(-7).filter((t) => t.ms > 0).length} von 7 Tagen gelernt · Serie {serie.laenge}
          </div>
        </section>
        <section className="card tight">
          <div className="cap">Richtig</div>
          <div className="num ell ok">{gesamtQuote.gesamt ? `${prozent(gesamtQuote)} %` : '–'}</div>
          <div className="small dim">ohne Hilfe, letzte 30 Tage</div>
        </section>
        <button type="button" className={'card tight el-kachel-knopf' + (offen.length ? ' hot' : '')} onClick={() => onReiter('Noten')}>
          <div className={'cap' + (offen.length ? ' o' : '')}>Zu erledigen</div>
          <div className="num ell">{offen.length === 0 ? 'Alles erledigt' : offen.length === 1 ? '1 Note' : `${offen.length} Noten`}</div>
          <div className="small dim ell">{offen[0] ? `${offen[0].fach} vom ${kurzDatum(offen[0].datum)}` : 'keine Note offen'}</div>
        </button>
        <section className="card tight">
          <div className="cap">Sicherung</div>
          <div className="num ell">{sicherung ? vorTagen(sicherung, jetzt) : 'noch nie'}</div>
          <div className={'small ' + (!sicherung || jetzt - sicherung > 7 * TAG ? 'o' : 'dim')}>
            {!sicherung || jetzt - sicherung > 7 * TAG ? 'bald neu sichern' : 'alles gut'}
          </div>
        </section>
      </div>

      <TicketEltern p={p} />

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

      </div>
    </>
  );
}

/** Abend-Check: Serie und die Schulabende der letzten 14 Tage. */
function AbendUebersicht({ p, abende, erster, heute }: { p: Profil; abende: Set<string>; erster?: string; heute: string }) {
  const liste = letzteSchulabende(abende, p.stundenplan, heute, 14, erster ?? heute, p.bundesland);
  const serie = abendSerie(abende, p.stundenplan, heute, p.bundesland).laenge;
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

/** Wochen-Check und Wissens-Check geben Sterne, keine Note. */
const mitSternen = (ziel: string) => /^(woche|check):/.test(ziel);

function probeTitel(ziel: string): string {
  const [art, id] = ziel.split(':');
  return art === 'modul' ? (findeModul(id)?.titel ?? id) : art === 'check' ? `Check: ${findeModul(id)?.titel ?? id}` : art === 'woche' ? 'Wochen-Check' : 'Klassenarbeit';
}

/** Grundschule: Seiten aus dem Wochenplan eintragen – die App ordnet sie den Themen im Buch zu. */
function WochenplanEingabe({ p, onGespeichert }: { p: Profil; onGespeichert: (p: Profil) => void }) {
  const [text, setText] = useState(p.wochenplan?.text ?? '');
  const buecher = buecherFuer(p.klasse);
  const angaben = leseSeiten(text);
  const treffer = themenFuerSeiten(buecher, angaben);
  const unbekannt = unbekannteKuerzel(buecher, angaben);
  const heute = heuteIso(Date.now());
  const aktiv = wochenplanAktiv(p.wochenplan?.datum, heute);
  const kuerzel = buecher.flatMap((b) => Object.entries(b.kuerzel).map(([k, name]) => `${k} = ${name} ${b.fach}`));
  const speichern = async (wochenplan?: Profil['wochenplan']) => {
    const neu = { ...p, wochenplan };
    await aendereProfil(neu);
    onGespeichert(neu);
  };

  return (
    <section className="card wp-karte" aria-label="Wochenplan der Schule">
      <div className="cap">Wochenplan der Schule</div>
      <p className="small muted">
        Tragen Sie die Seiten aus dem Wochenplan ein. {p.name} sieht dann eine Woche lang auf der Startseite, welche Themen dran sind, und kann sie gleich üben.
      </p>
      {buecher.length === 0 ? (
        <p className="small dim">Für Klasse {p.klasse} sind noch keine Schulbücher hinterlegt.</p>
      ) : (
        <>
          <p className="small dim">Kürzel: {kuerzel.join(' · ')}</p>
          <input
            className="inp"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="z. B. MB S. 56–59, AH 33, F&F S. 52"
            autoComplete="off"
            autoCorrect="off"
            aria-label="Seiten aus dem Wochenplan"
          />
          {text.trim() && (
            <div className="wp-vorschau">
              {treffer.length === 0 ? (
                <span className="small dim">Noch kein Thema erkannt – Kürzel und Seitenzahl angeben, z. B. „MB 56“.</span>
              ) : (
                <ul className="wp-liste">
                  {treffer.map(({ buch, thema }) => (
                    <li key={buch.id + thema.titel}>
                      <span className="small dim">{buch.fach} · </span>
                      {thema.titel}
                      {thema.module.length === 0 && <span className="small dim"> (noch kein Übungsmodul)</span>}
                    </li>
                  ))}
                </ul>
              )}
              {unbekannt.length > 0 && <span className="small dim">Unbekanntes Kürzel: {unbekannt.join(', ')}</span>}
            </div>
          )}
          <div className="row el-knoepfe">
            <Knopf k="sm" disabled={!text.trim() || treffer.length === 0} onClick={() => void speichern({ text: text.trim(), datum: heute })}>
              <Icon name="speichern" /> Speichern
            </Knopf>
            {p.wochenplan && (
              <Knopf
                k="sm nc"
                onClick={() => {
                  setText('');
                  void speichern(undefined);
                }}
              >
                Entfernen
              </Knopf>
            )}
            {p.wochenplan && (
              <span className="small dim">
                Eingetragen am {datumLang(p.wochenplan.datum)} · {aktiv ? 'wird angezeigt' : 'abgelaufen'}
              </span>
            )}
          </div>
        </>
      )}
    </section>
  );
}

function TageszielEinstellung({ p, onGespeichert }: { p: Profil; onGespeichert: (p: Profil) => void }) {
  const heute = tagIso(Date.now());
  const ziel = tagesziel(p, heute);
  return (
    <div className="el-zeile">
      <div className="grow">
        <div className="el-zeile-titel">Tagesziel</div>
        <div className="small dim">So viele Minuten soll {p.name} jeden Tag üben. Ein neues Ziel gilt ab heute.</div>
      </div>
      <div className="row el-chips" role="group" aria-label="Tagesziel in Minuten">
        {TAGESZIEL_AUSWAHL.map((n) => (
          <button
            key={n}
            type="button"
            className={'chip' + (ziel === n ? ' on' : '')}
            aria-pressed={ziel === n}
            onClick={() => {
              const x = { ...p, tageszielVerlauf: zielAendern(p.tageszielVerlauf, heute, n) };
              void aendereProfil(x).then(() => onGespeichert(x));
            }}
          >
            {n} Min
          </button>
        ))}
      </div>
    </div>
  );
}

function FokusEinstellung({ p, onGespeichert }: { p: Profil; onGespeichert: (p: Profil) => void }) {
  const min = fokusMinuten(p);
  return (
    <div className="el-zeile">
      <div className="grow">
        <div className="el-zeile-titel">Fokus-Timer</div>
        <div className="small dim">Nach so vielen Minuten Üben kommt eine kurze Pause (2 Min). Gilt nur für {p.name}.</div>
      </div>
      <div className="row el-chips" role="group" aria-label="Minuten bis zur Pause">
        {FOKUS_AUSWAHL.map((n) => (
          <button
            key={n}
            type="button"
            className={'chip' + (min === n ? ' on' : '')}
            aria-pressed={min === n}
            onClick={() => {
              const x = { ...p, fokusMinuten: n };
              void aendereProfil(x).then(() => onGespeichert(x));
            }}
          >
            {n === 0 ? 'Aus' : `${n} Min`}
          </button>
        ))}
      </div>
    </div>
  );
}

function TippEinstellung() {
  const [s, setS] = useState(tippWarten());
  return (
    <div className="el-zeile">
      <div className="grow">
        <div className="el-zeile-titel">Erster Tipp nach</div>
        <div className="small dim">So lange muss eine Aufgabe offen sein, bevor es den ersten Tipp gibt. Mit Tipp zählt eine Antwort halb. Gilt für dieses Gerät.</div>
      </div>
      <div className="row el-chips" role="group" aria-label="Wartezeit bis zum ersten Tipp">
        {TIPP_WARTEN_AUSWAHL.map((n) => (
          <button
            key={n}
            type="button"
            className={'chip' + (s === n ? ' on' : '')}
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
    </div>
  );
}

function TonEinstellung() {
  const [an, setAn] = useState(tonAn());
  const setzen = (x: boolean) => {
    setzeTon(x);
    setAn(x);
  };
  return (
    <div className="el-zeile">
      <div className="grow">
        <div className="el-zeile-titel">Klänge bei Abzeichen</div>
        <div className="small dim">Kurze Töne, wenn ein Abzeichen freigeschaltet wird. Gilt für dieses Gerät.</div>
      </div>
      <div className="row el-chips" role="group" aria-label="Klänge bei Abzeichen">
        <button type="button" className={'chip' + (!an ? ' on' : '')} aria-pressed={!an} onClick={() => setzen(false)}>
          Aus
        </button>
        <button type="button" className={'chip' + (an ? ' on' : '')} aria-pressed={an} onClick={() => setzen(true)}>
          An
        </button>
      </div>
    </div>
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
    <section className="card badc">
      <div className="cap bad">Modul zurücksetzen</div>
      <p className="small muted">
        Löscht Fortschritt, Fehlerheft, Lernzeit und Probearbeiten eines Themas für {p.avatar} {p.name}. Kann nicht rückgängig gemacht werden.
      </p>
      {erledigt && <p className="small ok">„{erledigt}“ wurde zurückgesetzt.</p>}
      {auswahl.length === 0 ? (
        <p>Noch kein Thema geübt.</p>
      ) : (
        <>
          <select
            className="inp"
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
              <Knopf k="sm nc badb" onClick={() => setFragen(true)}>
                Zurücksetzen …
              </Knopf>
            </div>
          )}
          {modul && fragen && (
            <div className="zuruecksetzen-frage" role="alertdialog" aria-label="Wirklich zurücksetzen?">
              <p>
                <strong>Wirklich „{modul.titel}“ zurücksetzen?</strong>
              </p>
              <div className="knopf-reihe">
                <Knopf
                  type="button"
                  k="badb"
                  onClick={async () => {
                    await setzeModulZurueck(p.id, modul.id);
                    setErledigt(modul.titel);
                    setModulId('');
                    setFragen(false);
                    onFertig();
                  }}
                >
                  Ja, zurücksetzen
                </Knopf>
                <Knopf type="button" onClick={() => setFragen(false)} autoFocus>
                  Abbrechen
                </Knopf>
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
}

// ---------- Hilfen ----------

const kurzDatum = (iso: string) => `${iso.slice(8, 10)}.${iso.slice(5, 7)}.`;
const WT = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
const wtDatum = (iso: string) => {
  const [j, m, t] = iso.split('-').map(Number);
  return `${WT[new Date(j, m - 1, t).getDay()]} ${kurzDatum(iso)}`;
};

function vorTagen(zeit: number, jetzt: number): string {
  const tage = Math.floor((new Date(jetzt).setHours(0, 0, 0, 0) - new Date(zeit).setHours(0, 0, 0, 0)) / TAG);
  return tage <= 0 ? 'heute' : tage === 1 ? 'gestern' : `vor ${tage} Tagen`;
}

function wannText(iso: string, heute: string): string {
  const [j, m, t] = iso.split('-').map(Number);
  const [hj, hm, ht] = heute.split('-').map(Number);
  const tage = Math.round((new Date(j, m - 1, t).getTime() - new Date(hj, hm - 1, ht).getTime()) / TAG);
  return tage === 0 ? 'heute' : tage === 1 ? 'morgen' : tage > 1 ? `in ${tage} Tagen` : 'geschrieben';
}

// ---------- Reiter „Noten“ ----------

function NotenReiter({ p, aktivId, arbeiten, onGeaendert }: { p: Profil; aktivId: number; arbeiten: Klassenarbeit[]; onGeaendert: () => void }) {
  const heute = tagIso(Date.now());
  const faecher = notenProFach(arbeiten, heute);
  const gesamt = gesamtSchnitt(faecher);
  const offen = arbeiten.filter((a) => a.datum < heute && typeof a.note !== 'number');
  const [waehlen, setWaehlen] = useState<string | null>(null);

  const setzen = async (a: Klassenarbeit, note: number | undefined) => {
    await setzeNoteFuer(p.id, aktivId, a, note);
    setWaehlen(null);
    onGeaendert();
  };

  const notenWahl = (a: Klassenarbeit) => (
    <div className="row el-notenwahl" role="group" aria-label={`Note für ${a.titel}`}>
      {[1, 2, 3, 4, 5, 6].map((n) => (
        <Knopf key={n} k={'sm el-notenknopf' + (a.note === n ? ' sel' : '')} aria-pressed={a.note === n} onClick={() => setzen(a, n)}>
          {n}
        </Knopf>
      ))}
      {typeof a.note === 'number' && (
        <Knopf k="sm nc" onClick={() => setzen(a, undefined)}>
          Löschen
        </Knopf>
      )}
    </div>
  );

  if (faecher.length === 0)
    return (
      <section className="card leer">
        <div className="cap">Noch keine Noten</div>
        <p className="muted">Sobald {p.name} eine Arbeit im Kalender eingetragen und geschrieben hat, kann hier die Note eingetragen werden.</p>
      </section>
    );

  return (
    <div className="side el-noten">
      <section className="card" aria-label="Noten pro Fach">
        <div className="el-noten-tabelle">
          <span className="cap">Fach</span>
          <span className="cap">Noten (Klassenarbeiten)</span>
          <span className="cap el-rechts">Schnitt</span>
          {faecher.map((f) => (
            <div key={f.fach} className="el-noten-zeile fach-thema" style={fachVars(f.fach)}>
              <span className="row el-fach">
                <i className="fdot" />
                <span className="ell">{f.fach}</span>
              </span>
              <span className="row el-notenliste">
                {f.arbeiten.map((a) =>
                  typeof a.note === 'number' ? (
                    <button key={a.id} type="button" className="tag el-note" title={`${a.titel} · ${kurzDatum(a.datum)}`} onClick={() => setWaehlen(waehlen === a.id ? null : a.id)}>
                      {a.note}
                    </button>
                  ) : (
                    <button key={a.id} type="button" className="tag el-offen" onClick={() => setWaehlen(waehlen === a.id ? null : a.id)}>
                      offen
                    </button>
                  ),
                )}
              </span>
              <span className="num el-rechts el-schnitt">{schnittText(f.schnitt)}</span>
              {f.arbeiten.map((a) => waehlen === a.id && <div key={a.id} className="el-wahl-zeile">{a.titel} · {kurzDatum(a.datum)}{notenWahl(a)}</div>)}
            </div>
          ))}
        </div>
      </section>
      <div className="col">
        <section className="card">
          <div className="cap">Gesamtschnitt</div>
          <div className="big">{schnittText(gesamt.schnitt)}</div>
          <div className="small dim">aus {gesamt.anzahl} {gesamt.anzahl === 1 ? 'Note' : 'Noten'}</div>
        </section>
        {offen.length > 0 && (
          <section className="card hot">
            <div className="cap o">Offen</div>
            {offen.map((a) => (
              <div key={a.id} className="el-offen-eintrag">
                <div className="small">
                  {a.fach} · Arbeit vom {kurzDatum(a.datum)}
                </div>
                {notenWahl(a)}
              </div>
            ))}
          </section>
        )}
      </div>
    </div>
  );
}

// ---------- Reiter „Arbeiten“ ----------

function ArbeitenReiter({ d }: { d: Daten }) {
  const heute = tagIso(Date.now());
  const [filter, setFilter] = useState<'an' | 'ge' | 'alle'>('alle');
  const anstehend = d.arbeiten.filter((a) => a.datum >= heute);
  const geschrieben = d.arbeiten.filter((a) => a.datum < heute).reverse();
  const liste = filter === 'an' ? anstehend : filter === 'ge' ? geschrieben : [...anstehend, ...geschrieben];
  const ab14 = tagIso(Date.now() - 14 * TAG);

  return (
    <>
      <div className="row el-filter">
        <button type="button" className={'chip' + (filter === 'an' ? ' on' : '')} aria-pressed={filter === 'an'} onClick={() => setFilter('an')}>
          Anstehend {anstehend.length}
        </button>
        <button type="button" className={'chip' + (filter === 'ge' ? ' on' : '')} aria-pressed={filter === 'ge'} onClick={() => setFilter('ge')}>
          Geschrieben {geschrieben.length}
        </button>
        <button type="button" className={'chip' + (filter === 'alle' ? ' on' : '')} aria-pressed={filter === 'alle'} onClick={() => setFilter('alle')}>
          Alle
        </button>
        <span className="sp" />
        <span className="small dim pq">Eintragen und ändern: im Kalender des Kindes</span>
      </div>
      <section className="card" aria-label="Klassenarbeiten">
        {liste.length === 0 && <p className="muted">Noch keine Arbeiten im Kalender eingetragen.</p>}
        {liste.map((a) => {
          const kommt = a.datum >= heute;
          const ms = zeitFuerModule(d.eintraege, a.module, ab14);
          return (
            <div key={a.id} className="li el-arbeit fach-thema" style={fachVars(a.fach)}>
              <span className="el-datum small">{wtDatum(a.datum)}</span>
              <span className="row el-fach">
                <i className="fdot" />
                <span className="ell">{a.fach}</span>
              </span>
              <span className="grow ell small muted">{a.titel}</span>
              <span className={'small ' + (kommt ? 'o' : 'dim')}>{wannText(a.datum, heute)}</span>
              <span className={'small el-status ' + (kommt ? (ms > 0 ? 'ok' : 'dim') : typeof a.note === 'number' ? 'ok' : 'o')}>
                {kommt ? (ms > 0 ? `${dauerText(ms)} geübt` : 'noch nicht geübt') : typeof a.note === 'number' ? `Note ${a.note}` : 'Note offen'}
              </span>
            </div>
          );
        })}
      </section>
      {d.probe.length > 0 && (
        <section className="card">
          <div className="cap">Letzte Probearbeiten</div>
          {d.probe.slice(0, 5).map((x) => (
            <div key={x.id} className="li">
              <span className="grow ell">{mitSternen(x.ziel) ? probeTitel(x.ziel) : (x.titel ?? probeTitel(x.ziel))}</span>
              <span className="small dim">{new Date(x.zeit).toLocaleDateString('de-DE')}</span>
              <span className="small">
                {x.richtig}/{x.gesamt} · <strong>{mitSternen(x.ziel) ? `${sterneFuer(x.richtig, x.gesamt)} von 3 Sternen` : `Note ${x.note}`}</strong>
              </span>
            </div>
          ))}
        </section>
      )}
    </>
  );
}

// ---------- Reiter „Profile“ ----------

function ProfileReiter({ profile, aktivId, onGeaendert }: { profile: Profil[]; aktivId: number; onGeaendert: (p?: Profil) => void }) {
  const [bearbeiten, setBearbeiten] = useState<Profil | null>(null);
  const [neu, setNeu] = useState(false);

  if (bearbeiten)
    return (
      <ProfilFormular
        key={bearbeiten.id}
        titel={`${bearbeiten.name} bearbeiten`}
        start={bearbeiten}
        knopf="Speichern"
        onSpeichern={async (w) => {
          const klasseNeu = w.klasse !== bearbeiten.klasse;
          const x = { ...bearbeiten, ...w, schuljahr: klasseNeu ? schuljahr(Date.now()) : bearbeiten.schuljahr };
          await aendereProfil(x);
          setBearbeiten(null);
          onGeaendert(x);
        }}
        onAbbrechen={() => setBearbeiten(null)}
      />
    );
  if (neu)
    return (
      <ProfilFormular
        titel="Weiteres Kind"
        hinweis="Jedes Kind bekommt eigene Fächer, Abzeichen und Statistiken."
        knopf="Profil anlegen"
        onSpeichern={async (w) => {
          await db.profile.add({ ...w, erstellt: Date.now(), schuljahr: schuljahr(Date.now()) } as Profil);
          setNeu(false);
          onGeaendert();
        }}
        onAbbrechen={() => setNeu(false)}
      />
    );

  return (
    <>
      <div className="g2 el-profile">
        {profile.map((x) => (
          <section key={x.id} className={'card' + (x.id === aktivId ? ' hot' : '')}>
            <div className="row el-profil-kopf">
              <span className="el-avatar" aria-hidden="true">
                {x.avatar}
              </span>
              <div className="grow">
                <h2 className="disp ell el-profil-name">{x.name}</h2>
                <div className="small dim ell">
                  {[x.klasse !== undefined ? `Klasse ${x.klasse}` : null, x.schulform, x.bundesland].filter(Boolean).join(' · ')}
                </div>
              </div>
              {x.id === aktivId && <span className="tag el-aktiv">aktiv</span>}
            </div>
            <div className="li">
              <span className="grow muted">Tagesziel</span>
              <span>{tagesziel(x, tagIso(Date.now()))} Min.</span>
            </div>
            <div className="li">
              <span className="grow muted">Stundenplan</span>
              <span className={x.stundenplan?.some((t) => t.length) ? 'ok' : 'dim'}>{x.stundenplan?.some((t) => t.length) ? 'eingetragen ✓' : 'fehlt noch'}</span>
            </div>
            <div className="row">
              <Knopf k="sm" onClick={() => setBearbeiten(x)}>
                <Icon name="stift" /> Bearbeiten
              </Knopf>
            </div>
          </section>
        ))}
        <section className="card el-neu">
          <div className="cap">Weiteres Kind hinzufügen</div>
          <p className="small muted">Jedes Kind bekommt eigene Fächer, Abzeichen und Statistiken.</p>
          <div className="row">
            <Knopf k="sm" onClick={() => setNeu(true)}>
              <Icon name="plus" /> Profil anlegen
            </Knopf>
          </div>
        </section>
      </div>
      <p className="small dim">
        Profile bleiben nur auf diesem iPad. Für ein zweites iPad: Sicherung im Reiter „Daten“ speichern und dort einspielen. Löschen geht über „Profil wechseln“ → „Bearbeiten“.
      </p>
    </>
  );
}

// ---------- Reiter „Daten“ ----------

function DatenReiter({ p, d, onSicherung, onFertig }: { p: Profil; d: Daten; onSicherung: () => void; onFertig: () => void }) {
  const sicherung = letzteSicherung();
  const jetzt = Date.now();
  const [speicher, setSpeicher] = useState<string | null>(null);
  useEffect(() => {
    navigator.storage?.estimate?.().then((e) => {
      if (e.usage !== undefined) setSpeicher(`${(e.usage / 1024 / 1024).toFixed(1).replace('.', ',')} MB`);
    });
  }, []);

  return (
    <>
      <div className="g2 el-daten">
        <section className="card">
          <div className="cap">Sicherung</div>
          <div className="num">{sicherung ? vorTagen(sicherung, jetzt) : 'noch nie'}</div>
          {sicherung && <div className="small dim">{new Date(sicherung).toLocaleString('de-DE', { weekday: 'short', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}</div>}
          <p className="small muted">Enthält Fortschritt, Abzeichen, Noten, Arbeiten und Einstellungen aller Kinder. Dort kann man eine Sicherung auch wieder einspielen.</p>
          <div className="row">
            <Knopf k="sm" onClick={onSicherung}>
              <Icon name="speichern" /> Sichern oder einspielen
            </Knopf>
          </div>
          <p className="small dim">Tipp: einmal pro Woche sichern. Die Datei landet in „Dateien“ auf dem iPad.</p>
        </section>
        <ModulZuruecksetzen key={p.id} p={p} antworten={d.antworten} onFertig={onFertig} />
      </div>
      <p className="small dim">
        {speicher ? `Speicher: ${speicher} · ` : ''}Fotos werden nie gespeichert, nur übertragen.
      </p>
    </>
  );
}
