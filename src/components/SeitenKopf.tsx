// Kopf für einfache Seiten im Design C: Zurück-Knopf, kleines Label, Titel, rechts optionale Knöpfe.
import type { ReactNode } from 'react';
import { Icon } from './Icon';

type Props = { titel: string; label?: string; onZurueck: () => void; className?: string; children?: ReactNode };

export function SeitenKopf({ titel, label, onZurueck, className, children }: Props) {
  return (
    <header className={'c-seiten-kopf' + (className ? ' ' + className : '')}>
      <button type="button" className="c-neben c-icon-knopf" onClick={onZurueck} aria-label="Zurück">
        <Icon name="zurueck" />
      </button>
      <div className="c-kopf-text">
        {label && <span className="c-label">{label}</span>}
        <h1 className="c-seiten-titel">{titel}</h1>
      </div>
      {children && <div className="c-kopf-knoepfe">{children}</div>}
    </header>
  );
}
