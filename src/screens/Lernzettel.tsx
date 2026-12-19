// Fotofunktion: Lernzettel fotografieren, Fotos weitergeben, fertiges Modul als Datei einlesen.
// Die Fotos liegen nur im Arbeitsspeicher und verschwinden beim Verlassen der Seite. Wie aus den Fotos ein Modul
// wird, ist austauschbar: im Moment geben die Eltern sie weiter und bekommen eine Modul-Datei zurück.
import { useEffect, useRef, useState } from 'react';
import { Icon } from '../components/Icon';
import { PinAbfrage } from '../components/PinFeld';
import { SeitenKopf } from '../components/SeitenKopf';
import { alleArbeiten, module as alleModule } from '../lib/content';
import { eigeneModuleVon, loescheEigenesModul, speichereEigenesModul, type EigenesModul, type Profil } from '../lib/db';
import { leseSchutz } from '../lib/elternpin';
import { fachVars } from '../lib/faecher';
import { FOTO_MAX_KANTE, pruefeImport, zielGroesse } from '../lib/importmodul';
import { datumLang, heuteIso } from '../lib/kalender';
import { blattEintrag } from '../lib/blatt';
import type { Modul } from '../lib/types';
import { Knopf } from '../components/Knopf';

type Props = { profil: Profil; arbeitId?: string; onModul: (modulId: string) => void; onZurueck: () => void };

type Foto = { blob: Blob; url: string };

/** Verkleinert ein Foto im Speicher (JPEG, längste Seite FOTO_MAX_KANTE). Es wird nirgends abgelegt. */
async function verkleinere(datei: File): Promise<Blob> {
  const bild = await createImageBitmap(datei);
  const z = zielGroesse(bild.width, bild.height, FOTO_MAX_KANTE);
  const leinwand = document.createElement('canvas');
  leinwand.width = z.breite;
  leinwand.height = z.hoehe;
  leinwand.getContext('2d')!.drawImage(bild, 0, 0, z.breite, z.hoehe);
  bild.close();
  return new Promise((ok, fehler) => leinwand.toBlob((b) => (b ? ok(b) : fehler(new Error('toBlob'))), 'image/jpeg', 0.85));
}

const AUFGABEN_TEXT = (a: Modul['aufgaben'][number]) => {
  const e = blattEintrag(a);
  return (e.text || e.anweisung).slice(0, 120);
};

