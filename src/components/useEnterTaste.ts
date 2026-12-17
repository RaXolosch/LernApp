import { useEffect } from 'react';

/**
 * Enter-Taste (z. B. an der iPad-Tastatur) drückt den Hauptknopf der Seite: „Prüfen“, „Umdrehen“, „Weiter →“.
 * Eingabefelder in einem Formular schicken mit Enter schon selbst ab – dort mischt sich das hier nicht ein.
 */
export function useEnterTaste() {
  useEffect(() => {
    const taste = (e: KeyboardEvent) => {
      if (e.key !== 'Enter' || e.repeat || e.isComposing || e.shiftKey || e.ctrlKey || e.altKey || e.metaKey) return;
      const ziel = e.target as HTMLElement | null;
      if (ziel && ['INPUT', 'TEXTAREA', 'SELECT'].includes(ziel.tagName)) return;
      const knopf = [...document.querySelectorAll<HTMLButtonElement>('main .knopf.haupt')].find(
        (b) => !b.disabled && b.getClientRects().length > 0,
      );
      if (!knopf) return;
      e.preventDefault(); // sonst würde ein gerade angetippter Knopf (z. B. ein Wort bei den Kommas) noch einmal gedrückt
      knopf.click();
    };
    window.addEventListener('keydown', taste);
    return () => window.removeEventListener('keydown', taste);
  }, []);
}
