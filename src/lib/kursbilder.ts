// Namen der Bilder für Entdecker-Karten und Kapitel; gezeichnet werden sie in src/components/KursBild.tsx.
export const KURS_BILDER = [
  'karte', 'karte-nachbarn', 'karte-alle', 'karte-zeit', 'karte-washington',
  'karte-fluss', 'karte-seen',
  'regionen', 'region-northeast', 'region-southeast', 'region-midwest', 'region-southwest', 'region-west', 'region-norden', 'region-sueden',
  'berge', 'canyon', 'geysir', 'mammutbaum', 'wueste', 'tornado', 'hurrikan', 'skyline', 'bruecke',
  'flagge', 'flagge-sterne', 'flagge-streifen',
  'statue', 'schiff', 'adler', 'siegel', 'kapitol', 'weisseshaus', 'hymne', 'dollar',
  'tipi', 'langhaus', 'felsenhaus', 'mais', 'atlantik', 'karavelle', 'karte-kolonien', 'karte-wachsen', 'karte-pfad', 'erntefest', 'teekisten', 'urkunde', 'dreispitz', 'planwagen', 'goldpfanne', 'eisenbahn',
  'karte-krieg', 'baumwolle', 'buch', 'nachtweg', 'tubman', 'blockhuette', 'lincoln', 'kette', 'brunnen', 'bus', 'schule', 'king', 'marsch',
  'glocke', 'zylinder', 'rakete', 'football', 'feuerwerk',
] as const;
/** Bilder mit USA-Karte: Hier lassen sich mit `orte` Städte einzeichnen */
export const mitKarte = (bild: string) => /^(karte|regionen|region-)/.test(bild);
export type KursBildName = (typeof KURS_BILDER)[number];
