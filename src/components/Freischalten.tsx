// Freischalt-Animation (Vorlage docs/design/abzeichen/vitrine.html, Akte 1–3):
// 1 Aufladen · 2 Knall · 3 Feiern. Akt 4 („In die Vitrine“) spielt auf der Abzeichen-Seite.
// Mehrere Abzeichen nacheinander. Bei „Weniger Bewegung“ nur Einblenden. Bleibt auch im hellen Modus dunkel.
import { useEffect, useRef, useState } from 'react';
import { alsGezeigt, STUFE_NAME, type Freischaltung, type Stufe } from '../lib/abzeichen';
import { abzeichenSvg, STUFEN_FARBE } from '../lib/abzeichenArt';
import { leseAbzeichen, speichereAbzeichen } from '../lib/db';
import { explosion, raeumeAuf, starteGlut, starteSog, stoppeQuellen, wenigBewegung } from '../lib/funken';
import { hoereFreischaltungen } from '../lib/freischalten';
import { klang } from '../lib/klaenge';
import { Knopf } from './Knopf';

const AUFLADEN: Record<Stufe, number> = { bronze: 800, silber: 1000, gold: 1250, legendaer: 1900 };
const KICKER: Record<Stufe, string> = { bronze: 'Neues Abzeichen!', silber: 'Neues Abzeichen!', gold: 'Gold-Abzeichen!', legendaer: 'Legendäres Abzeichen!' };
const KURVE = 'cubic-bezier(.2,.8,.2,1)';
const warte = (ms: number) => new Promise((r) => setTimeout(r, ms));

function beben(el: Element, amp: number, dauer: number) {
  const k: Keyframe[] = [];
  for (let i = 0; i < 8; i++) {
    const a = amp * (1 - i / 8);
    k.push({ transform: `translate(${(Math.random() * 2 - 1) * a}px,${(Math.random() * 2 - 1) * a}px)` });
  }
  k.push({ transform: 'none' });
  el.animate(k, { duration: dauer });
}

/** Hört auf gemeldete Abzeichen des aktiven Profils und zeigt sie nacheinander. */
export function FreischaltSchicht({ profilId, onVitrine }: { profilId: number; onVitrine: (letzte: Freischaltung, alle: Freischaltung[]) => void }) {
  const [liste, setListe] = useState<Freischaltung[]>([]);
  useEffect(
    () =>
      hoereFreischaltungen((id, neu) => {
        if (id === profilId) setListe((alt) => [...alt, ...neu]);
      }),
    [profilId],
  );
  if (!liste.length) return null;
  return (
    <Freischalten
      profilId={profilId}
      liste={liste}
      onFertig={(vitrine) => {
        const alle = liste;
        setListe([]);
        if (vitrine) onVitrine(alle[alle.length - 1], alle);
      }}
    />
  );
}

