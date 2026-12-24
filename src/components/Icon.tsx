// Linien-Icons im Stil von Lucide (Strich 1,8, 24er-Raster), wie in docs/design/vorlagen.
// Neues Icon: Pfade hier ergänzen. Farbe kommt über currentColor.
import type { ReactNode } from 'react';

const PFADE: Record<string, ReactNode> = {
  kalender: (
    <>
      <rect x="3" y="5" width="18" height="16" rx="1" />
      <path d="M3 10h18M8 3v4M16 3v4" />
    </>
  ),
  statistik: <path d="M5 20V11M11 20V5M17 20v-6M3 20h18" />,
  spickzettel: (
    <>
      <path d="M6 3h9l4 4v14H6z" />
      <path d="M14 3v5h5M9 13h7M9 17h5" />
    </>
  ),
  kamera: (
    <>
      <path d="M4 8h3l2-3h6l2 3h3v11H4z" />
      <circle cx="12" cy="13" r="3.5" />
    </>
  ),
  sonne: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </>
  ),
  mond: <path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" />,
  automatisch: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 3v18a9 9 0 0 0 0-18z" fill="currentColor" />
    </>
  ),
  schloss: (
    <>
      <rect x="5" y="11" width="14" height="10" rx="1" />
      <path d="M8 11V7a4 4 0 0 1 8 0v4" />
    </>
  ),
  noten: (
    <>
      <path d="M2 9l10-5 10 5-10 5z" />
      <path d="M6 11v5c3 2.5 9 2.5 12 0v-5M22 9v6" />
    </>
  ),
  abzeichen: (
    <>
      <circle cx="12" cy="9" r="6" />
      <path d="M8.5 13.9L7 22l5-3 5 3-1.5-8.1" />
    </>
  ),
  profile: (
    <>
      <circle cx="9" cy="8" r="4" />
      <path d="M2 21v-1a6 6 0 0 1 6-6h2a6 6 0 0 1 6 6v1M16 4.2a4 4 0 0 1 0 7.6M22 21v-1a6 6 0 0 0-4-5.6" />
    </>
  ),
  speichern: (
    <>
      <path d="M5 3h11l3 3v15H5z" />
      <path d="M8 3v5h7V3M8 21v-7h8v7" />
    </>
  ),
  play: <path d="M7 4l13 8-13 8z" />,
  pfeil: <path d="M5 12h14M13 6l6 6-6 6" />,
  zurueck: <path d="M15 5l-7 7 7 7" />,
  weiter: <path d="M9 5l7 7-7 7" />,
  plus: <path d="M12 5v14M5 12h14" />,
  stift: <path d="M4 20h4L19 9l-4-4L4 16z" />,
  lautsprecher: (
    <>
      <path d="M4 9h4l5-4v14l-5-4H4z" />
      <path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" />
    </>
  ),
  stopp: <rect x="6" y="6" width="12" height="12" rx="1" />,
  loeschen: (
    <>
      <path d="M21 5H9l-6 7 6 7h12z" />
      <path d="M17 9l-6 6M11 9l6 6" />
    </>
  ),
  warnung: (
    <>
      <path d="M12 3L2 20h20z" />
      <path d="M12 10v4M12 17v.5" />
    </>
  ),
  ziel: (
    <>
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="5" />
      <circle cx="12" cy="12" r="1" />
    </>
  ),
  tipp: <path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.6.5 1 1.2 1 2V16h5.2v-.2c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z" />,
  ticket: (
    <>
      <path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2z" />
      <path d="M13 5v2M13 11v2M13 17v2" />
    </>
  ),
  uhr: (
    <>
      <circle cx="12" cy="13" r="8" />
      <path d="M12 9v4l2 2M10 2h4" />
    </>
  ),
  kreuz: <path d="M6 6l12 12M18 6L6 18" />,
  haken: <path d="M4 12l5 5L20 6" />,
  nochmal: (
    <>
      <path d="M4 12a8 8 0 1 0 2.3-5.7" />
      <path d="M4 4v4h4" />
    </>
  ),
  auge: (
    <>
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  auf: <path d="M6 15l6-6 6 6" />,
  ab: <path d="M6 9l6 6 6-6" />,
  stundenplan: (
    <>
      <rect x="3" y="4" width="18" height="17" rx="1" />
      <path d="M3 9h18M9 9v12M15 9v12" />
    </>
  ),
  flamme: <path d="M12 3c.5 3 4.5 5 4.5 10a4.5 4.5 0 0 1-9 0c0-2.2 1.2-3.6 2.2-4.4.2 1.8.9 2.9 2 3.1C12.3 9.400 11 7 12 3z" />,
  stern: <polygon points="12 2.5 15 8.6 21.7 9.6 16.8 14.3 18 21 12 17.8 6 21 7.2 14.3 2.3 9.6 9 8.6 12 2.5" />,
  raster: (
    <>
      <rect x="4" y="4" width="7" height="7" />
      <rect x="13" y="4" width="7" height="7" />
      <rect x="4" y="13" width="7" height="7" />
      <rect x="13" y="13" width="7" height="7" />
    </>
  ),
  wechseln: <path d="M7 7h11l-3-3M17 17H6l3 3" />,
};

export type IconName = keyof typeof PFADE;

export function Icon({ name, groesse = 20, className }: { name: IconName; groesse?: number; className?: string }) {
  return (
    <svg
      className={'icon' + (className ? ' ' + className : '')}
      width={groesse}
      height={groesse}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {PFADE[name]}
    </svg>
  );
}
