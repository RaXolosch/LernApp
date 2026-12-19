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
  // Wochenansicht wie in der Vorlage; ohne eingetragene Fächer gleich zum Bearbeiten
  const [bearbeiten, setBearbeiten] = useState(() => faecherImPlan(plan).length === 0);
  const heuteTag = new Date().getDay() - 1; // 0 = Montag … 4 = Freitag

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

  if (!bearbeiten) {
    return (
      <main className="seite c-seite stundenplan-seite">
        <SeitenKopf label="Schulwoche" titel="Mein Stundenplan" onZurueck={onZurueck}>
          <Knopf k="sm" onClick={() => setBearbeiten(true)} aria-label="Stundenplan bearbeiten">
            <Icon name="stift" />
            <span className="lab">Bearbeiten</span>
          </Knopf>
        </SeitenKopf>
        <section className="card sp-karte" aria-label="Fächer pro Tag">
          <div className="sp-woche">
            {SCHULTAGE.map((tagName, tag) => (
              <div key={tagName} className={'sp-tag' + (tag === heuteTag ? ' heute' : '')} aria-label={tagName}>
                <span className={'cap sp-tagname' + (tag === heuteTag ? ' o' : '')}>
                  {SCHULTAGE_KURZ[tag]}
                  {tag === heuteTag && ' · heute'}
                </span>
                {(plan?.[tag] ?? []).map((fach, i) => (
                  <div key={fach + i} className="card tight sp-fach fach-thema" style={fachVars(fach)}>
                    <span className="ell">{fach}</span>
                  </div>
                ))}
                {(plan?.[tag] ?? []).length === 0 && <span className="small dim">frei</span>}
              </div>
            ))}
          </div>
        </section>
        <p className="small dim">Die Startseite zeigt dir, was du für den nächsten Schultag üben kannst.</p>
      </main>
    );
  }

  return (
    <main className="seite c-seite schmal stundenplan-seite">
      <SeitenKopf label="Schulwoche" titel="Stundenplan bearbeiten" onZurueck={onZurueck}>
        <Knopf k="sm sel" onClick={() => setBearbeiten(false)} disabled={faecherImPlan(plan).length === 0} aria-label="Fertig">
          <Icon name="haken" />
          <span className="lab">Fertig</span>
        </Knopf>
      </SeitenKopf>
      <p className="small muted">
        Tipp an, an welchen Tagen du welches Fach hast. Dann zeigt dir die Startseite, was du für den nächsten Schultag üben kannst.
      </p>

      <div className="card c-plan-karte">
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
        className="card fach-hinzu"
        onSubmit={(e) => {
          e.preventDefault();
          const f = neuesFach.trim().slice(0, 30);
          if (f) setEigene((alt) => [...alt, f]);
          setNeuesFach('');
        }}
      >
        <label>
          <span className="lbl">Fehlt ein Fach?</span>
          <input className="inp" value={neuesFach} onChange={(e) => setNeuesFach(e.target.value)} placeholder="z. B. Darstellendes Spiel" maxLength={30} />
        </label>
        <Knopf type="submit" k="sm" disabled={!neuesFach.trim()}>
          <Icon name="plus" />
          Hinzufügen
        </Knopf>
      </form>
    </main>
  );
}
