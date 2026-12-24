// Staaten-Karte: jeder US-Staat ist ein gleich großes Feld (Kachelkarte), damit auch Rhode Island antippbar ist.
// Die Lage stimmt nur ungefähr; Nachbarn, Hauptstadt und Region sind echt (Test gegen das Modul „Alle 50 Staaten“).
export type StaatRegion = 'northeast' | 'southeast' | 'midwest' | 'southwest' | 'west';
export type Staat = { id: string; name: string; hauptstadt: string; region: StaatRegion; spalte: number; zeile: number; nachbarn: string[] };

export const REGION_NAME: Record<StaatRegion, string> = { northeast: 'Nordosten', southeast: 'Südosten', midwest: 'Mittlerer Westen', southwest: 'Südwesten', west: 'Westen' };

const ROH: [string, string, string, StaatRegion, number, number, string][] = [
  ['AK', 'Alaska', 'Juneau', 'west', 0, 0, ''],
  ['ME', 'Maine', 'Augusta', 'northeast', 10, 0, 'NH'],
  ['WI', 'Wisconsin', 'Madison', 'midwest', 5, 1, 'MN IA IL MI'],
  ['VT', 'Vermont', 'Montpelier', 'northeast', 9, 1, 'NY NH MA'],
  ['NH', 'New Hampshire', 'Concord', 'northeast', 10, 1, 'VT ME MA'],
  ['WA', 'Washington', 'Olympia', 'west', 0, 2, 'OR ID'],
  ['ID', 'Idaho', 'Boise', 'west', 1, 2, 'WA OR NV UT WY MT'],
  ['MT', 'Montana', 'Helena', 'west', 2, 2, 'ID WY SD ND'],
  ['ND', 'North Dakota', 'Bismarck', 'midwest', 3, 2, 'MT SD MN'],
  ['MN', 'Minnesota', 'Saint Paul', 'midwest', 4, 2, 'ND SD IA WI'],
  ['IL', 'Illinois', 'Springfield', 'midwest', 5, 2, 'WI IA MO KY IN'],
  ['MI', 'Michigan', 'Lansing', 'midwest', 6, 2, 'WI IN OH'],
  ['NY', 'New York', 'Albany', 'northeast', 8, 2, 'PA NJ CT MA VT'],
  ['MA', 'Massachusetts', 'Boston', 'northeast', 9, 2, 'NY VT NH CT RI'],
  ['OR', 'Oregon', 'Salem', 'west', 0, 3, 'WA ID NV CA'],
  ['NV', 'Nevada', 'Carson City', 'west', 1, 3, 'OR ID UT AZ CA'],
  ['WY', 'Wyoming', 'Cheyenne', 'west', 2, 3, 'MT ID UT CO NE SD'],
  ['SD', 'South Dakota', 'Pierre', 'midwest', 3, 3, 'ND MT WY NE IA MN'],
  ['IA', 'Iowa', 'Des Moines', 'midwest', 4, 3, 'MN SD NE MO IL WI'],
  ['IN', 'Indiana', 'Indianapolis', 'midwest', 5, 3, 'MI IL KY OH'],
  ['OH', 'Ohio', 'Columbus', 'midwest', 6, 3, 'MI IN KY WV PA'],
  ['PA', 'Pennsylvania', 'Harrisburg', 'northeast', 7, 3, 'OH WV MD DE NJ NY'],
  ['NJ', 'New Jersey', 'Trenton', 'northeast', 8, 3, 'NY PA DE'],
  ['CT', 'Connecticut', 'Hartford', 'northeast', 9, 3, 'NY MA RI'],
  ['RI', 'Rhode Island', 'Providence', 'northeast', 10, 3, 'CT MA'],
  ['CA', 'California', 'Sacramento', 'west', 0, 4, 'OR NV AZ'],
  ['UT', 'Utah', 'Salt Lake City', 'west', 1, 4, 'ID WY CO AZ NV'],
  ['CO', 'Colorado', 'Denver', 'west', 2, 4, 'WY NE KS OK NM UT'],
  ['NE', 'Nebraska', 'Lincoln', 'midwest', 3, 4, 'SD WY CO KS MO IA'],
  ['MO', 'Missouri', 'Jefferson City', 'midwest', 4, 4, 'IA NE KS OK AR TN KY IL'],
  ['KY', 'Kentucky', 'Frankfort', 'southeast', 5, 4, 'IL IN OH WV VA TN MO'],
  ['WV', 'West Virginia', 'Charleston', 'southeast', 6, 4, 'OH PA MD VA KY'],
  ['VA', 'Virginia', 'Richmond', 'southeast', 7, 4, 'MD WV KY TN NC'],
  ['MD', 'Maryland', 'Annapolis', 'southeast', 8, 4, 'PA DE VA WV'],
  ['DE', 'Delaware', 'Dover', 'southeast', 9, 4, 'PA NJ MD'],
  ['AZ', 'Arizona', 'Phoenix', 'southwest', 1, 5, 'CA NV UT NM'],
  ['NM', 'New Mexico', 'Santa Fe', 'southwest', 2, 5, 'AZ CO OK TX'],
  ['KS', 'Kansas', 'Topeka', 'midwest', 3, 5, 'NE CO OK MO'],
  ['AR', 'Arkansas', 'Little Rock', 'southeast', 4, 5, 'MO OK TX LA MS TN'],
  ['TN', 'Tennessee', 'Nashville', 'southeast', 5, 5, 'KY VA NC GA AL MS AR MO'],
  ['NC', 'North Carolina', 'Raleigh', 'southeast', 6, 5, 'VA TN GA SC'],
  ['SC', 'South Carolina', 'Columbia', 'southeast', 7, 5, 'NC GA'],
  ['OK', 'Oklahoma', 'Oklahoma City', 'southwest', 3, 6, 'KS CO NM TX AR MO'],
  ['LA', 'Louisiana', 'Baton Rouge', 'southeast', 4, 6, 'TX AR MS'],
  ['MS', 'Mississippi', 'Jackson', 'southeast', 5, 6, 'LA AR TN AL'],
  ['AL', 'Alabama', 'Montgomery', 'southeast', 6, 6, 'MS TN GA FL'],
  ['GA', 'Georgia', 'Atlanta', 'southeast', 7, 6, 'FL AL TN NC SC'],
  ['HI', 'Hawaii', 'Honolulu', 'west', 0, 7, ''],
  ['TX', 'Texas', 'Austin', 'southwest', 3, 7, 'NM OK AR LA'],
  ['FL', 'Florida', 'Tallahassee', 'southeast', 8, 7, 'GA AL'],
];

export const STAATEN: Staat[] = ROH.map(([id, name, hauptstadt, region, spalte, zeile, n]) => ({ id, name, hauptstadt, region, spalte, zeile, nachbarn: n ? n.split(' ') : [] }));
export const staat = (id: string) => STAATEN.find((s) => s.id === id)!;

export const KARTEN_RUNDE = 10;

/** Bis zu 10 verschiedene Staaten zum Suchen, aus einer Region oder aus allen. */
export function suchRunde(region: StaatRegion | null, zufall: () => number = Math.random): Staat[] {
  const rest = STAATEN.filter((s) => !region || s.region === region);
  const runde: Staat[] = [];
  while (runde.length < KARTEN_RUNDE && rest.length > 0) runde.push(rest.splice(Math.floor(zufall() * rest.length), 1)[0]);
  return runde;
}
