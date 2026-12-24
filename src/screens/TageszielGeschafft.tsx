// „Tagesziel geschafft“ (Vorlage docs/design/seiten/31-tagesziel.html): einmal pro Tag nach der Runde,
// mit der das Ziel erreicht wurde. Zeigt den Tag in Zahlen und drei Vorschläge zum Weitermachen.
import { useEffect, useState, type CSSProperties } from 'react';
import { Icon, type IconName } from '../components/Icon';
import { Knopf } from '../components/Knopf';
import { TicketKarte } from '../components/TicketKarte';
import type { Profil } from '../lib/db';
import { fachVars } from '../lib/faecher';
import { tagIso } from '../lib/lernzeit';
import { merkeGezeigt, type Sprung, type VorschlagArt } from '../lib/tagesziel';
import { useTicket } from '../lib/useTicket';
import { ladeTagesziel, type TageszielDaten } from '../lib/useTagesziel';

type Props = { profil: Profil; modulIds: string[]; onLos: (ziel: Sprung) => void; onTicket: () => void; onFertig: () => void };

const SYMBOL: Record<VorschlagArt, IconName> = {
  fehler: 'nochmal',
  arbeit: 'spickzettel',
  wochencheck: 'stern',
  lektion: 'spickzettel',
  karten: 'wechseln',
  abzeichen: 'abzeichen',
  woche: 'stundenplan',
  schwach: 'ziel',
};

const STRAHLEN = Array.from({ length: 18 }, (_, i) => {
  const punkt = (grad: number) => `${(150 * Math.cos((grad * Math.PI) / 180)).toFixed(1)},${(150 * Math.sin((grad * Math.PI) / 180)).toFixed(1)}`;
  return `0,0 ${punkt(i * 20 - 4)} ${punkt(i * 20 + 4)}`;
});
const FUNKEN = Array.from({ length: 20 }, (_, i) => ({ '--a': `${i * 18}deg`, '--r': `${110 + ((i * 46) % 78)}px` }) as CSSProperties);
const GLUT = Array.from({ length: 18 }, (_, i) => ({ '--x': `${(i * 29) % 100}%`, '--d': `${((i * 0.37) % 3).toFixed(2)}s`, '--t': `${(3 + ((i * 0.41) % 2.6)).toFixed(2)}s` }) as CSSProperties);

