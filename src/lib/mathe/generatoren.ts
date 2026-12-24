// Mathe-Generatoren: erzeugen Aufgaben mit Zufallszahlen, Ergebnis und Rechenweg.
// Stufe 1–3: Läuft es gut, werden die Aufgaben schwerer, nach Fehlern wieder leichter.
import { bruch, ggt, kgv, zahlText, type Bruch } from './bruch.ts';
import { spalten, spaltenLoesung, tafelZahlen, type TafelArt } from './tafel.ts';

export const GENERATOR_ARTEN = [
  'brueche-addieren',
  'brueche-multiplizieren',
  'brueche-dividieren',
  'negative-addieren',
  'negative-multiplizieren',
  'prozentwert',
  'grundwert',
  'prozentsatz',
  'gleichungen',
  // Grundschule Klasse 4
  'kopf-plusminus',
  'schriftlich-addieren',
  'schriftlich-subtrahieren',
  'platzhalter',
  'dividieren-nullen',
  'schriftlich-multiplizieren',
  'runden',
  'stellenwerte',
  'laengen',
  'schriftlich-dividieren',
  'umfang-flaeche',
  'tafel-ein-uebertrag',
  'tafel-uebertraege',
  'tafel-nullen',
] as const;
export type GeneratorArt = (typeof GENERATOR_ARTEN)[number];

export type Stufe = 1 | 2 | 3;

/** Ein Stück Text oder ein Bruch, der übereinander (Zähler über Nenner) angezeigt wird. */
export type Teil = string | { z: number; n: number };

export type ErzeugteAufgabe = {
  anweisung: string;
  frage: Teil[];
  ergebnis: Bruch;
  /** Wie die Antwort aussieht – für den Platzhalter im Eingabefeld */
  eingabe: 'bruch' | 'zahl' | 'x';
  rechenweg: Teil[][];
  /** Große Zahlen in der Lösung mit Leerzeichen gliedern (529 000) */
  gross?: boolean;
  /** Subtrahieren in der Stellenwerttafel (oben − unten); schritte = jede Spalte wird einzeln geführt */
  tafel?: { a: number; b: number; schritte: boolean };
};

export type GeneratorEinstellung = { art: GeneratorArt; nenner?: [number, number] };

type Zufall = () => number;

/** Stufe aus dem Lernkartei-Fach: neu/falsch → 1, Fach 2–3 → 2, Fach 4–5 → 3. */
export function stufeAusFach(fach: number): Stufe {
  return fach >= 4 ? 3 : fach >= 2 ? 2 : 1;
}

const zahl = (zufall: Zufall, min: number, max: number) => min + Math.floor(zufall() * (max - min + 1));
const eins = <T,>(zufall: Zufall, liste: readonly T[]): T => liste[Math.floor(zufall() * liste.length)];
const ohneNull = (zufall: Zufall, min: number, max: number) => {
  let x = 0;
  while (x === 0) x = zahl(zufall, min, max);
  return x;
};

/** Zahl mit echtem Minuszeichen */
const z = (x: number) => (x < 0 ? '−' : '') + Math.abs(x);
/** Negative Zahlen in Klammern, wenn sie nach einem Rechenzeichen stehen */
const k = (x: number) => (x < 0 ? `(${z(x)})` : z(x));
const b = (zaehler: number, nenner: number): Teil => (nenner === 1 ? z(zaehler) : { z: zaehler, n: nenner });
const ergebnisTeil = (e: Bruch): Teil => b(e.z, e.n);

/** „Kürzen“-Schritt, wenn nötig */
function kuerzen(zaehler: number, nenner: number): Teil[][] {
  const g = ggt(zaehler, nenner);
  if (g === 1) return [];
  return [[`Kürzen durch ${g}: `, b(zaehler, nenner), ' = ', b(zaehler / g, nenner / g)]];
}

// ---------- Brüche ----------

function bruecheAddieren(stufe: Stufe, [nMin, nMax]: [number, number], zufall: Zufall): ErzeugteAufgabe {
  const plusRechnen = zufall() < 0.6;
  const zeichen = plusRechnen ? ' + ' : ' − ';
  let n1: number;
  let n2: number;
  if (stufe === 1) {
    n1 = n2 = zahl(zufall, Math.max(nMin, 3), nMax);
  } else if (stufe === 2) {
    n1 = zahl(zufall, nMin, Math.max(nMin, Math.floor(nMax / 2)));
    n2 = n1 * zahl(zufall, 2, Math.max(2, Math.floor(nMax / n1)));
    if (zufall() < 0.5) [n1, n2] = [n2, n1];
  } else {
    let versuche = 0;
    do {
      n1 = zahl(zufall, nMin, nMax);
      n2 = zahl(zufall, nMin, nMax);
      versuche++;
    } while (versuche < 50 && (n1 === n2 || n1 % n2 === 0 || n2 % n1 === 0 || kgv(n1, n2) > 60));
    if (n1 === n2) n2 = n1 + 1;
  }
  let z1 = zahl(zufall, 1, n1 - 1);
  let z2 = zahl(zufall, 1, n2 - 1);
  // Beim Minus soll nichts Negatives herauskommen
  if (!plusRechnen && z1 * n2 < z2 * n1) [z1, n1, z2, n2] = [z2, n2, z1, n1];
  const hn = kgv(n1, n2);
  const e1 = z1 * (hn / n1);
  const e2 = z2 * (hn / n2);
  const roh = plusRechnen ? e1 + e2 : e1 - e2;
  const weg: Teil[][] = [];
  if (n1 === n2) {
    weg.push(['Gleicher Nenner: Zähler rechnen, der Nenner bleibt.']);
  } else {
    weg.push([`Hauptnenner (kleinstes gemeinsames Vielfaches von ${n1} und ${n2}): ${hn}`]);
    weg.push(['Erweitern: ', b(z1, n1), ' = ', b(e1, hn), '   und   ', b(z2, n2), ' = ', b(e2, hn)]);
  }
  weg.push([b(e1, hn), zeichen, b(e2, hn), ' = ', b(roh, hn)]);
  weg.push(...kuerzen(roh, hn));
  return {
    anweisung: 'Rechne aus. Kürze, wenn es geht.',
    frage: [b(z1, n1), zeichen, b(z2, n2), ' ='],
    ergebnis: bruch(roh, hn),
    eingabe: 'bruch',
    rechenweg: weg,
  };
}

