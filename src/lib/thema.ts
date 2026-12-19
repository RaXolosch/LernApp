// Hell/Dunkel: Standard ist Dunkel (Design C). "auto" folgt dem iPad, "hell"/"dunkel" gelten nur für diese App.
// Die Wahl gilt pro Profil (localStorage "lernapp.thema.<profilId>", ist in der Sicherung).
// "lernapp.thema" ist die zuletzt benutzte Wahl auf dem Gerät – für die Profilauswahl und Profile ohne eigene Wahl.
// index.html setzt das Thema schon vor dem ersten Zeichnen (gleiche Regel wie themaFuer).
export type ThemaWahl = 'auto' | 'hell' | 'dunkel';

const GERAET = 'lernapp.thema';
export const themaSchluessel = (profilId: number) => `${GERAET}.${profilId}`;
const dunkelAbfrage = () => window.matchMedia('(prefers-color-scheme: dark)');
const gueltig = (v: string | null): v is ThemaWahl => v === 'hell' || v === 'auto' || v === 'dunkel';

/** Welche Wahl gilt? Erst die des Profils, dann die des Geräts, sonst Dunkel. */
export function themaFuer(lies: (k: string) => string | null, profilId: number | null): ThemaWahl {
  const eigen = profilId === null ? null : lies(themaSchluessel(profilId));
  if (gueltig(eigen)) return eigen;
  const geraet = lies(GERAET);
  return gueltig(geraet) ? geraet : 'dunkel';
}

let aktivesProfil: number | null = null;
const lies = (k: string) => {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
};

export function leseThemaWahl(): ThemaWahl {
  return themaFuer(lies, aktivesProfil);
}

function anwenden(wahl: ThemaWahl) {
  const dunkel = wahl === 'dunkel' || (wahl === 'auto' && dunkelAbfrage().matches);
  document.documentElement.classList.toggle('light', !dunkel);
}

/** Neue Wahl für das aktive Profil (und als Geräte-Wahl für die Profilauswahl). */
export function setzeThemaWahl(wahl: ThemaWahl) {
  if (aktivesProfil !== null) localStorage.setItem(themaSchluessel(aktivesProfil), wahl);
  localStorage.setItem(GERAET, wahl);
  anwenden(wahl);
}

/** Beim Profilwechsel: dessen Wahl anwenden (null = Profilauswahl, Geräte-Wahl bleibt). */
export function themaFuerProfil(profilId: number | null) {
  aktivesProfil = profilId;
  anwenden(leseThemaWahl());
}

/** Beim Start aufrufen: Wahl anwenden und bei "auto" dem iPad folgen, wenn es umschaltet. */
export function starteThema(profilId: number | null) {
  themaFuerProfil(profilId);
  dunkelAbfrage().addEventListener('change', () => {
    if (leseThemaWahl() === 'auto') anwenden('auto');
  });
}
