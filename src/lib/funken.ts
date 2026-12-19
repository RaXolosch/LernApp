// Partikel für die Abzeichen (Vorlage docs/design/abzeichen/vitrine.html): Explosion, Sog, Glut, Konfetti.
// Eine Leinwand über allem, wird bei Bedarf angelegt. Bei „Weniger Bewegung“ passiert hier nichts.
import { STUFEN_FUNKEN } from './abzeichenArt';
import type { Stufe } from './abzeichen';

type Teil = {
  k: 'b' | 's' | 'e' | 'c';
  x: number;
  y: number;
  vx?: number;
  vy?: number;
  tx?: number;
  ty?: number;
  sp?: number;
  ph?: number;
  life: number;
  dec?: number;
  c: string;
  r?: number;
  star?: boolean;
  rot?: number;
  vr?: number;
  w?: number;
  h?: number;
};

export const wenigBewegung = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

let cv: HTMLCanvasElement | null = null;
let cx: CanvasRenderingContext2D | null = null;
let teile: Teil[] = [];
let raf = 0;
export const quelle: { sog: { x: number; y: number; farben: string[] } | null; glut: string[] | null; konfettiBis: number } = { sog: null, glut: null, konfettiBis: 0 };

const nimm = <T,>(a: T[]) => a[(Math.random() * a.length) | 0];

function groesse() {
  if (!cv || !cx) return;
  cv.width = innerWidth * devicePixelRatio;
  cv.height = innerHeight * devicePixelRatio;
  cx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
}

function leinwand() {
  if (cv && cv.isConnected) return;
  cv = document.createElement('canvas');
  cv.className = 'abz-funken';
  cv.setAttribute('aria-hidden', 'true');
  document.body.appendChild(cv);
  cx = cv.getContext('2d');
  groesse();
  addEventListener('resize', groesse);
}

function stern(x: number, y: number, s: number, rot: number) {
  if (!cx) return;
  cx.save();
  cx.translate(x, y);
  cx.rotate(rot);
  cx.beginPath();
  cx.moveTo(0, -s);
  cx.lineTo(s * 0.25, -s * 0.25);
  cx.lineTo(s, 0);
  cx.lineTo(s * 0.25, s * 0.25);
  cx.lineTo(0, s);
  cx.lineTo(-s * 0.25, s * 0.25);
  cx.lineTo(-s, 0);
  cx.lineTo(-s * 0.25, -s * 0.25);
  cx.fill();
  cx.restore();
}

function los() {
  if (!raf) raf = requestAnimationFrame(schleife);
}