function bruecheMultiplizieren(stufe: Stufe, [nMin, nMax]: [number, number], zufall: Zufall): ErzeugteAufgabe {
  const n1 = zahl(zufall, Math.max(nMin, 2), stufe === 3 ? nMax : Math.min(nMax, 9));
  const z1 = zahl(zufall, 1, n1 - 1);
  if (stufe === 1) {
    const f = zahl(zufall, 2, 6);
    return {
      anweisung: 'Rechne aus. Kürze, wenn es geht.',
      frage: [b(z1, n1), ` · ${f} =`],
      ergebnis: bruch(z1 * f, n1),
      eingabe: 'bruch',
      rechenweg: [
        ['Bruch mal ganze Zahl: nur den Zähler malnehmen, der Nenner bleibt.'],
        [b(z1, n1), ` · ${f} = `, b(z1 * f, n1)],
        ...kuerzen(z1 * f, n1),
      ],
    };
  }
  const n2 = zahl(zufall, Math.max(nMin, 2), stufe === 3 ? nMax : Math.min(nMax, 9));
  const z2 = zahl(zufall, 1, n2 - 1);
  return {
    anweisung: 'Rechne aus. Kürze, wenn es geht.',
    frage: [b(z1, n1), ' · ', b(z2, n2), ' ='],
    ergebnis: bruch(z1 * z2, n1 * n2),
    eingabe: 'bruch',
    rechenweg: [
      ['Zähler mal Zähler, Nenner mal Nenner.'],
      [b(z1, n1), ' · ', b(z2, n2), ' = ', b(z1 * z2, n1 * n2)],
      ...kuerzen(z1 * z2, n1 * n2),
    ],
  };
}

function bruecheDividieren(stufe: Stufe, [nMin, nMax]: [number, number], zufall: Zufall): ErzeugteAufgabe {
  const n1 = zahl(zufall, Math.max(nMin, 2), stufe === 3 ? nMax : Math.min(nMax, 9));
  const z1 = zahl(zufall, 1, n1 - 1);
  if (stufe === 1) {
    const d = zahl(zufall, 2, 5);
    return {
      anweisung: 'Rechne aus. Kürze, wenn es geht.',
      frage: [b(z1, n1), ` : ${d} =`],
      ergebnis: bruch(z1, n1 * d),
      eingabe: 'bruch',
      rechenweg: [
        ['Bruch durch ganze Zahl: den Nenner malnehmen, der Zähler bleibt.'],
        [b(z1, n1), ` : ${d} = `, b(z1, n1 * d)],
        ...kuerzen(z1, n1 * d),
      ],
    };
  }
  const n2 = zahl(zufall, Math.max(nMin, 2), stufe === 3 ? nMax : Math.min(nMax, 9));
  const z2 = zahl(zufall, 1, n2 - 1);
  return {
    anweisung: 'Rechne aus. Kürze, wenn es geht.',
    frage: [b(z1, n1), ' : ', b(z2, n2), ' ='],
    ergebnis: bruch(z1 * n2, n1 * z2),
    eingabe: 'bruch',
    rechenweg: [
      ['Durch einen Bruch teilen = mit dem Kehrwert malnehmen.'],
      [b(z1, n1), ' : ', b(z2, n2), ' = ', b(z1, n1), ' · ', b(n2, z2), ' = ', b(z1 * n2, n1 * z2)],
      ...kuerzen(z1 * n2, n1 * z2),
    ],
  };
}

// ---------- Negative Zahlen ----------

function plusRegel(a: number, c: number): string {
  if (a >= 0 && c >= 0) return 'Beide positiv: einfach addieren.';
  if ((a < 0) === (c < 0)) return 'Gleiche Vorzeichen: Beträge addieren, das Vorzeichen bleibt.';
  return 'Verschiedene Vorzeichen: größerer Betrag minus kleinerer Betrag, Vorzeichen der Zahl mit dem größeren Betrag.';
}

function negativeAddieren(stufe: Stufe, zufall: Zufall): ErzeugteAufgabe {
  const max = stufe === 1 ? 10 : stufe === 2 ? 50 : 30;
  const a = ohneNull(zufall, -max, max);
  const c = ohneNull(zufall, -max, max);
  const weg: Teil[][] = [];
  if (stufe < 3) {
    const plusRechnen = zufall() < 0.5;
    if (plusRechnen) {
      weg.push([plusRegel(a, c)], [`${z(a)} + ${k(c)} = ${z(a + c)}`]);
      return { anweisung: 'Rechne aus.', frage: [`${z(a)} + ${k(c)} =`], ergebnis: bruch(a + c), eingabe: 'zahl', rechenweg: weg };
    }
    weg.push(
      ['Minus eine Zahl = plus ihre Gegenzahl.'],
      [`${z(a)} − ${k(c)} = ${z(a)} + ${k(-c)}`],
      [plusRegel(a, -c)],
      [`${z(a)} + ${k(-c)} = ${z(a - c)}`],
    );
    return { anweisung: 'Rechne aus.', frage: [`${z(a)} − ${k(c)} =`], ergebnis: bruch(a - c), eingabe: 'zahl', rechenweg: weg };
  }
  const d = ohneNull(zufall, -max, max);
  const zw = a - c;
  return {
    anweisung: 'Rechne aus. Von links nach rechts.',
    frage: [`${z(a)} − ${k(c)} + ${k(d)} =`],
    ergebnis: bruch(zw + d),
    eingabe: 'zahl',
    rechenweg: [
      ['Minus eine Zahl = plus ihre Gegenzahl. Dann von links nach rechts.'],
      [`${z(a)} − ${k(c)} = ${z(a)} + ${k(-c)} = ${z(zw)}`],
      [`${z(zw)} + ${k(d)} = ${z(zw + d)}`],
    ],
  };
}

