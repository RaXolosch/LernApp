// Ticket zum Vorzeigen: große Karte mit Minuten, Spitzname, Datum und Uhrzeit. Eingelöst wird im Eltern-Bereich.
import { Icon } from '../components/Icon';
import { Knopf } from '../components/Knopf';
import { TicketKarte } from '../components/TicketKarte';
import type { Profil } from '../lib/db';
import { datumLang } from '../lib/kalender';
import { useTicket } from '../lib/useTicket';

const uhrzeit = (t: number) => new Date(t).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });

export function TicketSeite({ profil, onZurueck }: { profil: Profil; onZurueck: () => void }) {
  const stand = useTicket(profil);
  if (!stand) return null;
  return (
    <main className="seite c-seite schmal">
      <header className="card hdr c-seiten-kopf">
        <Knopf k="sm nc" onClick={onZurueck}>
          <Icon name="zurueck" groesse={18} />
          Zurück
        </Knopf>
        <div className="t">
          <h1 className="ell">{stand.tickets.length > 1 ? 'Deine Tickets' : 'Dein Ticket'}</h1>
        </div>
      </header>

      {stand.tickets.length === 0 && <TicketKarte stand={stand} onTicket={() => {}} />}

      {stand.tickets.map((t) => (
        <article key={t.nr} className={'tk-ticket' + (t.eingeloest ? ' eingeloest' : '')} aria-label={`Ticket: ${t.minuten} Minuten YouTube`}>
          <div className="tk-haupt">
            <span className="cap o">YouTube-Ticket</span>
            <span className="tk-minuten">
              {t.minuten}
              <small>Min</small>
            </span>
            <span className="tk-name">
              <span aria-hidden="true">{profil.avatar}</span> {profil.name}
            </span>
          </div>
          <div className="tk-abriss">
            <div>
              <span className="cap">Gilt nur am</span>
              <b>{datumLang(t.datum)}</b>
            </div>
            <div>
              <span className="cap">Verdient um</span>
              <b>{uhrzeit(t.verdient)} Uhr</b>
            </div>
            {t.eingeloest && (
              <div>
                <span className="cap">Eingelöst um</span>
                <b>{uhrzeit(t.eingeloest)} Uhr</b>
              </div>
            )}
          </div>
          {t.eingeloest && <span className="tk-stempel">Eingelöst</span>}
        </article>
      ))}

      {stand.tickets.some((t) => !t.eingeloest) && <p className="muted tk-hinweis">Zeig das Ticket deinen Eltern. Sie lösen es im Eltern-Bereich ein. Morgen gilt es nicht mehr.</p>}
    </main>
  );
}
