// Klänge für die Abzeichen – per Web Audio erzeugt, keine Dateien (Vorlage docs/design/abzeichen).
// Nur wenn im Eltern-Bereich eingeschaltet (Standard: aus).
import type { Stufe } from './abzeichen';
import { tonAn } from './freischalten';

let ac: AudioContext | null = null;

function audio(): AudioContext | null {
  if (!tonAn()) return null;
  try {
    if (!ac) ac = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    if (ac.state === 'suspended') void ac.resume();
    return ac;
  } catch {
    return null;
  }
}

function ton(f: number, t: number, dauer: number, typ: OscillatorType = 'triangle', laut = 0.18, f2?: number) {
  const a = audio();
  if (!a) return;
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = typ;
  o.frequency.setValueAtTime(f, a.currentTime + t);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, a.currentTime + t + dauer);
  g.gain.setValueAtTime(0, a.currentTime + t);
  g.gain.linearRampToValueAtTime(laut, a.currentTime + t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.001, a.currentTime + t + dauer);
  o.connect(g).connect(a.destination);
  o.start(a.currentTime + t);
  o.stop(a.currentTime + t + dauer + 0.05);
}

function rauschen(t: number, dauer: number, f1: number, f2: number, laut = 0.25) {
  const a = audio();
  if (!a) return;
  const n = a.createBuffer(1, Math.floor(a.sampleRate * dauer), a.sampleRate);
  const d = n.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const s = a.createBufferSource();
  s.buffer = n;
  const bp = a.createBiquadFilter();
  bp.type = 'bandpass';
  bp.Q.value = 1.2;
  bp.frequency.setValueAtTime(f1, a.currentTime + t);
  bp.frequency.exponentialRampToValueAtTime(f2, a.currentTime + t + dauer);
  const g = a.createGain();
  g.gain.setValueAtTime(laut, a.currentTime + t);
  g.gain.exponentialRampToValueAtTime(0.001, a.currentTime + t + dauer);
  s.connect(bp).connect(g).connect(a.destination);
  s.start(a.currentTime + t);
}

export const klang = {
  aufladen(dauer: number) {
    const a = audio();
    if (!a) return;
    const o = a.createOscillator();
    const lp = a.createBiquadFilter();
    const g = a.createGain();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(70, a.currentTime);
    o.frequency.exponentialRampToValueAtTime(520, a.currentTime + dauer);
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(300, a.currentTime);
    lp.frequency.exponentialRampToValueAtTime(3500, a.currentTime + dauer);
    g.gain.setValueAtTime(0.001, a.currentTime);
    g.gain.exponentialRampToValueAtTime(0.12, a.currentTime + dauer);
    g.gain.linearRampToValueAtTime(0, a.currentTime + dauer + 0.05);
    o.connect(lp).connect(g).connect(a.destination);
    o.start();
    o.stop(a.currentTime + dauer + 0.1);
    rauschen(0, dauer, 400, 4000, 0.05);
  },
  knall() {
    ton(140, 0, 0.6, 'sine', 0.5, 35);
    rauschen(0, 0.5, 3000, 200, 0.3);
  },
  akkord(stufe: Stufe) {
    const N = { bronze: [523, 659, 784], silber: [523, 659, 784, 1047], gold: [523, 659, 784, 1047, 1319], legendaer: [392, 523, 659, 784, 1047, 1319, 1568, 2093] }[stufe];
    N.forEach((f, i) => {
      ton(f, 0.05 + i * 0.075, 0.9, 'triangle', 0.14);
      ton(f * 2, 0.05 + i * 0.075, 0.5, 'sine', 0.04);
    });
    if (stufe === 'legendaer') [1047, 1319, 1568].forEach((f) => ton(f, 0.7, 1.6, 'sine', 0.07));
  },
  pling() {
    ton(1568, 0, 0.2, 'sine', 0.08);
  },
  wusch() {
    rauschen(0, 0.45, 600, 3000, 0.18);
  },
  landen() {
    ton(880, 0, 0.15, 'sine', 0.2, 1320);
    ton(1760, 0.06, 0.25, 'triangle', 0.08);
  },
};