function malRegel(a: number, c: number): string {
  return (a < 0) === (c < 0) ? 'Gleiche Vorzeichen → Ergebnis positiv.' : 'Verschiedene Vorzeichen → Ergebnis negativ.';
}

function negativeMultiplizieren(stufe: Stufe, zufall: Zufall): ErzeugteAufgabe {
  const max = stufe === 1 ? 6 : stufe === 2 ? 12 : 9;
  const a = ohneNull(zufall, -max, max);
  const c = ohneNull(zufall, -max, max);
  if (stufe === 3) {
    const d = ohneNull(zufall, -5, 5);
    const zw = a * c;
    return {
      anweisung: 'Rechne aus.',
      frage: [`${z(a)} · ${k(c)} · ${k(d)} =`],
      ergebnis: bruch(zw * d),
      eingabe: 'zahl',
      rechenweg: [
        ['Schritt für Schritt: Vorzeichen bestimmen, dann die Beträge malnehmen.'],
        [`${z(a)} · ${k(c)} = ${z(zw)}   (${malRegel(a, c)})`],
        [`${z(zw)} · ${k(d)} = ${z(zw * d)}   (${malRegel(zw, d)})`],
      ],
    };
  }
  if (zufall() < 0.5) {
    return {
      anweisung: 'Rechne aus.',
      frage: [`${z(a)} · ${k(c)} =`],
      ergebnis: bruch(a * c),
      eingabe: 'zahl',
      rechenweg: [[malRegel(a, c)], [`${Math.abs(a)} · ${Math.abs(c)} = ${Math.abs(a * c)}`], [`${z(a)} · ${k(c)} = ${z(a * c)}`]],
    };
  }
  const p = a * c;
  return {
    anweisung: 'Rechne aus.',
    frage: [`${z(p)} : ${k(a)} =`],
    ergebnis: bruch(c),
    eingabe: 'zahl',
    rechenweg: [[malRegel(p, a)], [`${Math.abs(p)} : ${Math.abs(a)} = ${Math.abs(c)}`], [`${z(p)} : ${k(a)} = ${z(c)}`]],
  };
}

// ---------- Prozentrechnung ----------

/** Euro-Betrag, Cent immer zweistellig: 3,50 € */
const geld = (x: Bruch) => zahlText(x).replace(/,(\d)$/, (_, d: string) => `,${d}0`) + ' €';
const gz = (x: number) => geld(bruch(x));

function prozentwert(stufe: Stufe, zufall: Zufall): ErzeugteAufgabe {
  let p: number;
  let g: number;
  if (stufe === 1) {
    p = eins(zufall, [10, 20, 25, 50, 75]);
    g = 20 * zahl(zufall, 1, 20);
  } else if (stufe === 2) {
    p = eins(zufall, [5, 15, 30, 40, 60, 80, 12, 35]);
    g = 10 * zahl(zufall, 3, 60);
  } else {
    p = zahl(zufall, 1, 99);
    g = zahl(zufall, 20, 500);
  }
  const w = bruch(g * p, 100);
  const frage =
    zufall() < 0.5
      ? `Ein Fahrrad kostet ${gz(g)}. Im Angebot gibt es ${p} % Rabatt. Wie viel Euro spart man?`
      : `Wie viel sind ${p} % von ${gz(g)}?`;
  return {
    anweisung: 'Berechne den Prozentwert (in Euro).',
    frage: [frage],
    ergebnis: w,
    eingabe: 'zahl',
    rechenweg: [
      ['Gesucht ist der Prozentwert W. Formel: W = G · p : 100'],
      [`1 % von ${gz(g)} = ${geld(bruch(g, 100))}`],
      [`${p} % = ${p} · ${geld(bruch(g, 100))} = ${geld(w)}`],
    ],
  };
}

function grundwert(stufe: Stufe, zufall: Zufall): ErzeugteAufgabe {
  const p = stufe === 1 ? eins(zufall, [10, 20, 25, 50]) : stufe === 2 ? eins(zufall, [5, 15, 30, 40, 60, 75]) : eins(zufall, [2, 4, 8, 12, 35, 45, 64]);
  // Grundwert so wählen, dass der Prozentwert eine glatte Zahl ist
  const schritt = 100 / ggt(p, 100);
  const g = schritt * zahl(zufall, 1, stufe === 3 ? 40 : 20);
  const w = (g * p) / 100;
  return {
    anweisung: 'Berechne den Grundwert (in Euro).',
    frage: [`${p} % sind ${gz(w)}. Wie viel sind 100 %?`],
    ergebnis: bruch(g),
    eingabe: 'zahl',
    rechenweg: [
      ['Gesucht ist der Grundwert G. Formel: G = W · 100 : p'],
      [`1 % = ${gz(w)} : ${p} = ${geld(bruch(w, p))}`],
      [`100 % = 100 · ${geld(bruch(w, p))} = ${gz(g)}`],
    ],
  };
}

function prozentsatz(stufe: Stufe, zufall: Zufall): ErzeugteAufgabe {
  const g = stufe === 1 ? eins(zufall, [100, 200, 50, 400]) : stufe === 2 ? 100 * zahl(zufall, 2, 9) : eins(zufall, [20, 25, 40, 50, 80, 125, 250]);
  const p = stufe === 1 ? eins(zufall, [10, 20, 25, 50, 75]) : stufe === 2 ? zahl(zufall, 1, 99) : 4 * zahl(zufall, 1, 24);
  const w = bruch(g * p, 100);
  return {
    anweisung: 'Berechne den Prozentsatz (in %).',
    frage: [`Wie viel Prozent sind ${geld(w)} von ${gz(g)}?`],
    ergebnis: bruch(p),
    eingabe: 'zahl',
    rechenweg: [
      ['Gesucht ist der Prozentsatz p. Formel: p = W · 100 : G'],
      [`p = ${geld(w)} · 100 : ${gz(g)}`],
      [`p = ${p} %`],
    ],
  };
}

