// Namens-Emblem der Startseite (Vorlage docs/design/seiten/01-startseite.html): goldenes Sechseck mit Anfangsbuchstabe
// und Namensband. Nur Schmuck – kein Knopf.
import { useId } from 'react';

const GOLD = ['#FFF6C4', '#FFCF4A', '#B07400', '#FFE58A', '#8A5A00'];

export function NamensEmblem({ name }: { name: string }) {
  const id = useId().replace(/:/g, '');
  const n = (k: string) => `${id}-${k}`;
  const zeichen = [...name.trim()];
  const buchstabe = (zeichen[0] ?? '?').toUpperCase();
  const band = (zeichen.length > 10 ? zeichen.slice(0, 9).join('') + '…' : zeichen.join('')).toUpperCase();
  const lang = band.length > 6;
  const stops = GOLD.map((c, i) => <stop key={i} offset={i / 4} stopColor={c} />);
  return (
    <svg className="emb" viewBox="0 0 160 140" aria-hidden="true">
      <defs>
        <linearGradient id={n('g')} x1="0" y1="0" x2="0.3" y2="1">{stops}</linearGradient>
        <linearGradient id={n('gr')} x1="0" y1="1" x2="0.3" y2="0">{stops}</linearGradient>
        <linearGradient id={n('gem')} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FF8A8A" />
          <stop offset=".5" stopColor="#D0202A" />
          <stop offset="1" stopColor="#5A0008" />
        </linearGradient>
        <linearGradient id={n('w')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset=".55" stopColor="#E9EDF3" />
          <stop offset="1" stopColor="#A9B2C2" />
        </linearGradient>
        <radialGradient id={n('core')} cx=".5" cy=".32" r=".75">
          <stop offset="0" stopColor="#f7a083" />
          <stop offset=".45" stopColor="#F0521E" />
          <stop offset="1" stopColor="#6c250e" />
        </radialGradient>
      </defs>
      <circle cx="80" cy="60" r="58" fill="#FFC233" opacity=".08" />
      <g className="emb-ring">
        <circle cx="80" cy="60" r="55" fill="none" stroke="#FFC233" strokeWidth="9" strokeDasharray="28 9" opacity=".22" />
        <circle cx="80" cy="60" r="55" fill="none" stroke="#FFC233" strokeWidth="3" strokeDasharray="28 9" strokeLinecap="round" />
      </g>
      <g className="emb-ring zurueck">
        <circle cx="80" cy="60" r="61" fill="none" stroke="#FFC233" strokeWidth="6.6" strokeDasharray="2 6" opacity=".22" />
        <circle cx="80" cy="60" r="61" fill="none" stroke="#FFC233" strokeWidth="2.2" strokeDasharray="2 6" strokeLinecap="round" />
      </g>
      <path d="M60 84 H75 V130 L67.5 122 L60 130Z" fill="#8A2E10" stroke="rgba(0,0,0,.5)" />
      <path d="M85 84 H100 V130 L92.5 122 L85 130Z" fill="#8A2E10" stroke="rgba(0,0,0,.5)" />
      <polygon points="80,15 122.4,39.5 122.4,88.5 80,113 37.6,88.5 37.6,39.5" fill="#000" opacity=".5" />
      <polygon points="80,11 122.4,35.5 122.4,84.5 80,109 37.6,84.5 37.6,35.5" fill={`url(#${n('g')})`} stroke="rgba(0,0,0,.7)" strokeWidth="1.3" />
      <polygon points="80,13.5 120.3,36.8 120.3,83.2 80,106.5 39.7,83.3 39.7,36.8" fill="none" stroke="rgba(255,255,255,.55)" />
      <polygon points="80,20 114.6,40 114.6,80 80,100 45.4,80 45.4,40" fill={`url(#${n('gr')})`} stroke="rgba(0,0,0,.35)" />
      <polygon points="80,24 111.2,42 111.2,78 80,96 48.8,78 48.8,42" fill={`url(#${n('core')})`} stroke="rgba(0,0,0,.75)" strokeWidth="1.6" />
      <text x="80" y="77" textAnchor="middle" fontFamily="Oxanium,sans-serif" fontWeight="800" fontSize="46" fill="#000" opacity=".5" dy="2">
        {buchstabe}
      </text>
      <text x="80" y="77" textAnchor="middle" fontFamily="Oxanium,sans-serif" fontWeight="800" fontSize="46" fill={`url(#${n('w')})`} stroke="#5A1A08" strokeWidth="1">
        {buchstabe}
      </text>
      <path d="M49 43 L80 25 L111 43 L111 54 Q80 40 49 54Z" fill="#fff" opacity=".2" />
      <polygon points="80,2 90,13 80,24 70,13" fill={`url(#${n('gem')})`} stroke="rgba(0,0,0,.65)" />
      <polygon points="26,97 44,97 44,115 26,115 32,106" fill={`url(#${n('gr')})`} stroke="rgba(0,0,0,.55)" strokeWidth=".8" />
      <polygon points="134,97 116,97 116,115 134,115 128,106" fill={`url(#${n('gr')})`} stroke="rgba(0,0,0,.55)" strokeWidth=".8" />
      <path d="M38 95 Q80 89 122 95 L122 113 Q80 107 38 113Z" fill={`url(#${n('g')})`} stroke="rgba(0,0,0,.6)" />
      <text
        x="80"
        y="107.5"
        textAnchor="middle"
        fontFamily="Oxanium,sans-serif"
        fontWeight="800"
        fontSize="12.5"
        letterSpacing={lang ? 0.5 : 2}
        fill="#5A1A08"
        {...(lang ? { textLength: 74, lengthAdjust: 'spacingAndGlyphs' } : {})}
      >
        {band}
      </text>
      <polygon points="50,23 51.3,28.7 57,30 51.3,31.3 50,37 48.7,31.3 43,30 48.7,28.7" fill="#fff" />
    </svg>
  );
}
