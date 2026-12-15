// Speicher auf dem Gerät (IndexedDB über Dexie). Nur Spitzname + Avatar, keine echten Namen.
import { Dexie, type EntityTable } from 'dexie';

export interface Profil {
  id: number;
  name: string;
  avatar: string;
  erstellt: number;
}

export interface Antwort {
  id: number;
  profilId: number;
  modulId: string;
  aufgabeId: string;
  regelId: string;
  richtig: boolean;
  zeit: number;
}

export const db = new Dexie('lernapp') as Dexie & {
  profile: EntityTable<Profil, 'id'>;
  antworten: EntityTable<Antwort, 'id'>;
};

db.version(1).stores({
  profile: '++id, name',
  antworten: '++id, profilId, [profilId+modulId], zeit',
});

const AKTIV_KEY = 'lernapp.aktivesProfil';

export function aktivesProfilId(): number | null {
  const v = localStorage.getItem(AKTIV_KEY);
  return v ? Number(v) : null;
}

export function setzeAktivesProfil(id: number | null) {
  if (id === null) localStorage.removeItem(AKTIV_KEY);
  else localStorage.setItem(AKTIV_KEY, String(id));
}

/** Bittet den Browser, die Daten nicht automatisch zu löschen. */
export function speicherSichern() {
  navigator.storage?.persist?.().catch(() => {});
}