// ---------- Gleichungen ----------

/** „3x“, „x“, „−x“ */
const xTerm = (a: number) => (a === 1 ? 'x' : a === -1 ? '−x' : `${z(a)}x`);
/** „ + 4“ oder „ − 4“ */
const plusZahl = (c: number) => (c < 0 ? ` − ${-c}` : ` + ${c}`);

function gleichungen(stufe: Stufe, zufall: Zufall): ErzeugteAufgabe {
  const x = ohneNull(zufall, stufe === 1 ? -10 : -12, stufe === 1 ? 20 : 12);
  const weg: Teil[][] = [];
  let frage: string;
  if (stufe === 1) {
    const c = ohneNull(zufall, -15, 15);
    const r = x + c;
    frage = `x${plusZahl(c)} = ${z(r)}`;
    weg.push([`Auf beiden Seiten ${c < 0 ? `+ ${-c}` : `− ${c}`} rechnen:`], [`x = ${z(r)}${plusZahl(-c)} = ${z(x)}`]);
  } else if (stufe === 2) {
    const a = ohneNull(zufall, -9, 9);
    const aa = Math.abs(a) === 1 ? a * 3 : a;
    const c = ohneNull(zufall, -20, 20);
    const r = aa * x + c;
    frage = `${xTerm(aa)}${plusZahl(c)} = ${z(r)}`;
    weg.push(
      [`Auf beiden Seiten ${c < 0 ? `+ ${-c}` : `− ${c}`} rechnen:`],
      [`${xTerm(aa)} = ${z(r - c)}`],
      [`Durch ${k(aa)} teilen:`],
      [`x = ${z(r - c)} : ${k(aa)} = ${z(x)}`],
    );
  } else {
    const c2 = zahl(zufall, 1, 6);
    const a = c2 + zahl(zufall, 1, 5);
    const c = ohneNull(zufall, -15, 15);
    const d = (a - c2) * x + c;
    frage = `${xTerm(a)}${plusZahl(c)} = ${xTerm(c2)}${plusZahl(d)}`.replace(/ \+ 0$/, '');
    weg.push(
      [`Auf beiden Seiten − ${xTerm(c2)} rechnen:`],
      [`${xTerm(a - c2)}${plusZahl(c)} = ${z(d)}`],
      [`Auf beiden Seiten ${c < 0 ? `+ ${-c}` : `− ${c}`} rechnen:`],
      [`${xTerm(a - c2)} = ${z(d - c)}`],
      ...(a - c2 === 1 ? [] : [[`Durch ${a - c2} teilen:`], [`x = ${z(d - c)} : ${a - c2} = ${z(x)}`]]),
    );
  }
  weg.push([`Probe: x = ${z(x)} einsetzen – beide Seiten sind gleich.`]);
  return { anweisung: 'Löse die Gleichung. Gib x an.', frage: [frage], ergebnis: bruch(x), eingabe: 'x', rechenweg: weg };
}

// ---------- Grundschule: Kopfrechnen und schriftliches Rechnen ----------

/** Zahl in Dreiergruppen: 529 000 (schmales, festes Leerzeichen) */
export const gz3 = (x: number) => String(x).replace(/\B(?=(\d{3})+(?!\d))/g, '\u202F');
const STELLEN = ['Einer', 'Zehner', 'Hunderter', 'Tausender', 'Zehntausender', 'Hunderttausender', 'Millionen'];
const ziffer = (x: number, stelle: number) => Math.floor(x / 10 ** stelle) % 10;
const stellenZahl = (x: number) => String(x).length;

function kopfPlusMinus(stufe: Stufe, zufall: Zufall): ErzeugteAufgabe {
  // Stufe 1: 4 300 + 500 · Stufe 2: 529 000 + 8 000 · Stufe 3: über die nächste Stufe hinweg (395 000 + 7 000, 1 204 000 − 9 000)
  const einheit = stufe === 1 ? 100 : 1000;
  let a: number;
  let c: number;
  const plus = zufall() < 0.5;
  if (stufe === 1) {
    a = 100 * zahl(zufall, 11, 98);
    c = 100 * zahl(zufall, 1, 9);
  } else if (stufe === 2) {
    a = 1000 * zahl(zufall, 101, 989);
    c = 1000 * zahl(zufall, 1, 9);
    // ohne Übergang
    const e = (a / 1000) % 10;
    if (plus && e + c / 1000 > 9) a -= 1000 * (e + c / 1000 - 9);
    if (!plus && e < c / 1000) a += 1000 * (c / 1000 - e);
  } else {
    c = 1000 * zahl(zufall, 2, 9);
    a = 1000 * (10 * zahl(zufall, 10, 129) + (plus ? zahl(zufall, 10 - c / 1000, 9) : zahl(zufall, 0, c / 1000 - 1)));
  }
  const r = plus ? a + c : a - c;
  const zeichen = plus ? ' + ' : ' − ';
  const kurz = (x: number) => x / einheit;
  const name = einheit === 100 ? 'Hunderter' : 'Tausender';
  return {
    anweisung: 'Rechne im Kopf.',
    frage: [`${gz3(a)}${zeichen}${gz3(c)} =`],
    ergebnis: bruch(r),
    eingabe: 'zahl',
    gross: true,
    rechenweg: [
      [`In ${name} denken: ${kurz(a)}${zeichen}${kurz(c)} = ${kurz(r)}`],
      [`${kurz(r)} ${name} = ${gz3(r)}`],
    ],
  };
}

