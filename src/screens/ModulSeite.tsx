import { useEffect, useState } from 'react';
import { anzahlAusgeblendet, sichtbar } from '../lib/ausgeblendet';
import { blendeEin, kartenFuerModul, letzteProbe, setzeModulZurueck, type ProbeErgebnis, type Profil } from '../lib/db';
import { fachStil, fachVars } from '../lib/faecher';
import { modulStatus, type ModulStatus } from '../lib/fortschritt';
import { STAND_TEXT } from '../lib/lernkartei';
import type { Modul } from '../lib/types';

type Props = {
  modul: Modul;
  profil: Profil;
  onRunde: () => void;
  onFehlerheft: () => void;
  /** Nur eine Regel üben */
  onRegel: (regelId: string) => void;
  onBlatt: () => void;
  onProbe: () => void;
  onMerkzettel: () => void;
  onZurueck: () => void;
};

export function ModulSeite({ modul, profil, onRunde, onFehlerheft, onRegel, onBlatt, onProbe, onMerkzettel, onZurueck }: Props) {
  const [status, setStatus] = useState<ModulStatus | null>(null);
  const [zuruecksetzen, setZuruecksetzen] = useState<'aus' | 'fragen' | 'erledigt'>('aus');
  const [neuLaden, setNeuLaden] = useState(0);
  const [probe, setProbe] = useState<ProbeErgebnis | undefined>();

  useEffect(() => {
    kartenFuerModul(profil.id, modul.id).then((k) => setStatus(modulStatus(modul, k, Date.now())));
    letzteProbe(profil.id, `modul:${modul.id}`).then(setProbe);
  }, [modul, profil.id, neuLaden]);

  const zuruecksetzenBestaetigt = async () => {
    await setzeModulZurueck(profil.id, modul.id);
    setZuruecksetzen('erledigt');
    setNeuLaden((n) => n + 1);
  };

  const versteckt = anzahlAusgeblendet(modul);
  const einblenden = async () => {
    await blendeEin(profil.id, modul.id);
    setNeuLaden((n) => n + 1);
  };

  // Nur anbieten, wenn es überhaupt etwas zurückzusetzen gibt
  const schonGeuebt = status !== null && status.lernstand !== null;

  let hinweis = '';
  if (status) {
    if (status.faellig > 0) hinweis = `🔁 ${status.faellig} ${status.faellig === 1 ? 'Aufgabe' : 'Aufgaben'} zum Wiederholen`;
    else if (status.neu > 0) hinweis = `✨ ${status.neu} neue Aufgaben`;
    else hinweis = '✅ Heute ist alles wiederholt – du kannst trotzdem weiterüben.';
  }

  return (
    <main className="seite fach-thema" style={fachVars(modul.fach)}>
      <header className="kopf">
        <button type="button" className="knopf klein leise" onClick={onZurueck}>
          ← Zurück
        </button>
      </header>

      <section className="modul-hero">
        <span className="modul-hero-icon">{fachStil(modul.fach).icon}</span>
        <div>
          <span className="modul-hero-fach">{modul.fach}</span>
          <h1>{modul.titel}</h1>
          {hinweis && <p className="modul-hero-hinweis">{hinweis}</p>}
        </div>
      </section>

      <div className="knopf-reihe">
        <button type="button" className="knopf haupt gross" onClick={onRunde}>
          ▶ Runde starten
        </button>
        <button type="button" className="knopf gross" onClick={onMerkzettel}>
          📄 Merkzettel
        </button>
        <button type="button" className="knopf gross" onClick={onProbe}>
          📝 Probearbeit
        </button>
      </div>
      {probe && (
        <p className="probe-letzte">
          Letzte Probearbeit: <strong>Note {probe.note}</strong> ({probe.richtig} von {probe.gesamt} richtig,{' '}
          {new Date(probe.zeit).toLocaleDateString('de-DE', { day: 'numeric', month: 'long' })})
        </p>
      )}

      {status && status.fehler > 0 && (
        <section className="karte fehlerheft">
          <div>
            <h2>📕 Fehlerheft</h2>
            <p>
              {status.fehler === 1 ? '1 Aufgabe' : `${status.fehler} Aufgaben`} warten darauf, ausgebessert zu werden. Eine
              Aufgabe verschwindet, wenn du sie 3-mal hintereinander richtig hast.
            </p>
          </div>
          <div className="knopf-reihe">
            <button type="button" className="knopf haupt" onClick={onFehlerheft}>
              Fehler üben
            </button>
            <button type="button" className="knopf" onClick={onBlatt}>
              🖨 Übungsblatt
            </button>
          </div>
        </section>
      )}

      {versteckt > 0 && (
        <section className="karte ausgeblendet-karte">
          <p>
            ⏭ <strong>{versteckt === 1 ? '1 Aufgabe' : `${versteckt} Aufgaben`}</strong> ausgeblendet („Hatten wir noch
            nicht“). Wenn ihr das Thema im Unterricht hattet, hol sie zurück.
          </p>
          <button type="button" className="knopf" onClick={einblenden}>
            Wieder einblenden
          </button>
        </section>
      )}

      <h2>Regeln</h2>
      <div className="regel-liste">
        {modul.regeln.map((r) => {
          const stand = status?.regeln[r.id] ?? 'neu';
          return (
            <article key={r.id} className="karte regel">
              <div className="regel-kopf">
                <h3>{r.titel}</h3>
                <span className={`stand-marke stand-${stand}`}>{STAND_TEXT[stand]}</span>
              </div>
              <p>{r.text}</p>
              <p className="beispiel">{r.beispiel}</p>
              {r.merkspruch && <p className="merkspruch">💡 {r.merkspruch}</p>}
              {sichtbar(modul).some((a) => a.regel === r.id) && (
                <button type="button" className="knopf regel-ueben" onClick={() => onRegel(r.id)}>
                  ▶ Nur das üben
                </button>
              )}
            </article>
          );
        })}
      </div>

      <section className="zuruecksetzen">
        {zuruecksetzen === 'erledigt' && <p className="zuruecksetzen-ok">✓ Zurückgesetzt – das Modul fängt wieder bei null an.</p>}
        {zuruecksetzen !== 'fragen' && schonGeuebt && (
          <button type="button" className="knopf klein leise" onClick={() => setZuruecksetzen('fragen')}>
            ↺ Modul zurücksetzen
          </button>
        )}
        {zuruecksetzen === 'fragen' && (
          <div className="karte zuruecksetzen-frage" role="alertdialog" aria-label="Modul zurücksetzen?">
            <p>
              <strong>Wirklich alles löschen?</strong> Fortschritt, Fehlerheft und Statistik von „{modul.titel}“ fangen
              wieder bei null an. Das kann man nicht rückgängig machen.
            </p>
            <div className="knopf-reihe">
              <button type="button" className="knopf gefahr" onClick={zuruecksetzenBestaetigt}>
                Ja, zurücksetzen
              </button>
              <button type="button" className="knopf" onClick={() => setZuruecksetzen('aus')} autoFocus>
                Abbrechen
              </button>
            </div>
          </div>
        )}
      </section>
    </main>
  );
}
