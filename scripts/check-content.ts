// Prüft alle Module unter src/content vor dem Build. Aufruf: npm run check
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { pruefeAlle } from '../src/lib/validate.ts';

const wurzel = fileURLToPath(new URL('..', import.meta.url));
const contentDir = join(wurzel, 'src', 'content');

function jsonDateien(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const pfad = join(dir, name);
    if (statSync(pfad).isDirectory()) return jsonDateien(pfad);
    return name.endsWith('.json') ? [pfad] : [];
  });
}

const fehler: string[] = [];
const dateien = jsonDateien(contentDir).map((pfad) => {
  const datei = relative(wurzel, pfad).replaceAll('\\', '/');
  try {
    return { datei, roh: JSON.parse(readFileSync(pfad, 'utf8').replace(/^﻿/, '')) as unknown };
  } catch (e) {
    fehler.push(`${datei}: kein gültiges JSON (${(e as Error).message})`);
    return null;
  }
}).filter((d) => d !== null);

const erg = pruefeAlle(dateien);
fehler.push(...erg.fehler);

if (fehler.length > 0) {
  console.error(`\n✗ ${fehler.length} Fehler in den Modulen:\n`);
  for (const f of fehler) console.error('  - ' + f);
  console.error('');
  process.exit(1);
}
console.log(`✓ ${erg.module.length} Modul(e) geprüft: ${erg.module.map((m) => m.id).join(', ')}`);
