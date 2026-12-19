import { useEffect, useRef, useState } from 'react';
import { Icon } from '../components/Icon';
import { SeitenKopf } from '../components/SeitenKopf';
import { erstelleSicherung, letzteSicherung, merkeSicherung, sicherungsTabellen, speicherDauerhaft, spieleSicherungEin } from '../lib/db';
import { datumLang, heuteIso } from '../lib/kalender';
import { VERSION } from '../lib/neuigkeiten';
import { dateiname, inhaltVon, pruefeSicherung, type Inhalt, type Sicherung } from '../lib/sicherung';
import { Knopf } from '../components/Knopf';

type Props = { onZurueck: () => void };

const datumText = (t: number) => `${datumLang(heuteIso(t))}, ${new Date(t).getHours()}:${String(new Date(t).getMinutes()).padStart(2, '0')} Uhr`;

function InhaltListe({ inhalt }: { inhalt: Inhalt }) {
  return (
    <ul className="sicherung-inhalt">
      <li>
        <strong>{inhalt.profile.length}</strong> {inhalt.profile.length === 1 ? 'Profil' : 'Profile'}: {inhalt.profile.join(', ')}
      </li>
      <li>
        <strong>{inhalt.antworten}</strong> beantwortete Aufgaben (Fortschritt und Fehlerheft)
      </li>
      <li>
        <strong>{inhalt.probearbeiten}</strong> {inhalt.probearbeiten === 1 ? 'Probearbeit' : 'Probearbeiten'} · <strong>{inhalt.arbeiten}</strong>{' '}
        {inhalt.arbeiten === 1 ? 'Eintrag' : 'Einträge'} im Kalender und bei den Noten
      </li>
      <li>
        <strong>{inhalt.lernMinuten}</strong> Minuten Lernzeit
      </li>
    </ul>
  );
}