function schleife() {
  raf = 0;
  if (!cx) return;
  const W = innerWidth;
  const H = innerHeight;
  cx.clearRect(0, 0, W, H);
  if (quelle.sog) {
    const { x, y, farben } = quelle.sog;
    for (let i = 0; i < 4; i++) {
      const a = Math.random() * 7;
      const d = 180 + Math.random() * 220;
      teile.push({ k: 's', x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, tx: x, ty: y, sp: 0.035 + Math.random() * 0.03, life: 1, c: nimm(farben), r: 1 + Math.random() * 2 });
    }
  }
  if (quelle.glut && Math.random() < 0.6) {
    teile.push({ k: 'e', x: Math.random() * W, y: H + 10, vx: 0, vy: -(0.6 + Math.random() * 1.6), ph: Math.random() * 7, life: 1, dec: 0.002 + Math.random() * 0.004, c: nimm(quelle.glut), r: 1 + Math.random() * 2.5 });
  }
  if (quelle.konfettiBis > performance.now()) {
    for (let i = 0; i < 3; i++)
      teile.push({ k: 'c', x: Math.random() * W, y: -20, vx: Math.random() * 2 - 1, vy: 2 + Math.random() * 3, rot: Math.random() * 7, vr: Math.random() * 0.3 - 0.15, life: 1, dec: 0.003, c: nimm(STUFEN_FUNKEN.legendaer), w: 5 + Math.random() * 5, h: 9 + Math.random() * 7 });
  }
  cx.globalCompositeOperation = 'lighter';
  teile = teile.filter((p) => p.life > 0 && p.y < H + 40);
  for (const p of teile) {
    if (p.k === 'b') {
      p.x += p.vx!;
      p.y += p.vy!;
      p.vx! *= 0.97;
      p.vy = p.vy! * 0.97 + 0.12;
      p.life -= p.dec!;
      p.rot! += 0.1;
      cx.globalAlpha = Math.max(0, p.life);
      cx.fillStyle = p.c;
      if (p.star) stern(p.x, p.y, p.r! * 2.4, p.rot!);
      else {
        cx.beginPath();
        cx.arc(p.x, p.y, p.r!, 0, 7);
        cx.fill();
      }
    } else if (p.k === 's') {
      const ox = p.x;
      const oy = p.y;
      p.x += (p.tx! - p.x) * p.sp!;
      p.y += (p.ty! - p.y) * p.sp!;
      p.sp! *= 1.06;
      if (Math.hypot(p.tx! - p.x, p.ty! - p.y) < 8) p.life = 0;
      cx.globalAlpha = 0.9;
      cx.strokeStyle = p.c;
      cx.lineWidth = p.r!;
      cx.beginPath();
      cx.moveTo(ox, oy);
      cx.lineTo(p.x, p.y);
      cx.stroke();
    } else if (p.k === 'e') {
      p.ph! += 0.04;
      p.x += Math.sin(p.ph!) * 0.6;
      p.y += p.vy!;
      p.life -= p.dec!;
      cx.globalAlpha = Math.max(0, p.life) * 0.8;
      cx.fillStyle = p.c;
      cx.beginPath();
      cx.arc(p.x, p.y, p.r!, 0, 7);
      cx.fill();
      cx.globalAlpha *= 0.25;
      cx.beginPath();
      cx.arc(p.x, p.y, p.r! * 4, 0, 7);
      cx.fill();
    } else {
      cx.globalCompositeOperation = 'source-over';
      p.rot! += p.vr!;
      p.x += p.vx! + Math.sin(p.rot! * 2) * 0.8;
      p.y += p.vy!;
      cx.globalAlpha = 1;
      cx.fillStyle = p.c;
      cx.save();
      cx.translate(p.x, p.y);
      cx.rotate(p.rot!);
      cx.scale(1, Math.cos(p.rot! * 3));
      cx.fillRect(-p.w! / 2, -p.h! / 2, p.w!, p.h!);
      cx.restore();
      cx.globalCompositeOperation = 'lighter';
    }
  }
  cx.globalAlpha = 1;
  cx.globalCompositeOperation = 'source-over';
  if (teile.length || quelle.sog || quelle.glut || quelle.konfettiBis > performance.now()) los();
}

/** Funkenexplosion an (x, y). */
export function explosion(x: number, y: number, stufe: Stufe, mal = 1) {
  if (wenigBewegung()) return;
  leinwand();
  const farben = STUFEN_FUNKEN[stufe];
  const n = (stufe === 'legendaer' ? 190 : stufe === 'gold' ? 140 : stufe === 'silber' ? 100 : 80) * mal;
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const s = 3 + Math.random() * (stufe === 'legendaer' ? 13 : 9);
    teile.push({ k: 'b', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 2, life: 1, dec: 0.007 + Math.random() * 0.012, c: farben[i % farben.length], r: 1.5 + Math.random() * 3, star: Math.random() < 0.4, rot: Math.random() * 6 });
  }
  los();
}

/** Kleine Sterne beim Landen in der Vitrine. */
export function landeFunken(x: number, y: number, stufe: Stufe) {
  if (wenigBewegung()) return;
  leinwand();
  for (let i = 0; i < 36; i++) {
    const a = Math.random() * 7;
    const s = 1.5 + Math.random() * 4;
    teile.push({ k: 'b', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 1, life: 1, dec: 0.025, c: nimm(STUFEN_FUNKEN[stufe]), r: 1.5, star: true, rot: 0 });
  }
  los();
}

export function starteSog(x: number, y: number, stufe: Stufe) {
  if (wenigBewegung()) return;
  leinwand();
  quelle.sog = { x, y, farben: STUFEN_FUNKEN[stufe] };
  los();
}

export function starteGlut(stufe: Stufe, konfettiMs = 0) {
  if (wenigBewegung()) return;
  leinwand();
  quelle.glut = STUFEN_FUNKEN[stufe];
  if (konfettiMs) quelle.konfettiBis = performance.now() + konfettiMs;
  los();
}

export function stoppeQuellen() {
  quelle.sog = null;
  quelle.glut = null;
  quelle.konfettiBis = 0;
}

/** Glut und Konfetti sofort entfernen (Freischalt-Fenster geschlossen). */
export function raeumeAuf() {
  stoppeQuellen();
  teile = teile.filter((p) => p.k === 'b');
}
