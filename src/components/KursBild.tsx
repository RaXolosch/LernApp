// Selbst gezeichnete Bilder für Kurse (z. B. USA). Farben: --bild-… in tokens.css.
import type { ReactNode } from 'react';
import type { KursBildName } from '../lib/kursbilder';

const W = 160;
const H = 100;
const c = (name: string) => `var(--bild-${name})`;

const stern = (x: number, y: number, r: number) =>
  Array.from({ length: 10 }, (_, i) => {
    const w = (Math.PI / 5) * i - Math.PI / 2;
    const l = i % 2 ? r * 0.4 : r;
    return `${(x + l * Math.cos(w)).toFixed(2)},${(y + l * Math.sin(w)).toFixed(2)}`;
  }).join(' ');

/** betont: nur die Sterne oder nur die Streifen leuchten, der Rest ist blass */
function Flagge({ betont, x = 23, y = 20, b = 114 }: { betont?: 'sterne' | 'streifen'; x?: number; y?: number; b?: number }) {
  const h = b / 1.9;
  const s = h / 13;
  const fb = b * 0.4;
  const fh = s * 7;
  return (
    <g>
      <g opacity={betont === 'sterne' ? 0.25 : 1}>
        {Array.from({ length: 13 }, (_, i) => (
          <rect key={i} x={x} y={y + i * s} width={b} height={s + 0.1} fill={i % 2 ? c('weiss') : c('rot')} />
        ))}
      </g>
      <g opacity={betont === 'streifen' ? 0.35 : 1}>
        <rect x={x} y={y} width={fb} height={fh} fill={c('blau')} />
        {Array.from({ length: 9 }, (_, z) =>
          Array.from({ length: z % 2 ? 5 : 6 }, (_, n) => (
            <polygon key={`${z}-${n}`} points={stern(x + (fb / 12) * (1 + 2 * n + (z % 2)), y + (fh / 10) * (z + 1), fh / 16)} fill={c('weiss')} />
          )),
        )}
      </g>
    </g>
  );
}

// Umriss der 48 zusammenhängenden Staaten (Länge, Breite) – stark vereinfacht
const UMRISS: [number, number][] = [
  [-124.7, 48.4], [-123, 49], [-95.2, 49], [-94.6, 48.7], [-89.6, 48], [-92, 46.7], [-88.4, 47.3], [-87.5, 46.5], [-84.5, 46.4], [-84.8, 45.9], [-86.5, 45.8], [-87.9, 43.2], [-87.5, 41.7],
  [-86.3, 42.3], [-86.3, 44], [-85, 45.7], [-83.4, 45.1], [-83.9, 43.8], [-82.5, 43], [-83.2, 41.9], [-81.5, 41.6], [-79, 42.7], [-79, 43.3], [-76.3, 43.5], [-75, 45], [-71.5, 45], [-70.3, 46.2],
  [-69.2, 47.4], [-68, 47.2], [-67.8, 45.6], [-67, 44.8], [-70, 43.7], [-70.8, 42.7], [-70, 41.8], [-71.5, 41.3], [-74, 40.6], [-74.2, 39.5], [-75.4, 38.5], [-76, 37], [-75.6, 35.3], [-77.9, 33.9],
  [-79.3, 33.1], [-81.2, 31.5], [-81.4, 30.3], [-80.1, 27], [-80.4, 25.3], [-81.3, 25.9], [-82.7, 27.8], [-82.8, 29.1], [-84.2, 30], [-85.4, 29.7], [-88, 30.3], [-89.6, 30.2], [-89.4, 29.1],
  [-91.3, 29.4], [-93.8, 29.7], [-95.2, 28.9], [-97.2, 27.6], [-97.2, 25.9], [-99.2, 26.5], [-100.5, 28.5], [-102.5, 29.7], [-103.2, 29], [-104.5, 29.7], [-106.5, 31.8], [-108.2, 31.8],
  [-108.2, 31.3], [-111, 31.3], [-114.8, 32.5], [-117.1, 32.5], [-118.4, 33.8], [-120.6, 34.6], [-122, 36.8], [-123.8, 39.2], [-124.3, 40.4], [-124.1, 43], [-124, 46.2],
];
const px = (l: number) => 22 + (l + 125) * 2.0;
const py = (b: number) => 17 + (49.4 - b) * 2.5;
const punkte = UMRISS.map(([l, b]) => `${px(l).toFixed(1)},${py(b).toFixed(1)}`).join(' ');

function Wort({ x, y, children, gross = 7, farbe = 'schrift', dreh }: { x: number; y: number; children: ReactNode; gross?: number; farbe?: string; dreh?: number }) {
  return (
    <text x={x} y={y} textAnchor="middle" fontSize={gross} fontWeight={700} fill={c(farbe)} transform={dreh ? `rotate(${dreh} ${x} ${y})` : undefined}>
      {children}
    </text>
  );
}

type Ort = [string, number, number];
type Region = 'northeast' | 'southeast' | 'midwest' | 'southwest' | 'west';
const REGION_FARBE: Record<Region, string> = { northeast: 'region-nordost', southeast: 'region-suedost', midwest: 'region-mitte', southwest: 'region-suedwest', west: 'region-west' };

// Grenzen der Regionen (Länge, Breite), grob nach den Staatsgrenzen; die Reihenfolge zählt, spätere Flächen liegen oben
const REGION_FLAECHE: [Region, [number, number][]][] = [
  ['west', [[-126, 23], [-66, 23], [-66, 50], [-126, 50]]],
  ['southeast', [[-95, 24], [-66, 24], [-66, 40.7], [-95, 40.7]]],
  ['southwest', [[-114.05, 37], [-114.6, 36.1], [-114.7, 35], [-114.1, 34.3], [-114.7, 32.7], [-115, 30], [-115, 24], [-93.8, 24], [-93.8, 29.7], [-93.5, 31], [-94.04, 31.9], [-94.04, 33.5], [-94.5, 33.6], [-94.4, 35.4], [-94.6, 37]]],
  ['midwest', [[-104.05, 50], [-104.05, 41], [-102.05, 41], [-102.05, 37], [-94.6, 37], [-94.6, 36.5], [-90.2, 36.5], [-90.4, 36], [-89.7, 36], [-89.5, 36.5], [-89.1, 37], [-88, 37.8], [-86, 38], [-84.8, 39.1], [-82.6, 38.4], [-81.7, 39.2], [-80.6, 40.6], [-80.5, 42.3], [-80.5, 50]]],
  ['northeast', [[-80.5, 39.7], [-75.8, 39.7], [-75.4, 39.8], [-75.5, 39.4], [-74.8, 38.7], [-66, 38], [-66, 50], [-80.5, 50]]],
];

/** nur: diese Regionen leuchten, die anderen sind blass */
function Regionen({ nur }: { nur?: Region[] }) {
  return (
    <g>
      <rect width={W} height={H} fill={c('wasser')} />
      <clipPath id="kb-regionen">
        <polygon points={punkte} />
      </clipPath>
      <g clipPath="url(#kb-regionen)">
        {REGION_FLAECHE.map(([r, flaeche]) => (
          <polygon key={r} points={flaeche.map(([l, b]) => `${px(l).toFixed(1)},${py(b).toFixed(1)}`).join(' ')} fill={!nur || nur.includes(r) ? c(REGION_FARBE[r]) : c('stein')} stroke={c('weiss')} strokeWidth={0.8} />
        ))}
      </g>
      <polygon points={punkte} fill="none" stroke={c('weiss')} strokeWidth={1} strokeLinejoin="round" />
      {([['West', 38, 40, 'west'], ['Southwest', 60, 61, 'southwest'], ['Midwest', 85, 34, 'midwest'], ['Southeast', 104, 57, 'southeast'], ['Northeast', 122, 33, 'northeast']] as const).map(([wort, x, y, r]) =>
        !nur ? (
          <Wort key={r} x={x} y={y} gross={5.5}>
            {wort}
          </Wort>
        ) : null,
      )}
    </g>
  );
}

/** Städte als Stern; Schrift links vom Stern, wenn rechts kein Platz ist */
function Orte({ orte }: { orte: Ort[] }) {
  return (
    <g>
      {orte.map(([name, l, b]) => {
        const links = px(l) > 92;
        return (
          <g key={name}>
            <polygon points={stern(px(l), py(b), 4)} fill={c('rot')} stroke={c('weiss')} strokeWidth={0.6} />
            <text x={px(l) + (links ? -5 : 5)} y={py(b) + 2} textAnchor={links ? 'end' : 'start'} fontSize={6} fontWeight={700} fill={c('schrift')} stroke={c('weiss')} strokeWidth={1.6} strokeLinejoin="round" paintOrder="stroke">
              {name}
            </text>
          </g>
        );
      })}
    </g>
  );
}

