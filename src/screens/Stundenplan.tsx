// Stundenplan eintragen: Fächer als Zeilen, Montag bis Freitag als Spalten – antippen = an diesem Tag.
import { useState } from 'react';
import { Icon } from '../components/Icon';
import { SeitenKopf } from '../components/SeitenKopf';
import type { Profil } from '../lib/db';
import { fachSchluessel, fachVars } from '../lib/faecher';
import { fachUmschalten, faecherImPlan, hatFach, SCHULTAGE, SCHULTAGE_KURZ, STANDARD_FAECHER } from '../lib/stundenplan';
import { Knopf } from '../components/Knopf';

type Props = { profil: Profil; onProfilAendern: (p: Profil) => void; onZurueck: () => void };

export function StundenplanSeite({ profil, onProfilAendern, onZurueck }: Props) {
  const plan = profil.stundenplan;
  const [eigene, setEigene] = useState<string[]>([]);
  // Reihenfolge beim Öffnen festlegen, damit beim Antippen keine Zeile verrutscht
  const [anfang] = useState(() => [...faecherImPlan(plan), ...STANDARD_FAECHER]);
  const [neuesFach, setNeuesFach] = useState('');

  // Erst die Fächer aus dem Plan (beim Öffnen), dann die übrigen Standardfächer, dann selbst hinzugefügte
  const zeilen: string[] = [];
  const schon = new Set<string>();
  for (const f of [...anfang, ...eigene]) {
    const k = fachSchluessel(f);
    if (!k || schon.has(k)) continue;
    schon.add(k);
    zeilen.push(f);
  }
  const imPlan = new Set(faecherImPlan(plan).map(fachSchluessel));

  const umschalten = (tag: number, fach: string) => onProfilAendern({ ...profil, stundenplan: fachUmschalten(plan, tag, fach) });

  return (
    <main className="seite c-seite schmal stundenplan-seite">
      <SeitenKopf label="Schulwoche" titel="Mein Stundenplan" onZurueck={onZurueck} />
      <p className="c-text-muted-14 c-ohne-rand">
        Tipp an, an welchen Tagen du welches Fach hast. Dann zeigt dir die Startseite, was du für den nächsten Schultag üben kannst.
      </p>

      <div className="c-karte c-plan-karte">
      <table className="stundenplan-tabelle">
        <thead>
          <tr>
            <th scope="col">Fach</th>
            {SCHULTAGE_KURZ.map((t, i) => (
              <th key={t} scope="col" abbr={SCHULTAGE[i]}>
                {t}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {zeilen.map((fach) => (
            <tr key={fach} className={'fach-thema' + (imPlan.has(fachSchluessel(fach)) ? ' im-plan' : '')} style={fachVars(fach)}>
              <th scope="row">
                <span className="c-fach-strich" aria-hidden="true" /> {fach}
              </th>
              {SCHULTAGE.map((tagName, tag) => {
                const an = !!plan && hatFach(plan[tag], fach);
                return (
                  <td key={tagName}>
                    <button
                      type="button"
                      className={'plan-zelle' + (an ? ' an' : '')}
                      aria-pressed={an}
                      aria-label={`${fach} am ${tagName}`}
                      onClick={() => umschalten(tag, fach)}
                    >
                      {an ? <Icon name="haken" groesse={20} /> : ''}
                    </button>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      </div>

      <form
        className="c-karte fach-hinzu"
        onSubmit={(e) => {
          e.preventDefault();
          const f = neuesFach.trim().slice(0, 30);
          if (f) setEigene((alt) => [...alt, f]);
          setNeuesFach('');
        }}
      >
        <label>
          <span className="feld-label">Fehlt ein Fach?</span>
          <input className="eingabe" value={neuesFach} onChange={(e) => setNeuesFach(e.target.value)} placeholder="z. B. Darstellendes Spiel" maxLength={30} />
        </label>
        <Knopf type="submit" disabled={!neuesFach.trim()}>
          Hinzufügen
        </Knopf>
      </form>
    </main>
  );
}
