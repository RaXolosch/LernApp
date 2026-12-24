import { useEffect, useState } from 'react';
import { FOKUS } from '../lib/fokus';
import { Icon } from './Icon';
import { Knopf } from './Knopf';

const TIPPS = [
  'Steh auf und streck dich einmal ganz lang.',
  'Trink ein Glas Wasser.',
  'Schau aus dem Fenster in die Ferne.',
  'Schüttel Arme und Beine kräftig aus.',
  'Atme fünfmal tief ein und aus.',
];

type Props = { minuten: number; onFertig: () => void };

export function Pause({ minuten, onFertig }: Props) {
  const [ende] = useState(() => Date.now() + FOKUS.pauseMinuten * 60_000);
  const [rest, setRest] = useState(FOKUS.pauseMinuten * 60);
  const [tipp] = useState(() => TIPPS[Math.floor(Math.random() * TIPPS.length)]);

  useEffect(() => {
    const t = setInterval(() => setRest(Math.max(0, Math.ceil((ende - Date.now()) / 1000))), 500);
    return () => clearInterval(t);
  }, [ende]);

  const min = Math.floor(rest / 60);
  const sek = String(rest % 60).padStart(2, '0');

  return (
    <main className="seite c-seite schmal mitte pause">
      <div className="pause-kreis" aria-hidden="true">
        <Icon name="uhr" groesse={30} />
      </div>
      <span className="c-label">Fokus-Pause</span>
      <h1 className="c-seiten-titel">Zeit für eine Pause!</h1>
      <p className="pause-text">
        Du hast {minuten} Minuten konzentriert gelernt. Dein Kopf braucht jetzt kurz frische Luft.
      </p>
      <p className="c-hinweis-zeile pause-tipp">
        <Icon name="tipp" className="c-icon-akzent" /> {tipp}
      </p>
      {rest > 0 ? (
        <p className="pause-uhr" aria-live="off">
          {min}:{sek}
        </p>
      ) : (
        <Knopf type="button" k="pri" className="c-fuss-haupt" onClick={onFertig} autoFocus>
          Weiter lernen <Icon name="zurueck" className="c-gespiegelt" />
        </Knopf>
      )}
    </main>
  );
}