const flaeche = (orte: [number, number][]) => orte.map(([l, b]) => `${px(l).toFixed(1)},${py(b).toFixed(1)}`).join(' ');

function Karte({ art }: { art?: 'nachbarn' | 'alle' | 'zeit' | 'washington' | 'fluss' | 'seen' | 'kolonien' | 'wachsen' | 'pfad' | 'krieg' }) {
  const land = <polygon points={punkte} fill={c('land')} stroke={c('weiss')} strokeWidth={1} strokeLinejoin="round" />;
  return (
    <g>
      <rect width={W} height={H} fill={c('wasser')} />
      {art === 'nachbarn' && (
        <>
          <path d={`M14 0H150L146 22 ${px(-67)} ${py(44.8)} ${px(-75)} ${py(45)} ${px(-79)} ${py(42.7)} ${px(-95)} ${py(49)} ${px(-124.7)} ${py(48.4)}Z`} fill={c('nachbar')} />
          <path d={`M${px(-117.1)} ${py(32.5)}L${px(-106.5)} ${py(31.8)} ${px(-97.2)} ${py(25.9)} ${px(-97)} 100H58Z`} fill={c('nachbar')} />
        </>
      )}
      {land}
      {art === 'nachbarn' && (
        <>
          <Wort x={78} y={12}>Kanada</Wort>
          <Wort x={64} y={92} gross={6}>Mexiko</Wort>
          <Wort x={76} y={46} gross={11}>USA</Wort>
          <Wort x={11} y={50} dreh={-90} farbe="weiss">Pazifik</Wort>
          <Wort x={150} y={56} dreh={-90} farbe="weiss">Atlantik</Wort>
        </>
      )}
      {art === 'alle' && (
        <>
          <path d="M8 78l5-7 9-2 9 2 1 11 6 5-8-2-6-3-6 5-8 5 4-6-5-2z" fill={c('gold')} />
          <Wort x={22} y={98} farbe="weiss" gross={6}>Alaska</Wort>
          {[[50, 84, 1.6], [55, 86, 2], [60, 88.5, 2], [66, 92, 3.4]].map(([x, y, r]) => (
            <circle key={x} cx={x} cy={y} r={r} fill={c('gold')} />
          ))}
          <Wort x={84} y={95} farbe="weiss" gross={6}>Hawaii</Wort>
          <Wort x={76} y={46} gross={11}>48</Wort>
        </>
      )}
      {art === 'zeit' && (
        <>
          <clipPath id="kb-land">
            <polygon points={punkte} />
          </clipPath>
          <g clipPath="url(#kb-land)">
            {[0, 1, 2, 3].map((i) => (
              <rect key={i} x={[0, 45, 69, 99][i]} width={[45, 24, 30, 61][i]} height={H} fill={c('nacht')} opacity={[0.75, 0.5, 0.25, 0][i]} />
            ))}
          </g>
          {[['9', 33], ['10', 57], ['11', 84], ['12', 111]].map(([t, x]) => (
            <Wort key={t} x={Number(x)} y={x === 111 ? 47 : 45} gross={8} farbe={Number(x) < 60 ? 'weiss' : 'schrift'}>
              {t}
            </Wort>
          ))}
          <Wort x={80} y={94} farbe="weiss" gross={6.5}>Uhrzeit zur selben Zeit</Wort>
        </>
      )}
      {art === 'fluss' && (
        <>
          <polyline points={[[-95.2, 47.2], [-93.2, 45], [-91.2, 43.5], [-90.2, 41.8], [-91.4, 40], [-90.2, 38.7], [-89.2, 37], [-90, 35.1], [-91, 33], [-91.2, 31], [-89.3, 29.1]].map(([l, b]) => `${px(l)},${py(b)}`).join(' ')} fill="none" stroke={c('blau')} strokeWidth={2.4} strokeLinejoin="round" strokeLinecap="round" />
          <Wort x={64} y={48} gross={7}>Mississippi</Wort>
        </>
      )}
      {art === 'seen' && (
        <g fill={c('blau')}>
          {([[-87.5, 47.8, 7, 2.6, 0], [-87, 43.8, 1.9, 5.6, 8], [-82.4, 44.9, 3.6, 4, 0], [-81.2, 42.3, 4.4, 1.6, -18], [-77.9, 43.7, 3.4, 1.4, 0]] as const).map(([l, b, rx, ry, w]) => (
            <ellipse key={l} cx={px(l)} cy={py(b)} rx={rx} ry={ry} transform={`rotate(${w} ${px(l)} ${py(b)})`} />
          ))}
          <Wort x={62} y={48} gross={7}>Great Lakes</Wort>
          <path d="M84 43l8-9" stroke={c('schrift')} strokeWidth={1.2} />
        </g>
      )}
      {(art === 'kolonien' || art === 'wachsen') && (
        <>
          <clipPath id="kb-usa">
            <polygon points={punkte} />
          </clipPath>
          <g clipPath="url(#kb-usa)">
            {art === 'wachsen' && (
              <polygon points={flaeche([[-114, 50], [-95, 50], [-95.2, 47.2], [-91.2, 43.5], [-91.4, 40], [-89.2, 37], [-91, 33], [-91, 31], [-89, 29], [-94, 29], [-94, 33.5], [-100, 34.5], [-100, 38], [-106, 39], [-109, 43]])} fill={c('gold')} />
            )}
            <polygon points={flaeche([[-73.4, 45.2], [-79, 43.4], [-79.8, 42.2], [-80.5, 39.7], [-83.5, 36.6], [-84.3, 35], [-85.4, 32.5], [-85, 30.7], [-81.3, 30.6], [-66, 30], [-66, 42.9], [-70.7, 43], [-71.1, 45.3]])} fill={c('rot')} />
          </g>
          <polygon points={punkte} fill="none" stroke={c('weiss')} strokeWidth={1} strokeLinejoin="round" />
          {art === 'kolonien' ? (
            <Wort x={70} y={48} gross={8}>13 Kolonien</Wort>
          ) : (
            <>
              <Wort x={76} y={44}>1803</Wort>
              <Wort x={136} y={56} farbe="weiss">1776</Wort>
            </>
          )}
        </>
      )}
      {art === 'krieg' && (
        <>
          <clipPath id="kb-krieg">
            <polygon points={punkte} />
          </clipPath>
          <g clipPath="url(#kb-krieg)">
            <rect width={W} height={H} fill={c('stein')} />
            <polygon points={flaeche([[-93, 50], [-91.2, 43.5], [-95.8, 40.6], [-94.6, 36.5], [-83.6, 36.6], [-79, 38.6], [-75, 38], [-66, 38], [-66, 50]])} fill={c('blau')} />
            <polygon points={flaeche([[-106.6, 32], [-103, 32], [-103, 36.5], [-100, 36.5], [-100, 34.5], [-94.4, 33.7], [-94.5, 36.5], [-83.6, 36.6], [-82, 37.5], [-79.5, 38.5], [-77.5, 39.2], [-75, 38], [-72, 24], [-107, 24]])} fill={c('rot')} />
          </g>
          <polygon points={punkte} fill="none" stroke={c('weiss')} strokeWidth={1} strokeLinejoin="round" />
          <Wort x={104} y={42} farbe="weiss">Norden</Wort>
          <Wort x={96} y={58} farbe="weiss">Süden</Wort>
        </>
      )}
      {art === 'pfad' && (
        <>
          <path d={`M${px(-84.5)} ${py(35)}Q${px(-89)} ${py(39.5)} ${px(-94.6)} ${py(35.8)}`} fill="none" stroke={c('rot')} strokeWidth={2.4} strokeDasharray="4 3" />
          <polygon points={`${px(-97)},${py(35.4)} ${px(-94)},${py(34.8)} ${px(-94.6)},${py(37.4)}`} fill={c('rot')} />
          <circle cx={px(-84.5)} cy={py(35)} r={2.6} fill={c('rot')} />
          <Wort x={62} y={60} gross={6}>Oklahoma</Wort>
        </>
      )}
      {art === 'washington' && (
        <>
          <polygon points={stern(px(-77), py(38.9), 6)} fill={c('rot')} stroke={c('weiss')} strokeWidth={0.8} />
          <Wort x={84} y={46} gross={7}>Washington, D.C.</Wort>
        </>
      )}
    </g>
  );
}

