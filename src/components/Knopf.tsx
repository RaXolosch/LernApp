// Knopf im Neon-HUD-Stil (Vorlage docs/design/design.css, „2C-Buttons“): massiver Rand, Schnittecken, Leuchten.
// Aufbau wie in der Vorlage: Fuß (b), Rand (r) und Fläche (f) als eigene Ebenen – nur so passen Schräge, Rand und Schein zusammen.
import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';

/**
 * k: Varianten aus der Vorlage, mit Leerzeichen getrennt –
 * pri (Hauptknopf, nur einer pro Seite), sel (gewählt), okb / badb (richtig / falsch),
 * sm / xs (kleiner), nc (normale Schreibweise statt Großbuchstaben), iconly (nur Symbol), wide (ganze Breite), tile (Kachel).
 */
/** k = Varianten (pri, sel, okb, badb, nc, sm, xs, wide, iconly, tile); marke = Zähler-Marke oben rechts */
type Props = ButtonHTMLAttributes<HTMLButtonElement> & { k?: string; marke?: ReactNode };

export const Knopf = forwardRef<HTMLButtonElement, Props>(function Knopf({ k = '', className = '', type = 'button', marke, children, ...rest }, ref) {
  return (
    <button ref={ref} type={type} className={['k', k, className].filter(Boolean).join(' ')} {...rest}>
      <span className="s b" aria-hidden="true" />
      <span className="s r" aria-hidden="true" />
      <span className="s f">{children}</span>
      {marke !== undefined && marke !== null && (
        <span className="nb" aria-hidden="true">
          {marke}
        </span>
      )}
    </button>
  );
});
