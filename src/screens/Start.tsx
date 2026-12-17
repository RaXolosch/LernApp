import { useEffect, useState } from 'react';
import { Ring } from '../components/Ring';
import { sichtbar } from '../lib/ausgeblendet';
import { alleArbeiten, findeModul, modulFehler, module, nachFach } from '../lib/content';
import { alleKarten, letzteSicherung, type Karte, type Profil } from '../lib/db';
import { sicherungFaellig } from '../lib/sicherung';
import { neuesSchuljahr, schuljahr } from '../lib/profil';
import { fachStil, fachVars } from '../lib/faecher';
import { modulStatus, type ModulStatus } from '../lib/fortschritt';
import { leseThemaWahl, setzeThemaWahl, THEMA_REIHE, THEMA_TEXT, type ThemaWahl } from '../lib/thema';
import { noteFehlt, spickzettelSichtbar, tageBis, wannText } from '../lib/klassenarbeit';
import { countdownSichtbar, heuteErledigt, heutigerFokus, kartenSchluessel, type KartenAlle } from '../lib/tagesplan';
import type { Modul } from '../lib/types';
import { NEUIGKEITEN, VERSION, neuigkeitGesehen, ungeseheneNeuigkeit } from '../lib/neuigkeiten';
import { useBelohnung } from '../lib/useBelohnung';
import { NeueAbzeichen, TageszielKarte } from '../components/Belohnung';
import { naechsterSchultag, vorschlagFuerFach } from '../lib/stundenplan';


type Props = {
  profil: Profil;
  onModul: (id: string) => void;
  onRunde: (id: string) => void;
  onSpickzettel: (arbeitId: string) => void;
  onTagesplan: (arbeitId: string) => void;
  onProbe: (arbeitId: string) => void;
  onKalender: () => void;
  onStatistik: () => void;
  onNoten: () => void;
  onAbzeichen: () => void;
  onEltern: () => void;
  onStundenplan: () => void;
  onSicherung: () => void;
  onProfilAendern: (p: Profil) => void;
  onProfilWechsel: () => void;
};

function gruss(): string {
  const h = new Date().getHours();
  if (h < 5) return 'Hallo';
  if (h < 11) return 'Guten Morgen';
  if (h < 18) return 'Hallo';
  return 'Guten Abend';
}

