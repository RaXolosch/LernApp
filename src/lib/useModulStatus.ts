// Lädt den Lernstand aller Module eines Profils (für Startseite und „Alle Fächer“).
import { useEffect, useState } from 'react';
import { findeModul, module } from './content';
import { alleKarten, type Karte } from './db';
import { modulStatus, type ModulStatus } from './fortschritt';
import { kartenSchluessel, type KartenAlle } from './tagesplan';

export function useModulStatus(profilId: number) {
  const [status, setStatus] = useState<Record<string, ModulStatus>>({});
  const [kartenAlle, setKartenAlle] = useState<KartenAlle | null>(null);
  const [zuletzt, setZuletzt] = useState<{ modulId: string; zeit: number } | null>(null);

  useEffect(() => {
    alleKarten(profilId).then((karten) => {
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
      setZuletzt(letzte && findeModul(letzte.modulId) ? { modulId: letzte.modulId, zeit: letzte.zuletzt } : null);
    });
  }, [profilId]);

  return { status, kartenAlle, zuletzt };
}