export function Lernzettel({ profil, arbeitId, onModul, onZurueck }: Props) {
  const [fotos, setFotos] = useState<Foto[]>([]);
  const [verkleinert, setVerkleinert] = useState(false);
  const [meldung, setMeldung] = useState('');
  const [fehler, setFehler] = useState('');
  const [entwurf, setEntwurf] = useState<{ modul: Modul; entfernt: number; arbeit: string } | null>(null);
  const [eigene, setEigene] = useState<EigenesModul[]>([]);
  const [loeschen, setLoeschen] = useState<EigenesModul | null>(null);
  const [pinFuer, setPinFuer] = useState<EigenesModul | null>(null);
  const kamera = useRef<HTMLInputElement>(null);
  const datei = useRef<HTMLInputElement>(null);

  const heute = heuteIso(Date.now());
  const kommende = alleArbeiten().filter((a) => a.eigen && a.datum >= heute);
  const zuArbeit = arbeitId ? alleArbeiten().find((a) => a.id === arbeitId) : undefined;

  useEffect(() => {
    eigeneModuleVon(profil.id).then(setEigene);
  }, [profil.id]);

  // Fotos beim Verlassen der Seite freigeben
  const fotosRef = useRef(fotos);
  fotosRef.current = fotos;
  useEffect(() => () => fotosRef.current.forEach((f) => URL.revokeObjectURL(f.url)), []);

  const fotoDazu = async (liste: FileList | null) => {
    setMeldung('');
    if (!liste?.length) return;
    setVerkleinert(true);
    try {
      const neu: Foto[] = [];
      for (const f of Array.from(liste)) {
        const blob = await verkleinere(f);
        neu.push({ blob, url: URL.createObjectURL(blob) });
      }
      setFotos((alt) => [...alt, ...neu]);
    } catch {
      setMeldung('Das Foto ließ sich nicht öffnen. Bitte noch einmal versuchen.');
    } finally {
      setVerkleinert(false);
      if (kamera.current) kamera.current.value = '';
    }
  };

  const fotoWeg = (i: number) => {
    URL.revokeObjectURL(fotos[i].url);
    setFotos(fotos.filter((_, j) => j !== i));
  };

  const senden = async () => {
    setMeldung('');
    const name = (i: number) => `lernzettel-${heute}-${i + 1}.jpg`;
    const dateien = fotos.map((f, i) => new File([f.blob], name(i), { type: 'image/jpeg' }));
    const text = zuArbeit ? `Lernzettel für „${zuArbeit.titel}“ am ${datumLang(zuArbeit.datum)}` : 'Lernzettel für die Lern-App';
    if (navigator.canShare?.({ files: dateien })) {
      try {
        await navigator.share({ files: dateien, title: 'Lernzettel', text });
      } catch (e) {
        if ((e as Error).name === 'AbortError') return;
        setMeldung('Das Senden hat nicht geklappt. Bitte noch einmal versuchen.');
        return;
      }
    } else {
      dateien.forEach((f) => {
        const url = URL.createObjectURL(f);
        const a = document.createElement('a');
        a.href = url;
        a.download = f.name;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 10_000);
      });
    }
    setMeldung('Fotos sind unterwegs. Sobald das Modul fertig ist, liest du die Datei unten ein.');
  };

  const einlesen = async (f: File | undefined) => {
    setFehler('');
    setEntwurf(null);
    if (!f) return;
    try {
      const belegt = new Set(alleModule.map((m) => m.id));
      const r = pruefeImport(JSON.parse(await f.text()), { klasse: profil.klasse ?? null, belegteIds: belegt });
      if (!r.ok) setFehler(r.fehler);
      else {
        // Passende Arbeit vorschlagen: die, für die fotografiert wurde, sonst die nächste im selben Fach
        const vorschlag = (zuArbeit && zuArbeit.fach === r.modul.fach ? zuArbeit : kommende.find((a) => a.fach === r.modul.fach))?.id ?? '';
        setEntwurf({ ...r, arbeit: vorschlag });
      }
    } catch {
      setFehler('Die Datei lässt sich nicht lesen. Ist es eine Modul-Datei (….json)?');
    } finally {
      if (datei.current) datei.current.value = '';
    }
  };

  const speichern = async () => {
    if (!entwurf) return;
    const m = { ...entwurf.modul, titel: entwurf.modul.titel.trim() || 'Mein Lernzettel' };
    await speichereEigenesModul(profil.id, m, entwurf.arbeit || undefined);
    setEntwurf(null);
    setEigene(await eigeneModuleVon(profil.id));
    onModul(m.id);
  };

  const wirklichLoeschen = async (e: EigenesModul) => {
    await loescheEigenesModul(profil.id, e.modulId);
    setLoeschen(null);
    setPinFuer(null);
    setEigene(await eigeneModuleVon(profil.id));
  };

  if (pinFuer) {
    return (
      <main className="seite c-seite schmal">
        <PinAbfrage
          titel="Eltern-PIN"
          hinweis={`Zum Löschen von „${pinFuer.modul.titel}“`}
          onOk={() => wirklichLoeschen(pinFuer)}
          onAbbrechen={() => setPinFuer(null)}
        />
      </main>
    );
  }

  // ---------- Vorschau vor dem Speichern ----------
  if (entwurf) {
    const m = entwurf.modul;
    const setModul = (neu: Modul) => setEntwurf({ ...entwurf, modul: neu });
    const ohne = (id: string) => setModul({ ...m, aufgaben: m.aufgaben.filter((a) => a.id !== id) });
    const regelTitel = new Map(m.regeln.map((r) => [r.id, r.titel]));
    return (
      <main className="seite c-seite schmal fach-thema lernzettel" style={fachVars(m.fach)}>
        <SeitenKopf label="Das habe ich erkannt" titel="Vorschau" onZurueck={() => setEntwurf(null)} />
        <section className="c-karte c-formular">
          <label className="feld">
            <span className="feld-label">Name des Moduls</span>
            <input type="text" value={m.titel} maxLength={60} onChange={(e) => setModul({ ...m, titel: e.target.value })} />
          </label>
          <p className="c-label-text c-ohne-rand">
            <span className="c-fach-strich" />
            {m.fach} · {m.regeln.length} {m.regeln.length === 1 ? 'Regel' : 'Regeln'} · {m.aufgaben.length} Aufgaben
          </p>
          {entwurf.entfernt > 0 && (
            <p className="c-warn-text c-ohne-rand">
              {entwurf.entfernt} {entwurf.entfernt === 1 ? 'Aufgabe war' : 'Aufgaben waren'} fehlerhaft und {entwurf.entfernt === 1 ? 'wurde' : 'wurden'} weggelassen.
            </p>
          )}
          <label className="feld">
            <span className="feld-label">Zu einer Klassenarbeit hinzufügen</span>
            <select value={entwurf.arbeit} onChange={(e) => setEntwurf({ ...entwurf, arbeit: e.target.value })}>
              <option value="">Nein, nur so üben</option>
              {kommende.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.fach}: {a.titel} ({datumLang(a.datum)})
                </option>
              ))}
            </select>
          </label>
        </section>

        <section className="c-karte">
          <span className="c-label">Regeln</span>
          <ul className="c-liste">
            {m.regeln.map((r) => (
              <li key={r.id}>{r.titel}</li>
            ))}
          </ul>
        </section>

        <section className="c-karte">
          <span className="c-label">Aufgaben – unpassende einfach löschen</span>
          <ul className="lernzettel-aufgaben">
            {m.aufgaben.map((a) => (
              <li key={a.id}>
                <span className="lernzettel-aufgabe-text">
                  <span className="c-label-text">{regelTitel.get(a.regel)}</span>
                  {AUFGABEN_TEXT(a)}
                </span>
                <Knopf
                  type="button"
                  k="iconly sm nc"
                  onClick={() => ohne(a.id)}
                  disabled={m.aufgaben.length <= 1}
                  aria-label="Aufgabe löschen"
                >
                  <Icon name="loeschen" />
                </Knopf>
              </li>
            ))}
          </ul>
        </section>

        <div className="knopf-reihe">
          <Knopf type="button" k="pri" className="c-fuss-haupt c-links" onClick={speichern}>
            <Icon name="speichern" /> Modul speichern
          </Knopf>
          <Knopf type="button" onClick={() => setEntwurf(null)}>
            Abbrechen
          </Knopf>
        </div>
      </main>
    );
  }

  // ---------- Übersicht ----------
  return (
    <main className="seite c-seite schmal lernzettel">
      <SeitenKopf label={zuArbeit ? `Für: ${zuArbeit.titel}` : 'Fotos und eigene Module'} titel="Lernzettel" onZurueck={onZurueck} />

      <section className="c-karte">
        <span className="c-label">1 · Fotografieren</span>
        <p className="c-label-text c-ohne-rand">
          Arbeitsblatt, Hefteintrag oder Buchseite. Mehrere Seiten gehen auch. <strong>Bitte keine Namen mit aufs Foto.</strong>
        </p>
        {fotos.length > 0 && (
          <ul className="lernzettel-fotos" aria-label="Aufgenommene Fotos">
            {fotos.map((f, i) => (
              <li key={f.url}>
                <img src={f.url} alt={`Seite ${i + 1}`} />
                <Knopf type="button" k="iconly sm nc" onClick={() => fotoWeg(i)} aria-label={`Seite ${i + 1} entfernen`}>
                  <Icon name="kreuz" />
                </Knopf>
              </li>
            ))}
          </ul>
        )}
        <div className="knopf-reihe">
          <label className={'k sicherung-datei ' + (fotos.length ? 'nc' : 'pri')}>
            <span className="s b" aria-hidden="true" />
            <span className="s r" aria-hidden="true" />
            <span className="s f">
            <Icon name="kamera" /> {verkleinert ? 'Einen Moment …' : fotos.length ? 'Weitere Seite' : 'Foto aufnehmen'}
            <input
              ref={kamera}
              type="file"
              accept="image/*"
              capture="environment"
              multiple
              disabled={verkleinert}
              onChange={(e) => fotoDazu(e.target.files)}
            />
            </span>
          </label>
          {fotos.length > 0 && (
            <Knopf k="pri" onClick={senden}>
              <Icon name="pfeil" /> {fotos.length === 1 ? 'Foto senden' : `${fotos.length} Fotos senden`}
            </Knopf>
          )}
        </div>
        {meldung && (
          <p className="sicherung-meldung" role="status">
            {meldung}
          </p>
        )}
        <p className="c-label-text c-ohne-rand">
          Die Fotos werden nicht in der App gespeichert. Schick sie an deine Eltern – daraus wird ein Lernmodul mit Regeln und Aufgaben.
        </p>
      </section>

      <section className="c-karte">
        <span className="c-label">2 · Fertiges Modul einlesen</span>
        <p className="c-label-text c-ohne-rand">Die Modul-Datei (….json) auswählen. Vor dem Speichern siehst du alles noch einmal.</p>
        <label className="k nc sicherung-datei">
          <span className="s b" aria-hidden="true" />
          <span className="s r" aria-hidden="true" />
          <span className="s f">
            <Icon name="spickzettel" className="c-icon-akzent" /> Modul-Datei auswählen
            <input ref={datei} type="file" accept="application/json,.json" onChange={(e) => einlesen(e.target.files?.[0])} />
          </span>
        </label>
        {fehler && (
          <p className="sicherung-fehler" role="alert">
            {fehler}
          </p>
        )}
      </section>

      <section className="c-karte">
        <span className="c-label">Deine eigenen Module</span>
        {eigene.length === 0 && <p className="c-label-text c-ohne-rand">Noch keine. Sie erscheinen danach auch auf der Startseite bei ihrem Fach.</p>}
        <ul className="lernzettel-eigene">
          {eigene.map((e) => (
            <li key={e.modulId} className="fach-thema" style={fachVars(e.modul.fach)}>
              <button type="button" className="c-liste-zeile lernzettel-eigen-titel" onClick={() => onModul(e.modulId)}>
                <span className="c-fach-strich" />
                <span>
                  {e.modul.titel}
                  <span className="c-label-text"> · {e.modul.fach} · {e.modul.aufgaben.length} Aufgaben</span>
                </span>
              </button>
              {loeschen?.modulId === e.modulId ? (
                <span className="lernzettel-loeschen-frage">
                  <span className="c-label-text">Mit Lernstand löschen?</span>
                  <Knopf type="button" k="badb" onClick={() => (leseSchutz() ? setPinFuer(e) : wirklichLoeschen(e))}>
                    Löschen
                  </Knopf>
                  <Knopf type="button" onClick={() => setLoeschen(null)}>
                    Nein
                  </Knopf>
                </span>
              ) : (
                <Knopf type="button" k="iconly sm nc" onClick={() => setLoeschen(e)} aria-label={`${e.modul.titel} löschen`}>
                  <Icon name="loeschen" />
                </Knopf>
              )}
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
