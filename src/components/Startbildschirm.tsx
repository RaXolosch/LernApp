// Startbildschirm F „Schmiedeschlag + Feuerring“ (Vorlage docs/design/seiten/26-startbildschirm.html).
// Lange Fassung nur beim ersten Öffnen am Tag, sonst kurz (< 1 s). Antippen überspringt.
// Bei „Weniger Bewegung“ gibt es ihn gar nicht. Bleibt auch im hellen Modus dunkel.
import { useEffect, useRef, useState } from 'react';
import { tagIso } from '../lib/lernzeit';
import { STARTBILDSCHIRM_HTML } from './startbildschirmInhalt';

const SCHLUESSEL = 'lernapp.startTag';
const DAUER_LANG = 2900;
const DAUER_KURZ = 850;

/** Lange Fassung? Merkt sich den Tag gleich mit. */
function heuteErstesMal(): boolean {
  const heute = tagIso(Date.now());
  try {
    if (localStorage.getItem(SCHLUESSEL) === heute) return false;
    localStorage.setItem(SCHLUESSEL, heute);
  } catch {
    /* ohne Speicher: kurz */
    return false;
  }
  return true;
}

export function Startbildschirm() {
  const [zustand, setZustand] = useState<'an' | 'weg' | 'aus'>(() =>
    typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches ? 'aus' : 'an',
  );
  const [lang] = useState(() => zustand === 'an' && heuteErstesMal());
  const buehne = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (zustand !== 'an') return;
    const r = requestAnimationFrame(() => buehne.current?.classList.add('sb-play'));
    const t = setTimeout(() => setZustand('weg'), lang ? DAUER_LANG : DAUER_KURZ);
    return () => {
      cancelAnimationFrame(r);
      clearTimeout(t);
    };
  }, [zustand, lang]);

  useEffect(() => {
    if (zustand !== 'weg') return;
    const t = setTimeout(() => setZustand('aus'), 320);
    return () => clearTimeout(t);
  }, [zustand]);

  if (zustand === 'aus') return null;
  return (
    <div
      ref={buehne}
      className={'sb-stage ' + (lang ? 'sb-s2 sb-x-ring sb-x-hit sb-x-ab sb-x-big' : 'sb-s4') + (zustand === 'weg' ? ' sb-weg' : '')}
      role="img"
      aria-label="Questlog wird gestartet – antippen zum Überspringen"
      onPointerDown={() => setZustand('weg')}
      dangerouslySetInnerHTML={{ __html: STARTBILDSCHIRM_HTML }}
    />
  );
}