function Freischalten({ profilId, liste, onFertig }: { profilId: number; liste: Freischaltung[]; onFertig: (vitrine: boolean) => void }) {
  const [i, setI] = useState(0);
  const ov = useRef<HTMLDivElement>(null);
  const b = liste[i];
  const letzte = i === liste.length - 1;
  useEffect(() => raeumeAuf, []);

  useEffect(() => {
    const root = ov.current;
    if (!root || !b) return;
    let aus = false;
    speichereAbzeichen(profilId, alsGezeigt(leseAbzeichen(profilId), [b.id]));
    const q = <T extends Element = HTMLElement>(s: string) => root.querySelector(s) as T;
    const farbe = STUFEN_FARBE[b.stufe];
    const leg = b.stufe === 'legendaer';
    const hoch = leg || b.stufe === 'gold';
    root.style.setProperty('--rc', `${farbe}2E`);
    root.style.setProperty('--rc2', farbe);
    q('.abz-ov-strahlen').classList.toggle('leg', leg);
    const zeige = (s: string, o = 1, d = 500) => q(s).animate([{ opacity: 0 }, { opacity: o }], { duration: d, fill: 'forwards' });
    const hoch14 = (el: Element, d = 0) =>
      el.animate([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: 420, delay: d, easing: KURVE, fill: 'forwards' });
    const gross = q('.abz-ov-gross .abz-art');
    const buchstaben = [...root.querySelectorAll<HTMLElement>('.abz-ov-wort > span')];
    for (const s of ['.abz-ov-kicker', '.abz-ov-text', '.abz-ov-stufe', '.abz-ov-knoepfe', '.abz-ov-strahlen', '.abz-ov-glut', '.abz-ov-a1', '.abz-ov-a2', '.abz-ov-kugel']) {
      q(s).getAnimations().forEach((a) => a.cancel());
      q(s).style.opacity = '0';
    }
    q('.abz-ov-gross').classList.remove('schwebt');
    gross.style.opacity = '0';

    (async () => {
      const hinter = q('.abz-ov-hinter');
      if (wenigBewegung()) {
        hinter.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 250, fill: 'forwards' });
        gross.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, fill: 'forwards' });
        buchstaben.forEach((s) => (s.style.opacity = '1'));
        for (const s of ['.abz-ov-kicker', '.abz-ov-text', '.abz-ov-stufe', '.abz-ov-knoepfe']) zeige(s, 1, 300);
        klang.akkord(b.stufe);
        return;
      }
      // 1 – Aufladen
      hinter.animate([{ opacity: i ? 1 : 0 }, { opacity: 1 }], { duration: 350, fill: 'forwards' });
      const d = AUFLADEN[b.stufe];
      const k = q('.abz-ov-kugel').getBoundingClientRect();
      const ox = k.left + k.width / 2;
      const oy = k.top + k.height / 2;
      klang.aufladen(d / 1000);
      starteSog(ox, oy, b.stufe);
      q('.abz-ov-kugel').animate(
        [
          { opacity: 0, transform: 'scale(.1)' },
          { offset: 0.25, opacity: 1, transform: 'scale(.55)' },
          { offset: 0.4, transform: 'scale(.45)' },
          { offset: 0.6, transform: 'scale(.75)' },
          { offset: 0.7, transform: 'scale(.62)' },
          { offset: 0.85, transform: 'scale(.95)' },
          { offset: 0.92, transform: 'scale(.8)' },
          { opacity: 1, transform: 'scale(1.25)' },
        ],
        { duration: d, easing: 'ease-in', fill: 'forwards' },
      );
      if (hoch) beben(q('.abz-ov-buehne'), leg ? 6 : 3, d);
      await warte(d);
      if (aus) return;
      stoppeQuellen();

      // 2 – Knall
      klang.knall();
      klang.akkord(b.stufe);
      q('.abz-ov-blitz').animate([{ opacity: 0 }, { opacity: hoch ? 0.95 : 0.55 }, { opacity: 0 }], { duration: hoch ? 520 : 380, easing: 'ease-out' });
      q('.abz-ov-kugel').animate([{ opacity: 1, transform: 'scale(1.25)' }, { opacity: 0, transform: 'scale(2.2)' }], { duration: 300, fill: 'forwards' });
      gross.animate(
        [
          { opacity: 0, transform: 'scale(.2) rotateY(-540deg)' },
          { offset: 0.6, opacity: 1, transform: 'scale(1.28) rotateY(15deg)' },
          { offset: 0.8, transform: 'scale(.94) rotateY(-6deg)' },
          { opacity: 1, transform: 'scale(1) rotateY(0deg)' },
        ],
        { duration: 850, easing: 'cubic-bezier(.2,.8,.25,1)', fill: 'forwards' },
      );
      explosion(ox, oy, b.stufe);
      if (leg) {
        setTimeout(() => explosion(ox, oy, b.stufe, 0.7), 300);
        setTimeout(() => explosion(ox, oy, b.stufe, 0.5), 650);
      }
      starteGlut(b.stufe, leg ? 3500 : 0);
      beben(root, leg ? 16 : hoch ? 10 : 5, leg ? 600 : 400);
      q('.abz-ov-welle').animate([{ opacity: 1, transform: 'scale(.3)' }, { opacity: 0, transform: 'scale(3.4)' }], { duration: 800, easing: 'cubic-bezier(.1,.7,.3,1)' });
      q('.abz-ov-welle.w2').animate([{ opacity: 0.8, transform: 'scale(.3)' }, { opacity: 0, transform: 'scale(4.5)' }], { duration: 1100, delay: 150, easing: 'cubic-bezier(.1,.7,.3,1)' });
      zeige('.abz-ov-strahlen', 1, 700);
      zeige('.abz-ov-glut', leg ? 0.55 : 0.35, 900);
      if (b.stufe !== 'bronze') zeige('.abz-ov-a1', 0.55, 900);
      if (hoch) zeige('.abz-ov-a2', 0.45, 1200);

      // 3 – Feiern
      await warte(600);
      if (aus) return;
      q('.abz-ov-gross').classList.add('schwebt');
      gross.querySelector('.abz-glanz')?.animate([{ backgroundPosition: '150% 0' }, { backgroundPosition: '-60% 0' }], { duration: 700, easing: 'ease-in-out' });
      hoch14(q('.abz-ov-kicker'));
      buchstaben.forEach((s, n) =>
        s.animate(
          [
            { opacity: 0, transform: 'translateY(24px) scale(1.8)', filter: 'blur(6px)' },
            { offset: 0.6, opacity: 1, transform: 'translateY(-4px) scale(1.05)', filter: 'blur(0)', textShadow: `0 0 24px ${farbe}` },
            { opacity: 1, transform: 'none', textShadow: `0 0 10px ${farbe}66` },
          ],
          { duration: 500, delay: 120 + n * 45, easing: KURVE, fill: 'forwards' },
        ),
      );
      const danach = 120 + buchstaben.length * 45 + 250;
      hoch14(q('.abz-ov-text'), danach);
      q('.abz-ov-stufe').animate([{ opacity: 0, transform: 'scale(.3)' }, { offset: 0.7, opacity: 1, transform: 'scale(1.2)' }, { opacity: 1, transform: 'none' }], {
        duration: 450,
        delay: danach + 150,
        easing: KURVE,
        fill: 'forwards',
      });
      setTimeout(() => !aus && klang.pling(), danach + 250);
      q('.abz-ov-knoepfe').animate([{ opacity: 0, transform: 'translateY(14px) scale(.95)' }, { opacity: 1, transform: 'none' }], { duration: 450, delay: danach + 500, easing: KURVE, fill: 'forwards' });
    })();
    return () => {
      aus = true;
      stoppeQuellen();
    };
  }, [b, i, profilId]);

  if (!b) return null;
  const weiter = (vitrine: boolean) => {
    stoppeQuellen();
    if (!letzte && !vitrine) {
      setI(i + 1);
      return;
    }
    klang.wusch();
    onFertig(vitrine);
  };

  return (
    <div className="abz-ov" ref={ov} role="dialog" aria-modal="true" aria-label={`${KICKER[b.stufe]} ${b.name}`}>
      <div className="abz-ov-hinter" />
      <div className="abz-ov-strahlen" />
      <div className="abz-ov-buehne">
        <div className="abz-ov-glut" />
        <div className="abz-ov-aura abz-ov-a1" />
        <div className="abz-ov-aura abz-ov-a2" />
        <div className="abz-ov-welle" />
        <div className="abz-ov-welle w2" />
        <div className="abz-ov-kugel" />
        <div className="abz-ov-gross" dangerouslySetInnerHTML={{ __html: abzeichenSvg(b, { gross: true }) }} />
        <div className="abz-ov-kicker">
          {KICKER[b.stufe]}
          {liste.length > 1 && ` · ${i + 1} von ${liste.length}`}
        </div>
        <div className="abz-ov-name" key={b.id + i} aria-label={b.name}>
          {b.name.split(' ').map((wort, w) => (
            <span key={w} className="abz-ov-wort" aria-hidden="true">
              {[...wort].map((c, n) => (
                <span key={n}>{c}</span>
              ))}
            </span>
          ))}
        </div>
        <div className="abz-ov-text">{b.text}</div>
        <div>
          <span className={'abz-ov-stufe t-' + b.stufe}>{STUFE_NAME[b.stufe]}</span>
        </div>
        <div className="abz-ov-knoepfe">
          <Knopf k="pri" onClick={() => weiter(letzte)}>
            {letzte ? 'Ab in die Vitrine' : 'Nächstes Abzeichen'}
          </Knopf>
          <Knopf
            k="sm nc"
            onClick={() => {
              stoppeQuellen();
              speichereAbzeichen(profilId, alsGezeigt(leseAbzeichen(profilId), liste.map((x) => x.id)));
              onFertig(false);
            }}
          >
            {letzte ? 'Später' : 'Alle später'}
          </Knopf>
        </div>
      </div>
      <div className="abz-ov-blitz" />
    </div>
  );
}
