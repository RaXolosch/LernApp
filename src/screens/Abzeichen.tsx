// Abzeichen-Vitrine (Vorlage docs/design/abzeichen/vitrine.html): Übersicht, Filter, Fächer, Details von unten,
// Akt 4 der Freischaltung („In die Vitrine“). Dazu Serie und Tagesziel.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Icon } from '../components/Icon';
import { Knopf } from '../components/Knopf';
import { SeitenKopf } from '../components/SeitenKopf';
import { FRUEHERE, fortschritt, freischaltung, nichtMehrNeu, STUFE_NAME, STUFEN, tierVon, type Abzeichen, type Freischaltung, type Stufe } from '../lib/abzeichen';
import { abzeichenSvg, STUFEN_FARBE } from '../lib/abzeichenArt';
import { FREIE_TAGE_PRO_WOCHE, TAGESZIEL_AUSWAHL, zielAendern } from '../lib/belohnung';
import { leseAbzeichen, speichereAbzeichen, type Profil } from '../lib/db';
import { landeFunken, wenigBewegung } from '../lib/funken';
import { klang } from '../lib/klaenge';
import { tagIso } from '../lib/lernzeit';
import { useBelohnung, type Belohnung } from '../lib/useBelohnung';

type Props = { profil: Profil; ankunft?: Freischaltung; onProfilAendern: (p: Profil) => void; onZurueck: () => void };
type Filter = 'alle' | 'da' | 'offen';

const zahl = (n: number) => String(Math.round(n * 10) / 10).replace('.', ',');
const EINZAHL: Record<string, string> = { ' Tage': ' Tag', ' Abende': ' Abend', ' Runden': ' Runde', ' Fächer': ' Fach', ' Karten': ' Karte' };
/** „noch 1 Tag“ statt „noch 1 Tage“ */
const mitEinheit = (n: number, einheit = '') => zahl(n) + (Math.round(n * 10) === 10 ? (EINZAHL[einheit] ?? einheit) : einheit);

/** Alles, was ein Fach in der Vitrine braucht. */
type Fach = { a: Abzeichen; da: boolean; stufe: Stufe; stufeNr?: number; anzahl?: number; ist: number; soll: number; anteil: number; geheim: boolean; zeit?: number };

function faecherAus(b: Belohnung): Fach[] {
  return b.liste.map((a) => {
    const e = b.stand[a.id];
    const [ist, soll] = fortschritt(a, b.stand, b.werte);
    const da = !!e;
    return {
      a,
      da,
      stufe: a.stufen ? tierVon(a, Math.max(1, e?.stufe ?? 0)) : a.stufe,
      stufeNr: a.stufen && e?.stufe ? e.stufe : undefined,
      anzahl: e?.anzahl,
      ist,
      soll,
      anteil: soll ? ist / soll : 0,
      geheim: !!a.geheim && !da,
      zeit: e?.zeit,
    };
  });
}

function Bild({ f, gross = false }: { f: Fach; gross?: boolean }) {
  const html = useMemo(
    () => abzeichenSvg({ stufe: f.geheim ? 'bronze' : f.stufe, icon: f.geheim ? 'frage' : f.a.icon, farbe: f.geheim ? '#5A6170' : f.a.farbe, stufeNr: f.stufeNr }, { gesperrt: !f.da, gross, bewegt: !wenigBewegung() }),
    [f, gross],
  );
  return <div className="abz-bild" dangerouslySetInnerHTML={{ __html: html }} />;
}