export function TageszielGeschafft({ profil, modulIds, onLos, onTicket, onFertig }: Props) {
  const [d, setD] = useState<TageszielDaten | null>(null);
  const ticket = useTicket(profil);

  useEffect(() => {
    let aktiv = true;
    merkeGezeigt(profil.id, tagIso(Date.now()));
    void ladeTagesziel(profil, modulIds).then((x) => {
      if (aktiv) setD(x);
    });
    return () => {
      aktiv = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profil.id]);

  if (!d) return null;

  return (
    <main className="seite c-seite tz">
      <div className="tz-fx" aria-hidden="true">
        <div className="tz-schein" />
        <svg className="tz-strahlen" viewBox="-100 -100 200 200">
          {STRAHLEN.map((p) => (
            <polygon key={p} points={p} />
          ))}
        </svg>
        <div className="tz-glut">
          {GLUT.map((s, i) => (
            <em key={i} style={s} />
          ))}
        </div>
      </div>

      <header className="tz-held">
        <div className="tz-emblem" aria-hidden="true">
          <div className="tz-funken">
            {FUNKEN.map((s, i) => (
              <u key={i} style={s} />
            ))}
          </div>
          <div className="tz-ring" />
          <svg viewBox="0 0 100 100">
            <defs>
              <linearGradient id="tz-rand" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" className="tz-g1" />
                <stop offset=".45" className="tz-g2" />
                <stop offset="1" className="tz-g3" />
              </linearGradient>
              <radialGradient id="tz-kern" cx=".45" cy=".35">
                <stop offset="0" className="tz-k1" />
                <stop offset=".6" className="tz-k2" />
                <stop offset="1" className="tz-k3" />
              </radialGradient>
            </defs>
            <polygon points="50,3 92,27 92,73 50,97 8,73 8,27" fill="url(#tz-rand)" stroke="rgba(0,0,0,.6)" strokeWidth="1.5" />
            <polygon points="50,12 84,31.5 84,68.5 50,88 16,68.5 16,31.5" fill="url(#tz-kern)" stroke="rgba(0,0,0,.5)" strokeWidth="1.5" />
            <svg x="28" y="26" width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 2c1.5 3.6 6 6 6 11.5a6 6 0 0 1-12 0c0-3 1.7-4.9 3-6 .2 2.4 1.2 4 2.8 4.3C12.6 8.3 10.8 5.8 12 2z" />
            </svg>
            <path d="M16 31.5 L50 12 L84 31.5 L84 40 Q50 22 16 40Z" fill="white" opacity=".18" />
          </svg>
        </div>
        <div className="cap o tz-kicker">Tagesziel</div>
        <h1 className="tz-titel">Geschafft!</h1>
        <p className="muted tz-satz">Stark, {profil.name} – dein Ziel für heute ist erreicht.</p>
      </header>

      <div className="g3 tz-werte">
        <section className="card">
          <div className="cap">Lernzeit heute</div>
          <div className="row tz-wert">
            <span className="num o">{d.minuten}</span>
            <span className="small muted">von {d.ziel} Min</span>
          </div>
          <div className="bar">
            <i style={{ width: '100%' }} />
          </div>
        </section>
        <section className="card">
          <div className="cap">Richtig</div>
          <div className="row tz-wert">
            <span className="num tz-gut">{d.quote ? d.quote.prozent : '–'}</span>
            <span className="small muted">{d.quote ? `% · ${d.quote.richtig} von ${d.quote.gesamt}` : 'heute keine Aufgaben'}</span>
          </div>
          <div className="bar tz-gut-balken">
            <i style={{ width: `${d.quote?.prozent ?? 0}%` }} />
          </div>
        </section>
        <section className="card">
          <div className="cap">Serie</div>
          <div className="row tz-wert">
            <span className="num o">{d.serie}</span>
            <span className="small muted">{d.serie === 1 ? 'Tag – der Anfang ist gemacht' : 'Tage am Stück'}</span>
          </div>
          <div className="tz-tage" role="img" aria-label={`Ziel geschafft an ${d.tage.filter((t) => t.geschafft).length} der letzten 7 Tage`}>
            {d.tage.map((t) => (
              <i key={t.datum} className={t.geschafft ? 'on' : ''}>
                <b>{t.kurz}</b>
              </i>
            ))}
          </div>
        </section>
      </div>

      <TicketKarte stand={ticket} onTicket={onTicket} />

      {d.vorschlaege.length > 0 && (
        <>
          <div className="row tz-mehr">
            <h2 className="cap o">Lust auf mehr?</h2>
            <span className="sp small dim">Alles ab jetzt ist Bonus</span>
          </div>
          <div className="g3 tz-vorschlaege">
            {d.vorschlaege.map((v) => (
              <button
                key={v.art}
                type="button"
                className={'card tz-vorschlag tz-' + v.art + (v.fach ? ' fach-thema' : '')}
                style={v.fach ? fachVars(v.fach) : undefined}
                onClick={() => onLos(v.ziel)}
              >
                <span className="tz-vorschlag-oben">
                  <span className="tz-symbol">
                    <Icon name={SYMBOL[v.art]} groesse={22} />
                  </span>
                  <span className="grow">
                    <b className="clamp2">{v.titel}</b>
                    <span className="small muted clamp2">{v.text}</span>
                  </span>
                </span>
                <span className="row tz-vorschlag-unten">
                  <span className="tag">{v.marke}</span>
                  <span className="sp tz-los">Los ›</span>
                </span>
              </button>
            ))}
          </div>
        </>
      )}

      <footer className="row tz-fuss">
        <span className="small dim">{d.morgen ? `Serie gesichert · morgen wartet „${d.morgen}“` : 'Serie gesichert'}</span>
        <Knopf k="pri" className="sp" onClick={onFertig}>
          <Icon name="haken" groesse={18} /> Fertig für heute
        </Knopf>
      </footer>
    </main>
  );
}
