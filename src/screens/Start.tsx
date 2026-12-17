import { useEffect, useState } from 'react';
import { Ring } from '../components/Ring';
import { sichtbar } from '../lib/ausgeblendet';
import { alleArbeiten, findeModul, modulFehler, module, nachFach } from '../lib/content';
import { alleKarten, speichereArbeit, speichereNote, type Karte, type Profil } from '../lib/db';
import { fachStil, fachVars } from '../lib/faecher';
import { modulStatus, type ModulStatus } from '../lib/fortschritt';
import { leseThemaWahl, setzeThemaWahl, THEMA_REIHE, THEMA_TEXT, type ThemaWahl } from '../lib/thema';
import { noteFragen, spickzettelSichtbar, tageBis, wannText } from '../lib/klassenarbeit';
import { countdownSichtbar, heuteErledigt, heutigerFokus, kartenSchluessel, type KartenAlle } from '../lib/tagesplan';
import type { Klassenarbeit, Modul } from '../lib/types';
import { NEUIGKEITEN, VERSION, neuigkeitGesehen, ungeseheneNeuigkeit } from '../lib/neuigkeiten';

/** Arbeiten, bei denen „Weiß ich noch nicht“ getippt wurde – dann nicht mehr nach der Note fragen. */
const NOTE_SPAETER = 'lernapp.noteSpaeter';
function leseNoteSpaeter(): Set<string> {
  try {
    return new Set(JSON.parse(localStorage.getItem(NOTE_SPAETER) ?? '[]'));
  } catch {
    return new Set();
  }
}

type Props = {
  profil: Profil;
  onModul: (id: string) => void;
  onRunde: (id: string) => void;
  onSpickzettel: (arbeitId: string) => void;
  onTagesplan: (arbeitId: string) => void;
  onProbe: (arbeitId: string) => void;
  onKalender: () => void;
  onStatistik: () => void;
  onProfilWechsel: () => void;
};

function gruss(): string {
  const h = new Date().getHours();
  if (h < 5) return 'Hallo';
  if (h < 11) return 'Guten Morgen';
  if (h < 18) return 'Hallo';
  return 'Guten Abend';
}

export function Start({ profil, onModul, onRunde, onSpickzettel, onTagesplan, onProbe, onKalender, onStatistik, onProfilWechsel }: Props) {
  const [status, setStatus] = useState<Record<string, ModulStatus>>({});
  const [kartenAlle, setKartenAlle] = useState<KartenAlle | null>(null);
  const [zuletzt, setZuletzt] = useState<string | null>(null);
  const [thema, setThema] = useState<ThemaWahl>(leseThemaWahl);
  const [noteSpaeter, setNoteSpaeter] = useState(leseNoteSpaeter);
  const [neu, setNeu] = useState(ungeseheneNeuigkeit);
  const [alleNeuigkeiten, setAlleNeuigkeiten] = useState(false);
  const [, setStand] = useState(0);

  const noteEintragen = async (a: Klassenarbeit, note: number) => {
    if (a.eigen) {
      const { eigen: _, ...rest } = a;
      await speichereArbeit(profil.id, { ...rest, note });
    } else await speichereNote(profil.id, a.id, note);
    setStand((x) => x + 1);
  };

  const spaeter = (id: string) => {
    const neu = new Set(noteSpaeter).add(`${profil.id}:${id}`);
    localStorage.setItem(NOTE_SPAETER, JSON.stringify([...neu]));
    setNoteSpaeter(neu);
  };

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
  const notenFrage = klassenarbeiten.filter((a) => noteFragen(a, jetzt) && !noteSpaeter.has(`${profil.id}:${a.id}`));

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
          <button type="button" className="knopf klein leise" onClick={onProfilWechsel}>
            Profil wechseln
          </button>
        </div>
      </header>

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

      {notenFrage.map((a) => (
        <section key={a.id} className="karte note-frage fach-thema" style={fachVars(a.fach)} aria-label={`Note für ${a.titel}`}>
          <p className="note-frage-titel">
            {fachStil(a.fach).icon} Wie lief die <strong>{a.titel}</strong>? 🎓 Note eintragen:
          </p>
          <div className="noten-wahl">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <button key={n} type="button" className="knopf note-knopf" onClick={() => noteEintragen(a, n)}>
                {n}
              </button>
            ))}
            <button type="button" className="knopf leise" onClick={() => spaeter(a.id)}>
              Weiß ich noch nicht
            </button>
          </div>
        </section>
      ))}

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

      {faecher.length === 0 && <p>Noch keine Module da.</p>}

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
