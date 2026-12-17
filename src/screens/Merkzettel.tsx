import { markdownZuText, VorleseKnopf } from '../components/Vorlesen';
import { SeitenKopf } from '../components/SeitenKopf';
import { fachVars } from '../lib/faecher';
import { Markdown } from '../lib/markdown';
import type { Modul } from '../lib/types';

type Props = { modul: Modul; onZurueck: () => void };

export function Merkzettel({ modul, onZurueck }: Props) {
  return (
    <main className="seite c-seite schmal fach-thema" style={fachVars(modul.fach)}>
      <SeitenKopf label={`Merkzettel · ${modul.fach}`} titel={modul.titel} onZurueck={onZurueck}>
        <VorleseKnopf text={markdownZuText(modul.merkzettel)} />
      </SeitenKopf>
      <article className="c-karte merkzettel">
        <Markdown text={modul.merkzettel} />
      </article>
    </main>
  );
}