function schriftlichAddieren(stufe: Stufe, zufall: Zufall): ErzeugteAufgabe {
  const n = stufe === 3 ? 3 : 2;
  const [min, max] = stufe === 1 ? [1000, 9999] : stufe === 2 ? [10000, 499999] : [100000, 329999];
  const zahlen = Array.from({ length: n }, () => zahl(zufall, min, max));
  const summe = zahlen.reduce((s, x) => s + x, 0);
  const weg: Teil[][] = [['Stellengerecht untereinander schreiben, dann von rechts nach links addieren.']];
  let uebertrag = 0;
  for (let s = 0; s < stellenZahl(summe); s++) {
    const ziffern = zahlen.map((x) => ziffer(x, s)).filter((d, i) => d > 0 || zahlen[i] >= 10 ** s);
    const sum = ziffern.reduce((a, d) => a + d, 0) + uebertrag;
    const teile = [...ziffern.map(String), ...(uebertrag ? [`${uebertrag} (gemerkt)`] : [])];
    if (teile.length === 0) break;
    const neu = Math.floor(sum / 10);
    weg.push([`${STELLEN[s]}: ${teile.join(' + ')} = ${sum}${neu > 0 && s < stellenZahl(summe) - 1 ? ` → schreibe ${sum % 10}, merke ${neu}` : ''}`]);
    uebertrag = neu;
  }
  return {
    anweisung: 'Rechne schriftlich. Schreib die Zahlen untereinander.',
    frage: [zahlen.map(gz3).join(' + ') + ' ='],
    ergebnis: bruch(summe),
    eingabe: 'zahl',
    gross: true,
    rechenweg: weg,
  };
}

function schriftlichSubtrahieren(stufe: Stufe, zufall: Zufall): ErzeugteAufgabe {
  let a: number;
  if (stufe === 1) a = zahl(zufall, 2000, 9999);
  else if (stufe === 2) a = zahl(zufall, 20000, 999999);
  else a = 100000 * zahl(zufall, 2, 9) + (zufall() < 0.5 ? 0 : 1000 * zahl(zufall, 1, 9)); // viele Nullen: 600 000, 704 000
  const b = zahl(zufall, Math.floor(a / 10), a - 1);
  const r = a - b;
  const weg: Teil[][] = [['Untereinander schreiben. Von rechts nach links ergänzen: von der unteren bis zur oberen Ziffer.']];
  let ue = 0;
  for (let s = 0; s < stellenZahl(a); s++) {
    const oben = ziffer(a, s);
    const unten = ziffer(b, s) + ue;
    if (b < 10 ** s && ue === 0) {
      weg.push([`${STELLEN[s]}: ${oben} herunterschreiben`]);
      continue;
    }
    if (unten <= oben) {
      weg.push([`${STELLEN[s]}: ${ue ? `${unten - ue} + 1 = ${unten}, ` : ''}von ${unten} bis ${oben} sind ${oben - unten}`]);
      ue = 0;
    } else {
      weg.push([`${STELLEN[s]}: ${ue ? `${unten - ue} + 1 = ${unten}, ` : ''}von ${unten} bis 1${oben} sind ${10 + oben - unten}, 1 an`]);
      ue = 1;
    }
  }
  weg.push([`Probe: ${gz3(r)} + ${gz3(b)} = ${gz3(a)}`]);
  return {
    anweisung: 'Rechne schriftlich. Schreib die Zahlen untereinander.',
    frage: [`${gz3(a)} − ${gz3(b)} =`],
    ergebnis: bruch(r),
    eingabe: 'zahl',
    gross: true,
    rechenweg: weg,
  };
}

function subtraktionsTafel(art: TafelArt, stufe: Stufe, zufall: Zufall): ErzeugteAufgabe {
  const [a, b] = tafelZahlen(art, stufe, zufall);
  const weg: Teil[][] = spalten(a, b).map((s) => [
    `${STELLEN[s.stelle]}: ${spaltenLoesung(s)}`,
  ]);
  weg.push([`Probe: ${gz3(a - b)} + ${gz3(b)} = ${gz3(a)}`]);
  return {
    anweisung: stufe === 1 ? 'Rechne Schritt für Schritt von rechts nach links.' : 'Füll die Tafel aus. Vergiss die Überträge nicht!',
    frage: [`${gz3(a)} − ${gz3(b)} =`],
    ergebnis: bruch(a - b),
    eingabe: 'zahl',
    gross: true,
    rechenweg: weg,
    tafel: { a, b, schritte: stufe === 1 },
  };
}

function platzhalter(stufe: Stufe, zufall: Zufall): ErzeugteAufgabe {
  const L = '□';
  const art = zahl(zufall, 0, 3); // 0 plus, 1 minus, 2 mal, 3 geteilt
  let frage: string;
  let x: number;
  let weg: string;
  if (art <= 1) {
    const max = stufe === 1 ? 50 : stufe === 2 ? 100 : 1000;
    x = zahl(zufall, 2, max - 1);
    const c = zahl(zufall, 2, max - 1);
    if (art === 0) {
      const r = x + c;
      if (zufall() < 0.5) [frage, weg] = [`${L} + ${c} = ${r}`, `Umkehraufgabe: ${r} − ${c} = ${x}`];
      else [frage, weg] = [`${c} + ${L} = ${r}`, `Umkehraufgabe: ${r} − ${c} = ${x}`];
    } else {
      // □ − c = r  oder  a − □ = r
      if (zufall() < 0.5) {
        const r = x;
        x = r + c;
        [frage, weg] = [`${L} − ${c} = ${r}`, `Umkehraufgabe: ${r} + ${c} = ${x}`];
      } else {
        const a = x + c;
        [frage, weg] = [`${a} − ${L} = ${c}`, `Rechne: ${a} − ${c} = ${x}`];
      }
    }
  } else {
    const faktor = stufe === 3 ? 10 * zahl(zufall, 1, 9) : 1;
    const a = zahl(zufall, 2, stufe === 1 ? 10 : 12);
    x = zahl(zufall, 2, stufe === 1 ? 10 : 12) * faktor;
    const p = a * x;
    if (art === 2) [frage, weg] = zufall() < 0.5 ? [`${a} · ${L} = ${gz3(p)}`, `Umkehraufgabe: ${gz3(p)} : ${a} = ${x}`] : [`${L} · ${a} = ${gz3(p)}`, `Umkehraufgabe: ${gz3(p)} : ${a} = ${x}`];
    else if (zufall() < 0.5) [frage, weg] = [`${gz3(p)} : ${L} = ${a}`, `Rechne: ${gz3(p)} : ${a} = ${x}`];
    else {
      const q = x;
      x = p;
      [frage, weg] = [`${L} : ${a} = ${q}`, `Umkehraufgabe: ${q} · ${a} = ${gz3(p)}`];
    }
  }
  return {
    anweisung: 'Welche Zahl gehört in das Kästchen?',
    frage: [frage],
    ergebnis: bruch(x),
    eingabe: 'zahl',
    gross: true,
    rechenweg: [[weg], ['Probe: Setz die Zahl ein – die Aufgabe muss stimmen.']],
  };
}