/** Kippen per Finger/Maus (nur erreichte, nicht bei „Weniger Bewegung“). */
function kippen(e: React.PointerEvent<HTMLElement>) {
  const el = e.currentTarget.querySelector<HTMLElement>('.abz-art.da');
  if (!el || wenigBewegung()) return;
  const r = el.getBoundingClientRect();
  const x = (e.clientX - r.left) / r.width;
  const y = (e.clientY - r.top) / r.height;
  const k = el.classList.contains('t-legendaer') ? 18 : 10;
  el.style.transform = `rotateY(${(x - 0.5) * k}deg) rotateX(${(0.5 - y) * k}deg)`;
  el.style.setProperty('--hx', x * 100 + '%');
  el.style.setProperty('--hy', y * 100 + '%');
  el.style.setProperty('--ang', 100 + x * 60 + 'deg');
  el.classList.add('kippt');
}
function zurueckKippen(e: React.PointerEvent<HTMLElement>) {
  const el = e.currentTarget.querySelector<HTMLElement>('.abz-art');
  if (!el) return;
  el.style.transform = '';
  el.classList.remove('kippt');
}

function Balken({ anteil, gross = false }: { anteil: number; gross?: boolean }) {
  return (
    <div className={'abz-balken' + (gross ? ' gross' : '')}>
      <i style={{ width: `${Math.min(100, anteil * 100)}%` }} />
    </div>
  );
}

function Stufenpunkte({ nr, breit = false }: { nr: number; breit?: boolean }) {
  return (
    <div className={'abz-pips' + (breit ? ' breit' : '')} aria-label={`Stufe ${nr} von 3`}>
      {[1, 2, 3].map((n) => (
        <i key={n} className={n <= nr ? 'on' : ''} />
      ))}
    </div>
  );
}

