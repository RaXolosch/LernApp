// Lädt alle Module und Klassenarbeiten aus den JSON-Dateien – wie die App, nur ohne Browser.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { pruefeAlle, pruefeKlassenarbeiten } from '../src/lib/validate.ts';

const wurzel = fileURLToPath(new URL('..', import.meta.url));

function jsonDateien(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).flatMap((name) => {
    const pfad = join(dir, name);
    if (statSync(pfad).isDirectory()) return jsonDateien(pfad);
    return name.endsWith('.json') ? [pfad] : [];
  });
}

const lesen = (dir: string) =>
  jsonDateien(dir).map((pfad) => ({
    datei: relative(wurzel, pfad).replaceAll('\\', '/'),
    roh: JSON.parse(readFileSync(pfad, 'utf8').replace(/^﻿/, '')) as unknown,
  }));

const ergebnis = pruefeAlle(lesen(join(wurzel, 'src', 'content')));
export const module = ergebnis.module;
export const klassenarbeiten = pruefeKlassenarbeiten(lesen(join(wurzel, 'material', 'klassenarbeiten')), module).arbeiten;
