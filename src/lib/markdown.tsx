// Mini-Markdown für Merkzettel: # / ## / ### Überschriften, - Listen, **fett**, Absätze.
import type { ReactNode } from 'react';

function inline(text: string): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*)/g).map((teil, i) =>
    teil.startsWith('**') && teil.endsWith('**') ? <strong key={i}>{teil.slice(2, -2)}</strong> : teil,
  );
}

export function Markdown({ text }: { text: string }) {
  const bloecke: ReactNode[] = [];
  let liste: string[] = [];
  let absatz: string[] = [];

  const flush = () => {
    if (absatz.length) {
      bloecke.push(<p key={bloecke.length}>{inline(absatz.join(' '))}</p>);
      absatz = [];
    }
    if (liste.length) {
      bloecke.push(
        <ul key={bloecke.length}>
          {liste.map((l, i) => <li key={i}>{inline(l)}</li>)}
        </ul>,
      );
      liste = [];
    }
  };

  for (const roh of text.split('\n')) {
    const zeile = roh.trim();
    const h = /^(#{1,3})\s+(.*)$/.exec(zeile);
    if (!zeile) flush();
    else if (h) {
      flush();
      const Tag = (['h2', 'h3', 'h4'] as const)[h[1].length - 1];
      bloecke.push(<Tag key={bloecke.length}>{inline(h[2])}</Tag>);
    } else if (/^[-*]\s+/.test(zeile)) {
      if (absatz.length) flush();
      liste.push(zeile.replace(/^[-*]\s+/, ''));
    } else {
      if (liste.length) flush();
      absatz.push(zeile);
    }
  }
  flush();
  return <div className="markdown">{bloecke}</div>;
}
