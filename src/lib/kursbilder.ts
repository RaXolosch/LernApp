// Namen der Bilder für Entdecker-Karten und Kapitel; gezeichnet werden sie in src/components/KursBild.tsx.
export const KURS_BILDER = [
  'karte', 'karte-nachbarn', 'karte-alle', 'karte-zeit', 'karte-washington',
  'flagge', 'flagge-sterne', 'flagge-streifen',
  'statue', 'schiff', 'adler', 'siegel', 'kapitol', 'weisseshaus', 'hymne', 'dollar',
  'glocke', 'zylinder', 'rakete', 'football', 'feuerwerk',
] as const;
export type KursBildName = (typeof KURS_BILDER)[number];