/** Sicherung speichern und wiederherstellen. Erreichbar von der Startseite und von der Profilwahl (neues Gerät). */
export function Datensicherung({ onZurueck }: Props) {
  const [dauerhaft, setDauerhaft] = useState<boolean | null>(null);
  const [aktuell, setAktuell] = useState<Sicherung | null>(null);
  const [letzte, setLetzte] = useState(letzteSicherung);
  const [meldung, setMeldung] = useState('');
  const [gelesen, setGelesen] = useState<Sicherung | null>(null);
  const [fehler, setFehler] = useState('');
  const [arbeitet, setArbeitet] = useState(false);
  const datei = useRef<HTMLInputElement>(null);

  useEffect(() => {
    speicherDauerhaft().then(setDauerhaft);
    erstelleSicherung(VERSION).then(setAktuell);
  }, []);

  const speichern = async () => {
    setArbeitet(true);
    setMeldung('');
    try {
      const s = await erstelleSicherung(VERSION);
      const name = dateiname(s.erstellt);
      const inhalt = JSON.stringify(s);
      const file = new File([inhalt], name, { type: 'application/json' });
      // iPad/iPhone: Teilen-Menü („In Dateien sichern“, iCloud, AirDrop). Sonst normaler Download.
      if (navigator.canShare?.({ files: [file] })) {
        try {
          await navigator.share({ files: [file], title: 'Lern-App Sicherung' });
        } catch (e) {
          if ((e as Error).name === 'AbortError') return; // abgebrochen – nichts gesichert
          throw e;
        }
      } else {
        const url = URL.createObjectURL(file);
        const a = document.createElement('a');
        a.href = url;
        a.download = name;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 10_000);
      }
      merkeSicherung(s.erstellt);
      setLetzte(s.erstellt);
      setMeldung(`Gesichert als „${name}“.`);
    } catch {
      setMeldung('Das Sichern hat nicht geklappt. Bitte noch einmal versuchen.');
    } finally {
      setArbeitet(false);
    }
  };

  const einlesen = async (f: File | undefined) => {
    setFehler('');
    setGelesen(null);
    if (!f) return;
    try {
      const r = pruefeSicherung(JSON.parse(await f.text()), sicherungsTabellen());
      if (r.ok) setGelesen(r.sicherung);
      else setFehler(r.fehler);
    } catch {
      setFehler('Die Datei lässt sich nicht lesen. Ist es die richtige Datei (lernapp-sicherung-….json)?');
    } finally {
      if (datei.current) datei.current.value = '';
    }
  };

  const wiederherstellen = async () => {
    if (!gelesen) return;
    setArbeitet(true);
    try {
      await spieleSicherungEin(gelesen);
      location.reload();
    } catch {
      setFehler('Das Wiederherstellen hat nicht geklappt. Es wurde nichts verändert.');
      setArbeitet(false);
    }
  };

  return (
    <main className="seite c-seite schmal sicherung">
      <SeitenKopf label="Alles sicher" titel="Datensicherung" onZurueck={onZurueck} />
      <p className="c-text-muted-14 c-ohne-rand">
        Alles, was hier gelernt wird, ist nur auf diesem Gerät gespeichert. Mit einer Sicherung geht nichts verloren – auch nicht bei
        einem neuen iPad.
      </p>

      <p className={'c-karte c-hinweis-zeile sicherung-status ' + (dauerhaft ? 'gut' : 'achtung')}>
        <Icon name={dauerhaft ? 'haken' : 'warnung'} />
        {dauerhaft === true && 'Dieses Gerät behält die Daten dauerhaft.'}
        {dauerhaft === false &&
          'Das Gerät könnte die Daten bei Platzmangel löschen. Tipp: Die App über „Teilen → Zum Home-Bildschirm“ installieren und regelmäßig sichern.'}
        {dauerhaft === null && 'Ob das Gerät die Daten dauerhaft behält, lässt sich hier nicht prüfen. Regelmäßig sichern!'}
      </p>

      <section className="c-karte">
        <span className="c-label">Sicherung speichern</span>
        <p className="c-ohne-rand">
          Letzte Sicherung: <strong>{letzte ? datumText(letzte) : 'noch nie'}</strong>
        </p>
        {aktuell && <InhaltListe inhalt={inhaltVon(aktuell)} />}
        <Knopf type="button" k="pri" className="c-fuss-haupt c-links" onClick={speichern} disabled={arbeitet}>
          <Icon name="speichern" /> Sicherung speichern
        </Knopf>
        {meldung && (
          <p className="sicherung-meldung" role="status">
            {meldung}
          </p>
        )}
        <p className="c-label-text c-ohne-rand">
          Am iPad im Teilen-Menü „In Dateien sichern“ wählen, am besten in <strong>iCloud Drive</strong>. Einmal pro Woche reicht.
        </p>
      </section>

      <section className="c-karte">
        <span className="c-label">Sicherung wiederherstellen</span>
        <p className="c-label-text c-ohne-rand">Zum Beispiel auf einem neuen iPad: die gespeicherte Datei auswählen.</p>
        <label className="k nc sicherung-datei">
          <span className="s b" aria-hidden="true" />
          <span className="s r" aria-hidden="true" />
          <span className="s f">
            <Icon name="spickzettel" className="c-icon-akzent" /> Sicherungsdatei auswählen
            <input ref={datei} type="file" accept="application/json,.json" onChange={(e) => einlesen(e.target.files?.[0])} />
          </span>
        </label>
        {fehler && (
          <p className="sicherung-fehler" role="alert">
            {fehler}
          </p>
        )}
        {gelesen && (
          <div className="sicherung-frage" role="alertdialog" aria-label="Sicherung wiederherstellen?">
            <p>
              <strong>Sicherung vom {datumText(gelesen.erstellt)}</strong>
            </p>
            <InhaltListe inhalt={inhaltVon(gelesen)} />
            <p className="sicherung-warnung">
              <Icon name="warnung" groesse={18} /> Alles, was jetzt auf diesem Gerät gespeichert ist, wird dabei <strong>ersetzt</strong>.
            </p>
            <div className="knopf-reihe">
              <Knopf type="button" k="badb" onClick={wiederherstellen} disabled={arbeitet}>
                Ja, wiederherstellen
              </Knopf>
              <Knopf type="button" onClick={() => setGelesen(null)}>
                Abbrechen
              </Knopf>
            </div>
          </div>
        )}
      </section>
    </main>
  );
}
