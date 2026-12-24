// YouTube-Ticket als schmale Karte: Fortschritt oder „verdient“. Steht auf der Startseite,
// am Ende einer Runde und bei „Tagesziel geschafft“. Ohne eingeschaltetes Ticket erscheint nichts.
import type { TicketStand } from '../lib/useTicket';
import { Icon } from './Icon';
import { Knopf } from './Knopf';

export function TicketKarte({ stand, onTicket }: { stand: TicketStand | null; onTicket: () => void }) {
  if (!stand || (!stand.aktiv && stand.tickets.length === 0)) return null;
  const offen = stand.tickets.filter((t) => !t.eingeloest);
  const zielMs = stand.minuten * 60_000;
  const rest = Math.max(1, Math.ceil((zielMs - stand.restMs) / 60_000));
  const prozent = stand.zielGeschafft ? Math.min(100, (stand.restMs / zielMs) * 100) : 0;

  let titel: string;
  let text: string;
  if (offen.length > 0) {
    titel = offen.length === 1 ? 'YouTube-Ticket verdient!' : `${offen.length} YouTube-Tickets verdient!`;
    text = `${offen.reduce((s, t) => s + t.minuten, 0)} Min YouTube – gilt nur heute`;
  } else if (!stand.nochEins) {
    titel = stand.tickets.length === 1 ? 'YouTube-Ticket eingelöst' : 'YouTube-Tickets eingelöst';
    text = 'Mehr gibt es heute nicht';
  } else if (!stand.zielGeschafft) {
    titel = 'YouTube-Ticket';
    text = `Erst das Tagesziel, dann ${stand.minuten} Min extra lernen`;
  } else {
    titel = `YouTube-Ticket: noch ${rest} Min`;
    text = 'Es zählen Runden, in denen mindestens 60 % richtig sind';
  }

  return (
    <section className={'card tk-karte' + (offen.length > 0 ? ' hot' : '')} aria-label="YouTube-Ticket">
      <span className="tk-symbol" aria-hidden="true">
        <Icon name="ticket" groesse={24} />
      </span>
      <div className="grow tk-text">
        <b>{titel}</b>
        <span className="small muted">{text}</span>
        {stand.nochEins && offen.length === 0 && (
          <div className="bar" role="progressbar" aria-label="Fortschritt zum Ticket" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(prozent)}>
            <i style={{ width: `${prozent}%` }} />
          </div>
        )}
      </div>
      {stand.tickets.length > 0 && (
        <Knopf k="sm" onClick={onTicket}>
          Ansehen
        </Knopf>
      )}
    </section>
  );
}
