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

function Karte({ art }: { art?: 'nachbarn' | 'alle' | 'zeit' | 'washington' }) {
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
      <path d="M64.500 6c5 6 5 10 3 14h-6c-2-4 0-8 3-14z" fill={c('gold')} />
      <circle cx={81} cy={35} r={6.500} fill={c('kupfer')} />
      <path d="M74 31h14l-1-3H75z" fill={c('kupfer-dunkel')} />
      {[-72, -48, -24, 0, 24, 48, 72].map((w) => (
        <path key={w} d="M79.800 28L81 17l1.200 11z" fill={c('kupfer-dunkel')} transform={`rotate(${w} 81 32)`} />
      ))}
      <rect x={90} y={48} width={10} height={14} rx={1} fill={c('kupfer-dunkel')} transform="rotate(12 95 55)" />
    </g>
  ),
  schiff: () => (
    <g>
      <Himmel boden="wasser" />
      <path d="M80 14v52M52 24v42M108 24v42" stroke={c('braun')} strokeWidth={2.500} />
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
      <path d="M73.500 47v13M80 47v20M86.500 47v13" stroke={c('rot')} strokeWidth={2.600} />
      <path d="M66 74q-12-2-16-10M58 72l-6 2M54 68l-6 0" stroke={c('land')} strokeWidth={2.600} fill="none" strokeLinecap="round" />
      <path d="M94 74l16-12M96 77l16-9M92 71l14-14" stroke={c('grau')} strokeWidth={1.600} />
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
      <path d="M80 25V8" stroke={c('grau')} strokeWidth={1.500} />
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
      {[[24, 20, 5], [138, 18, 6], [122, 44, 3], [18, 58, 3.500], [142, 74, 4], [36, 84, 3]].map(([x, y, r]) => (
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
        <ellipse cx={80} cy={51} rx={16} ry={19} fill={c('weiss')} stroke={c('kupfer-dunkel')} strokeWidth={1.500} />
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
      <path d="M0 14h160M0 86h160M40 0v100M120 0v100" stroke={c('weiss')} strokeWidth={1.500} opacity={0.6} />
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
        <g key={x} stroke={c(f)} strokeWidth={2.400} strokeLinecap="round">
          {Array.from({ length: 12 }, (_, i) => (
            <path key={i} d={`M${x + r * 0.35} ${y}H${x + r}`} transform={`rotate(${i * 30} ${x} ${y})`} />
          ))}
        </g>
      ))}
      <path d="M0 100V88h14v-8h12v8h12V76h10v12h18v-6h12v6h20V74h8v14h16v-7h14v7h24v12z" fill={c('schrift')} />
    </g>
  ),
};

export function KursBild({ name, className }: { name: KursBildName; className?: string }) {
  return (
    <svg className={'kurs-bild' + (className ? ' ' + className : '')} viewBox={`0 0 ${W} ${H}`} aria-hidden="true" preserveAspectRatio="xMidYMid slice">
      {BILDER[name]()}
    </svg>
  );
}