export function AbzeichenSeite({ profil, ankunft, onProfilAendern, onZurueck }: Props) {
  const { belohnung: b } = useBelohnung(profil);
  const [filter, setFilter] = useState<Filter>('alle');
  const [detail, setDetail] = useState<Fach | null>(null);
  const [neuIds, setNeuIds] = useState<Set<string> | null>(null);
  const [fliegt, setFliegt] = useState(!!ankunft);
  const ringRef = useRef<HTMLDivElement>(null);
  const zahlRef = useRef<HTMLSpanElement>(null);

  // „NEU“ bleibt für diesen Besuch sichtbar, gespeichert wird gleich „nicht mehr neu“
  useEffect(() => {
    if (!b || neuIds) return;
    const ids = new Set(Object.entries(b.stand).filter(([id, e]) => !id.startsWith('_') && e.neu).map(([id]) => id));
    if (ankunft) ids.add(ankunft.id);
    setNeuIds(ids);
    if (ids.size) speichereAbzeichen(profil.id, nichtMehrNeu(leseAbzeichen(profil.id)));
  }, [b, neuIds, ankunft, profil.id]);

  const liste = useMemo(() => (b ? faecherAus(b) : []), [b]);
  const da = liste.filter((f) => f.da);
  const offen = liste.filter((f) => !f.da).sort((x, y) => Number(x.geheim) - Number(y.geheim) || y.anteil - x.anteil);
  const zaehler = fliegt ? da.length - 1 : da.length;

  // Akt 4: Das große Abzeichen fliegt von der Mitte ins Fach, landet mit „Pling“, Zähler zählt hoch
  useLayoutEffect(() => {
    if (!b || !ankunft || !fliegt) return;
    const ziel = document.querySelector<HTMLElement>(`[data-abz="${ankunft.id}"] .abz-bild`);
    if (!ziel) {
      setFliegt(false);
      return;
    }
    const fach = ziel.closest<HTMLElement>('.abz-fach')!;
    fach.scrollIntoView({ block: 'center', behavior: 'instant' as ScrollBehavior });
    ziel.style.visibility = 'hidden';
    const flieger = document.createElement('div');
    flieger.className = 'abz-flieger';
    flieger.innerHTML = abzeichenSvg(ankunft, { gross: true, bewegt: false });
    document.body.appendChild(flieger);
    const rm = wenigBewegung();
    const von = flieger.getBoundingClientRect();
    const zu = ziel.getBoundingClientRect();
    const dx = zu.left + zu.width / 2 - (von.left + von.width / 2);
    const dy = zu.top + zu.height / 2 - (von.top + von.height / 2);
    const s = zu.width / von.width;
    const farbe = STUFEN_FARBE[ankunft.stufe];
    const anim = flieger.animate(
      [{ transform: 'none' }, { offset: 0.3, transform: `translate(${dx * 0.15}px,${dy * 0.15 - 40}px) scale(1.1) rotate(-8deg)` }, { transform: `translate(${dx}px,${dy}px) scale(${s}) rotate(0)` }],
      { duration: rm ? 1 : 700, easing: 'cubic-bezier(.5,0,.2,1)', fill: 'forwards' },
    );
    let aus = false;
    anim.finished.then(() => {
      flieger.remove();
      if (aus) return;
      ziel.style.visibility = '';
      klang.landen();
      setFliegt(false);
      if (!rm) {
        ziel.animate([{ transform: 'scale(1.35)' }, { transform: 'scale(.92)' }, { transform: 'scale(1)' }], { duration: 500, easing: 'ease-out' });
        fach.animate([{ boxShadow: `0 0 0 0 ${farbe}, 0 0 40px ${farbe}` }, { boxShadow: '0 0 0 18px transparent, 0 0 0 transparent' }], { duration: 900 });
        landeFunken(zu.left + zu.width / 2, zu.top + zu.height / 2, ankunft.stufe);
        ringRef.current?.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.12)' }, { transform: 'scale(1)' }], { duration: 500, delay: 200 });
        zahlRef.current?.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.35)', color: farbe }, { transform: 'scale(1)' }], { duration: 600 });
      }
    });
    return () => {
      aus = true;
      flieger.remove();
      ziel.style.visibility = '';
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [!!b]);

  if (!b) return null;

  const gesamt = liste.length;
  const naechstes = offen.find((f) => !f.geheim && f.anteil < 1);
  const frueher = Object.entries(b.stand).filter(([id]) => FRUEHERE[id]);
  const umfang = 251.3;

  const fachKnopf = (f: Fach) => {
    const neu = neuIds?.has(f.a.id);
    return (
      <button
        key={f.a.id}
        type="button"
        data-abz={f.a.id}
        className={`abz-fach t-${f.stufe}` + (f.da ? ' da' : '')}
        onClick={() => setDetail(f)}
        onPointerMove={kippen}
        onPointerLeave={zurueckKippen}
        aria-label={f.geheim ? 'Geheimes Abzeichen' : `${f.a.name}, ${f.da ? STUFE_NAME[f.stufe] : `noch offen, ${zahl(f.ist)} von ${zahl(f.soll)}`}`}
      >
        {neu && f.da && <span className="abz-neu">NEU</span>}
        <Bild f={f} />
        <span className="abz-name">{f.geheim ? '???' : f.a.name}</span>
        {f.da ? (
          <>
            <span className={'abz-stufe t-' + f.stufe}>{STUFE_NAME[f.stufe]}</span>
            {f.stufeNr && <Stufenpunkte nr={f.stufeNr} />}
            {f.a.mehrfach && (f.anzahl ?? 0) > 1 && <span className="abz-meta">{f.anzahl} × geschafft</span>}
          </>
        ) : f.geheim ? (
          <span className="abz-meta">Geheim</span>
        ) : (
          <>
            <span className="abz-meta">
              {zahl(f.ist)} / {zahl(f.soll)}
              {f.a.einheit ?? ''}
            </span>
            <Balken anteil={f.anteil} />
          </>
        )}
      </button>
    );
  };

  return (
    <main className="seite c-seite abzeichen-seite">
      <SeitenKopf
        label="Deine Vitrine · tippe ein Abzeichen an"
        titel="Abzeichen"
        onZurueck={onZurueck}
      >
        <span className="tag o" style={{ '--c': 'var(--accent)' } as React.CSSProperties}>
          {zaehler} von {gesamt}
        </span>
      </SeitenKopf>

      <section className="card abz-uebersicht" aria-label="Übersicht">
        <div className="abz-ring" ref={ringRef}>
          <svg width="96" height="96" viewBox="0 0 96 96" aria-hidden="true">
            <circle cx="48" cy="48" r="40" fill="none" className="abz-ring-grund" strokeWidth="8" />
            <circle cx="48" cy="48" r="40" fill="none" stroke="url(#abz-g-legendaer)" strokeWidth="8" strokeLinecap="round" strokeDasharray={umfang} strokeDashoffset={umfang * (1 - zaehler / Math.max(1, gesamt))} className="abz-ring-bogen" />
          </svg>
          <div className="abz-ring-zahl">
            <span ref={zahlRef}>{zaehler}</span>
            <small>von {gesamt}</small>
          </div>
        </div>
        <div className="abz-stufen">
          {STUFEN.map((t) => (
            <div key={t} className="abz-stufenwert">
              <i className={'abz-punkt t-' + t} />
              <div>
                <b>{liste.filter((f) => f.da && f.stufe === t).length}</b>
                <span>
                  {STUFE_NAME[t]} · von {liste.filter((f) => f.stufe === t).length}
                </span>
              </div>
            </div>
          ))}
        </div>
        <div className="abz-naechstes">
          {naechstes ? (
            <>
              <div className="cap">Fast geschafft</div>
              <div className="abz-naechstes-name">{naechstes.a.name}</div>
              <Balken anteil={naechstes.anteil} />
              <div className="small muted">
                {naechstes.a.text} · noch {mitEinheit(naechstes.soll - naechstes.ist, naechstes.a.einheit)}
              </div>
            </>
          ) : (
            <div className="cap">Alles erreicht!</div>
          )}
        </div>
      </section>

      <div className="row abz-filter" role="group" aria-label="Filter">
        {(
          [
            ['alle', 'Alle'],
            ['da', 'Erreicht'],
            ['offen', 'Noch offen'],
          ] as [Filter, string][]
        ).map(([k, t]) => (
          <button key={k} type="button" className={'chip' + (filter === k ? ' on' : '')} aria-pressed={filter === k} onClick={() => setFilter(k)}>
            {t}
          </button>
        ))}
      </div>

      {filter !== 'offen' && (
        <section aria-label="Erreicht">
          <div className="abschnitt">
            <h2 className="cap">Erreicht</h2>
          </div>
          {da.length ? <div className="abz-raster">{da.map(fachKnopf)}</div> : <p className="muted">Noch keins – mach deine erste Runde!</p>}
        </section>
      )}
      {filter !== 'da' && offen.length > 0 && (
        <section aria-label="Noch offen">
          <div className="abschnitt">
            <h2 className="cap">Noch offen</h2>
          </div>
          <div className="abz-raster">{offen.map(fachKnopf)}</div>
        </section>
      )}

      {frueher.length > 0 && filter !== 'offen' && (
        <section className="card" aria-label="Frühere Abzeichen">
          <div className="cap">Frühere Abzeichen</div>
          <p className="small muted">Aus der alten Abzeichen-Liste – bleiben für immer.</p>
          {frueher.map(([id, e]) => (
            <div key={id} className="li">
              <Icon name="abzeichen" />
              <span className="grow">
                <strong>{FRUEHERE[id].titel}</strong>
                <span className="small muted"> · {FRUEHERE[id].text}</span>
              </span>
              <span className="small dim">{new Date(e.zeit).toLocaleDateString('de-DE')}</span>
            </div>
          ))}
        </section>
      )}

      <div className="g2 abz-unten">
        <section className="card">
          <div className="cap">So funktioniert die Serie</div>
          <p className="small">
            Jeder Tag, an dem du dein Tagesziel schaffst, zählt. Wochenenden, Feiertage und Ferien unterbrechen die Serie nicht. An Schultagen darfst du{' '}
            {FREIE_TAGE_PRO_WOCHE === 1 ? 'einen Tag' : `${FREIE_TAGE_PRO_WOCHE} Tage`} pro Woche aussetzen.
          </p>
          <p className="small muted">
            Serie jetzt: <strong className="o">{b.serie.laenge}</strong> {b.serie.laenge === 1 ? 'Tag' : 'Tage'} · beste: {b.besteSerie}
          </p>
        </section>
        <section className="card">
          <div className="cap">Dein Tagesziel</div>
          <p className="small muted">Wie viele Minuten willst du jeden Tag üben? Gezählt wird nur echte Übungszeit. Ein neues Ziel gilt ab heute.</p>
          <div className="row abz-ziel" role="group" aria-label="Tagesziel in Minuten">
            {TAGESZIEL_AUSWAHL.map((n) => (
              <button
                key={n}
                type="button"
                className={'chip' + (b.ziel === n ? ' on' : '')}
                aria-pressed={b.ziel === n}
                onClick={() => onProfilAendern({ ...profil, tageszielVerlauf: zielAendern(profil.tageszielVerlauf, tagIso(Date.now()), n) })}
              >
                {n} Min.
              </button>
            ))}
          </div>
        </section>
      </div>

      {detail && <Details f={detail} onZu={() => setDetail(null)} />}
    </main>
  );
}

