// Staaten-Karte der USA zum Antippen: entdecken (Hauptstadt, Region, Nachbarn) und suchen („Wo liegt Ohio?“).
import { useState } from 'react';
import { Knopf } from '../components/Knopf';
import { SeitenKopf } from '../components/SeitenKopf';
import { VorleseKnopf } from '../components/Vorlesen';
import { useEnterTaste } from '../components/useEnterTaste';
import type { Profil } from '../lib/db';
import { istGrundschule } from '../lib/profil';
import { REGION_NAME, STAATEN, staat, suchRunde, type Staat, type StaatRegion } from '../lib/staaten';
import { useLernzeit } from '../lib/useLernzeit';
import { WISSEN_ID, WISSEN_LERNZEIT_MS } from '../lib/wissen';

const REGIONEN = Object.keys(REGION_NAME) as StaatRegion[];

export function StaatenKarte({ profil, onEnde }: { profil: Profil; onEnde: () => void }) {
  const gs = istGrundschule(profil);
  const [region, setRegion] = useState<StaatRegion | null>(null);
  const [offen, setOffen] = useState<string | null>(null);
  const [runde, setRunde] = useState<Staat[] | null>(null);
  const [nr, setNr] = useState(0);
  const [getippt, setGetippt] = useState<string | null>(null);
  const [treffer, setTreffer] = useState(0);
  // Zählt wie das Allgemeinwissen: höchstens 5 Minuten am Tag
  const { gezaehlt, neueRunde } = useLernzeit(profil.id, WISSEN_ID, WISSEN_LERNZEIT_MS);
  useEnterTaste();

  const fertig = !!runde && nr >= runde.length;
  const gesucht = runde && !fertig ? runde[nr] : null;
  const info = !runde && offen ? staat(offen) : null;

  const starten = () => {
    neueRunde();
    setRunde(suchRunde(region));
    setNr(0);
    setTreffer(0);
    setGetippt(null);
    setOffen(null);
  };
  const tippen = (id: string) => {
    if (!runde) return setOffen(id);
    if (!gesucht || getippt) return;
    setGetippt(id);
    const ok = id === gesucht.id;
    if (ok) setTreffer(treffer + 1);
    gezaehlt(ok);
  };
  const klasse = (s: Staat) => {
    let k = `sk-staat ${s.region}`;
    if (region && s.region !== region) k += ' blass';
    if (info) k += s.id === info.id ? ' offen' : info.nachbarn.includes(s.id) ? ' nachbar' : '';
    if (gesucht && getippt) k += s.id === gesucht.id ? ' richtig' : s.id === getippt ? ' falsch' : '';
    return k;
  };

  return (
    <main className="seite c-seite">
      <SeitenKopf label="Entdecke die USA" titel="Staaten-Karte" onZurueck={onEnde} />
      <div className="sk-regionen" role="group" aria-label="Region">
        <Knopf k={region === null ? 'sm sel' : 'sm'} aria-pressed={region === null} disabled={!!gesucht} onClick={() => setRegion(null)}>
          Alle 50
        </Knopf>
        {REGIONEN.map((r) => (
          <Knopf key={r} k={region === r ? 'sm sel' : 'sm'} aria-pressed={region === r} disabled={!!gesucht} onClick={() => setRegion(r)}>
            <i className={`sk-punkt ${r}`} /> {REGION_NAME[r]}
          </Knopf>
        ))}
      </div>

      <section className="card sk-tafel" aria-live="polite">
        {gesucht ? (
          <>
            <div>
              <span className="cap o">
                {nr + 1} von {runde!.length} · {treffer} gefunden
              </span>
              <h2>
                {getippt === null
                  ? `Wo liegt ${gesucht.name}?`
                  : getippt === gesucht.id
                    ? `Gefunden! Die Hauptstadt ist ${gesucht.hauptstadt}.`
                    : `Das war ${staat(getippt).name}. ${gesucht.name} leuchtet grün.`}
              </h2>
            </div>
            {getippt === null ? (
              gs && <VorleseKnopf key={gesucht.id} klein text={`Wo liegt ${gesucht.name}?`} />
            ) : (
              <Knopf
                k="pri"
                onClick={() => {
                  setGetippt(null);
                  setNr(nr + 1);
                }}
              >
                Weiter
              </Knopf>
            )}
          </>
        ) : fertig ? (
          <>
            <div>
              <span className="cap o">Geschafft</span>
              <h2>
                {treffer} von {runde.length} gefunden
              </h2>
            </div>
            <div className="kurs-knoepfe">
              <Knopf onClick={() => setRunde(null)}>Karte ansehen</Knopf>
              <Knopf k="pri" onClick={starten}>
                Noch einmal
              </Knopf>
            </div>
          </>
        ) : (
          <>
            <div>
              <span className="cap o">{info ? REGION_NAME[info.region] : 'Entdecken'}</span>
              <h2>{info ? info.name : 'Tippe auf einen Staat'}</h2>
              {info ? (
                <p className="muted">
                  Hauptstadt: <b>{info.hauptstadt}</b> · {info.nachbarn.length > 0 ? `Nachbarn: ${info.nachbarn.map((n) => staat(n).name).join(', ')}` : 'Kein anderer Staat grenzt an ihn.'}
                </p>
              ) : (
                <p className="muted">Jeder Staat ist hier gleich groß. In echt sind Alaska und Texas riesig und Rhode Island winzig.</p>
              )}
            </div>
            <Knopf k="pri" onClick={starten}>
              Staaten suchen
            </Knopf>
          </>
        )}
      </section>

      <div className="sk-karte">
        {STAATEN.map((s) => (
          <button
            key={s.id}
            type="button"
            className={klasse(s)}
            style={{ gridColumn: s.spalte + 1, gridRow: s.zeile + 1 }}
            onClick={() => tippen(s.id)}
            aria-label={gesucht && !getippt ? `Feld Spalte ${s.spalte + 1}, Reihe ${s.zeile + 1}` : `${s.name}, Hauptstadt ${s.hauptstadt}`}
          >
            {gesucht && !(getippt && (s.id === gesucht.id || s.id === getippt)) ? '' : s.id}
          </button>
        ))}
      </div>
    </main>
  );
}
