// React-Hook: misst die aktive Lernzeit einer Runde und speichert sie laufend.
// Jede Eingabe (Tippen, Taste) schreibt die Zeit seit der letzten Eingabe gut – höchstens 60 s.
import { useEffect, useRef, useState } from 'react';
import { lernzeitAm, speichereLernzeit } from './db';
import { MINDEST_MS, anhalten, eingabe, laufend, neueUhr, tagIso, weiter } from './lernzeit';

type Zeile = { aktivMs: number; aufgaben: number; richtig: number };

/** modulId = Modul der Aufgabe, die gerade zu sehen ist (wechselt im Tagesplan).
 *  tagesGrenze = so viel Lernzeit zählt für diese modulId höchstens pro Tag (Wissens-Leiter). */
export function useLernzeit(profilId: number, modulId: string | undefined, tagesGrenze?: number) {
  const start = useRef(Date.now());
  const uhr = useRef(neueUhr(start.current));
  const modul = useRef(modulId);
  modul.current = modulId;
  const zeilen = useRef(new Map<string, Zeile>());
  // Was von der Tagesgrenze noch übrig ist; null = noch nicht geladen
  const uebrig = useRef<number | null>(tagesGrenze === undefined ? Infinity : null);
  const [heuteVorher, setHeuteVorher] = useState(0);
  const [, setTakt] = useState(0);

  const zeile = (id: string) => {
    let z = zeilen.current.get(id);
    if (!z) {
      z = { aktivMs: 0, aufgaben: 0, richtig: 0 };
      zeilen.current.set(id, z);
    }
    return z;
  };

  const gutschreiben = (ms: number) => {
    if (ms > 0 && modul.current) zeile(modul.current).aktivMs += ms;
  };

  const sichern = () => {
    const datum = tagIso(start.current);
    for (const [modulId, z] of zeilen.current) {
      const aktivMs = Math.min(z.aktivMs, uebrig.current ?? 0);
      if (aktivMs < MINDEST_MS) continue; // ganz kurze Sitzungen zählen nicht
      void speichereLernzeit({ id: `${start.current}-${modulId}`, profilId, modulId, start: start.current, datum, ...z, aktivMs });
    }
  };

  useEffect(() => {
    lernzeitAm(profilId, tagIso(Date.now())).then(setHeuteVorher);
    if (tagesGrenze !== undefined && modulId && uebrig.current === null)
      lernzeitAm(profilId, tagIso(start.current), modulId).then((ms) => {
        uebrig.current ??= Math.max(0, tagesGrenze - ms);
      });
    // Uhr (wieder) starten – z. B. nach erneutem Einhängen der Seite
    if (uhr.current.letzte === null) weiter(uhr.current, Date.now());
    const aktiv = () => gutschreiben(eingabe(uhr.current, Date.now()));
    const sichtbar = () => {
      if (document.visibilityState === 'hidden') {
        gutschreiben(anhalten(uhr.current, Date.now()));
        sichern();
      } else weiter(uhr.current, Date.now());
    };
    window.addEventListener('pointerdown', aktiv, true);
    window.addEventListener('keydown', aktiv, true);
    document.addEventListener('visibilitychange', sichtbar);
    window.addEventListener('pagehide', sichtbar);
    const takt = setInterval(() => setTakt((n) => n + 1), 1000);
    return () => {
      window.removeEventListener('pointerdown', aktiv, true);
      window.removeEventListener('keydown', aktiv, true);
      document.removeEventListener('visibilitychange', sichtbar);
      window.removeEventListener('pagehide', sichtbar);
      clearInterval(takt);
      gutschreiben(anhalten(uhr.current, Date.now()));
      sichern();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profilId]);

  /** Nach jeder beantworteten Aufgabe aufrufen – zählt sie und speichert den Zwischenstand. */
  const gezaehlt = (richtig: boolean) => {
    gutschreiben(eingabe(uhr.current, Date.now()));
    if (!modul.current) return;
    const z = zeile(modul.current);
    z.aufgaben++;
    if (richtig) z.richtig++;
    sichern();
  };

  /** „Noch eine Runde“: bisherige Runde abschließen, ab jetzt eine neue zählen (eigene Zeile, eigene Trefferquote). */
  const neueRunde = () => {
    gutschreiben(eingabe(uhr.current, Date.now()));
    sichern();
    let summe = 0;
    for (const z of zeilen.current.values()) summe += z.aktivMs;
    setHeuteVorher((v) => v + summe);
    if (uebrig.current !== null) uebrig.current = Math.max(0, uebrig.current - summe);
    zeilen.current = new Map();
    start.current = Date.now();
  };

  let rundeMs = laufend(uhr.current, Date.now());
  for (const z of zeilen.current.values()) rundeMs += z.aktivMs;
  return { rundeMs, heuteMs: heuteVorher + rundeMs, gezaehlt, neueRunde };
}