function Details({ f, onZu }: { f: Fach; onZu: () => void }) {
  useEffect(() => {
    const t = (e: KeyboardEvent) => e.key === 'Escape' && onZu();
    addEventListener('keydown', t);
    return () => removeEventListener('keydown', t);
  }, [onZu]);
  const fs: Freischaltung | null = f.da ? freischaltung(f.a, { zeit: f.zeit ?? 0, gesehen: true, stufe: f.stufeNr, anzahl: f.anzahl }) : null;
  return createPortal(
    <div className="abz-blatt" role="dialog" aria-modal="true" aria-label={f.geheim ? 'Geheimes Abzeichen' : f.a.name}>
      <div className="abz-blatt-hinter" onClick={onZu} />
      <div className="card abz-blatt-karte" onPointerMove={kippen} onPointerLeave={zurueckKippen}>
        <Bild f={f} gross />
        <h3 className="disp">{f.geheim ? '???' : (fs?.name ?? f.a.name)}</h3>
        <p className="muted">{f.geheim ? 'Ein geheimes Abzeichen. Was du dafür tun musst, verrät es erst, wenn du es hast.' : (fs?.text ?? f.a.text)}</p>
        {f.da ? (
          <>
            <div className={'abz-stufe t-' + f.stufe}>{STUFE_NAME[f.stufe]}</div>
            {f.stufeNr && (
              <>
                <Stufenpunkte nr={f.stufeNr} breit />
                <p className="small muted">{f.stufeNr < 3 ? `Stufe ${f.stufeNr} von 3 – nächste Stufe: ${zahl(f.soll)}${f.a.einheit ?? ''} (jetzt ${zahl(f.ist)})` : 'Höchste Stufe erreicht!'}</p>
              </>
            )}
            {f.a.mehrfach && <p className="small muted">{f.anzahl ?? 1} × geschafft – jedes weitere Thema zählt dazu.</p>}
            {f.zeit ? <p className="small dim">Erreicht am {new Date(f.zeit).toLocaleDateString('de-DE')}</p> : null}
          </>
        ) : f.geheim ? null : (
          <>
            <Balken anteil={f.anteil} gross />
            <div className="abz-blatt-fortschritt">
              {zahl(f.ist)} von {zahl(f.soll)}
              {f.a.einheit ?? ''} · Seltenheit: <span className={'abz-stufe-text t-' + f.stufe}>{STUFE_NAME[f.stufe]}</span>
            </div>
          </>
        )}
        <div className="row abz-blatt-knoepfe">
          <Knopf k="sm" onClick={onZu}>
            Schließen
          </Knopf>
        </div>
      </div>
    </div>,
    document.body,
  );
}