function dividierenNullen(stufe: Stufe, zufall: Zufall): ErzeugteAufgabe {
  const d = zahl(zufall, 2, 9);
  const q = zahl(zufall, 2, 9) * (stufe === 1 ? 1 : zahl(zufall, 1, 2) === 1 ? 1 : zahl(zufall, 2, 9) > 5 ? 10 : 1);
  let nullenDivisor: number;
  let nullenErgebnis: number;
  if (stufe === 1) {
    nullenDivisor = 0;
    nullenErgebnis = zahl(zufall, 1, 3);
  } else if (stufe === 2) {
    nullenDivisor = zahl(zufall, 1, 2);
    nullenErgebnis = zahl(zufall, 0, 1);
  } else {
    nullenDivisor = zahl(zufall, 1, 3);
    nullenErgebnis = zahl(zufall, 1, 2);
  }
  const divisor = d * 10 ** nullenDivisor;
  const ergebnis = q * 10 ** nullenErgebnis;
  const dividend = divisor * ergebnis;
  const weg: string[] = [];
  if (nullenDivisor > 0) {
    weg.push(`Bei beiden Zahlen gleich viele Nullen streichen (${nullenDivisor}): ${gz3(dividend / 10 ** nullenDivisor)} : ${d}`);
  }
  const rest = dividend / 10 ** nullenDivisor;
  weg.push(`${gz3(rest)} : ${d} = ${gz3(ergebnis)}  (denn ${gz3(ergebnis)} · ${d} = ${gz3(rest)})`);
  return {
    anweisung: 'Rechne im Kopf.',
    frage: [`${gz3(dividend)} : ${gz3(divisor)} =`],
    ergebnis: bruch(ergebnis),
    eingabe: 'zahl',
    gross: true,
    rechenweg: weg.map((w) => [w]),
  };
}

function schriftlichMultiplizieren(stufe: Stufe, zufall: Zufall): ErzeugteAufgabe {
  // Stufe 1: dreistellig · einstellig · Stufe 2: vier-/fünfstellig · einstellig · Stufe 3: dreistellig · zweistellig
  const a = stufe === 1 ? zahl(zufall, 102, 989) : stufe === 2 ? zahl(zufall, 1012, 49989) : zahl(zufall, 102, 989);
  const b = stufe === 3 ? zahl(zufall, 12, 49) : zahl(zufall, 3, 9);
  const r = a * b;
  const weg: Teil[][] = [];
  if (b < 10) {
    weg.push([`Multipliziere jede Ziffer von ${gz3(a)} mit ${b}, von rechts nach links.`]);
    let ue = 0;
    for (let s = 0; s < stellenZahl(a); s++) {
      const p = ziffer(a, s) * b + ue;
      const letzte = s === stellenZahl(a) - 1;
      weg.push([`${STELLEN[s]}: ${b} · ${ziffer(a, s)}${ue ? ` + ${ue} (gemerkt)` : ''} = ${p}${!letzte && p >= 10 ? ` → schreibe ${p % 10}, merke ${Math.floor(p / 10)}` : ''}`]);
      ue = Math.floor(p / 10);
    }
  } else {
    const z = Math.floor(b / 10) * 10;
    const e = b % 10;
    weg.push(['Erst mit den Zehnern, dann mit den Einern malnehmen, zum Schluss addieren.']);
    weg.push([`${gz3(a)} · ${z} = ${gz3(a * z)}`]);
    if (e > 0) weg.push([`${gz3(a)} · ${e} = ${gz3(a * e)}`]);
    if (e > 0) weg.push([`${gz3(a * z)} + ${gz3(a * e)} = ${gz3(r)}`]);
  }
  weg.push([`Überschlag: etwa ${gz3(Math.round(a / 10 ** (stellenZahl(a) - 1)) * 10 ** (stellenZahl(a) - 1))} · ${b < 10 ? b : Math.round(b / 10) * 10} – passt das Ergebnis ungefähr?`]);
  return {
    anweisung: 'Rechne schriftlich.',
    frage: [`${gz3(a)} · ${b} =`],
    ergebnis: bruch(r),
    eingabe: 'zahl',
    gross: true,
    rechenweg: weg,
  };
}

const RUNDEN_STELLE = ['Zehner', 'Hunderter', 'Tausender', 'Zehntausender', 'Hunderttausender'];

function runden(stufe: Stufe, zufall: Zufall): ErzeugteAufgabe {
  // Stufe 1: vierstellig auf Zehner/Hunderter · Stufe 2: sechsstellig auf Tausender · Stufe 3: auf Zehn-/Hunderttausender, oft mit 5 oder 9 an der Entscheidungsstelle
  const stelle = stufe === 1 ? zahl(zufall, 1, 2) : stufe === 2 ? 3 : zahl(zufall, 4, 5);
  let x = stufe === 1 ? zahl(zufall, 1001, 9989) : zahl(zufall, 100001, 989999);
  if (stufe === 3 && zufall() < 0.5) {
    // Ziffer rechts neben der Rundungsstelle auf 5 setzen
    const d = ziffer(x, stelle - 1);
    x += (5 - d) * 10 ** (stelle - 1);
  }
  const einheit = 10 ** stelle;
  const r = Math.round(x / einheit) * einheit;
  const entscheider = ziffer(x, stelle - 1);
  return {
    anweisung: `Runde auf ${RUNDEN_STELLE[stelle - 1]}.`,
    frage: [`${gz3(x)} ≈`],
    ergebnis: bruch(r),
    eingabe: 'zahl',
    gross: true,
    rechenweg: [
      [`Schau auf die Ziffer rechts neben den ${RUNDEN_STELLE[stelle - 1]}n: ${entscheider}`],
      [entscheider >= 5 ? `${entscheider} ist 5 oder mehr → aufrunden` : `${entscheider} ist kleiner als 5 → abrunden`],
      [`${gz3(x)} ≈ ${gz3(r)}`],
    ],
  };
}

