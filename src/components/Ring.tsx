// Fortschrittsring: wert 0..1 oder null (noch nicht geübt).
type Props = { wert: number | null; groesse?: number };

export function Ring({ wert, groesse = 60 }: Props) {
  const strich = 6;
  const r = (groesse - strich) / 2;
  const umfang = 2 * Math.PI * r;
  return (
    <span className="ring" style={{ width: groesse, height: groesse }}>
      <svg width={groesse} height={groesse} viewBox={`0 0 ${groesse} ${groesse}`} aria-hidden="true">
        <circle className="ring-bg" cx={groesse / 2} cy={groesse / 2} r={r} strokeWidth={strich} fill="none" />
        {wert !== null && (
          <circle
            className="ring-wert"
            cx={groesse / 2}
            cy={groesse / 2}
            r={r}
            strokeWidth={strich}
            fill="none"
            strokeLinecap="round"
            strokeDasharray={umfang}
            strokeDashoffset={umfang * (1 - Math.max(0.02, wert))}
            transform={`rotate(-90 ${groesse / 2} ${groesse / 2})`}
          />
        )}
      </svg>
      <span className="ring-text">{wert === null ? 'neu' : `${Math.round(wert * 100)}%`}</span>
    </span>
  );
}
