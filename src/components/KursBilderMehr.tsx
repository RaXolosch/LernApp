// Bilder für die USA-Kapitel 5 bis 8 (Präsidenten, berühmte Leute, Sport, Feste). Selbst gezeichnet, keine Logos.
import type { ReactNode } from 'react';
import { c, H, Himmel, stern, W, Wort } from './kursBildTeile';

const Grund = ({ f }: { f: string }) => <rect width={W} height={H} fill={c(f)} />;
const Sterne = () => (
  <>
    {[[14, 16], [34, 40], [52, 12], [96, 10], [116, 34], [146, 16], [150, 54], [10, 66]].map(([x, y]) => (
      <circle key={x} cx={x} cy={y} r={1.2} fill={c('weiss')} />
    ))}
  </>
);

export const MEHR_BILDER = {
  // ---------- Präsidenten ----------
  wahl: () => (
    <g>
      <Grund f="himmel" />
      <path d="M34 52h92v40H34z" fill={c('blau')} />
      <path d="M28 44h104v10H28z" fill={c('rot')} />
      <path d="M58 47h44v4H58z" fill={c('schrift')} />
      <g transform="rotate(-8 80 28)">
        <path d="M62 8h36v38H62z" fill={c('weiss')} stroke={c('grau')} />
        <path d="M68 18l4 4 7-9M68 32h8" stroke={c('tanne')} strokeWidth={2.4} fill="none" />
        <path d="M84 18h9M84 32h9" stroke={c('grau')} strokeWidth={2} />
      </g>
      <Wort x={80} y={80} gross={14} farbe="weiss">VOTE</Wort>
      {[46, 114].map((x) => (
        <polygon key={x} points={stern(x, 75, 7)} fill={c('weiss')} />
      ))}
    </g>
  ),
  parteien: () => (
    <g>
      <path d="M0 0h80v100H0z" fill={c('himmel')} />
      <path d="M80 0h80v100H80z" fill={c('nachbar')} />
      <path d="M20 80V50q0-6 8-6h20l8-14 3-14 5 10 4-9 2 15 6 12-5 5-8-4-5 9v36h-7V62H28v18z" fill={c('blau')} />
      <path d="M20 48q-8 4-6 16" stroke={c('blau')} strokeWidth={3} fill="none" />
      <circle cx={64} cy={33} r={1.6} fill={c('weiss')} />
      <path d="M94 80V48q0-16 18-16h18q18 0 18 18v18q0 6 6 4l2 4q-14 4-14-10v-6l-4-2v22h-11V66h-20v14z" fill={c('rot')} />
      <ellipse cx={128} cy={48} rx={8} ry={11} fill={c('fels-dunkel')} />
      <circle cx={143} cy={44} r={1.6} fill={c('weiss')} />
      <path d="M94 50q-6 4-4 14" stroke={c('rot')} strokeWidth={2.4} fill="none" />
      <Wort x={40} y={97} gross={7}>Demokraten</Wort>
      <Wort x={120} y={97} gross={7}>Republikaner</Wort>
    </g>
  ),
  rushmore: () => (
    <g>
      <Himmel boden="tanne" />
      <path d="M0 88V52l16-18 20-14 24 4 20-8 26 6 22 4 20 18 12 10v34z" fill={c('stein')} />
      {[34, 64, 94, 124].map((x, i) => (
        <g key={x}>
          <ellipse cx={x} cy={48} rx={12} ry={17} fill={c('nachbar')} />
          <path d={`M${x - 13} 44q0-18 13-18t13 18q-6-9-13-9t-13 9z`} fill={c('grau')} />
          <path d={`M${x - 7} 45h5M${x + 2} 45h5M${x} 46v8M${x - 5} 59h10`} stroke={c('braun')} strokeWidth={1.4} fill="none" />
          {i === 2 && <path d={`M${x - 6} 56q6-4 12 0`} stroke={c('braun')} strokeWidth={3} fill="none" />}
          {i === 2 && <path d={`M${x - 8} 42h6v5h-6zM${x + 2} 42h6v5h-6z`} stroke={c('braun')} strokeWidth={1} fill="none" />}
          {i === 3 && <path d={`M${x - 11} 52q2 16 11 16t11-16q-4 6-11 6t-11-6z`} fill={c('grau')} />}
        </g>
      ))}
      <path d="M0 88l14-14 12 12 14-10 14 12 16-10 14 10 16-12 14 12 14-10 14 10 18-12v24H0z" fill={c('tanne')} />
    </g>
  ),
  teddy: () => (
    <g>
      <Grund f="region-mitte" />
      <circle cx={62} cy={22} r={9} fill={c('bronze')} />
      <circle cx={98} cy={22} r={9} fill={c('bronze')} />
      <circle cx={62} cy={22} r={4} fill={c('nachbar')} />
      <circle cx={98} cy={22} r={4} fill={c('nachbar')} />
      <ellipse cx={80} cy={76} rx={24} ry={22} fill={c('bronze')} />
      <ellipse cx={80} cy={78} rx={14} ry={14} fill={c('nachbar')} />
      <ellipse cx={52} cy={68} rx={7} ry={14} fill={c('bronze')} transform="rotate(30 52 68)" />
      <ellipse cx={108} cy={68} rx={7} ry={14} fill={c('bronze')} transform="rotate(-30 108 68)" />
      <circle cx={80} cy={36} r={22} fill={c('bronze')} />
      <ellipse cx={80} cy={43} rx={10} ry={8} fill={c('nachbar')} />
      <ellipse cx={80} cy={39} rx={3.4} ry={2.4} fill={c('schrift')} />
      <path d="M80 41v4q-4 4-6 0M80 45q4 4 6 0" stroke={c('schrift')} strokeWidth={1.4} fill="none" />
      <circle cx={71} cy={32} r={2.4} fill={c('schrift')} />
      <circle cx={89} cy={32} r={2.4} fill={c('schrift')} />
      <path d="M80 59l-12-6v12zM80 59l12-6v12z" fill={c('rot')} />
    </g>
  ),
  airforce: () => (
    <g>
      <Grund f="himmel" />
      <path d="M10 82q14-10 28 0 10-8 20 0zM104 26q12-9 24 0 9-6 18 0z" fill={c('weiss')} />
      <path d="M16 56q4-10 24-11h84q18 1 24 11-6 9-24 9H40q-20 0-24-9z" fill={c('weiss')} />
      <path d="M16 56q4 9 24 9h84q18 0 24-9z" fill={c('blau')} />
      <path d="M122 46l14-24h10l-4 26z" fill={c('blau')} />
      <path d="M72 60l24 24h12L98 60zM76 46l18-14h8l-8 14z" fill={c('grau')} />
      <path d="M24 50h9v4H22z" fill={c('schrift')} />
      {Array.from({ length: 13 }, (_, i) => (
        <circle key={i} cx={42 + i * 6} cy={52} r={1.3} fill={c('schrift')} />
      ))}
      <polygon points={stern(139, 32, 4)} fill={c('weiss')} />
    </g>
  ),
  radio: () => (
    <g>
      <Grund f="stein" />
      <path d="M0 82h160v18H0z" fill={c('braun')} />
      <path d="M44 84V42q0-30 36-30t36 30v42z" fill={c('fels-dunkel')} />
      <path d="M56 50q0-26 24-26t24 26z" fill={c('nachbar')} />
      <path d="M64 28v22M72 25v25M80 24v26M88 25v25M96 28v22" stroke={c('fels-dunkel')} strokeWidth={2.4} />
      <rect x={60} y={55} width={40} height={9} fill={c('gold')} />
      <path d="M84 55v9" stroke={c('rot')} strokeWidth={1.6} />
      {[62, 80, 98].map((x) => (
        <circle key={x} cx={x} cy={74} r={5} fill={c('braun')} />
      ))}
      <path d="M32 30q-10 14 0 28M22 24q-15 20 0 40M128 30q10 14 0 28M138 24q15 20 0 40" stroke={c('blau')} strokeWidth={2.4} fill="none" />
    </g>
  ),
  berlin: () => (
    <g>
      <Himmel boden="grau" />
      <path d="M24 40h112v10H24zM40 28h80v12H40z" fill={c('stein')} />
      {[28, 48, 68, 86, 106, 126].map((x) => (
        <path key={x} d={`M${x} 50h6v34h-6z`} fill={c('stein')} />
      ))}
      <path d="M20 82h120v5H20z" fill={c('bronze')} />
      <path d="M66 28v-7h28v7zM70 21l-5-7 7 2zM78 21l-4-9 8 5zM88 21l2-9h4l-1 9z" fill={c('kupfer-dunkel')} />
      <path d="M92 12V4" stroke={c('kupfer-dunkel')} strokeWidth={1.6} />
      {[34, 54, 74, 92, 112].map((x) => (
        <path key={x} d={`M${x} 50h12v32H${x}z`} fill={c('himmel')} />
      ))}
    </g>
  ),
  truthahn: () => (
    <g>
      <Himmel />
      {([[-64, 'rot'], [-42, 'gold'], [-21, 'fels'], [0, 'rot'], [21, 'gold'], [42, 'fels'], [64, 'rot']] as const).map(([w, f]) => (
        <ellipse key={w} cx={80} cy={32} rx={10} ry={27} fill={c(f)} stroke={c('braun')} strokeWidth={1.4} transform={`rotate(${w} 80 66)`} />
      ))}
      <ellipse cx={80} cy={68} rx={22} ry={20} fill={c('braun')} />
      <ellipse cx={80} cy={46} rx={9} ry={13} fill={c('fels-dunkel')} />
      <circle cx={76} cy={42} r={1.8} fill={c('weiss')} />
      <circle cx={84} cy={42} r={1.8} fill={c('weiss')} />
      <path d="M76 47h8l-4 6z" fill={c('gold')} />
      <path d="M80 51q5 4 2 10-5-3-2-10z" fill={c('rot')} />
      <path d="M72 86v8M88 86v8M67 94h10M83 94h10" stroke={c('gold')} strokeWidth={2.4} />
    </g>
  ),
  // ---------- Berühmte Leute ----------
  gluehbirne: () => (
    <g>
      <Grund f="nacht" />
      <circle cx={80} cy={40} r={40} fill={c('gold')} opacity={0.2} />
      <path d="M80 10c18 0 29 13 29 28 0 13-9 18-13 30H64c-4-12-13-17-13-30 0-15 11-28 29-28z" fill={c('region-mitte')} />
      <path d="M72 68V46l-5-9 6 4 7-7 7 7 6-4-5 9v22" stroke={c('fels')} strokeWidth={2} fill="none" />
      <path d="M65 70h30v6H65zM67 78h26v5H67zM71 85h18l-5 6h-8z" fill={c('grau')} />
      <path d="M22 40H8M138 40h14M34 12L24 4M126 12l10-8" stroke={c('gold')} strokeWidth={3} strokeLinecap="round" />
    </g>
  ),
  drachen: () => (
    <g>
      <Grund f="fenster" />
      <path d="M0 0h160v20q-16 12-36 2-18 12-40 0-20 12-42 0-20 10-42-2z" fill={c('nacht')} />
      <path d="M118 18l-14 22h10l-10 22 24-28h-11l9-16z" fill={c('gold')} />
      <path d="M70 26l18 14-8 24-20-18z" fill={c('rot')} />
      <path d="M70 26l10 38M60 46l28-6" stroke={c('weiss')} strokeWidth={1.4} />
      <path d="M80 64q-20 8-36 14" stroke={c('weiss')} strokeWidth={1.4} fill="none" />
      <rect y={88} width={W} height={12} fill={c('tanne')} />
      <circle cx={34} cy={62} r={7} fill={c('nachbar')} />
      <path d="M26 62q-2-9 8-9t8 7q-4-3-8-3t-8 5z" fill={c('grau')} />
      <path d="M25 90q0-20 9-20t10 20z" fill={c('blau')} />
      <path d="M38 76l8 2" stroke={c('blau')} strokeWidth={4} strokeLinecap="round" />
      <path d="M52 72l6 2-2 5-5-2z" fill={c('gold')} />
    </g>
  ),
  telefon: () => (
    <g>
      <Grund f="region-mitte" />
      <path d="M0 84h160v16H0z" fill={c('braun')} />
      <path d="M62 84h40v-7H62zM78 77h8V40h-8z" fill={c('schrift')} />
      <path d="M72 24h20l5 18H67z" fill={c('schrift')} />
      <ellipse cx={82} cy={24} rx={12} ry={5} fill={c('gold')} />
      <path d="M86 58h22" stroke={c('gold')} strokeWidth={2.4} />
      <path d="M103 42h10l3 24h-16z" fill={c('schrift')} />
      <path d="M100 66h16l4 7H96z" fill={c('gold')} />
      <path d="M108 42V32q0-10 14-6 10 6 6 24t-22 30" stroke={c('schrift')} strokeWidth={2} fill="none" />
      <path d="M52 16q-10 10 0 20M42 10q-16 16 0 32" stroke={c('rot')} strokeWidth={2.4} fill="none" />
    </g>
  ),
  jeans: () => (
    <g>
      <Grund f="stein" />
      <path d="M50 12h60l8 82H88L80 44l-8 50H42z" fill={c('blau')} />
      <path d="M50 12h60l1 9H49z" fill={c('fenster')} />
      <circle cx={80} cy={17} r={3} fill={c('gold')} />
      <path d="M80 21v18M54 22q2 13 14 14M106 22q-2 13-14 14M47 40l-3 48M113 40l3 48" stroke={c('gold')} strokeWidth={1.4} strokeDasharray="3 2" fill="none" />
      {[[55, 25], [67, 35], [105, 25], [93, 35]].map(([x, y]) => (
        <circle key={x} cx={x} cy={y} r={2} fill={c('bronze')} stroke={c('gold')} strokeWidth={0.8} />
      ))}
    </g>
  ),
  fliessband: () => (
    <g>
      <Grund f="stein" />
      <path d="M0 0h160v8H0zM24 8h4v16h-4zM78 8h4v16h-4zM132 8h4v16h-4z" fill={c('grau')} />
      <path d="M0 74h160v10H0z" fill={c('schrift')} />
      {[10, 36, 62, 88, 114, 140].map((x) => (
        <circle key={x} cx={x + 5} cy={84} r={6} fill={c('grau')} stroke={c('schrift')} strokeWidth={2} />
      ))}
      {[4, 58, 112].map((x, i) => (
        <g key={x}>
          <path d={`M${x} 64h42v-8h-12l-4-${i ? 14 : 0}H${x + 6}v${i ? 14 : 0}h-6z`} fill={c('schrift')} />
          {i > 0 && <path d={`M${x + 10} 46h12v9H${x + 10}z`} fill={c('himmel')} />}
          {(i > 1 ? [x + 9, x + 33] : i ? [x + 33] : []).map((r) => (
            <circle key={r} cx={r} cy={67} r={7} fill={c('gold')} stroke={c('schrift')} strokeWidth={2.4} />
          ))}
        </g>
      ))}
    </g>
  ),
  doppeldecker: () => (
    <g>
      <Himmel boden="region-mitte" />
      <path d="M26 32h100v5H26zM26 58h100v5H26z" fill={c('weiss')} stroke={c('bronze')} />
      {[32, 52, 76, 100, 120].map((x) => (
        <path key={x} d={`M${x} 37v21`} stroke={c('braun')} strokeWidth={1.8} />
      ))}
      <path d="M32 37l20 21M52 37L32 58M100 37l20 21M120 37l-20 21" stroke={c('grau')} strokeWidth={0.9} />
      <path d="M126 48h20M26 48H8M146 36v24M4 42h12v3H4zM4 52h12v3H4z" stroke={c('braun')} strokeWidth={1.8} fill={c('weiss')} />
      <path d="M62 53h22" stroke={c('schrift')} strokeWidth={5} strokeLinecap="round" />
      <circle cx={59} cy={51} r={3.6} fill={c('nachbar')} />
      <path d="M92 40v16" stroke={c('bronze')} strokeWidth={3} />
      <path d="M44 63q36 14 70 0" stroke={c('braun')} strokeWidth={1.8} fill="none" />
    </g>
  ),
  flugzeug: () => (
    <g>
      <Himmel boden="wasser" />
      <path d="M14 26q12-9 24 0 9-6 18 0zM112 70q10-7 20 0 7-5 14 0z" fill={c('weiss')} />
      <path d="M44 50q4-9 20-9h42l30 5v6l-30 6H64q-16 0-20-8z" fill={c('rot')} />
      <path d="M126 47l10-16h8l-3 18z" fill={c('rot')} />
      <path d="M42 30h72v7H42z" fill={c('gold')} />
      <path d="M64 37l4 6M96 37l-4 6" stroke={c('braun')} strokeWidth={2} />
      <path d="M66 43h14v7H64z" fill={c('himmel')} />
      <path d="M42 34v32" stroke={c('schrift')} strokeWidth={2.4} strokeLinecap="round" />
      <path d="M62 58l-4 9M78 58l4 9" stroke={c('braun')} strokeWidth={2} />
      <circle cx={57} cy={69} r={4} fill={c('schrift')} />
      <circle cx={83} cy={69} r={4} fill={c('schrift')} />
    </g>
  ),
  mond: () => (
    <g>
      <Grund f="nacht" />
      <Sterne />
      <circle cx={132} cy={24} r={12} fill={c('wasser')} />
      <path d="M124 18q6-5 10 0t-4 6-6-6zM134 28q6-3 8 0-3 6-6 6z" fill={c('land')} />
      <path d="M0 80q40-14 80-6t80-2v28H0z" fill={c('grau')} />
      <ellipse cx={30} cy={90} rx={12} ry={3} fill={c('fenster')} />
      <ellipse cx={132} cy={92} rx={14} ry={3} fill={c('fenster')} />
      <path d="M100 82V38" stroke={c('weiss')} strokeWidth={1.8} />
      <path d="M100 38h26v16h-26z" fill={c('weiss')} />
      <path d="M100 40h26M100 45h26M100 50h26" stroke={c('rot')} strokeWidth={2} />
      <path d="M100 38h11v9h-11z" fill={c('blau')} />
      <path d="M50 44h9v24h-9z" fill={c('grau')} />
      <path d="M57 48h22v24H57zM58 70h8v14h-8zM70 70h8v14h-8z" fill={c('weiss')} />
      <path d="M78 54l16 6" stroke={c('weiss')} strokeWidth={6} strokeLinecap="round" />
      <circle cx={68} cy={37} r={12} fill={c('weiss')} />
      <ellipse cx={71} cy={37} rx={8} ry={7} fill={c('gold')} />
    </g>
  ),
  tafel: () => (
    <g>
      <Grund f="stein" />
      <path d="M16 8h128v68H16z" fill={c('tanne')} stroke={c('braun')} strokeWidth={4} />
      <circle cx={46} cy={44} r={13} fill="none" stroke={c('weiss')} strokeWidth={1.6} />
      <path d="M46 14q34-4 42 26t-14 26T46 72" fill="none" stroke={c('gold')} strokeWidth={1.6} strokeDasharray="4 3" />
      <circle cx={122} cy={26} r={6} fill="none" stroke={c('weiss')} strokeWidth={1.6} />
      <Wort x={117} y={50} gross={7.5} farbe="weiss">x² + y²</Wort>
      <Wort x={117} y={62} gross={7.5} farbe="weiss">= r²</Wort>
      <Wort x={46} y={47} gross={7} farbe="weiss">Erde</Wort>
      <path d="M20 80h120v5H20z" fill={c('braun')} />
      <path d="M50 78h12v3H50zM70 78h9v3h-9z" fill={c('weiss')} />
    </g>
  ),
  shuttle: () => (
    <g>
      <Grund f="himmel" />
      <path d="M0 100q10-20 34-18 10-14 28-6 18-10 34 0 20-8 30 6 24-2 34 18z" fill={c('weiss')} />
      <path d="M70 8q10-8 20 0v62H70z" fill={c('fels')} />
      <path d="M58 24q4-10 8 0v50h-8zM94 24q4-10 8 0v50h-8z" fill={c('weiss')} stroke={c('grau')} />
      <path d="M74 32q6-14 12 0v24l14 14H60l14-14z" fill={c('weiss')} stroke={c('grau')} />
      <path d="M76 36h8v4h-8z" fill={c('schrift')} />
      <path d="M60 70h40v3H60z" fill={c('schrift')} />
      <path d="M58 74h8l-4 18zM94 74h8l-4 18zM72 73h16l-8 14z" fill={c('gold')} />
    </g>
  ),
  filmklappe: () => (
    <g>
      <Grund f="region-suedwest" />
      <path d="M34 42h92v48H34z" fill={c('schrift')} />
      <path d="M34 28h92v14H34z" fill={c('weiss')} />
      <path d="M40 42l10-14h12L52 42zM66 42l10-14h12L78 42zM92 42l10-14h12l-10 14z" fill={c('schrift')} />
      <g transform="rotate(-14 34 28)">
        <path d="M34 14h92v13H34z" fill={c('weiss')} />
        <path d="M38 14l10 13h12L50 14zM64 14l10 13h12L76 14zM90 14l10 13h12l-10-13z" fill={c('schrift')} />
      </g>
      <Wort x={80} y={62} gross={12} farbe="weiss">HOLLYWOOD</Wort>
      <path d="M42 70h34M42 80h24M90 70h28M90 80h20" stroke={c('grau')} strokeWidth={1.8} />
    </g>
  ),
  mikrofon: () => (
    <g>
      <Grund f="nacht" />
      <path d="M50 0h60l24 100H26z" fill={c('gold')} opacity={0.25} />
      <path d="M77 66h6v24h-6zM60 90h40v5H60z" fill={c('grau')} />
      <path d="M60 28q0-18 20-18t20 18v22q0 18-20 18T60 50z" fill={c('grau')} stroke={c('weiss')} strokeWidth={2} />
      <path d="M68 16v46M76 12v54M84 12v54M92 16v46" stroke={c('schrift')} strokeWidth={2} />
      <path d="M58 36h44v7H58z" fill={c('weiss')} />
      <path d="M26 58V38l14-4v20M126 46V26l14-4v20" stroke={c('weiss')} strokeWidth={2.4} fill="none" />
      <g fill={c('weiss')}>
        <circle cx={23} cy={58} r={4} /><circle cx={37} cy={54} r={4} /><circle cx={123} cy={46} r={4} /><circle cx={137} cy={42} r={4} />
      </g>
    </g>
  ),
  trompete: () => (
    <g>
      <Grund f="region-suedwest" />
      <path d="M18 46h86q18 0 32-18v44q-14-18-32-18H18z" fill={c('gold')} />
      <ellipse cx={136} cy={50} rx={6} ry={22} fill={c('bronze')} />
      <path d="M12 43h7v14h-7z" fill={c('grau')} />
      <path d="M44 54v10q0 10 10 10h34q10 0 10-10V54" stroke={c('gold')} strokeWidth={6} fill="none" />
      {[60, 71, 82].map((x) => (
        <path key={x} d={`M${x - 4} 38h8v30h-8zM${x - 2} 30h4v8h-4zM${x - 5} 27h10v3h-10z`} fill={c('bronze')} />
      ))}
      <path d="M30 28V10l12-3v17" stroke={c('schrift')} strokeWidth={2.4} fill="none" />
      <circle cx={27} cy={28} r={4} fill={c('schrift')} />
      <circle cx={39} cy={24} r={4} fill={c('schrift')} />
    </g>
  ),
  pumpe: () => (
    <g>
      <Himmel />
      <path d="M68 86V36h16v50zM62 86h28v6H62zM66 28h20v8H66z" fill={c('tanne')} />
      <path d="M76 28V16q-24-2-36 14" stroke={c('schrift')} strokeWidth={4} fill="none" strokeLinecap="round" />
      <path d="M84 44h18q8 0 8 10h-8q0-3-4-3H84z" fill={c('tanne')} />
      <path d="M103 55h7v14h-7z" fill={c('wasser')} />
      <path d="M92 74q12-10 26-2l12 6v8l-18 1q-16-2-20-13z" fill={c('nachbar')} />
      <path d="M96 72q10 5 22 2" stroke={c('wasser')} strokeWidth={4} fill="none" strokeLinecap="round" />
      <path d="M128 74h32v14h-32z" fill={c('rot')} />
      <Wort x={34} y={62} gross={9}>w-a-t-e-r</Wort>
    </g>
  ),
  computer: () => (
    <g>
      <Grund f="stein" />
      <path d="M0 80h160v20H0z" fill={c('bronze')} />
      <path d="M46 12h68v48H46z" fill={c('nachbar')} />
      <path d="M52 18h56v36H52z" fill={c('schrift')} />
      <Wort x={74} y={34} gross={10} farbe="kupfer">{'> HELLO'}</Wort>
      <path d="M58 42h8v5h-8z" fill={c('kupfer')} />
      <path d="M40 60h80v14H40z" fill={c('nachbar')} stroke={c('grau')} />
      <path d="M92 65h22v3H92z" fill={c('schrift')} />
      <path d="M34 78h92l8 10H26z" fill={c('weiss')} stroke={c('grau')} />
      <path d="M40 81h80M37 84h86" stroke={c('grau')} strokeWidth={1.8} strokeDasharray="5 2" />
    </g>
  ),
  smartphone: () => (
    <g>
      <Grund f="fenster" />
      <circle cx={80} cy={50} r={46} fill={c('himmel')} opacity={0.35} />
      <rect x={58} y={6} width={44} height={88} rx={7} fill={c('schrift')} />
      <rect x={62} y={14} width={36} height={68} fill={c('himmel')} />
      <circle cx={80} cy={88} r={3.4} fill={c('grau')} />
      {(['rot', 'gold', 'tanne', 'blau', 'fels', 'weiss', 'kupfer', 'braun', 'wasser', 'gold', 'rot', 'tanne'] as const).map((f, i) => (
        <rect key={i} x={65 + (i % 3) * 11} y={19 + Math.floor(i / 3) * 15} width={8} height={8} rx={2} fill={c(f)} />
      ))}
      <path d="M40 34q-14 16 0 32M28 26q-22 24 0 48M120 34q14 16 0 32M132 26q22 24 0 48" stroke={c('weiss')} strokeWidth={2.4} fill="none" />
    </g>
  ),
  // ---------- Sport ----------
  footballfeld: () => (
    <g>
      <Grund f="wiese" />
      <path d="M0 0h18v100H0zM142 0h18v100h-18z" fill={c('blau')} />
      <path d="M18 0v100M142 0v100M34 0v100M49 0v100M64 0v100M80 0v100M96 0v100M111 0v100M126 0v100" stroke={c('weiss')} strokeWidth={1.2} />
      {['20', '40', '40', '20'].map((t, i) => (
        <Wort key={i} x={[41.5, 64, 96, 118.5][i]} y={92} gross={8} farbe="weiss">{t}</Wort>
      ))}
      {[24, 34, 44, 54, 64].map((y) => (
        <g key={y}>
          <circle cx={74} cy={y} r={3.6} fill={c('rot')} />
          <circle cx={86} cy={y} r={3.6} fill={c('gold')} />
        </g>
      ))}
      <circle cx={60} cy={44} r={3.6} fill={c('rot')} />
      <path d="M60 40Q92 2 128 28" stroke={c('weiss')} strokeWidth={1.8} strokeDasharray="4 3" fill="none" />
      <ellipse cx={132} cy={31} rx={6} ry={3.6} fill={c('braun')} transform="rotate(35 132 31)" />
      <Wort x={9} y={52} gross={7} dreh={-90} farbe="weiss">END ZONE</Wort>
      <Wort x={152} y={52} gross={7} dreh={90} farbe="weiss">END ZONE</Wort>
    </g>
  ),
  basketball: () => (
    <g>
      <Grund f="region-suedost" />
      <path d="M54 8h64v42H54z" fill={c('weiss')} stroke={c('schrift')} strokeWidth={2} />
      <path d="M74 24h24v18H74z" fill="none" stroke={c('rot')} strokeWidth={2} />
      <path d="M70 48h32" stroke={c('rot')} strokeWidth={3.4} />
      <path d="M72 50l5 22h18l5-22M78 50l4 22M86 50v22M94 50l-4 22M74 58h24M76 66h20" stroke={c('grau')} strokeWidth={1.4} fill="none" />
      <circle cx={40} cy={60} r={20} fill={c('fels')} />
      <path d="M20 60h40M40 40v40M26 46q12 14 0 28M54 46q-12 14 0 28" stroke={c('schrift')} strokeWidth={1.8} fill="none" />
    </g>
  ),
  pfirsichkorb: () => (
    <g>
      <Grund f="stein" />
      <path d="M0 0h160v14H0z" fill={c('braun')} />
      <path d="M50 34h60l-8 34H58z" fill={c('bronze')} />
      <path d="M52 42h56M54 50h52M56 58h48M64 34l4 34M80 34v34M96 34l-4 34" stroke={c('braun')} strokeWidth={1.8} />
      <path d="M46 30h68v6H46z" fill={c('braun')} />
      <path d="M112 90l6-76M130 90l6-76M113 76h18M114 62h18M116 48h18M117 34h18" stroke={c('fels-dunkel')} strokeWidth={2.4} />
      <circle cx={74} cy={24} r={10} fill={c('fels')} />
      <path d="M64 24h20M74 14v20" stroke={c('schrift')} strokeWidth={1.4} />
      <rect y={90} width={W} height={10} fill={c('bronze')} />
    </g>
  ),
  baseball: () => (
    <g>
      <Grund f="wiese" />
      <path d="M80 94L18 34Q80-20 142 34z" fill={c('fels')} />
      <path d="M80 80L52 52l28-28 28 28z" fill={c('land')} />
      <path d="M80 92L18 32M80 92l62-60" stroke={c('weiss')} strokeWidth={1.4} />
      {[[80, 86], [48, 54], [80, 22], [112, 54]].map(([x, y]) => (
        <path key={`${x}-${y}`} d={`M${x} ${y - 5}l5 5-5 5-5-5z`} fill={c('weiss')} />
      ))}
      <circle cx={80} cy={53} r={5} fill={c('fels')} />
      <Wort x={80} y={72} gross={6}>Home</Wort>
      <Wort x={126} y={58} gross={6}>1.</Wort>
      <Wort x={80} y={14} gross={6}>2.</Wort>
      <Wort x={34} y={58} gross={6}>3.</Wort>
      <circle cx={142} cy={80} r={11} fill={c('weiss')} />
      <path d="M135 72q5 8 0 16M149 72q-5 8 0 16" stroke={c('rot')} strokeWidth={1.4} fill="none" strokeDasharray="2 1" />
    </g>
  ),
  eishockey: () => (
    <g>
      <Grund f="weiss" />
      <path d="M0 0h160v22H0z" fill={c('fenster')} />
      <path d="M0 22h160v5H0z" fill={c('rot')} />
      <path d="M0 64h160" stroke={c('himmel')} strokeWidth={5} />
      <path d="M98 74V38h46v36" stroke={c('rot')} strokeWidth={4} fill="none" />
      <path d="M100 48h42M100 58h42M100 68h42M110 40v34M121 40v34M132 40v34" stroke={c('grau')} strokeWidth={1.2} />
      <path d="M34 26l26 54h26v6H56L28 29z" fill={c('bronze')} />
      <path d="M66 80h20v6H66z" fill={c('schrift')} />
      <ellipse cx={98} cy={84} rx={9} ry={4} fill={c('schrift')} />
      <path d="M89 84v4q9 6 18 0v-4z" fill={c('schrift')} />
    </g>
  ),
  pokal: () => (
    <g>
      <Grund f="blau" />
      <circle cx={80} cy={46} r={42} fill={c('gold')} opacity={0.2} />
      <path d="M58 12h44q0 26-22 28Q58 38 58 12z" fill={c('grau')} />
      <path d="M58 16H46q0 16 16 18M102 16h12q0 16-16 18" stroke={c('grau')} strokeWidth={4} fill="none" />
      <path d="M75 38h10v10H75zM66 48h28v10H66zM62 60h36v10H62zM58 72h44v16H58z" fill={c('weiss')} />
      <path d="M69 52h22M69 55h22M65 64h30M65 67h30M61 77h38M61 81h38M61 85h38" stroke={c('grau')} strokeWidth={1} />
      {[24, 136].map((x) => (
        <polygon key={x} points={stern(x, 30, 8)} fill={c('gold')} />
      ))}
    </g>
  ),
  turnen: () => (
    <g>
      <Grund f="region-nordost" />
      <path d="M20 72h120v6H20z" fill={c('bronze')} />
      <path d="M34 78v16M126 78v16M26 94h16M118 94h16" stroke={c('grau')} strokeWidth={4} />
      <path d="M80 70V46" stroke={c('braun')} strokeWidth={5} strokeLinecap="round" />
      <path d="M80 44l34-18" stroke={c('braun')} strokeWidth={5} strokeLinecap="round" />
      <path d="M80 44l-18-14" stroke={c('rot')} strokeWidth={10} strokeLinecap="round" />
      <path d="M62 30L44 18M62 30L40 36" stroke={c('braun')} strokeWidth={4} strokeLinecap="round" />
      <circle cx={54} cy={26} r={6} fill={c('braun')} />
      <circle cx={51} cy={20} r={3.4} fill={c('schrift')} />
      <polygon points={stern(134, 22, 9)} fill={c('gold')} />
    </g>
  ),
  laufbahn: () => (
    <g>
      <Grund f="himmel" />
      <path d="M0 42h160v58H0z" fill={c('fels-dunkel')} />
      <path d="M0 58h160M0 74h160M0 90h160" stroke={c('weiss')} strokeWidth={1.8} />
      <path d="M74 44L66 64" stroke={c('weiss')} strokeWidth={10} strokeLinecap="round" />
      <circle cx={79} cy={33} r={7} fill={c('braun')} />
      <path d="M66 66l16 6-4 14M66 66l-16 6-12-6" stroke={c('braun')} strokeWidth={5} fill="none" strokeLinecap="round" />
      <path d="M74 46l14 8 8-8M72 46l-14 4-4 10" stroke={c('braun')} strokeWidth={4} fill="none" strokeLinecap="round" />
      <path d="M112 30v66" stroke={c('weiss')} strokeWidth={3} strokeDasharray="6 4" />
      {[128, 140, 152].map((x, i) => (
        <circle key={x} cx={x - 2} cy={16 + (i % 2) * 8} r={6} fill={c('gold')} stroke={c('bronze')} strokeWidth={1.4} />
      ))}
      <circle cx={126} cy={34} r={6} fill={c('gold')} stroke={c('bronze')} strokeWidth={1.4} />
    </g>
  ),
  // ---------- Feste und Alltag ----------
  kuerbis: () => (
    <g>
      <Grund f="nacht" />
      <circle cx={128} cy={22} r={13} fill={c('region-mitte')} />
      <path d="M24 24q8-8 12 0 4-8 12 0-6-1-8 5-4-4-8 0-2-6-8-5z" fill={c('schrift')} stroke={c('fenster')} strokeWidth={0.8} />
      <path d="M0 86h160v14H0z" fill={c('fels-dunkel')} />
      <ellipse cx={80} cy={62} rx={44} ry={30} fill={c('fels')} />
      <ellipse cx={80} cy={62} rx={24} ry={30} fill="none" stroke={c('fels-dunkel')} strokeWidth={1.8} />
      <path d="M78 34q-2-12 8-14l3 5q-6 2-5 9z" fill={c('tanne')} />
      <path d="M56 58l9-13 9 13zM86 58l9-13 9 13zM76 66l4-7 4 7z" fill={c('gold')} />
      <path d="M50 68q30 12 60 0-6 18-30 18T50 68z" fill={c('gold')} />
      <path d="M64 71h7v6h-7zM88 71h7v6h-7zM76 80h8v6h-8z" fill={c('fels')} />
    </g>
  ),
  weihnachten: () => (
    <g>
      <Grund f="fels-dunkel" />
      <path d="M0 88h160v12H0z" fill={c('braun')} />
      <path d="M88 34h64v54H88z" fill={c('stein')} />
      <path d="M100 52h40v36h-40z" fill={c('schrift')} />
      <path d="M120 58c9 12 9 24 0 28-9-4-9-16 0-28z" fill={c('gold')} />
      <path d="M82 28h76v7H82z" fill={c('braun')} />
      {[96, 116, 136].map((x, i) => (
        <g key={x}>
          <path d={`M${x} 36h9v13l5 3q2 6-4 6-10-1-10-8z`} fill={c(i === 1 ? 'tanne' : 'rot')} />
          <path d={`M${x - 1} 35h11v5h-11z`} fill={c('weiss')} />
        </g>
      ))}
      <path d="M44 10l16 24H50l16 22H54l18 26H16l18-26H22l16-22H28z" fill={c('tanne')} />
      <path d="M40 82h8v8h-8z" fill={c('bronze')} />
      <polygon points={stern(44, 9, 6)} fill={c('gold')} />
      {[[40, 28], [50, 40], [34, 50], [52, 62], [32, 72], [58, 76]].map(([x, y], i) => (
        <circle key={x} cx={x} cy={y} r={3} fill={c(i % 2 ? 'gold' : 'rot')} />
      ))}
      <path d="M64 78h16v12H64z" fill={c('blau')} />
      <path d="M71 78h3v12h-3z" fill={c('weiss')} />
    </g>
  ),
  schulbus: () => (
    <g>
      <Himmel boden="grau" />
      <path d="M14 78V32q0-8 8-8h88q8 0 8 8v18h20q10 2 10 14v14z" fill={c('gold')} />
      <path d="M14 58h104M14 66h134" stroke={c('schrift')} strokeWidth={2} />
      {[20, 41, 62, 83].map((x) => (
        <rect key={x} x={x} y={36} width={17} height={14} fill={c('himmel')} stroke={c('schrift')} strokeWidth={1.4} />
      ))}
      <path d="M103 34h12v16h-12z" fill={c('himmel')} stroke={c('schrift')} strokeWidth={1.4} />
      <Wort x={62} y={33} gross={6.5}>SCHOOL BUS</Wort>
      <path d="M2 54l4-4h6l4 4v6l-4 4H6l-4-4z" fill={c('rot')} />
      <Wort x={9} y={59} gross={4.5} farbe="weiss">STOP</Wort>
      <circle cx={24} cy={27} r={2.4} fill={c('rot')} />
      <circle cx={108} cy={27} r={2.4} fill={c('rot')} />
      {[38, 124].map((x) => (
        <g key={x}>
          <circle cx={x} cy={80} r={10} fill={c('schrift')} />
          <circle cx={x} cy={80} r={4} fill={c('grau')} />
        </g>
      ))}
    </g>
  ),
  spinde: () => (
    <g>
      <Grund f="nachbar" />
      {[8, 38, 68, 98, 128].map((x, i) => (
        <g key={x}>
          <rect x={x} y={8} width={26} height={76} fill={c(i === 2 ? 'schrift' : 'blau')} stroke={c('fenster')} strokeWidth={1.4} />
          {i !== 2 && <path d={`M${x + 6} 16h14M${x + 6} 20h14M${x + 6} 24h14`} stroke={c('himmel')} strokeWidth={1.6} />}
          {i !== 2 && <circle cx={x + 21} cy={46} r={2} fill={c('grau')} />}
        </g>
      ))}
      <path d="M72 28h18M72 56h18" stroke={c('grau')} strokeWidth={1.8} />
      <path d="M73 40h4v15h-4z" fill={c('rot')} />
      <path d="M78 38h4v17h-4z" fill={c('gold')} />
      <path d="M83 42h4v13h-4z" fill={c('tanne')} />
      <path d="M74 66q0-6 6-6t6 6v16H74z" fill={c('rot')} />
      <rect y={86} width={W} height={14} fill={c('stein')} />
    </g>
  ),
  abschluss: () => (
    <g>
      <Himmel />
      <path d="M80 14l56 22-56 22-56-22z" fill={c('schrift')} />
      <path d="M52 48v18q28 16 56 0V48L80 59z" fill={c('nacht')} />
      <path d="M80 36l38 8v22" stroke={c('gold')} strokeWidth={2.4} fill="none" />
      <path d="M114 66h8l2 14h-12z" fill={c('gold')} />
      <path d="M36 80h52v10H36z" fill={c('weiss')} stroke={c('grau')} />
      <path d="M58 78h8v14h-8z" fill={c('rot')} />
    </g>
  ),
  murmeltier: () => (
    <g>
      <rect width={W} height={H} fill={c('himmel')} />
      <circle cx={132} cy={22} r={12} fill={c('gold')} />
      <path d="M0 74q40-10 80 0t80-2v28H0z" fill={c('weiss')} />
      <ellipse cx={74} cy={84} rx={34} ry={8} fill={c('braun')} />
      <path d="M46 96l-38 2q16-14 36-10z" fill={c('fenster')} opacity={0.6} />
      <path d="M54 84q-2-46 20-46t20 46z" fill={c('bronze')} />
      <ellipse cx={74} cy={70} rx={11} ry={14} fill={c('nachbar')} />
      <circle cx={74} cy={38} r={16} fill={c('bronze')} />
      <circle cx={61} cy={27} r={5} fill={c('braun')} />
      <circle cx={87} cy={27} r={5} fill={c('braun')} />
      <circle cx={68} cy={35} r={2} fill={c('schrift')} />
      <circle cx={80} cy={35} r={2} fill={c('schrift')} />
      <ellipse cx={74} cy={41} rx={3.4} ry={2.4} fill={c('schrift')} />
      <path d="M71 46h6v5h-6z" fill={c('weiss')} stroke={c('grau')} strokeWidth={0.8} />
    </g>
  ),
  parade: () => (
    <g>
      <Himmel boden="grau" />
      <path d="M0 84V30h20v54zM140 84V22h20v62z" fill={c('fenster')} />
      {[4, 12, 144, 152].map((x) => [38, 50, 62].map((y) => <rect key={`${x}-${y}`} x={x} y={y} width={4} height={6} fill={c('gold')} />))}
      <ellipse cx={80} cy={32} rx={34} ry={17} fill={c('rot')} />
      <circle cx={116} cy={22} r={11} fill={c('rot')} />
      <path d="M110 12l2-8 5 7zM119 11l5-7 1 9z" fill={c('rot')} />
      <circle cx={119} cy={20} r={2} fill={c('schrift')} />
      <circle cx={127} cy={24} r={2} fill={c('schrift')} />
      <path d="M48 28L30 14l4 20z" fill={c('rot')} />
      <path d="M58 48l-5 6M100 48l5 6" stroke={c('rot')} strokeWidth={8} strokeLinecap="round" />
      <path d="M56 46L40 82M72 50l-6 32M90 50l6 32M106 46l14 36" stroke={c('weiss')} strokeWidth={1} />
      {[40, 66, 96, 120].map((x, i) => (
        <g key={x}>
          <circle cx={x} cy={82} r={4} fill={c(i % 2 ? 'braun' : 'nachbar')} />
          <path d={`M${x - 6} 98q0-12 6-12t6 12z`} fill={c(i % 2 ? 'gold' : 'blau')} />
        </g>
      ))}
    </g>
  ),
  sprechen: () => (
    <g>
      <Grund f="nachbar" />
      <path d="M8 12h66v40H34L22 64V52H8z" fill={c('blau')} />
      <path d="M152 36H86v40h40l12 12V76h14z" fill={c('rot')} />
      <Wort x={41} y={29} gross={10} farbe="weiss">cookie</Wort>
      <Wort x={41} y={43} gross={7} farbe="gold">USA</Wort>
      <Wort x={119} y={53} gross={10} farbe="weiss">biscuit</Wort>
      <Wort x={119} y={67} gross={7} farbe="gold">England</Wort>
    </g>
  ),
  highway: () => (
    <g>
      <rect width={W} height={H} fill={c('himmel')} />
      <path d="M0 52l30-20 26 16 34-26 30 24 40-14v26H0z" fill={c('fels')} />
      <path d="M0 56h160v44H0z" fill={c('region-mitte')} />
      <path d="M72 56h16l44 44H28z" fill={c('schrift')} />
      <path d="M80 58v5M80 68v7M80 82v12" stroke={c('gold')} strokeWidth={2.4} />
      <path d="M12 26h34v24H12z" fill={c('tanne')} stroke={c('weiss')} strokeWidth={1.4} />
      <path d="M26 50h5v26h-5z" fill={c('grau')} />
      <Wort x={29} y={36} gross={6.5} farbe="weiss">HIGHWAY</Wort>
      <Wort x={29} y={45} gross={7} farbe="weiss">WEST</Wort>
      <path d="M90 76l3-8h14l4 8h4v9H88v-9z" fill={c('rot')} />
      <path d="M95 70h10l2 6H93z" fill={c('himmel')} />
    </g>
  ),
  // ---------- Bonus: Pennsylvania ----------
  pennsylvania: () => (
    <g>
      <Grund f="himmel" />
      <path d="M14 22l12-8v6h108l6 10-4 10 10 12-8 12 6 8-10 10H14z" fill={c('region-nordost')} stroke={c('fenster')} strokeWidth={1.6} />
      <path d="M36 20q2 20-4 40M50 82q-10-14-18-22M96 20q-10 20 4 34t2 28" stroke={c('wasser')} strokeWidth={2} fill="none" />
      <polygon points={stern(98, 58, 7)} fill={c('gold')} stroke={c('schrift')} strokeWidth={0.8} />
      <circle cx={32} cy={60} r={4} fill={c('schrift')} />
      <circle cx={134} cy={72} r={4} fill={c('schrift')} />
      <Wort x={40} y={52} gross={7.5}>Pittsburgh</Wort>
      <Wort x={86} y={47} gross={7.5}>Harrisburg</Wort>
      <Wort x={106} y={78} gross={7.5}>Philadelphia</Wort>
    </g>
  ),
  stahlstadt: () => (
    <g>
      <Himmel boden="wasser" />
      <path d="M22 84V44h12v40zM42 84V32h14v52zM62 84V50h12v34zM80 84V38h10v46zM96 84V26h14v58zM116 84V48h16v36z" fill={c('fenster')} />
      {[46, 100].map((x) => [38, 48, 58].map((y) => <rect key={`${x}-${y}`} x={x} y={y} width={5} height={5} fill={c('gold')} />))}
      <path d="M0 74h160v6H0z" fill={c('gold')} />
      <path d="M6 74Q43 36 80 74 117 36 154 74" stroke={c('gold')} strokeWidth={5} fill="none" />
      <path d="M22 74V62M34 74V56M46 74V55M58 74V60M102 74V60M114 74V55M126 74V56M138 74V62" stroke={c('gold')} strokeWidth={1.8} />
      <path d="M4 80h6v16H4zM77 80h6v16h-6zM150 80h6v16h-6z" fill={c('stein')} />
    </g>
  ),
  fluesse: () => (
    <g>
      <Grund f="wiese" />
      <path d="M160 14Q110 30 74 50" stroke={c('wasser')} strokeWidth={13} fill="none" />
      <path d="M160 92Q112 78 74 50" stroke={c('wasser')} strokeWidth={13} fill="none" />
      <path d="M78 50Q40 48 0 60" stroke={c('wasser')} strokeWidth={18} fill="none" />
      <path d="M96 50l34-13v30z" fill={c('stein')} />
      <path d="M108 54v-9h5v9zM116 56V41h6v15z" fill={c('fenster')} />
      <path d="M118 22l8 16M116 86l8-14M46 40l2 24" stroke={c('gold')} strokeWidth={3} />
      <Wort x={96} y={19} gross={7}>Allegheny</Wort>
      <Wort x={92} y={89} gross={7}>Monongahela</Wort>
      <Wort x={24} y={44} gross={9}>Ohio</Wort>
    </g>
  ),
  kutsche: () => (
    <g>
      <Himmel boden="region-mitte" />
      <path d="M112 84V52l16-14 16 14v32z" fill={c('rot')} />
      <path d="M122 84V66h12v18z" fill={c('weiss')} />
      <path d="M66 40h34v28H66z" fill={c('schrift')} />
      <path d="M71 45h11v11H71z" fill={c('himmel')} />
      <path d="M66 66H36" stroke={c('braun')} strokeWidth={2.4} />
      <path d="M20 52q12-6 24 0v14h-4v18h-4V68H26v16h-4V66q-4-6-2-14z" fill={c('bronze')} />
      <path d="M22 56l-8-16 8-2 8 12z" fill={c('bronze')} />
      <path d="M14 40l-6 6 3 4 8-4z" fill={c('bronze')} />
      <path d="M22 38l8 14" stroke={c('schrift')} strokeWidth={2.4} />
      {[72, 96].map((x) => (
        <g key={x}>
          <circle cx={x} cy={76} r={10} fill="none" stroke={c('braun')} strokeWidth={2.4} />
          <path d={`M${x - 10} 76h20M${x} 66v20M${x - 7} 69l14 14M${x + 7} 69l-14 14`} stroke={c('braun')} strokeWidth={1.2} />
        </g>
      ))}
    </g>
  ),
} satisfies Record<string, () => ReactNode>;