const KUERZEL = ['E', 'Z', 'H', 'T', 'ZT', 'HT'];

function stellenwerte(stufe: Stufe, zufall: Zufall): ErzeugteAufgabe {
  const stellen = stufe === 1 ? 4 : 6;
  const ziffern = Array.from({ length: stellen }, (_, i) => (i === stellen - 1 ? zahl(zufall, 1, 9) : zahl(zufall, 0, 9)));
  // Stufe 2–3: ein paar Nullen, damit man genau hinschauen muss
  if (stufe >= 2) ziffern[zahl(zufall, 0, stellen - 2)] = 0;
  if (stufe === 3) ziffern[zahl(zufall, 0, stellen - 2)] = 0;
  const x = ziffern.reduce((s, d, i) => s + d * 10 ** i, 0);
  // Stufe 3: Reihenfolge gemischt, Nullen weggelassen
  let teile = ziffern.map((d, i) => ({ d, i })).reverse();
  if (stufe === 3) teile = teile.filter((t) => t.d > 0).sort(() => zufall() - 0.5);
  const frage = teile.map((t) => `${t.d} ${KUERZEL[t.i]}`).join('  ');
  return {
    anweisung: 'Wie heißt die Zahl? (HT = Hunderttausender, ZT = Zehntausender, T, H, Z, E)',
    frage: [frage],
    ergebnis: bruch(x),
    eingabe: 'zahl',
    gross: true,
    rechenweg: [
      [ziffern.map((d, i) => ({ d, i })).reverse().map((t) => `${KUERZEL[t.i]}: ${t.d}`).join(' · ')],
      [`Zusammen: ${gz3(x)}${stufe === 3 ? ' – fehlende Stellen bekommen eine 0' : ''}`],
    ],
  };
}

/** Kommazahl für Größen: 2,5 – ohne überflüssige Nullen */
const komma = (x: Bruch) => zahlText(x);

function laengen(stufe: Stufe, zufall: Zufall): ErzeugteAufgabe {
  // Einheiten mit Umrechnungszahl zur nächstkleineren
  type Paar = { gross: string; klein: string; f: number };
  const PAARE: Paar[] = [
    { gross: 'km', klein: 'm', f: 1000 },
    { gross: 'm', klein: 'cm', f: 100 },
    { gross: 'cm', klein: 'mm', f: 10 },
    { gross: 'm', klein: 'dm', f: 10 },
  ];
  const p = eins(zufall, PAARE);
  const weg: Teil[][] = [[`1 ${p.gross} = ${gz3(p.f)} ${p.klein}`]];
  let frage: string;
  let ergebnis: Bruch;
  if (stufe === 1) {
    const g = zahl(zufall, 2, 9);
    if (zufall() < 0.5) {
      frage = `${g} ${p.gross} = ___ ${p.klein}`;
      ergebnis = bruch(g * p.f);
      weg.push([`${g} · ${gz3(p.f)} = ${gz3(g * p.f)}`]);
    } else {
      frage = `${gz3(g * p.f)} ${p.klein} = ___ ${p.gross}`;
      ergebnis = bruch(g);
      weg.push([`${gz3(g * p.f)} : ${gz3(p.f)} = ${g}`]);
    }
  } else if (stufe === 2) {
    // Kommaschreibweise: 2,5 km = 2 500 m und zurück
    const kl = zahl(zufall, 11, 99) * (p.f / 10 >= 1 ? p.f / 10 : 1) ;
    const wert = bruch(kl, p.f);
    if (zufall() < 0.5) {
      frage = `${komma(wert)} ${p.gross} = ___ ${p.klein}`;
      ergebnis = bruch(kl);
      weg.push([`${komma(wert)} · ${gz3(p.f)} = ${gz3(kl)}`]);
    } else {
      frage = `${gz3(kl)} ${p.klein} = ___ ${p.gross}`;
      ergebnis = wert;
      weg.push([`${gz3(kl)} : ${gz3(p.f)} = ${komma(wert)}`]);
    }
  } else {
    // gemischte Schreibweise: 3 m 25 cm = ___ cm
    const g = zahl(zufall, 1, 9);
    const k = zahl(zufall, 1, p.f - 1);
    frage = `${g} ${p.gross} ${k} ${p.klein} = ___ ${p.klein}`;
    ergebnis = bruch(g * p.f + k);
    weg.push([`${g} ${p.gross} = ${gz3(g * p.f)} ${p.klein}`], [`${gz3(g * p.f)} + ${k} = ${gz3(g * p.f + k)}`]);
  }
  return { anweisung: 'Rechne um.', frage: [frage], ergebnis, eingabe: 'zahl', gross: ergebnis.n === 1, rechenweg: weg };
}

