// Hell/Dunkel: Standard ist Dunkel (Design C). "auto" folgt dem iPad, "hell"/"dunkel" gelten nur für diese App.
// Die Wahl wird pro Gerät gespeichert. index.html setzt sie schon vor dem ersten Zeichnen.
export type ThemaWahl = 'auto' | 'hell' | 'dunkel';

const KEY = 'lernapp.thema';
const dunkelAbfrage = () => window.matchMedia('(prefers-color-scheme: dark)');

export function leseThemaWahl(): ThemaWahl {
  const v = localStorage.getItem(KEY);
  return v === 'hell' || v === 'auto' ? v : 'dunkel';
}

function anwenden(wahl: ThemaWahl) {
  const dunkel = wahl === 'dunkel' || (wahl === 'auto' && dunkelAbfrage().matches);
  document.documentElement.dataset.theme = dunkel ? 'dunkel' : 'hell';
}

export function setzeThemaWahl(wahl: ThemaWahl) {
  if (wahl === 'dunkel') localStorage.removeItem(KEY);
  else localStorage.setItem(KEY, wahl);
  anwenden(wahl);
}

/** Beim Start aufrufen: Wahl anwenden und bei "auto" dem iPad folgen, wenn es umschaltet. */
export function starteThema() {
  anwenden(leseThemaWahl());
  dunkelAbfrage().addEventListener('change', () => {
    if (leseThemaWahl() === 'auto') anwenden('auto');
  });
}

export const THEMA_REIHE: ThemaWahl[] = ['dunkel', 'hell', 'auto'];
export const THEMA_TEXT: Record<ThemaWahl, { icon: string; text: string }> = {
  auto: { icon: '🌓', text: 'Automatisch' },
  hell: { icon: '☀️', text: 'Hell' },
  dunkel: { icon: '🌙', text: 'Dunkel' },
};