const Himmel = ({ boden = 'wiese' }: { boden?: string }) => (
  <>
    <rect width={W} height={H} fill={c('himmel')} />
    <rect y={84} width={W} height={16} fill={c(boden)} />
  </>
);

function Adler() {
  return (
    <g>
      <path d="M44 100c0-24 10-34 24-40l30 4c8 8 14 20 14 36z" fill={c('braun')} />
      <path d="M52 66c-4-30 12-50 34-50 18 0 28 12 28 26 0 5-3 8-8 9l-10 3c-2 8 0 13 4 20l-9-4-5 8-8-7-7 7-5-8-9 6z" fill={c('weiss')} />
      <path d="M103 32c14-2 25 6 24 21-3-5-8-7-14-6l-11 2c-4-5-4-13 1-17z" fill={c('gold')} />
      <circle cx={93} cy={36} r={4} fill={c('gold')} />
      <circle cx={94} cy={36} r={2} fill={c('schrift')} />
      <path d="M85 30l16 3" stroke={c('grau')} strokeWidth={2.4} strokeLinecap="round" />
    </g>
  );
}

const BILDER: Record<KursBildName, () => ReactNode> = {
  karte: () => <Karte />,
  'karte-nachbarn': () => <Karte art="nachbarn" />,
  'karte-alle': () => <Karte art="alle" />,
  'karte-zeit': () => <Karte art="zeit" />,
  'karte-washington': () => <Karte art="washington" />,
  'karte-fluss': () => <Karte art="fluss" />,
  'karte-seen': () => <Karte art="seen" />,
  'karte-kolonien': () => <Karte art="kolonien" />,
  'karte-wachsen': () => <Karte art="wachsen" />,
  'karte-pfad': () => <Karte art="pfad" />,
  'karte-krieg': () => <Karte art="krieg" />,
  baumwolle: () => (
    <g>
      <Himmel />
      <path d="M0 58h160v42H0z" fill={c('fels-dunkel')} />
      <path d="M0 58q40-6 80 0t80 0v8H0z" fill={c('tanne')} />
      {[[24, 74, 0.8], [80, 70, 1.1], [136, 74, 0.8]].map(([x, y, g]) => (
        <g key={x} transform={`translate(${x} ${y}) scale(${g})`}>
          <path d="M0 26V-30M0 8L-16-10M0 4L16-14M0-8L-10-24" stroke={c('braun')} strokeWidth={2.4} fill="none" />
          <path d="M-2 14q-16 2-18-8 12-2 18 8zM2 12q16 2 18-8-12-2-18 8z" fill={c('tanne')} />
          {[[0, -34], [-17, -13], [17, -17]].map(([a, b]) => (
            <g key={a}>
              <circle cx={a - 5} cy={b} r={6} fill={c('weiss')} />
              <circle cx={a + 5} cy={b} r={6} fill={c('weiss')} />
              <circle cx={a} cy={b - 5} r={6} fill={c('weiss')} />
              <path d={`M${a - 8} ${b + 5}l8 5 8-5-8-1z`} fill={c('braun')} />
            </g>
          ))}
        </g>
      ))}
    </g>
  ),
  buch: () => (
    <g>
      <rect width={W} height={H} fill={c('nacht')} />
      <circle cx={80} cy={46} r={44} fill={c('gold')} opacity={0.18} />
      <path d="M22 84q30-14 58 0 28-14 58 0V44q-30-14-58 0-28-14-58 0z" fill={c('braun')} />
      <path d="M26 78q28-12 54 0V42q-26-12-54 0zM134 78q-28-12-54 0V42q26-12 54 0z" fill={c('weiss')} />
      <path d="M80 42v36" stroke={c('grau')} strokeWidth={1.4} />
      <Wort x={52} y={64} gross={16}>A B</Wort>
      <path d="M90 50q18-6 36 0M90 57q18-6 36 0M90 64q18-6 36 0M90 71q18-6 36 0" stroke={c('grau')} strokeWidth={1.6} fill="none" />
      <path d="M76 34V20h8v14z" fill={c('weiss')} />
      <path d="M80 6c5 6 4 12 0 13-4-1-5-7 0-13z" fill={c('gold')} />
    </g>
  ),
  nachtweg: () => (
    <g>
      <rect width={W} height={H} fill={c('nacht')} />
      <polygon points={stern(80, 16, 9)} fill={c('gold')} />
      {[[18, 14], [40, 26], [58, 10], [112, 12], [130, 28], [150, 10]].map(([x, y]) => (
        <circle key={x} cx={x} cy={y} r={1.2} fill={c('weiss')} />
      ))}
      <path d="M0 74q40-12 80-4t80-4v34H0z" fill={c('tanne')} />
      <path d="M60 100q24-10 18-18t6-12l4 0q-4 6 4 12t2 18z" fill={c('stein')} />
      {[8, 24, 40, 146].map((x, i) => (
        <path key={x} d={`M${x} ${36 + (i % 2) * 8}l12 42H${x - 12}z`} fill={c('schrift')} />
      ))}
      <path d="M104 76V56h30v20z" fill={c('braun')} />
      <path d="M100 57l19-14 19 14z" fill={c('schrift')} />
      <path d="M110 62h8v8h-8z" fill={c('gold')} />
      <path d="M124 62h7v14h-7z" fill={c('schrift')} />
    </g>
  ),
  tubman: () => (
    <g>
      <rect width={W} height={H} fill={c('nacht')} />
      <polygon points={stern(28, 20, 7)} fill={c('gold')} />
      <circle cx={122} cy={64} r={30} fill={c('gold')} opacity={0.25} />
      <path d="M40 100q2-30 34-30t34 30z" fill={c('fenster')} />
      <path d="M62 72l12 14 12-14z" fill={c('weiss')} />
      <path d="M100 84l20-18" stroke={c('fenster')} strokeWidth={9} strokeLinecap="round" />
      <ellipse cx={74} cy={50} rx={16} ry={19} fill={c('braun')} />
      <path d="M56 46q0-26 18-26t18 26q-18-12-36 0z" fill={c('rot')} />
      <path d="M90 40q8 2 8 12-6-2-9-6z" fill={c('rot')} />
      <circle cx={68} cy={51} r={1.8} fill={c('schrift')} />
      <circle cx={80} cy={51} r={1.8} fill={c('schrift')} />
      <path d="M68 60q6 4 12 0" stroke={c('schrift')} strokeWidth={1.6} fill="none" />
      <path d="M115 56q7-12 14 0" stroke={c('grau')} strokeWidth={2} fill="none" />
      <path d="M114 56h16l2 22h-20z" fill={c('gold')} stroke={c('grau')} strokeWidth={2} />
      <path d="M122 62c4 5 3 10 0 11-3-1-4-6 0-11z" fill={c('fels')} />
    </g>
  ),
  blockhuette: () => (
    <g>
      <Himmel />
      {[14, 140, 154].map((x) => (
        <path key={x} d={`M${x} 28l12 58h-24z`} fill={c('tanne')} />
      ))}
      <path d="M108 20h12v28h-12z" fill={c('grau')} />
      <path d="M36 88V50h86v38z" fill={c('bronze')} />
      <path d="M32 54h94M32 62h94M32 70h94M32 78h94M32 86h94" stroke={c('braun')} strokeWidth={2.4} />
      <path d="M26 52l18-26h70l18 26z" fill={c('fels-dunkel')} />
      <path d="M72 88V62h16v26z" fill={c('braun')} />
      <path d="M46 60h14v12H46zM100 60h14v12h-14z" fill={c('gold')} stroke={c('braun')} strokeWidth={2} />
    </g>
  ),
  lincoln: () => (
    <g>
      <Himmel />
      <path d="M42 100q2-24 38-24t38 24z" fill={c('schrift')} />
      <path d="M68 77l12 23 12-23z" fill={c('weiss')} />
      <path d="M70 82l10 4 10-4v8l-10-4-10 4z" fill={c('schrift')} />
      <ellipse cx={80} cy={56} rx={17} ry={21} fill={c('nachbar')} />
      <path d="M62 50q-1 32 18 32t18-32q-2 14-7 16-11-4-22 0-5-2-7-16z" fill={c('schrift')} />
      <path d="M75 70q5 2 10 0" stroke={c('fels-dunkel')} strokeWidth={1.8} fill="none" />
      <circle cx={73} cy={52} r={1.8} fill={c('schrift')} />
      <circle cx={87} cy={52} r={1.8} fill={c('schrift')} />
      <path d="M62 4h36l-2 36H64z" fill={c('schrift')} />
      <path d="M63 30h34v6H63z" fill={c('fenster')} />
      <ellipse cx={80} cy={41} rx={28} ry={4.6} fill={c('schrift')} />
    </g>
  ),
  kette: () => (
    <g>
      <rect width={W} height={H} fill={c('himmel')} />
      <circle cx={80} cy={50} r={34} fill={c('gold')} opacity={0.5} />
      {[[14, 50], [38, 50], [122, 50], [146, 50]].map(([x, y]) => (
        <rect key={x} x={x - 15} y={y - 8} width={30} height={16} rx={8} fill="none" stroke={c('fenster')} strokeWidth={5} />
      ))}
      <path d="M66 42h-6a8 8 0 0 0 0 16h4M94 58h6a8 8 0 0 0 0-16h-4" fill="none" stroke={c('fenster')} strokeWidth={5} strokeLinecap="round" />
      <path d="M80 34V18M72 38L62 24M88 38l10-14M80 66v16M72 62L62 76M88 62l10 14" stroke={c('fels')} strokeWidth={3} strokeLinecap="round" />
    </g>
  ),
  brunnen: () => (
    <g>
      <rect width={W} height={H} fill={c('stein')} />
      <rect y={86} width={W} height={14} fill={c('grau')} />
      <path d="M80 0v86" stroke={c('schrift')} strokeWidth={2} />
      {([[40, 'WHITE', 44], [120, 'COLORED', 30]] as const).map(([x, wort, b]) => (
        <g key={wort}>
          <rect x={x - 26} y={10} width={52} height={16} fill={c('weiss')} stroke={c('schrift')} strokeWidth={1.4} />
          <Wort x={x} y={21} gross={8.5}>{wort}</Wort>
          <path d={`M${x - b / 2} 50h${b}l-6 12h${12 - b}z`} fill={c('weiss')} stroke={c('grau')} strokeWidth={1.4} />
          <path d={`M${x - 5} 62h10v24h-10z`} fill={c('grau')} />
          <path d={`M${x - 8} 50v-6q8-10 14 4`} fill="none" stroke={c('wasser')} strokeWidth={2.4} />
        </g>
      ))}
    </g>
  ),
  bus: () => (
    <g>
      <Himmel boden="grau" />
      <path d="M12 82V34q0-10 10-10h116q10 0 10 10v48z" fill={c('gold')} />
      <path d="M12 24h136v10H12z" fill={c('weiss')} />
      <path d="M12 62h136v6H12z" fill={c('tanne')} />
      {[20, 42, 64, 86].map((x) => (
        <rect key={x} x={x} y={38} width={18} height={18} rx={2} fill={c('himmel')} stroke={c('schrift')} strokeWidth={1.4} />
      ))}
      <path d="M110 38h16v44h-16z" fill={c('fenster')} stroke={c('schrift')} strokeWidth={1.4} />
      <path d="M130 38h16v18h-16z" fill={c('himmel')} stroke={c('schrift')} strokeWidth={1.4} />
      <circle cx={51} cy={47} r={4.6} fill={c('braun')} />
      <path d="M45 44q0-6 6-6t6 6z" fill={c('schrift')} />
      <path d="M43 56q1-5 8-5t8 5z" fill={c('blau')} />
      {[38, 122].map((x) => (
        <g key={x}>
          <circle cx={x} cy={82} r={10} fill={c('schrift')} />
          <circle cx={x} cy={82} r={4} fill={c('grau')} />
        </g>
      ))}
    </g>
  ),
  schule: () => (
    <g>
      <Himmel />
      <path d="M18 86V44h124v42z" fill={c('fels-dunkel')} />
      <path d="M56 86V36l24-16 24 16v50z" fill={c('fels')} />
      <Wort x={80} y={46} gross={8.5} farbe="weiss">SCHOOL</Wort>
      <path d="M71 86V56h18v30z" fill={c('schein')} />
      {[26, 40, 110, 124].map((x) => (
        <rect key={x} x={x} y={54} width={10} height={16} fill={c('himmel')} stroke={c('weiss')} strokeWidth={1.4} />
      ))}
      <path d="M62 92h36v-6H62z" fill={c('stein')} />
      <circle cx={80} cy={70} r={5} fill={c('braun')} />
      <path d="M75 69q0-6 5-6t5 6z" fill={c('schrift')} />
      <path d="M80 74l8 14H72z" fill={c('weiss')} />
      <path d="M76 88v6M84 88v6" stroke={c('braun')} strokeWidth={2.4} />
      <path d="M88 80h7v8h-7z" fill={c('rot')} />
    </g>
  ),
  king: () => (
    <g>
      <Himmel />
      <path d="M128 84V26l4-8 4 8v58z" fill={c('weiss')} />
      <path d="M0 84q20-12 40 0t40 0 40 0 40 0v16H0z" fill={c('tanne')} />
      <path d="M36 100q2-28 40-28t40 28z" fill={c('schrift')} />
      <path d="M64 73l12 27 12-27z" fill={c('weiss')} />
      <path d="M73 78h6l2 22H71z" fill={c('fenster')} />
      <ellipse cx={76} cy={51} rx={16} ry={20} fill={c('braun')} />
      <path d="M59 48q-1-22 17-22t17 22q-4-12-17-12t-17 12z" fill={c('schrift')} />
      <circle cx={70} cy={51} r={1.8} fill={c('schrift')} />
      <circle cx={82} cy={51} r={1.8} fill={c('schrift')} />
      <path d="M70 58h12" stroke={c('schrift')} strokeWidth={2.4} strokeLinecap="round" />
      <path d="M71 63q5 3 10 0" stroke={c('schrift')} strokeWidth={1.6} fill="none" />
      <path d="M44 100L56 82M100 100L94 82" stroke={c('grau')} strokeWidth={2.4} />
      <rect x={53} y={74} width={7} height={11} rx={3.5} fill={c('grau')} />
      <rect x={90} y={74} width={7} height={11} rx={3.5} fill={c('grau')} />
    </g>
  ),
  marsch: () => (
    <g>
      <Himmel />
      <path d="M22 50h116v-8H22zM30 42h100v-8H30z" fill={c('weiss')} />
      {[26, 40, 54, 68, 82, 96, 110, 124].map((x) => (
        <rect key={x} x={x + 2} y={50} width={7} height={26} fill={c('weiss')} />
      ))}
      <path d="M16 76h128v8H16z" fill={c('stein')} />
      {([[18, 'FREEDOM'], [66, 'JOBS'], [114, 'EQUAL']] as const).map(([x, wort], i) => (
        <g key={wort}>
          <path d={`M${x + 14} ${62 + (i % 2) * 4}v28`} stroke={c('braun')} strokeWidth={2} />
          <rect x={x - 5} y={52 + (i % 2) * 4} width={38} height={13} fill={c('gold')} stroke={c('schrift')} strokeWidth={1} />
          <Wort x={x + 14} y={61.5 + (i % 2) * 4} gross={7}>{wort}</Wort>
        </g>
      ))}
      {Array.from({ length: 14 }, (_, i) => (
        <g key={i}>
          <circle cx={6 + i * 11.5} cy={86 + (i % 2) * 3} r={4.6} fill={c(i % 3 === 1 ? 'nachbar' : i % 3 ? 'bronze' : 'braun')} />
          <path d={`M${-1 + i * 11.5} 100q1-9 7-9t7 9z`} fill={c(['blau', 'rot', 'fenster', 'tanne'][i % 4])} />
        </g>
      ))}
    </g>
  ),
  tipi: () => (
    <g>
      <Himmel />
      <path d="M0 84q30-18 62-8t98-6v14z" fill={c('land')} />
      <path d="M74 8l12 22M86 6L74 30M80 4v24" stroke={c('braun')} strokeWidth={2} />
      <path d="M80 18l34 72H46z" fill={c('weiss')} />
      <path d="M80 18l12 72h22z" fill={c('stein')} />
      <path d="M52 78h56l3 6H49z" fill={c('fels')} />
      <path d="M69 42h22l3 6H66z" fill={c('fels')} />
      <path d="M80 56l9 34H71z" fill={c('braun')} />
      <path d="M128 90l5-16 5 16z" fill={c('gold')} />
      <path d="M124 91h18" stroke={c('braun')} strokeWidth={3} strokeLinecap="round" />
      <path d="M22 44l14 32H8z" fill={c('stein')} />
      <path d="M22 62l5 14H17z" fill={c('braun')} />
    </g>
  ),
  langhaus: () => (
    <g>
      <Himmel />
      {[10, 26, 142, 154].map((x) => (
        <path key={x} d={`M${x} 30l11 56h-22z`} fill={c('tanne')} />
      ))}
      <path d="M26 88V56q0-26 24-26h64q22 0 22 26v32z" fill={c('fels-dunkel')} />
      <path d="M26 88V56q0-26 21-26t21 26v32z" fill={c('bronze')} />
      <path d="M40 88V64q0-8 7-8t7 8v24z" fill={c('schrift')} />
      <path d="M82 34v54M96 32v56M110 32v56M124 36v52M68 56h68M68 72h68" stroke={c('braun')} strokeWidth={1.6} />
      <path d="M92 28c-6-8 4-10 0-18M112 28c-6-8 4-10 0-18" stroke={c('grau')} strokeWidth={2.4} fill="none" strokeLinecap="round" />
    </g>
  ),
  felsenhaus: () => (
    <g>
      <rect width={W} height={H} fill={c('fels')} />
      <path d="M0 14q40 10 80 2t80 4M0 6q50 8 160 2" stroke={c('fels-dunkel')} strokeWidth={2} fill="none" />
      <path d="M8 88Q10 30 80 28t72 60z" fill={c('fels-dunkel')} />
      <path d="M26 88V60h20V48h18v14h14V42h18v18h16V54h16v34z" fill={c('stein')} />
      <path d="M46 88V62M64 88V62M96 88V60M112 88V60" stroke={c('braun')} strokeWidth={1} />
      {[[32, 66], [52, 54], [52, 70], [69, 70], [84, 50], [84, 66], [102, 68], [118, 62], [118, 76]].map(([x, y]) => (
        <rect key={`${x}-${y}`} x={x} y={y} width={5} height={7} fill={c('schrift')} />
      ))}
      <path d="M0 88h160v12H0z" fill={c('fels')} />
      <path d="M72 88l5-26M78 88l5-26M73.5 80h6M75 73h6M76 67h6" stroke={c('braun')} strokeWidth={1.4} />
    </g>
  ),
  mais: () => (
    <g>
      <Himmel />
      {[34, 80, 126].map((x) => (
        <g key={x}>
          <path d={`M${x} 90V20`} stroke={c('tanne')} strokeWidth={3} />
          <path d={`M${x} 74q-20-4-24-22 18 2 24 14zM${x} 66q20-4 24-22-18 2-24 14z`} fill={c('tanne')} />
          <ellipse cx={x} cy={40} rx={7} ry={16} fill={c('gold')} />
          <path d={`M${x - 7} 34h14M${x - 7} 40h14M${x - 7} 46h14M${x - 2.5} 25v28M${x + 2.5} 25v28`} stroke={c('bronze')} strokeWidth={0.8} />
          <path d={`M${x} 60q-12-4-9-20 7 4 9 14zM${x} 60q12-4 9-20-7 4-9 14z`} fill={c('wiese')} />
        </g>
      ))}
    </g>
  ),
  atlantik: () => (
    <g>
      <rect width={W} height={H} fill={c('wasser')} />
      <path d="M0 0h50l8 12-10 10 4 8-14 8-6 10-8 2 4 10 12 6-4 6 14 4 12 10-4 14H34L22 74 8 58 0 36z" fill={c('land')} />
      <path d="M160 0h-34l2 10-10 6 6 8-14 4-2 14 14 2 10-6h28zM160 48h-36l-12 10-4 16 8 12 18 2 2 12h24z" fill={c('nachbar')} />
      <path d="M107 38Q84 66 56 56" fill="none" stroke={c('rot')} strokeWidth={2.4} strokeDasharray="5 3" />
      <path d="M50 53l9-1-3 8z" fill={c('rot')} />
      <Wort x={24} y={20} gross={6.5}>Amerika</Wort>
      <Wort x={142} y={22} gross={6.5}>Europa</Wort>
      <Wort x={138} y={70} gross={6.5}>Afrika</Wort>
      <Wort x={82} y={34} gross={6.5} farbe="weiss">Atlantik</Wort>
    </g>
  ),
  karavelle: () => (
    <g>
      <Himmel boden="wasser" />
      <circle cx={136} cy={20} r={9} fill={c('gold')} />
      <path d="M50 24v42M80 10v56M108 28v38" stroke={c('braun')} strokeWidth={2.4} />
      <path d="M62 18h36q5 16 0 30H62q5-14 0-30zM38 30h24q4 12 0 24H38q4-12 0-24zM98 34h22q4 10 0 20H98q4-10 0-20z" fill={c('weiss')} />
      <path d="M78 24h5v8h7v5h-7v8h-5v-8h-7v-5h7z" fill={c('rot')} />
      <path d="M80 10h14l-4 3 4 3H80z" fill={c('rot')} />
      <path d="M24 58h14v8h74V54h22c-2 18-10 28-20 34H46C34 82 27 72 24 58z" fill={c('braun')} />
      <path d="M32 72h94" stroke={c('bronze')} strokeWidth={2} />
      <path d="M0 88q10-6 20 0t20 0 20 0 20 0 20 0 20 0 20 0 20 0v12H0z" fill={c('blau')} opacity={0.5} />
    </g>
  ),
  erntefest: () => (
    <g>
      <rect width={W} height={H} fill={c('region-mitte')} />
      <path d="M0 70h160v30H0z" fill={c('braun')} />
      <path d="M0 70h160v5H0z" fill={c('bronze')} />
      <path d="M20 72q-6-26 16-28 22 2 16 28z" fill={c('fels')} />
      <path d="M36 44v28M27 48q-5 12-2 24M45 48q5 12 2 24" stroke={c('fels-dunkel')} strokeWidth={1.4} fill="none" />
      <path d="M36 45q-2-8 5-9" stroke={c('tanne')} strokeWidth={3} fill="none" />
      <ellipse cx={82} cy={72} rx={26} ry={4} fill={c('weiss')} />
      <path d="M62 70q0-22 20-22t22 22z" fill={c('bronze')} />
      <path d="M100 62l12-10M62 62L52 54" stroke={c('bronze')} strokeWidth={5} strokeLinecap="round" />
      <circle cx={113} cy={51} r={3} fill={c('weiss')} />
      <circle cx={51} cy={53} r={3} fill={c('weiss')} />
      <ellipse cx={132} cy={58} rx={6} ry={14} fill={c('gold')} transform="rotate(16 132 58)" />
      <path d="M126 72q-6-12 0-20 4 10 2 20zM136 72q8-10 6-20-8 8-8 20z" fill={c('wiese')} />
      <circle cx={148} cy={66} r={6} fill={c('rot')} />
    </g>
  ),
  teekisten: () => (
    <g>
      <rect width={W} height={H} fill={c('nacht')} />
      <circle cx={138} cy={18} r={8} fill={c('weiss')} />
      <rect y={70} width={W} height={30} fill={c('wasser')} />
      <path d="M36 2v40M22 10h30M20 24h34" stroke={c('bronze')} strokeWidth={2.4} />
      <path d="M0 42h84c-2 18-12 30-24 36H0z" fill={c('braun')} />
      <path d="M0 50h82" stroke={c('bronze')} strokeWidth={2} />
      {([[92, 34, 18], [112, 56, -14], [96, 76, 8], [130, 80, -8]] as const).map(([x, y, w]) => (
        <g key={x} transform={`rotate(${w} ${x + 9} ${y + 7})`}>
          <rect x={x} y={y} width={20} height={14} fill={c('stein')} stroke={c('bronze')} strokeWidth={1.4} />
          <Wort x={x + 10} y={y + 9.5} gross={7}>TEA</Wort>
        </g>
      ))}
      <path d="M88 92q9-6 18 0t18 0 18 0 18 0v8H88z" fill={c('wasser')} />
    </g>
  ),
  urkunde: () => (
    <g>
      <rect width={W} height={H} fill={c('braun')} />
      <path d="M36 8h84v84H36z" fill={c('weiss')} />
      <Wort x={78} y={20} gross={6.5}>July 4, 1776</Wort>
      <path d="M46 28h64M46 34h64M46 40h64M46 46h64M46 52h50" stroke={c('grau')} strokeWidth={1.6} />
      <path d="M58 66q4-8 7-2t6-2 5 3 7-5 5 4 9-2" stroke={c('schrift')} strokeWidth={1.8} fill="none" />
      <path d="M46 78q4-4 8 0t8 0M72 78q4-4 8 0t8 0M96 78q4-4 7 0t6 0M46 86q4-4 8 0t8 0M72 86q4-4 8 0t8 0M96 86q4-4 7 0t6 0" stroke={c('schrift')} strokeWidth={0.9} fill="none" />
      <path d="M106 66q14-30 38-44-4 28-32 46z" fill={c('himmel')} />
      <path d="M104 70q14-24 38-46" stroke={c('blau')} strokeWidth={1.4} fill="none" />
    </g>
  ),
  dreispitz: () => (
    <g>
      <Himmel />
      <path d="M44 100q2-28 36-28t36 28z" fill={c('blau')} />
      <path d="M68 73l12 27 12-27z" fill={c('weiss')} />
      <path d="M48 88h14M98 88h14" stroke={c('gold')} strokeWidth={5} />
      <circle cx={80} cy={52} r={20} fill={c('nachbar')} />
      <path d="M60 46q-8 4-5 14 2 6 8 4zM100 46q8 4 5 14-2 6-8 4z" fill={c('weiss')} />
      <circle cx={73} cy={52} r={1.8} fill={c('schrift')} />
      <circle cx={87} cy={52} r={1.8} fill={c('schrift')} />
      <path d="M74 62q6 4 12 0" stroke={c('schrift')} strokeWidth={1.6} fill="none" />
      <path d="M46 44q14-6 16-22 18-10 36 0 2 16 16 22-34-10-68 0z" fill={c('schrift')} />
      <path d="M46 44q34-10 68 0" stroke={c('gold')} strokeWidth={2} fill="none" />
    </g>
  ),
  planwagen: () => (
    <g>
      <rect width={W} height={H} fill={c('himmel')} />
      <path d="M0 70l28-22 20 14 26-22 30 24 24-14 32 20v30H0z" fill={c('fenster')} />
      <rect y={78} width={W} height={22} fill={c('land')} />
      <path d="M58 56q-4-32 38-32t40 32z" fill={c('weiss')} />
      <path d="M78 28q-6 12-4 28M96 24v32M114 27q6 12 4 29" stroke={c('grau')} strokeWidth={1.2} fill="none" />
      <path d="M58 56h78l-5 16H64z" fill={c('braun')} />
      <path d="M64 68H42" stroke={c('braun')} strokeWidth={2.4} />
      <path d="M10 78V66q0-8 10-8h22l4 6v14h-5V72H17v6z" fill={c('fels-dunkel')} />
      <path d="M5 54h12l2 6-4 11H7L3 60z" fill={c('fels-dunkel')} />
      <path d="M5 55q-5-2-3-8M17 55q5-2 3-8" stroke={c('weiss')} strokeWidth={2} fill="none" strokeLinecap="round" />
      <path d="M7 67h8v4H7z" fill={c('stein')} />
      <circle cx={8} cy={61} r={1.2} fill={c('schrift')} />
      <circle cx={14} cy={61} r={1.2} fill={c('schrift')} />
      {[[76, 11], [120, 13]].map(([x, r]) => (
        <g key={x}>
          <circle cx={x} cy={90 - r} r={r} fill="none" stroke={c('schrift')} strokeWidth={2.4} />
          <path d={`M${x - r} ${90 - r}h${2 * r}M${x} ${90 - 2 * r}v${2 * r}`} stroke={c('schrift')} strokeWidth={1.4} />
        </g>
      ))}
    </g>
  ),
  goldpfanne: () => (
    <g>
      <rect width={W} height={H} fill={c('wasser')} />
      <path d="M0 0h160v22q-40 12-80 4T0 30z" fill={c('fels')} />
      <path d="M6 60q14-7 28 0M122 48q14-7 28 0M118 88q14-7 28 0M14 86q12-6 24 0" stroke={c('weiss')} strokeWidth={1.8} fill="none" />
      <ellipse cx={80} cy={58} rx={42} ry={26} fill={c('schrift')} />
      <ellipse cx={80} cy={55} rx={38} ry={22} fill={c('grau')} />
      <ellipse cx={82} cy={59} rx={27} ry={14} fill={c('fels-dunkel')} />
      {[[70, 56, 4], [84, 62, 5], [94, 54, 3.5], [78, 66, 3], [100, 62, 2.5], [86, 52, 2.5]].map(([x, y, r]) => (
        <circle key={x} cx={x} cy={y} r={r} fill={c('gold')} />
      ))}
    </g>
  ),
  eisenbahn: () => (
    <g>
      <Himmel />
      <path d="M0 72l36-24 28 20 34-28 30 24 32-16v36H0z" fill={c('fels')} />
      <path d="M0 91h160" stroke={c('schrift')} strokeWidth={2} />
      <path d="M44 34h30l-6-14H50z" fill={c('schrift')} transform="translate(68 4)" />
      <path d="M120 38h14v22h-14zM60 46h66q10 0 10 12v8H60z" fill={c('schrift')} />
      <path d="M26 30h38v6H26zM30 36h30v36H30z" fill={c('rot')} />
      <path d="M36 42h18v14H36z" fill={c('himmel')} />
      <path d="M30 66h106v8H30zM136 72l16 16h-18z" fill={c('rot')} />
      <circle cx={88} cy={44} r={5} fill={c('gold')} />
      {[[44, 11], [70, 11], [100, 7], [120, 7]].map(([x, r]) => (
        <circle key={x} cx={x} cy={90 - r} r={r} fill={c('gold')} stroke={c('schrift')} strokeWidth={3} />
      ))}
      <path d="M127 16q-10-8-24-5-10-9-24-3-12-4-20 4 10 8 22 4 12 8 24 2 12 4 22-2z" fill={c('weiss')} />
    </g>
  ),
  regionen: () => <Regionen />,
  'region-northeast': () => <Regionen nur={['northeast']} />,
  'region-southeast': () => <Regionen nur={['southeast']} />,
  'region-midwest': () => <Regionen nur={['midwest']} />,
  'region-southwest': () => <Regionen nur={['southwest']} />,
  'region-west': () => <Regionen nur={['west']} />,
  'region-norden': () => <Regionen nur={['northeast', 'midwest']} />,
  'region-sueden': () => <Regionen nur={['southeast', 'southwest']} />,
  berge: () => (
    <g>
      <Himmel />
      <path d="M0 84l30-44 22 28 30-52 34 48 16-22 28 42z" fill={c('fenster')} />
      <path d="M30 40l-9 13 7-2 4 5 4-4 5 1zM82 16l-13 22 9-4 5 7 6-6 8 5zM132 42l-7 9 6-1 4 4 3-4z" fill={c('weiss')} />
      {[12, 24, 100, 114, 146].map((x) => (
        <path key={x} d={`M${x} 68l7 20h-14z`} fill={c('tanne')} />
      ))}
    </g>
  ),
  canyon: () => (
    <g>
      <Himmel boden="fels-dunkel" />
      <path d="M0 34h50l4 14h8l4 18h6l4 34H0zM160 34h-44l-4 14h-8l-4 18h-6l-6 34h72z" fill={c('fels')} />
      <path d="M0 48h54M0 66h66M160 48h-48M160 66h-60M0 82h73M160 82H92" stroke={c('fels-dunkel')} strokeWidth={2.4} />
      <path d="M78 66c6 8-4 14 2 22 2 4 0 8-2 12h12c2-10-6-14-2-22 2-6-2-8-4-12z" fill={c('wasser')} />
    </g>
  ),
  geysir: () => (
    <g>
      <Himmel boden="stein" />
      <path d="M0 84l24-26 22 18 20-14 24 22zM90 84l30-30 40 30z" fill={c('tanne')} />
      <path d="M74 86c2-24 0-40-8-56 6 4 8 8 10 14 0-14 2-24 6-34 2 12 2 22 2 34 4-8 6-12 12-14-8 14-10 32-8 56z" fill={c('weiss')} />
      <circle cx={64} cy={26} r={8} fill={c('weiss')} />
      <circle cx={98} cy={27} r={9} fill={c('weiss')} />
      <circle cx={82} cy={14} r={11} fill={c('weiss')} />
      <ellipse cx={81} cy={87} rx={22} ry={4} fill={c('wasser')} />
    </g>
  ),
  mammutbaum: () => (
    <g>
      <Himmel />
      <path d="M66 92c4-20 4-50 5-92h18c1 42 1 72 5 92z" fill={c('fels-dunkel')} />
      <path d="M76 92c1-30 1-60 1-92M84 92c0-30-1-60-1-92" stroke={c('braun')} strokeWidth={1.4} />
      <path d="M71 12L44 20l27-1zM89 6l28 9-28-1zM70 26l-22 9 22-2z" fill={c('tanne')} />
      {[18, 36, 124, 144].map((x, i) => (
        <path key={x} d={`M${x} ${48 + i * 3}l10 38h-20z`} fill={c('tanne')} />
      ))}
      <circle cx={104} cy={80} r={2.4} fill={c('stein')} />
      <path d="M101.5 83h5v9h-5z" fill={c('rot')} />
    </g>
  ),
  wueste: () => (
    <g>
      <rect width={W} height={H} fill={c('region-mitte')} />
      <circle cx={122} cy={26} r={12} fill={c('fels')} />
      <path d="M0 66q40-14 80 0t80-4v38H0z" fill={c('fels')} />
      <path d="M46 84V34a6 6 0 0 1 12 0v50zM30 44a4 4 0 0 1 8 0v10h10v8H36a6 6 0 0 1-6-6zM74 38a4 4 0 0 0-8 0v10H56v8h12a6 6 0 0 0 6-6z" fill={c('tanne')} />
    </g>
  ),
  tornado: () => (
    <g>
      <rect width={W} height={H} fill={c('fenster')} />
      <rect y={84} width={W} height={16} fill={c('wiese')} />
      <path d="M0 0h160v18q-20 10-40 2-20 10-44 2-20 8-40 0-20 6-36-2z" fill={c('nacht')} />
      <path d="M52 18h60c-4 10-14 14-14 24s2 12-6 20 0 12-8 24c0-12-8-14-6-24s-6-10-8-20-14-12-18-24z" fill={c('grau')} />
      <path d="M60 28q24 6 44 0M68 42q16 5 30 0M74 56q10 4 20 0M78 70q6 2 10 0" stroke={c('schrift')} strokeWidth={1.6} fill="none" />
      <path d="M22 74h18v12H22z" fill={c('rot')} />
      <path d="M19 74l12-9 12 9z" fill={c('schrift')} />
    </g>
  ),
  hurrikan: () => (
    <g>
      <rect width={W} height={H} fill={c('wasser')} />
      <path d="M80 12c26 0 42 18 40 40-2 14-12 24-24 28 8-8 12-18 10-28 14 20-2 42-30 42 6-2 10-4 14-8-28 6-50-10-50-34 2-14 12-26 26-30-8 8-12 16-10 26C46 30 58 12 80 12z" fill={c('weiss')} />
      <circle cx={80} cy={50} r={24} fill={c('weiss')} />
      <path d="M62 54a18 18 0 1 1 30 10M68 40a16 16 0 0 1 26 6" stroke={c('grau')} strokeWidth={2} fill="none" />
      <circle cx={80} cy={50} r={6} fill={c('blau')} />
    </g>
  ),
  skyline: () => (
    <g>
      <Himmel boden="wasser" />
      <path d="M4 84V52h14v32zM22 84V40h12v44zM112 84V44h14v40zM130 84V56h12v28zM144 84V38h12v46z" fill={c('fenster')} />
      <path d="M38 84V30h16v54zM90 84V34h18v50z" fill={c('blau')} />
      <path d="M58 84V34h5V24h5v-8h3V4h2v12h3v8h5v10h5v50z" fill={c('stein')} />
      {[42, 48, 94, 100].map((x) => [36, 44, 52, 60, 68, 76].map((y) => <rect key={`${x}-${y}`} x={x} y={y} width={3} height={4} fill={c('gold')} />))}
      {[63, 70, 77].map((x) => [40, 48, 56, 64, 72].map((y) => <rect key={`${x}-${y}`} x={x} y={y} width={3} height={4} fill={c('braun')} />))}
    </g>
  ),
  bruecke: () => (
    <g>
      <Himmel boden="wasser" />
      <path d="M0 84l20-22 24 22zM160 84l-26-30-20 30z" fill={c('wiese')} />
      <path d="M0 40Q28 66 48 18q32 84 64 0 20 48 48 22" fill="none" stroke={c('rot')} strokeWidth={2} />
      <path d="M0 66h160v5H0z" fill={c('rot')} />
      <path d="M44 16h8v74h-8zM108 16h8v74h-8z" fill={c('rot')} />
      {[58, 66, 74, 82, 90, 98].map((x) => (
        <path key={x} d={`M${x + 2} ${60 - Math.abs(80 - x - 2) * 0.9}V66`} stroke={c('rot')} strokeWidth={1} />
      ))}
      <path d="M0 80q12-7 26 0t30-2 30 2 28-1 46 1v5H0z" fill={c('weiss')} opacity={0.6} />
    </g>
  ),
  flagge: () => (<><rect width={W} height={H} fill={c('himmel')} /><Flagge /></>),
  'flagge-sterne': () => (<><rect width={W} height={H} fill={c('himmel')} /><Flagge betont="sterne" /></>),
  'flagge-streifen': () => (<><rect width={W} height={H} fill={c('himmel')} /><Flagge betont="streifen" /></>),
  statue: () => (
    <g>
      <Himmel boden="wasser" />
      <path d="M56 100l5-20h38l5 20z" fill={c('stein')} />
      <path d="M66 80c0-20 2-32 7-38h15c5 8 8 20 8 38z" fill={c('kupfer')} />
      <path d="M74 48l-3 32M81 46v34M88 50l3 30" stroke={c('kupfer-dunkel')} strokeWidth={1.6} fill="none" />
      <path d="M73 46L62 22l5-2 13 22z" fill={c('kupfer')} />
      <path d="M59 21h11l-2 4h-7z" fill={c('kupfer-dunkel')} />
      <path d="M64.5 6c5 6 5 10 3 14h-6c-2-4 0-8 3-14z" fill={c('gold')} />
      <circle cx={81} cy={35} r={6.5} fill={c('kupfer')} />
      <path d="M74 31h14l-1-3H75z" fill={c('kupfer-dunkel')} />
      {[-72, -48, -24, 0, 24, 48, 72].map((w) => (
        <path key={w} d="M79.8 28L81 17l1.2 11z" fill={c('kupfer-dunkel')} transform={`rotate(${w} 81 32)`} />
      ))}
      <rect x={90} y={48} width={10} height={14} rx={1} fill={c('kupfer-dunkel')} transform="rotate(12 95 55)" />
    </g>
  ),
  schiff: () => (
    <g>
      <Himmel boden="wasser" />
      <path d="M80 14v52M52 24v42M108 24v42" stroke={c('braun')} strokeWidth={2.5} />
      <path d="M82 16c16 6 18 26 0 32zM54 26c13 5 15 21 0 27zM110 26c12 5 14 21 0 27z" fill={c('weiss')} />
      <path d="M26 64h110c-3 14-10 22-18 24H44c-9-3-15-11-18-24z" fill={c('braun')} />
      {[44, 62, 80, 98].map((x) => (
        <g key={x}>
          <rect x={x} y={52} width={14} height={12} fill={c('gold')} stroke={c('braun')} strokeWidth={1} />
          <path d={`M${x} 52l14 12M${x + 14} 52L${x} 64`} stroke={c('braun')} strokeWidth={0.8} />
        </g>
      ))}
      <path d="M0 88q10-5 20 0t20 0 20 0 20 0 20 0 20 0 20 0 20 0v12H0z" fill={c('wasser')} />
    </g>
  ),
  adler: () => (<><rect width={W} height={H} fill={c('himmel')} /><Adler /></>),
  siegel: () => (
    <g>
      <rect width={W} height={H} fill={c('blau')} />
      <circle cx={80} cy={50} r={44} fill={c('gold')} />
      <circle cx={80} cy={50} r={40} fill={c('himmel')} />
      <path d="M78 42C62 24 48 26 44 32c2 14 14 26 30 28zM82 42c16-18 30-16 34-10-2 14-14 26-30 28z" fill={c('braun')} />
      <path d="M72 62l-6 18h28l-6-18z" fill={c('braun')} />
      <path d="M80 22c-6 0-8 5-7 10l3 6h8l3-6c1-5-1-10-7-10z" fill={c('weiss')} />
      <path d="M85 27l7 3-7 3z" fill={c('gold')} />
      <path d="M70 40h20v14c0 8-6 12-10 14-4-2-10-6-10-14z" fill={c('weiss')} />
      <path d="M70 40h20v7H70z" fill={c('blau')} />
      <path d="M73.5 47v13M80 47v20M86.5 47v13" stroke={c('rot')} strokeWidth={2.6} />
      <path d="M66 74q-12-2-16-10M58 72l-6 2M54 68l-6 0" stroke={c('land')} strokeWidth={2.6} fill="none" strokeLinecap="round" />
      <path d="M94 74l16-12M96 77l16-9M92 71l14-14" stroke={c('grau')} strokeWidth={1.6} />
    </g>
  ),
  kapitol: () => (
    <g>
      <Himmel />
      <rect x={18} y={58} width={124} height={26} fill={c('weiss')} />
      <path d="M58 58l22-12 22 12z" fill={c('weiss')} stroke={c('grau')} />
      <rect x={66} y={36} width={28} height={12} fill={c('weiss')} stroke={c('grau')} strokeWidth={0.8} />
      <path d="M66 36c0-12 6-18 14-18s14 6 14 18z" fill={c('weiss')} stroke={c('grau')} />
      <path d="M78 18v-7h4v7z" fill={c('grau')} />
      {[24, 34, 44, 62, 70, 78, 86, 94, 110, 120, 130].map((x) => (
        <rect key={x} x={x} y={63} width={4} height={21} fill={c('grau')} />
      ))}
      <path d="M52 84h56l5 6H47z" fill={c('stein')} />
    </g>
  ),
  weisseshaus: () => (
    <g>
      <Himmel />
      <rect x={16} y={42} width={128} height={42} fill={c('weiss')} />
      <path d="M12 38h136v5H12z" fill={c('weiss')} stroke={c('grau')} strokeWidth={0.8} />
      <path d="M56 38l24-13 24 13z" fill={c('weiss')} stroke={c('grau')} />
      <path d="M80 25V8" stroke={c('grau')} strokeWidth={1.5} />
      <Flagge x={80} y={8} b={18} />
      {[24, 38, 112, 126].map((x) => (
        <g key={x} fill={c('fenster')}>
          <rect x={x} y={49} width={9} height={11} />
          <rect x={x} y={66} width={9} height={11} />
        </g>
      ))}
      {[58, 69, 86, 97].map((x) => (
        <rect key={x} x={x} y={43} width={5} height={41} fill={c('weiss')} stroke={c('grau')} strokeWidth={0.8} />
      ))}
      <rect x={76} y={64} width={8} height={20} fill={c('fenster')} />
    </g>
  ),
  hymne: () => (
    <g>
      <rect width={W} height={H} fill={c('nacht')} />
      {[[24, 20, 5], [138, 18, 6], [122, 44, 3], [18, 58, 3.5], [142, 74, 4], [36, 84, 3]].map(([x, y, r]) => (
        <polygon key={`${x}`} points={stern(x, y, r)} fill={c('gold')} />
      ))}
      <path d="M62 74V28l42-9v46" fill="none" stroke={c('weiss')} strokeWidth={5} />
      <path d="M62 34l42-9" stroke={c('weiss')} strokeWidth={9} />
      <ellipse cx={54} cy={75} rx={11} ry={8} fill={c('weiss')} transform="rotate(-18 54 75)" />
      <ellipse cx={96} cy={66} rx={11} ry={8} fill={c('weiss')} transform="rotate(-18 96 66)" />
    </g>
  ),
  dollar: () => (
    <g>
      <rect width={W} height={H} fill={c('himmel')} />
      <g transform="rotate(-6 80 50)">
        <rect x={16} y={24} width={128} height={54} fill={c('schein')} stroke={c('kupfer-dunkel')} strokeWidth={2} />
        <rect x={21} y={29} width={118} height={44} fill="none" stroke={c('kupfer-dunkel')} strokeWidth={0.8} />
        <ellipse cx={80} cy={51} rx={16} ry={19} fill={c('weiss')} stroke={c('kupfer-dunkel')} strokeWidth={1.5} />
        <path d="M67 64c2-8 7-9 13-9s11 1 13 9c-6 7-20 7-26 0z" fill={c('kupfer-dunkel')} />
        <circle cx={80} cy={46} r={7} fill={c('stein')} />
        <path d="M72 50c-3-9 1-14 8-14s11 5 8 14c-1-5-3-8-8-8s-7 3-8 8z" fill={c('grau')} />
        {[[31, 42], [129, 42], [31, 70], [129, 70]].map(([x, y]) => (
          <Wort key={`${x}${y}`} x={x} y={y} gross={13}>1</Wort>
        ))}
      </g>
    </g>
  ),
  glocke: () => (
    <g>
      <rect width={W} height={H} fill={c('himmel')} />
      <rect x={42} y={10} width={76} height={10} rx={3} fill={c('braun')} />
      <path d="M62 24c2-5 34-5 36 0 2 26 6 38 16 50H46c10-12 14-24 16-50z" fill={c('bronze')} />
      <path d="M44 74h72v6H44z" fill={c('bronze')} stroke={c('braun')} strokeWidth={0.8} />
      <circle cx={80} cy={86} r={6} fill={c('braun')} />
      <path d="M86 80l-3-12 5-8-4-14" fill="none" stroke={c('schrift')} strokeWidth={2} />
    </g>
  ),
  zylinder: () => (
    <g>
      <rect width={W} height={H} fill={c('himmel')} />
      <path d="M54 14h52l-4 56H58z" fill={c('schrift')} />
      <path d="M57 54h46l-1 12H58z" fill={c('rot')} />
      <ellipse cx={80} cy={73} rx={46} ry={9} fill={c('schrift')} />
    </g>
  ),
  rakete: () => (
    <g>
      <rect width={W} height={H} fill={c('nacht')} />
      <circle cx={128} cy={26} r={15} fill={c('grau')} />
      <circle cx={123} cy={22} r={3} fill={c('stein')} />
      <circle cx={132} cy={32} r={4} fill={c('stein')} />
      <g transform="rotate(35 76 54)">
        <path d="M76 8c10 10 13 22 13 34v28H63V42c0-12 3-24 13-34z" fill={c('weiss')} />
        <path d="M63 54L50 74h13zM89 54l13 20H89z" fill={c('rot')} />
        <circle cx={76} cy={38} r={6} fill={c('wasser')} stroke={c('grau')} strokeWidth={2} />
        <path d="M66 70h20c0 10-6 14-10 24-4-10-10-14-10-24z" fill={c('gold')} />
      </g>
    </g>
  ),
  football: () => (
    <g>
      <rect width={W} height={H} fill={c('land')} />
      <path d="M0 14h160M0 86h160M40 0v100M120 0v100" stroke={c('weiss')} strokeWidth={1.5} opacity={0.6} />
      <g transform="rotate(-20 80 50)">
        <path d="M30 50c16-32 84-32 100 0-16 32-84 32-100 0z" fill={c('braun')} />
        <path d="M46 33c5 10 5 24 0 34M114 33c-5 10-5 24 0 34" stroke={c('weiss')} strokeWidth={4} fill="none" />
        <path d="M62 50h36M68 44v12M76 44v12M84 44v12M92 44v12" stroke={c('weiss')} strokeWidth={3} strokeLinecap="round" />
      </g>
    </g>
  ),
  feuerwerk: () => (
    <g>
      <rect width={W} height={H} fill={c('nacht')} />
      {([[50, 38, 26, 'rot'], [108, 32, 22, 'weiss'], [88, 66, 18, 'gold']] as const).map(([x, y, r, f]) => (
        <g key={x} stroke={c(f)} strokeWidth={2.4} strokeLinecap="round">
          {Array.from({ length: 12 }, (_, i) => (
            <path key={i} d={`M${x + r * 0.35} ${y}H${x + r}`} transform={`rotate(${i * 30} ${x} ${y})`} />
          ))}
        </g>
      ))}
      <path d="M0 100V88h14v-8h12v8h12V76h10v12h18v-6h12v6h20V74h8v14h16v-7h14v7h24v12z" fill={c('schrift')} />
    </g>
  ),
};

export function KursBild({ name, className, orte }: { name: KursBildName; className?: string; orte?: Ort[] }) {
  return (
    <svg className={'kurs-bild' + (className ? ' ' + className : '')} viewBox={`0 0 ${W} ${H}`} aria-hidden="true" preserveAspectRatio="xMidYMid slice">
      {BILDER[name]()}
      {orte && <Orte orte={orte} />}
    </svg>
  );
}