export function Start({ profil, onModul, onRunde, onSpickzettel, onTagesplan, onProbe, onKalender, onStatistik, onNoten, onAbzeichen, onEltern, onStundenplan, onSicherung, onProfilAendern, onProfilWechsel }: Props) {
  const [status, setStatus] = useState<Record<string, ModulStatus>>({});
  const [kartenAlle, setKartenAlle] = useState<KartenAlle | null>(null);
  const [zuletzt, setZuletzt] = useState<string | null>(null);
  const [thema, setThema] = useState<ThemaWahl>(leseThemaWahl);
  const [neu, setNeu] = useState(ungeseheneNeuigkeit);
  const [alleNeuigkeiten, setAlleNeuigkeiten] = useState(false);
  const { belohnung, gesehen } = useBelohnung(profil);

  const themaWechseln = () => {
    const naechstes = THEMA_REIHE[(THEMA_REIHE.indexOf(thema) + 1) % THEMA_REIHE.length];
    setzeThemaWahl(naechstes);
    setThema(naechstes);
  };

  useEffect(() => {
    alleKarten(profil.id).then((karten) => {
      const proModul = new Map<string, Map<string, Karte>>();
      let letzte: Karte | null = null;
      for (const k of karten) {
        if (!proModul.has(k.modulId)) proModul.set(k.modulId, new Map());
        proModul.get(k.modulId)!.set(k.aufgabeId, k);
        if (!letzte || k.zuletzt > letzte.zuletzt) letzte = k;
      }
      const jetzt = Date.now();
      const s: Record<string, ModulStatus> = {};
      for (const m of module) s[m.id] = modulStatus(m, proModul.get(m.id) ?? new Map(), jetzt);
      setStatus(s);
      setKartenAlle(new Map(karten.map((k) => [kartenSchluessel(k.modulId, k.aufgabeId), k])));
      setZuletzt(letzte && findeModul(letzte.modulId) ? letzte.modulId : null);
    });
  }, [profil.id]);

  const faecher = nachFach();
  const weiter = zuletzt ? findeModul(zuletzt) : undefined;
  const weiterFaellig = weiter ? (status[weiter.id]?.faellig ?? 0) : 0;
  const jetzt = Date.now();
  const klassenarbeiten = alleArbeiten();
  const spickzettel = klassenarbeiten.filter((a) => spickzettelSichtbar(a, jetzt));
  const anstehend = klassenarbeiten.filter((a) => countdownSichtbar(a, jetzt));
  const schultag = naechsterSchultag(profil.stundenplan, jetzt);
  const eigeneModule = faecher.flatMap(([, liste]) => liste);
  const notenFehlen = klassenarbeiten.filter((a) => noteFehlt(a, jetzt)).length;

  return (
    <main className="seite">
      <header className="begruessung">
        <span className="begruessung-avatar">{profil.avatar}</span>
        <div className="begruessung-text">
          <h1>
            {gruss()}, {profil.name}!
          </h1>
          <p>{weiter ? 'Schön, dass du wieder da bist.' : 'Such dir ein Thema aus und leg los.'}</p>
        </div>
        <div className="begruessung-knoepfe">
          <button
            type="button"
            className="knopf klein leise thema-knopf"
            onClick={themaWechseln}
            aria-label={`Farben: ${THEMA_TEXT[thema].text}. Tippen zum Wechseln.`}
          >
            {THEMA_TEXT[thema].icon} {THEMA_TEXT[thema].text}
          </button>
          <button type="button" className="knopf klein leise" onClick={onKalender}>
            📅 Kalender
          </button>
          <button type="button" className="knopf klein leise" onClick={onStatistik}>
            📊 Lernzeit
          </button>
          <button
            type="button"
            className="knopf klein leise"
            onClick={onNoten}
            aria-label={notenFehlen > 0 ? `Noten – bei ${notenFehlen} ${notenFehlen === 1 ? 'Arbeit fehlt' : 'Arbeiten fehlt'} noch die Note` : 'Noten'}
          >
            🎓 Noten{notenFehlen > 0 && <span className="zaehler-marke">{notenFehlen}</span>}
          </button>
          <button type="button" className="knopf klein leise" onClick={onAbzeichen}>
            🏅 Abzeichen
          </button>
          <button type="button" className="knopf klein leise" onClick={onEltern}>
            🔒 Eltern
          </button>
          <button type="button" className="knopf klein leise" onClick={onProfilWechsel}>
            Profil wechseln
          </button>
        </div>
      </header>

      {neuesSchuljahr(profil, jetzt) && (
        <section className="karte neuigkeit" aria-label="Neues Schuljahr">
          <h2>🎒 Neues Schuljahr!</h2>
          <p>
            Bist du jetzt in <strong>Klasse {profil.klasse! + 1}</strong>?
            {profil.schulform === 'Grundschule' && profil.klasse! >= 4 && ' Wenn du die Schule gewechselt hast: Unter „Profil wechseln → ⚙️ Bearbeiten“ kannst du die Schulform ändern.'}
          </p>
          <div className="knopf-reihe">
            <button type="button" className="knopf haupt" onClick={() => onProfilAendern({ ...profil, klasse: profil.klasse! + 1, schuljahr: schuljahr(jetzt) })}>
              Ja, Klasse {profil.klasse! + 1}
            </button>
            <button type="button" className="knopf" onClick={() => onProfilAendern({ ...profil, schuljahr: schuljahr(jetzt) })}>
              Nein, noch Klasse {profil.klasse}
            </button>
          </div>
        </section>
      )}

      {neu && (
        <section className="karte neuigkeit" aria-label={`Neu in Version ${neu.version}`}>
          <h2>✨ Neu in der App</h2>
          <ul>
            {neu.punkte.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
          <button
            type="button"
            className="knopf haupt"
            onClick={() => {
              neuigkeitGesehen();
              setNeu(null);
            }}
          >
            Alles klar 👍
          </button>
        </section>
      )}

      {belohnung && belohnung.neue.length > 0 && <NeueAbzeichen neue={belohnung.neue} onOk={gesehen} onAnsehen={onAbzeichen} />}

      {belohnung && <TageszielKarte b={belohnung} onAbzeichen={onAbzeichen} />}

      {schultag ? (
        <section className="karte morgen-karte" aria-label={`${schultag.wann} hast du`}>
          <div className="morgen-kopf">
            <h2>🎒 {schultag.wann} hast du</h2>
            <button type="button" className="knopf klein leise" onClick={onStundenplan}>
              Stundenplan ändern
            </button>
          </div>
          <ul className="morgen-faecher">
            {schultag.faecher.map((f) => (
              <li key={f} className="morgen-fach fach-thema" style={fachVars(f)}>
                {fachStil(f).icon} {f}
              </li>
            ))}
          </ul>
          <div className="morgen-vorschlaege">
            {schultag.faecher.map((f) => {
              const m = vorschlagFuerFach(f, eigeneModule, status);
              if (!m) return null;
              const st = status[m.id];
              const info =
                st && st.faellig > 0
                  ? `${st.faellig} ${st.faellig === 1 ? 'Aufgabe' : 'Aufgaben'} zum Wiederholen`
                  : st?.lernstand == null
                    ? 'Neues Thema'
                    : `${Math.round(st.lernstand * 100)} % geschafft`;
              return (
                <button key={f} type="button" className="morgen-vorschlag fach-thema" style={fachVars(m.fach)} onClick={() => onRunde(m.id)}>
                  <span aria-hidden="true">{fachStil(m.fach).icon}</span>
                  <span className="vorschlag-text">
                    <strong>{m.titel}</strong>
                    <span className="vorschlag-info">{info}</span>
                  </span>
                  <span className="vorschlag-play" aria-hidden="true">
                    ▶
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      ) : (
        <section className="karte morgen-karte">
          <div className="morgen-kopf">
            <h2>🎒 Stundenplan</h2>
            <button type="button" className="knopf klein" onClick={onStundenplan}>
              Eintragen
            </button>
          </div>
          <p className="feld-hinweis">Trag deinen Stundenplan ein – dann zeige ich dir, was du für den nächsten Schultag üben kannst.</p>
        </section>
      )}

      {spickzettel.map((a) => (
        <button
          key={a.id}
          type="button"
          className="spick-knopf fach-thema"
          style={fachVars(a.fach)}
          onClick={() => onSpickzettel(a.id)}
        >
          <span className="spick-knopf-icon" aria-hidden="true">
            📝
          </span>
          <span className="weiterlernen-text">
            <span className="spick-knopf-label">Spickzettel</span>
            <span className="weiterlernen-titel">
              {a.titel} ist {wannText(a, jetzt)}
            </span>
            <span className="weiterlernen-fach">Alles Wichtige auf einen Blick</span>
          </span>
          <span className="weiterlernen-play" aria-hidden="true">
            →
          </span>
        </button>
      ))}

      {anstehend.map((a) => {
        const tage = tageBis(a.datum, jetzt);
        const erledigt = heuteErledigt(profil.id, a.id, jetzt);
        const module = a.module.map((id) => findeModul(id)).filter((m): m is Modul => !!m);
        const fokus = kartenAlle ? heutigerFokus(a, module, kartenAlle, jetzt) : [];
        const [j, m, t] = a.datum.split('-').map(Number);
        const datum = new Date(j, m - 1, t).toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' });
        return (
          <section key={a.id} className="karte countdown-karte fach-thema" style={fachVars(a.fach)} aria-label={`${a.titel}, ${wannText(a, jetzt)}`}>
            <div className="countdown-kopf">
              <div className="countdown-tage" aria-hidden="true">
                {tage <= 1 ? (
                  <span className="countdown-wort">{tage === 0 ? 'Heute!' : 'Morgen!'}</span>
                ) : (
                  <>
                    <span className="countdown-zahl">{tage}</span>
                    <span className="countdown-einheit">Tage</span>
                  </>
                )}
              </div>
              <div className="countdown-text">
                <span className="countdown-label">
                  {fachStil(a.fach).icon} Klassenarbeit · {a.fach}
                </span>
                <h2>{a.titel}</h2>
                <p>{datum}</p>
              </div>
            </div>
            {erledigt ? (
              <p className="countdown-plan geschafft">✓ Tagesplan für heute geschafft – super!</p>
            ) : (
              fokus.length > 0 && (
                <p className="countdown-plan">
                  <strong>Heute dran:</strong> {fokus.map((f) => f.titel).join(' und ')} + Wiederholung
                </p>
              )
            )}
            <div className="knopf-reihe">
              <button type="button" className={'knopf' + (erledigt ? '' : ' haupt')} onClick={() => onTagesplan(a.id)}>
                {erledigt ? 'Noch eine Runde' : '▶ Tagesplan starten'}
              </button>
              <button type="button" className={'knopf' + (erledigt && tage <= 3 ? ' haupt' : '')} onClick={() => onProbe(a.id)}>
                📝 Probearbeit
              </button>
            </div>
          </section>
        );
      })}

      {weiter && (
        <button
          type="button"
          className="weiterlernen fach-thema"
          style={fachVars(weiter.fach)}
          onClick={() => onRunde(weiter.id)}
        >
          <span className="weiterlernen-icon">{fachStil(weiter.fach).icon}</span>
          <span className="weiterlernen-text">
            <span className="weiterlernen-label">Weiterlernen</span>
            <span className="weiterlernen-titel">{weiter.titel}</span>
            <span className="weiterlernen-fach">
              {weiterFaellig > 0
                ? `${weiterFaellig} ${weiterFaellig === 1 ? 'Aufgabe wartet' : 'Aufgaben warten'} auf Wiederholung`
                : weiter.fach}
            </span>
          </span>
          <span className="weiterlernen-play" aria-hidden="true">
            ▶
          </span>
        </button>
      )}

      {faecher.length === 0 && (
        <p className="karte">
          Für Klasse {profil.klasse} gibt es noch keine Themen – die kommen bald!
        </p>
      )}

      {faecher.map(([fach, liste]) => {
        const stil = fachStil(fach);
        return (
          <section key={fach} className="fach-thema" style={fachVars(fach)}>
            <h2 className="fach-titel">
              <span className="fach-icon">{stil.icon}</span> {fach}
            </h2>
            <div className="modul-raster">
              {liste.map((m) => {
                const s = status[m.id];
                return (
                  <button key={m.id} type="button" className="modul-karte" onClick={() => onModul(m.id)}>
                    <span className="modul-text">
                      <span className="modul-titel">{m.titel}</span>
                      <span className="modul-info">
                        {m.regeln.length} Regeln · {sichtbar(m).length} Aufgaben
                      </span>
                      {s && s.faellig > 0 && <span className="faellig-marke">🔁 {s.faellig} fällig</span>}
                    </span>
                    <Ring wert={s?.lernstand ?? null} />
                  </button>
                );
              })}
            </div>
          </section>
        );
      })}

      <footer className="app-fuss">
        <button type="button" className="knopf klein leise" onClick={onSicherung}>
          💾 Datensicherung
          {sicherungFaellig(letzteSicherung(), jetzt) && <span className="sicherung-hinweis"> · {letzteSicherung() ? 'mal wieder sichern' : 'noch nie gesichert'}</span>}
        </button>
        <button type="button" className="knopf klein leise" aria-expanded={alleNeuigkeiten} onClick={() => setAlleNeuigkeiten(!alleNeuigkeiten)}>
          Version {VERSION} · Was ist neu?
        </button>
        {alleNeuigkeiten && (
          <div className="karte app-neuigkeiten">
            {NEUIGKEITEN.map((n) => (
              <section key={n.version}>
                <h3>
                  Version {n.version} <span className="feld-hinweis">· {n.datum.split('-').reverse().join('.')}</span>
                </h3>
                <ul>
                  {n.punkte.map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        )}
      </footer>

      {import.meta.env.DEV && modulFehler.length > 0 && (
        <details className="karte warnung">
          <summary>{modulFehler.length} Fehler in Modul-Dateien</summary>
          <ul>
            {modulFehler.map((f) => <li key={f}>{f}</li>)}
          </ul>
        </details>
      )}
    </main>
  );
}
