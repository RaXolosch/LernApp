// Kopf für einfache Seiten (Vorlage .hdr in docs/design/design.css): „‹ Zurück“, kleines Label, Titel, rechts optionale Knöpfe.
import type { ReactNode } from 'react';
import { Icon } from './Icon';
import { Knopf } from './Knopf';

type Props = { titel: string; label?: string; onZurueck: () => void; className?: string; children?: ReactNode };

export function SeitenKopf({ titel, label, onZurueck, className, children }: Props) {
  return (
    <header className={'card hdr c-seiten-kopf' + (className ? ' ' + className : '')}>
      <Knopf k="sm nc" className="zurueck" onClick={onZurueck}>
        <Icon name="zurueck" groesse={18} />
        Zurück
      </Knopf>
      <div className="t">
        {label && <div className="cap ell">{label}</div>}
        <h1 className="ell">{titel}</h1>
      </div>
      {children && <div className="acts">{children}</div>}
    </header>
  );
}
