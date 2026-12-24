// Statistik im Design C (Vorlage docs/design/vorlagen/11-statistik): Woche im Überblick.
import { useEffect, useState } from 'react';
import { Icon } from '../components/Icon';
import { alleArbeiten, findeModul } from '../lib/content';
import { alleAntworten, lernzeitEintraege, type Antwort, type Profil } from '../lib/db';
import { fachVars } from '../lib/faecher';
import { prozent, quoteProFach, schwierigeRegeln } from '../lib/elternstatistik';
import { WOCHENTAGE, datumLang } from '../lib/kalender';
import { dauerText, tagIso, zeitFuerModule, zusammenfassen, type LernEintrag } from '../lib/lernzeit';
import { useBelohnung } from '../lib/useBelohnung';
import { Knopf } from '../components/Knopf';
import { WISSEN_ID } from '../lib/wissen';

type Props = { profil: Profil; onZurueck: () => void };

const TAG = 86_400_000;

function standFarbe(q: number): string {
  if (q >= 0.8) return 'var(--success)';
  if (q >= 0.6) return 'var(--warning)';
  return 'var(--danger)';
}

export function Statistik({ profil, onZurueck }: Props) {
  const [eintraege, setEintraege] = useState<LernEintrag[] | null>(null);
  const [antworten, setAntworten] = useState<Antwort[]>([]);
  const [gewaehlt, setGewaehlt] = useState<number | null>(null);
  const { belohnung } = useBelohnung(profil);

  useEffect(() => {
    lernzeitEintraege(profil.id).then(setEintraege);
    alleAntworten(profil.id).then(setAntworten);
  }, [profil.id]);

  if (!eintraege) return null;

  const jetzt = Date.now();
  const heute = tagIso(jetzt);
  const z = zusammenfassen(eintraege, jetzt);
  const wochenTage = new Set(z.balken.map((b) => b.datum));
  const [mj, mm, mt] = z.balken[0].datum.split('-').map(Number);
  const wochenStart = new Date(mj, mm - 1, mt).getTime();
  const heuteIndex = z.balken.findIndex((b) => b.datum === heute);
  const zeigeIndex = gewaehlt ?? heuteIndex;
  const fachVon = (id: string) => (id === WISSEN_ID ? 'Allgemeinwissen' : findeModul(id)?.fach);

  // Minuten pro Tag und Fach (diese Woche)
  const proTagFach = z.balken.map((b) => {
    const m = new Map<string, number>();
    for (const e of eintraege) {
      if (e.datum !== b.datum) continue;
      const f = fachVon(e.modulId) ?? 'Sonstiges';
      m.set(f, (m.get(f) ?? 0) + e.aktivMs);
    }
    return m;
  });
  const faecherWoche = [...new Set(proTagFach.flatMap((m) => [...m.keys()]))];
  const zielMs = (belohnung?.ziel ?? 0) * 60_000;
  const max = Math.max(...z.balken.map((b) => b.ms), zielMs, 1);

  // Kacheln
  const wocheEintraege = eintraege.filter((e) => wochenTage.has(e.datum));
  const aufgabenWoche = wocheEintraege.reduce((s, e) => s + e.aufgaben, 0);
  const antwortenWoche = antworten.filter((a) => a.zeit >= wochenStart);
  const ohneHilfe = antwortenWoche.filter((a) => a.richtig && !a.tipp).length;
  const mitTipp = antwortenWoche.filter((a) => a.richtig && a.tipp).length;
  const zielTage = z.balken.filter((b) => b.datum <= heute && zielMs > 0 && b.ms >= zielMs).length;

  // Pro Fach (diese Woche)
  const quoten = quoteProFach(antwortenWoche, fachVon);
  const faecherTabelle = [...new Set([...faecherWoche, ...quoten.keys()])]
    .map((fach) => ({
      fach,
      ms: wocheEintraege.filter((e) => fachVon(e.modulId) === fach).reduce((s, e) => s + e.aktivMs, 0),
      quote: quoten.get(fach),
      tipps: antwortenWoche.filter((a) => a.tipp && fachVon(a.modulId) === fach).length,
    }))
    .sort((a, b) => b.ms - a.ms);

  const schwierig = schwierigeRegeln(antworten, jetzt - 14 * TAG).map((r) => {
    const modul = findeModul(r.modulId);
    return { ...r, titel: modul?.regeln.find((x) => x.id === r.regelId)?.titel ?? r.regelId, fach: modul?.fach };
  });

  const module = [...z.proModul.entries()]
    .map(([id, zeit]) => ({ modul: findeModul(id), zeit }))
    .filter((x) => x.modul)
    .sort((a, b) => b.zeit.gesamt - a.zeit.gesamt);
  const arbeiten = alleArbeiten().filter((a) => a.datum >= heute);
  const ab = tagIso(jetzt - 14 * TAG);

  return (
    <main className="seite c-seite statistik">
      <header className="card hdr c-seiten-kopf">
        <Knopf k="sm nc" onClick={onZurueck}>
          <Icon name="zurueck" groesse={18} />
          Zurück
        </Knopf>
        <div className="t">
          <span className="cap ell">Diese Woche</span>
          <h1 className="ell">Statistik</h1>
        </div>
      </header>

      <div className="c-stat-kacheln">
        <section className="c-karte c-stat-kachel">
          <span className="c-label">Lernzeit</span>
          <span className="c-stat-wert">{dauerText(z.woche)}</span>
          <span className="c-label-text">
            heute {dauerText(z.heute)} · insgesamt {dauerText(z.gesamt)}
          </span>
        </section>
        <section className="c-karte c-stat-kachel">
          <span className="c-label">Aufgaben</span>
          <span className="c-stat-wert">{aufgabenWoche}</span>
          <span className="c-label-text">diese Woche gelöst</span>
        </section>
        <section className="c-karte c-stat-kachel">
          <span className="c-label">Richtig</span>
          <span className="c-stat-wert" style={antwortenWoche.length ? { color: standFarbe(ohneHilfe / antwortenWoche.length) } : undefined}>
            {antwortenWoche.length ? `${Math.round((ohneHilfe / antwortenWoche.length) * 100)} %` : '–'}
          </span>
          <span className="c-label-text">{mitTipp > 0 ? `ohne Tipp · dazu ${mitTipp} mit Tipp richtig` : 'ohne Tipp gezählt'}</span>
        </section>
        <section className="c-karte c-stat-kachel">
          <span className="c-label">Serie</span>
          <span className="c-stat-wert">
            <span className="c-akzent-text">{belohnung?.serie.laenge ?? 0}</span> <span className="c-stat-einheit">{belohnung?.serie.laenge === 1 ? 'Tag' : 'Tage'}</span>
          </span>
          <span className="c-label-text">
            Tagesziel an {zielTage} von {heuteIndex + 1} Tagen
          </span>
        </section>
      </div>

      <div className="c-stat-mitte">
        <section className="c-karte c-stat-diagramm" aria-label="Minuten pro Tag">
          <span className="c-zeile-zwischen">
            <span className="c-label">Minuten pro Tag</span>
            {zielMs > 0 && <span className="c-label-text">gestrichelt: Tagesziel {belohnung?.ziel} Min.</span>}
          </span>
          <p className="c-stat-auswahl" aria-live="polite">
            {zeigeIndex >= 0 && (
              <>
                <strong>{datumLang(z.balken[zeigeIndex].datum)}:</strong>{' '}
                {z.balken[zeigeIndex].ms > 0
                  ? [...proTagFach[zeigeIndex].entries()].map(([f, ms]) => `${f} ${dauerText(ms)}`).join(' · ')
                  : 'nicht geübt'}
              </>
            )}
          </p>
          <div className="c-saeulen" role="list" aria-label="Lernzeit pro Tag">
            {zielMs > 0 && <span className="c-ziel-linie" style={{ bottom: `${(zielMs / max) * 100}%` }} aria-hidden="true" />}
            {z.balken.map((b, i) => (
              <button
                key={b.datum}
                type="button"
                role="listitem"
                className={'c-saeule' + (i === zeigeIndex ? ' gewaehlt' : '') + (b.datum > heute ? ' zukunft' : '')}
                onClick={() => setGewaehlt(i)}
                aria-label={`${WOCHENTAGE[i]}: ${b.ms > 0 ? dauerText(b.ms) : 'nicht geübt'}`}
              >
                <span className="c-saeule-stapel" style={{ height: `${(b.ms / max) * 100}%` }}>
                  {[...proTagFach[i].entries()].map(([f, ms]) => (
                    <span key={f} className="fach-thema" style={{ ...fachVars(f), flexGrow: ms, background: 'var(--akzent)' }} />
                  ))}
                </span>
              </button>
            ))}
          </div>
          <div className="c-saeulen-tage" aria-hidden="true">
            {z.balken.map((b, i) => (
              <span key={b.datum} className={b.datum === heute ? 'heute' : ''}>
                {WOCHENTAGE[i]}
              </span>
            ))}
          </div>
          {faecherWoche.length > 0 && (
            <span className="c-legende c-klein">
              {faecherWoche.map((f) => (
                <span key={f} className="fach-thema" style={fachVars(f)}>
                  <span className="c-quadrat" /> {f}
                </span>
              ))}
            </span>
          )}
        </section>

        <div className="c-stat-rechts">
          <section className="c-karte" aria-label="Pro Fach">
            <span className="c-label">Pro Fach</span>
            {faecherTabelle.length === 0 ? (
              <p className="c-muted c-ohne-rand">Diese Woche noch nichts geübt.</p>
            ) : (
              <table className="c-tabelle">
                <thead>
                  <tr>
                    <th>Fach</th>
                    <th>Zeit</th>
                    <th>Richtig</th>
                    <th>Tipps</th>
                  </tr>
                </thead>
                <tbody>
                  {faecherTabelle.map((f) => (
                    <tr key={f.fach} className="fach-thema" style={fachVars(f.fach)}>
                      <td>
                        <span className="c-fach-strich" /> {f.fach}
                      </td>
                      <td>{f.ms > 0 ? dauerText(f.ms) : '–'}</td>
                      <td>{f.quote ? `${prozent(f.quote)} %` : '–'}</td>
                      <td className={f.tipps > 0 ? 'c-warn-text' : ''}>{f.tipps}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>

          <section className="c-karte c-stat-hakt" aria-label="Hier hakt es noch">
            <span className="c-zeile-zwischen">
              <span className="c-label">Hier hakt es noch</span>
              <span className="c-label-text">letzte 14 Tage</span>
            </span>
            {schwierig.length === 0 ? (
              <p className="c-muted c-ohne-rand">Nichts Auffälliges – weiter so!</p>
            ) : (
              schwierig.map((r) => (
                <div key={r.modulId + r.regelId} className="c-probe-thema">
                  <span className="c-zeile-zwischen">
                    <span>
                      {r.titel} <span className="c-label-text">· {r.fach}</span>
                    </span>
                    <span className="c-regel-zahl" style={{ color: standFarbe(r.quote) }}>
                      {Math.round(r.quote * 100)} %
                    </span>
                  </span>
                  <span className="c-balken" aria-hidden="true">
                    <span style={{ width: `${r.quote * 100}%`, background: standFarbe(r.quote) }} />
                  </span>
                </div>
              ))
            )}
          </section>
        </div>
      </div>

      {arbeiten.length > 0 && (
        <section className="c-karte c-liste-karte" aria-label="Für die nächsten Arbeiten">
          <span className="c-label">Für die nächsten Arbeiten</span>
          {arbeiten.map((a) => {
            const ms = zeitFuerModule(eintraege, a.module, ab);
            return (
              <div key={a.id} className="c-liste-zeile-statisch c-zeile-rand fach-thema" style={fachVars(a.fach)}>
                <span>
                  <span className="c-quadrat" /> {a.titel} <span className="c-label-text">· {datumLang(a.datum)}</span>
                </span>
                <span className={ms > 0 ? 'c-akzent-text' : 'c-muted'}>{ms > 0 ? `schon ${dauerText(ms)} geübt` : 'noch nicht geübt'}</span>
              </div>
            );
          })}
        </section>
      )}

      <section className="c-karte" aria-label="Pro Thema">
        <span className="c-label">Pro Thema</span>
        {module.length === 0 ? (
          <p className="c-muted c-ohne-rand">Noch keine Lernzeit gemessen. Starte eine Runde – dann geht's los!</p>
        ) : (
          <table className="c-tabelle">
            <thead>
              <tr>
                <th>Thema</th>
                <th>Heute</th>
                <th>Woche</th>
                <th>Gesamt</th>
                <th title="Durchschnittliche Zeit pro Aufgabe">Ø Aufgabe</th>
              </tr>
            </thead>
            <tbody>
              {module.map(({ modul, zeit }) => (
                <tr key={modul!.id} className="fach-thema" style={fachVars(modul!.fach)}>
                  <td>
                    <span className="c-fach-strich" /> {modul!.titel}
                  </td>
                  <td>{zeit.heute ? dauerText(zeit.heute) : '–'}</td>
                  <td>{zeit.woche ? dauerText(zeit.woche) : '–'}</td>
                  <td>{dauerText(zeit.gesamt)}</td>
                  <td>{zeit.msProAufgabe ? `${Math.round(zeit.msProAufgabe / 1000)} s` : '–'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <p className="c-klein c-muted c-ohne-rand">Gezählt wird nur, wenn wirklich geübt wird – keine Pausen, nicht wenn die App im Hintergrund ist.</p>
      </section>
    </main>
  );
}
