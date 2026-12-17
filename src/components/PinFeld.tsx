// PIN-Tastenfeld (große Tasten, auch mit Hardware-Tastatur) und eine fertige PIN-Abfrage mit Sperre.
import { useEffect, useState } from 'react';
import { leseSchutz, PIN_LAENGE, pruefePin, speichereSchutz } from '../lib/elternpin';
import { Icon } from './Icon';

export function PinFeld({ titel, hinweis, fehler, gesperrt, onFertig }: { titel: string; hinweis?: string; fehler?: string; gesperrt?: boolean; onFertig: (pin: string) => void }) {
  const [pin, setPin] = useState('');

  const tippe = (z: string) => {
    if (gesperrt || pin.length >= PIN_LAENGE) return;
    const neu = pin + z;
    setPin(neu);
    // kurz alle Punkte zeigen, dann prüfen
    if (neu.length === PIN_LAENGE)
      setTimeout(() => {
        setPin('');
        onFertig(neu);
      }, 150);
  };

  useEffect(() => {
    const taste = (e: KeyboardEvent) => {
      if (/^\d$/.test(e.key)) tippe(e.key);
      else if (e.key === 'Backspace') setPin((alt) => alt.slice(0, -1));
    };
    window.addEventListener('keydown', taste);
    return () => window.removeEventListener('keydown', taste);
  });

  return (
    <section className="pin-karte" aria-label={titel}>
      <span className="pin-schloss" aria-hidden="true">
        <Icon name="schloss" groesse={22} />
      </span>
      <h2>{titel}</h2>
      {hinweis && <p className="c-text-muted-14">{hinweis}</p>}
      <div className="pin-punkte" aria-label={`${pin.length} von ${PIN_LAENGE} Ziffern`}>
        {Array.from({ length: PIN_LAENGE }, (_, i) => (
          <span key={i} className={'pin-punkt' + (i < pin.length ? ' voll' : '')} />
        ))}
      </div>
      <p className="pin-fehler" role="alert">
        {fehler ?? ' '}
      </p>
      <div className="pin-tasten">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((z) => (
          <button key={z} type="button" className="knopf pin-taste" onClick={() => tippe(z)} disabled={gesperrt}>
            {z}
          </button>
        ))}
        <span />
        <button type="button" className="knopf pin-taste" onClick={() => tippe('0')} disabled={gesperrt}>
          0
        </button>
        <button type="button" className="knopf pin-taste leise" onClick={() => setPin((a) => a.slice(0, -1))} aria-label="Löschen" disabled={gesperrt}>
          <Icon name="loeschen" groesse={26} />
        </button>
      </div>
    </section>
  );
}


/** Fragt die Eltern-PIN ab (mit Sperre nach Fehlversuchen). Nur zeigen, wenn eine PIN festgelegt ist (leseSchutz()). */
export function PinAbfrage({ titel, hinweis, onOk, onAbbrechen }: { titel: string; hinweis?: string; onOk: () => void; onAbbrechen: () => void }) {
  const [schutz, setSchutz] = useState(() => leseSchutz());
  const [fehler, setFehler] = useState<string>();
  const [jetzt, setJetzt] = useState(Date.now());
  const gesperrt = !!schutz && jetzt < schutz.gesperrtBis;

  useEffect(() => {
    if (!gesperrt) return;
    const t = setInterval(() => setJetzt(Date.now()), 1000);
    return () => clearInterval(t);
  }, [gesperrt]);

  if (!schutz) return null;
  return (
    <>
      <PinFeld
        titel={titel}
        hinweis={hinweis}
        gesperrt={gesperrt}
        fehler={gesperrt ? `Zu viele Versuche. Bitte ${Math.ceil((schutz.gesperrtBis - jetzt) / 1000)} s warten.` : fehler}
        onFertig={async (pin) => {
          const r = await pruefePin(schutz, pin, Date.now());
          speichereSchutz(r.schutz);
          setSchutz(r.schutz);
          setJetzt(Date.now());
          if (r.ok) onOk();
          else setFehler('Falsche PIN.');
        }}
      />
      <p className="feld-hinweis pin-vergessen-hinweis">PIN vergessen? Im Eltern-Bereich mit dem Ersatz-Code eine neue festlegen.</p>
      <div className="knopf-reihe mitte-reihe">
        <button type="button" className="knopf" onClick={onAbbrechen}>
          Abbrechen
        </button>
      </div>
    </>
  );
}