function schriftlichDividieren(stufe: Stufe, zufall: Zufall): ErzeugteAufgabe {
  const d = zahl(zufall, stufe === 1 ? 2 : 3, 9);
  let q = stufe === 1 ? zahl(zufall, 21, 199) : stufe === 2 ? zahl(zufall, 201, 1999) : zahl(zufall, 1001, 9999);
  // Stufe 3: oft eine 0 im Ergebnis (1 007), da passiert gern ein Fehler
  if (stufe === 3 && zufall() < 0.6) q = q - (Math.floor(q / 10) % 10) * 10;
  const a = q * d;
  const weg: Teil[][] = [[`Von links Stelle für Stelle teilen. Was übrig bleibt, wandert mit der nächsten Ziffer weiter.`]];
  const ziffern = String(a).split('').map(Number);
  let rest = 0;
  let angefangen = false;
  for (let i = 0; i < ziffern.length; i++) {
    const teil = rest * 10 + ziffern[i];
    const e = Math.floor(teil / d);
    if (!angefangen && e === 0 && i < ziffern.length - 1) {
      rest = teil;
      continue;
    }
    angefangen = true;
    const neu = teil - e * d;
    weg.push([`${teil} : ${d} = ${e}${neu ? `, Rest ${neu}` : ''}  (${e} · ${d} = ${e * d})`]);
    rest = neu;
  }
  weg.push([`Probe: ${gz3(q)} · ${d} = ${gz3(a)}`]);
  return { anweisung: 'Rechne schriftlich.', frage: [`${gz3(a)} : ${d} =`], ergebnis: bruch(q), eingabe: 'zahl', gross: true, rechenweg: weg };
}

function umfangFlaeche(stufe: Stufe, zufall: Zufall): ErzeugteAufgabe {
  const l = zahl(zufall, 3, stufe === 1 ? 12 : 20);
  let b = zahl(zufall, 2, l);
  const quadrat = b === l;
  const form = quadrat ? 'Quadrat' : 'Rechteck';
  const masse = quadrat ? `Seitenlänge ${l} cm` : `${l} cm lang und ${b} cm breit`;
  if (stufe === 1) {
    const u = 2 * (l + b);
    return {
      anweisung: 'Berechne den Umfang (in cm).',
      frage: [`Ein ${form}, ${masse}. Umfang = ___ cm`],
      ergebnis: bruch(u),
      eingabe: 'zahl',
      gross: true,
      rechenweg: [['Umfang = einmal ganz außen herum: alle Seiten zusammenzählen.'], [`${l} + ${b} + ${l} + ${b} = ${u}`]],
    };
  }
  if (stufe === 2) {
    const f = l * b;
    return {
      anweisung: 'Berechne den Flächeninhalt (in cm²).',
      frage: [`Ein ${form}, ${masse}. Fläche = ___ cm²`],
      ergebnis: bruch(f),
      eingabe: 'zahl',
      gross: true,
      rechenweg: [['Fläche = wie viele Zentimeter-Quadrate hineinpassen: Länge mal Breite.'], [`${l} · ${b} = ${f}`]],
    };
  }
  // Stufe 3: fehlende Seite aus dem Umfang
  if (b === l) b = l - 1;
  const u = 2 * (l + b);
  return {
    anweisung: 'Finde die fehlende Seite (in cm).',
    frage: [`Ein Rechteck hat einen Umfang von ${u} cm. Es ist ${l} cm lang. Wie breit ist es? ___ cm`],
    ergebnis: bruch(b),
    eingabe: 'zahl',
    gross: true,
    rechenweg: [[`Zwei Längen: 2 · ${l} = ${2 * l}`], [`Für die zwei Breiten bleiben ${u} − ${2 * l} = ${u - 2 * l}`], [`Eine Breite: ${u - 2 * l} : 2 = ${b}`]],
  };
}

// ---------- Auswahl ----------

export function erzeuge(e: GeneratorEinstellung, stufe: Stufe, zufall: Zufall = Math.random): ErzeugteAufgabe {
  const nenner = e.nenner ?? [2, 12];
  switch (e.art) {
    case 'brueche-addieren':
      return bruecheAddieren(stufe, nenner, zufall);
    case 'brueche-multiplizieren':
      return bruecheMultiplizieren(stufe, nenner, zufall);
    case 'brueche-dividieren':
      return bruecheDividieren(stufe, nenner, zufall);
    case 'negative-addieren':
      return negativeAddieren(stufe, zufall);
    case 'negative-multiplizieren':
      return negativeMultiplizieren(stufe, zufall);
    case 'prozentwert':
      return prozentwert(stufe, zufall);
    case 'grundwert':
      return grundwert(stufe, zufall);
    case 'prozentsatz':
      return prozentsatz(stufe, zufall);
    case 'gleichungen':
      return gleichungen(stufe, zufall);
    case 'kopf-plusminus':
      return kopfPlusMinus(stufe, zufall);
    case 'schriftlich-addieren':
      return schriftlichAddieren(stufe, zufall);
    case 'schriftlich-subtrahieren':
      return schriftlichSubtrahieren(stufe, zufall);
    case 'platzhalter':
      return platzhalter(stufe, zufall);
    case 'dividieren-nullen':
      return dividierenNullen(stufe, zufall);
    case 'schriftlich-multiplizieren':
      return schriftlichMultiplizieren(stufe, zufall);
    case 'runden':
      return runden(stufe, zufall);
    case 'stellenwerte':
      return stellenwerte(stufe, zufall);
    case 'laengen':
      return laengen(stufe, zufall);
    case 'schriftlich-dividieren':
      return schriftlichDividieren(stufe, zufall);
    case 'umfang-flaeche':
      return umfangFlaeche(stufe, zufall);
    case 'tafel-ein-uebertrag':
    case 'tafel-uebertraege':
    case 'tafel-nullen':
      return subtraktionsTafel(e.art, stufe, zufall);
  }
}

/** Ergebnis als Text (für Lösungen, Übungsblatt). Brüche bleiben Brüche. */
export function ergebnisText(a: ErzeugteAufgabe): string {
  if (a.gross && a.ergebnis.n === 1) return gz3(a.ergebnis.z);
  return zahlText(a.ergebnis, a.eingabe === 'bruch');
}

/** Aufgabe als reiner Text (für das Übungsblatt). */
export function teileText(teile: Teil[]): string {
  return teile.map((t) => (typeof t === 'string' ? t : `${t.z < 0 ? '−' : ''}${Math.abs(t.z)}/${t.n}`)).join('');
}

export { ergebnisTeil };
