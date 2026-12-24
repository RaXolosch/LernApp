// Stempel im Reisepass eines Kurses: ein Kapitel ist geschafft.
import { stempelZeit } from '../lib/lektionen';
import type { Modul } from '../lib/types';
import { KursBild } from './KursBild';
import type { KursBildName } from '../lib/kursbilder';
import { kursFuer } from '../lib/content';

export function Stempel({ modul, neu = false }: { modul: Modul; neu?: boolean }) {
  const zeit = stempelZeit(modul);
  const bild: KursBildName = kursFuer(modul.fach)?.kapitel.find((k) => k.nr === modul.kapitel)?.bild ?? 'flagge';
  return (
    <span className={'kurs-stempel' + (neu ? ' neu' : '')}>
      <KursBild name={bild} />
      <b>{modul.fach}</b>
      <small>{zeit ? new Date(zeit).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' }) : ''}</small>
    </span>
  );
}
