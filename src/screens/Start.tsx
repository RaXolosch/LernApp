import { useEffect, useState } from 'react';
import { Ring } from '../components/Ring';
import { findeModul, klassenarbeiten, modulFehler, module, nachFach } from '../lib/content';
import { alleKarten, type Karte, type Profil } from '../lib/db';
import { fachStil, fachVars } from '../lib/faecher';
import { modulStatus, type ModulStatus } from '../lib/fortschritt';
import { leseThemaWahl, setzeThemaWahl, THEMA_REIHE, THEMA_TEXT, type ThemaWahl } from '../lib/thema';
import { spickzettelSichtbar, wannText } from '../lib/klassenarbeit';

type Props = {
  profil: Profil;
  onModul: (id: string) => void;
  onRunde: (id: string) => void;
  onSpickzettel: (arbeitId: string) => void;
  onProfilWechsel: () => void;
};

function gruss(): string {
  const h = new Date().getHours();
  if (h < 5) return 'Hallo';
  if (h < 11) return 'Guten Morgen';
  if (h < 18) return 'Hallo';
  return 'Guten Abend';
}

export function Start({ profil, onModul, onRunde, onSpickzettel, onProfilWechsel }: Props) {
  const [status, setStatus] = useState<Record<string, ModulStatus>>({});
  const [zuletzt, setZuletzt] = useState<string | null>(null);
  const [thema, setThema] = useState<ThemaWahl>(leseThemaWahl);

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
      setZuletzt(letzte && findeModul(letzte.modulId) ? letzte.modulId : null);
    });
  }, [profil.id]);

  const faecher = nachFach();
  const weiter = zuletzt ? findeModul(zuletzt) : undefined;
  const weiterFaellig = weiter ? (status[weiter.id]?.faellig ?? 0) : 0;
  const jetzt = Date.now();
  const spickzettel = klassenarbeiten.filter((a) => spickzettelSichtbar(a, jetzt));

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
          <button type="button" className="knopf klein leise" onClick={onProfilWechsel}>
            Profil wechseln
          </button>
        </div>
      </header>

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
                        {m.regeln.length} Regeln · {m.aufgaben.length} Aufgaben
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
