// Statistik im Design C (Vorlage docs/design/vorlagen/11-statistik): Woche, Monat oder Schuljahr im Überblick.
import { useEffect, useState } from 'react';
import { Icon } from '../components/Icon';
import { alleArbeiten, findeModul } from '../lib/content';
import { alleAntworten, lernzeitEintraege, type Antwort, type Profil } from '../lib/db';
import { fachVars } from '../lib/faecher';
import { prozent, quoteProFach, schwierigeRegeln } from '../lib/elternstatistik';
import { datumLang } from '../lib/kalender';
import { dauerText, tagIso, zeitFuerModule, zusammenfassen, type LernEintrag } from '../lib/lernzeit';
import { sichtbar } from '../lib/ausgeblendet';
import { tagesziel, zeitProTag, zielTage as tageMitZiel } from '../lib/belohnung';
import { ZEITRAEUME, abschnitte, type Zeitraum } from '../lib/zeitraum';
import { useBelohnung } from '../lib/useBelohnung';
import { Knopf } from '../components/Knopf';
import { WISSEN_ID } from '../lib/wissen';

type Props = { profil: Profil; onUeben: (modulId: string, regelId: string) => void; onZurueck: () => void };

const TAG = 86_400_000;

function standFarbe(q: number): string {
  if (q >= 0.8) return 'var(--success)';
  if (q >= 0.6) return 'var(--warning)';
  return 'var(--danger)';
}

