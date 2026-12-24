// Prüft alle Module unter src/content und alle Klassenarbeiten unter
// material/klassenarbeiten vor dem Build. Aufruf: npm run check
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { pruefeSchaetzen } from '../src/lib/schaetzen.ts';
import { pruefeWissen } from '../src/lib/wissen.ts';
import { pruefeAlle, pruefeKlassenarbeiten } from '../src/lib/validate.ts';

const wurzel = fileURLToPath(new URL('..', import.meta.url));
const contentDir = join(wurzel, 'src', 'content');
const arbeitenDir = join(wurzel, 'material', 'klassenarbeiten');

function jsonDateien(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const pfad = join(dir, name);
    if (statSync(pfad).isDirectory()) return jsonDateien(pfad);
    return name.endsWith('.json') ? [pfad] : [];
  });
}

const fehler: string[] = [];
function lesen(pfade: string[]) {
  return pfade
    .map((pfad) => {
      const datei = relative(wurzel, pfad).replaceAll('\\', '/');
      try {
        return { datei, roh: JSON.parse(readFileSync(pfad, 'utf8').replace(/^\uFEFF/, '')) as unknown };
      } catch (e) {
        fehler.push(`${datei}: kein gültiges JSON (${(e as Error).message})`);
        return null;
      }
    })
    .filter((d) => d !== null);
}

const erg = pruefeAlle(lesen(jsonDateien(contentDir)));
fehler.push(...erg.fehler);
const ka = pruefeKlassenarbeiten(existsSync(arbeitenDir) ? lesen(jsonDateien(arbeitenDir)) : [], erg.module);
fehler.push(...ka.fehler);

const wissenDir = join(wurzel, 'src', 'wissen');
const wissenAlle = lesen(jsonDateien(wissenDir));
const istSchaetzen = (w: { datei: string }) => w.datei.endsWith('schaetzen.json');
const wissen = wissenAlle.filter((w) => !istSchaetzen(w));
for (const w of wissen) fehler.push(...pruefeWissen(w.roh, w.datei));
for (const w of wissenAlle.filter(istSchaetzen)) fehler.push(...pruefeSchaetzen(w.roh));

if (fehler.length > 0) {
  console.error(`\n✗ ${fehler.length} Fehler in Modulen oder Klassenarbeiten:\n`);
  for (const f of fehler) console.error('  - ' + f);
  console.error('');
  process.exit(1);
}
console.log(`✓ ${erg.module.length} Modul(e) geprüft: ${erg.module.map((m) => m.id).join(', ')}`);
console.log(`✓ ${ka.arbeiten.length} Klassenarbeit(en) geprüft: ${ka.arbeiten.map((a) => `${a.id} (${a.datum})`).join(', ') || '–'}`);
console.log(`✓ ${wissen.reduce((s, w) => s + (w.roh as unknown[]).length, 0)} Wissensfragen geprüft`);