export function Statistik({ profil, onUeben, onZurueck }: Props) {
  const [eintraege, setEintraege] = useState<LernEintrag[] | null>(null);
  const [antworten, setAntworten] = useState<Antwort[]>([]);
  const [gewaehlt, setGewaehlt] = useState<number | null>(null);
  const [zeitraum, setZeitraum] = useState<Zeitraum>('woche');
  const { belohnung } = useBelohnung(profil);

  useEffect(() => {
    lernzeitEintraege(profil.id).then(setEintraege);
    alleAntworten(profil.id).then(setAntworten);
  }, [profil.id]);

  if (!eintraege) return null;

  const jetzt = Date.now();
  const heute = tagIso(jetzt);
  const z = zusammenfassen(eintraege, jetzt);
  const saeulen = abschnitte(zeitraum, jetzt);
  const von = saeulen[0].von;
  const bis = saeulen[saeulen.length - 1].bis;
  const [vj, vm, vt] = von.split('-').map(Number);
  const beginn = new Date(vj, vm - 1, vt).getTime();
  const heuteIndex = saeulen.findIndex((s) => s.von <= heute && heute <= s.bis);
  const zeigeIndex = gewaehlt ?? heuteIndex;
  const fachVon = (id: string) => (id === WISSEN_ID ? 'Allgemeinwissen' : findeModul(id)?.fach);

  // Lernzeit pro Säule und Fach
  const proSaeule = saeulen.map((s) => {
    const m = new Map<string, number>();
    for (const e of eintraege) {
      if (e.datum < s.von || e.datum > s.bis) continue;
      const f = fachVon(e.modulId) ?? 'Sonstiges';
      m.set(f, (m.get(f) ?? 0) + e.aktivMs);
    }
    return m;
  });
  const msVon = proSaeule.map((m) => [...m.values()].reduce((s, ms) => s + ms, 0));
  const faecher = [...new Set(proSaeule.flatMap((m) => [...m.keys()]))];
  // Das Tagesziel passt nur zu Säulen, die ein Tag sind
  const zielMs = zeitraum === 'woche' ? (belohnung?.ziel ?? 0) * 60_000 : 0;
  const max = Math.max(...msVon, zielMs, 1);

  // Kacheln
  const imZeitraum = eintraege.filter((e) => e.datum >= von && e.datum <= bis);
  const aufgaben = imZeitraum.reduce((s, e) => s + e.aufgaben, 0);
  const antwortenZeitraum = antworten.filter((a) => a.zeit >= beginn);
  const ohneHilfe = antwortenZeitraum.filter((a) => a.richtig && !a.tipp).length;
  const mitTipp = antwortenZeitraum.filter((a) => a.richtig && a.tipp).length;
  const zielTage = tageMitZiel(zeitProTag(imZeitraum), (tag) => tagesziel(profil, tag)).size;
  const { label, imText } = ZEITRAEUME.find((x) => x.id === zeitraum)!;

  // Pro Fach (im Zeitraum)
  const quoten = quoteProFach(antwortenZeitraum, fachVon);
  const faecherTabelle = [...new Set([...faecher, ...quoten.keys()])]
    .map((fach) => ({
      fach,
      ms: imZeitraum.filter((e) => fachVon(e.modulId) === fach).reduce((s, e) => s + e.aktivMs, 0),
      quote: quoten.get(fach),
      tipps: antwortenZeitraum.filter((a) => a.tipp && fachVon(a.modulId) === fach).length,
    }))
    .sort((a, b) => b.ms - a.ms);

  const schwierig = schwierigeRegeln(antworten, jetzt - 14 * TAG).map((r) => {
    const modul = findeModul(r.modulId);
    return { ...r, titel: modul?.regeln.find((x) => x.id === r.regelId)?.titel ?? r.regelId, fach: modul?.fach, uebbar: !!modul && sichtbar(modul).some((a) => a.regel === r.regelId) };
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
          <span className="cap ell">{label}</span>
          <h1 className="ell">Statistik</h1>
        </div>
        <div className="acts" role="group" aria-label="Zeitraum">
          {ZEITRAEUME.map((x) => (
            <Knopf
              key={x.id}
              k={x.id === zeitraum ? 'sm sel' : 'sm'}
              aria-pressed={x.id === zeitraum}
              onClick={() => {
                setZeitraum(x.id);
                setGewaehlt(null);
              }}
            >
              {x.name}
            </Knopf>
          ))}
        </div>
      </header>

      <div className="c-stat-kacheln">
        <section className="c-karte c-stat-kachel">
          <span className="c-label">Lernzeit</span>
          <span className="c-stat-wert">{dauerText(msVon.reduce((s, ms) => s + ms, 0))}</span>
          <span className="c-label-text">
            heute {dauerText(z.heute)} · insgesamt {dauerText(z.gesamt)}
          </span>
        </section>
        <section className="c-karte c-stat-kachel">
          <span className="c-label">Aufgaben</span>
          <span className="c-stat-wert">{aufgaben}</span>
          <span className="c-label-text">{imText} gelöst</span>
        </section>
        <section className="c-karte c-stat-kachel">
          <span className="c-label">Richtig</span>
          <span className="c-stat-wert" style={antwortenZeitraum.length ? { color: standFarbe(ohneHilfe / antwortenZeitraum.length) } : undefined}>
            {antwortenZeitraum.length ? `${Math.round((ohneHilfe / antwortenZeitraum.length) * 100)} %` : '–'}
          </span>
          <span className="c-label-text">{mitTipp > 0 ? `ohne Tipp · dazu ${mitTipp} mit Tipp richtig` : 'ohne Tipp gezählt'}</span>
        </section>
        <section className="c-karte c-stat-kachel">
          <span className="c-label">Serie</span>
          <span className="c-stat-wert">
            <span className="c-akzent-text">{belohnung?.serie.laenge ?? 0}</span> <span className="c-stat-einheit">{belohnung?.serie.laenge === 1 ? 'Tag' : 'Tage'}</span>
          </span>
          <span className="c-label-text">
            Tagesziel {imText} an {zielTage} {zielTage === 1 ? 'Tag' : 'Tagen'}
          </span>
        </section>
      </div>

      <div className="c-stat-mitte">
        <section className="c-karte c-stat-diagramm" aria-label="Lernzeit">
          <span className="c-zeile-zwischen">
            <span className="c-label">Lernzeit pro {zeitraum === 'woche' ? 'Tag' : zeitraum === 'monat' ? 'Woche' : 'Monat'}</span>
            {zielMs > 0 && <span className="c-label-text">gestrichelt: Tagesziel {belohnung?.ziel} Min.</span>}
          </span>
          <p className="c-stat-auswahl" aria-live="polite">
            {zeigeIndex >= 0 && (
              <>
                <strong>{saeulen[zeigeIndex].lang}:</strong>{' '}
                {msVon[zeigeIndex] > 0
                  ? [...proSaeule[zeigeIndex].entries()].map(([f, ms]) => `${f} ${dauerText(ms)}`).join(' · ')
                  : 'nicht geübt'}
              </>
            )}
          </p>
          <div className="c-saeulen" role="list" aria-label="Lernzeit im Vergleich">
            {zielMs > 0 && <span className="c-ziel-linie" style={{ bottom: `${(zielMs / max) * 100}%` }} aria-hidden="true" />}
            {saeulen.map((b, i) => (
              <button
                key={b.von}
                type="button"
                role="listitem"
                className={'c-saeule' + (i === zeigeIndex ? ' gewaehlt' : '') + (b.von > heute ? ' zukunft' : '')}
                onClick={() => setGewaehlt(i)}
                aria-label={`${b.lang}: ${msVon[i] > 0 ? dauerText(msVon[i]) : 'nicht geübt'}`}
              >
                <span className="c-saeule-stapel" style={{ height: `${(msVon[i] / max) * 100}%` }}>
                  {[...proSaeule[i].entries()].map(([f, ms]) => (
                    <span key={f} className="fach-thema" style={{ ...fachVars(f), flexGrow: ms, background: 'var(--akzent)' }} />
                  ))}
                </span>
              </button>
            ))}
          </div>
          <div className="c-saeulen-tage" aria-hidden="true">
            {saeulen.map((b, i) => (
              <span key={b.von} className={i === heuteIndex ? 'heute' : ''}>
                {b.kurz}
              </span>
            ))}
          </div>
          {faecher.length > 0 && (
            <span className="c-legende c-klein">
              {faecher.map((f) => (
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
              <p className="c-muted c-ohne-rand">In dieser Zeit noch nichts geübt.</p>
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
                  {r.uebbar && (
                    <Knopf k="sm" className="c-stat-ueben" onClick={() => onUeben(r.modulId, r.regelId)} aria-label={`Genau das üben: ${r.titel}`}>
                      <Icon name="play" groesse={14} /> Genau das üben
                    </Knopf>
                  )}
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
