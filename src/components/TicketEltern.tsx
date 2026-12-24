// Eltern-Bereich: YouTube-Ticket einstellen, einlösen und Verlauf ansehen.
import { useEffect, useState } from 'react';
import { aendereProfil, setzeTicketEingeloest, ticketsVon, type Profil } from '../lib/db';
import { WOCHENTAGE, datumLang } from '../lib/kalender';
import { tagIso } from '../lib/lernzeit';
import { TICKET_MINUTEN, TICKET_PRO_TAG, ticketEinstellung, ticketStatus, type Ticket, type TicketEinstellung } from '../lib/ticket';
import { ladeTicketStand } from '../lib/useTicket';
import { Icon } from './Icon';
import { Knopf } from './Knopf';

const TAG = 86_400_000;
const STATUS = { eingeloest: 'eingelöst', offen: 'offen', verfallen: 'verfallen' } as const;
const uhrzeit = (t: number) => new Date(t).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });

export function TicketEltern({ p }: { p: Profil }) {
  const [tickets, setTickets] = useState<Ticket[] | null>(null);
  const [neu, setNeu] = useState(0);

  useEffect(() => {
    let aktiv = true;
    // erst den Stand laden: Das legt gerade verdiente Tickets an
    void ladeTicketStand(p)
      .then(() => ticketsVon(p.id))
      .then((x) => {
        if (aktiv) setTickets(x);
      });
    return () => {
      aktiv = false;
    };
  }, [p, neu]);

  if (!tickets) return null;
  const heute = tagIso(Date.now());
  const an = ticketEinstellung(p).an;
  const vonHeute = tickets.filter((t) => t.datum === heute);
  const ab = tagIso(Date.now() - 13 * TAG);
  const frueher = tickets.filter((t) => t.datum < heute && t.datum >= ab);
  if (!an && vonHeute.length === 0 && frueher.length === 0) return null;
  const setzen = (t: Ticket, x: boolean) => void setzeTicketEingeloest(t, x).then(() => setNeu((n) => n + 1));

  return (
    <section className="c-karte">
      <span className="c-label">YouTube-Ticket</span>
      {vonHeute.length === 0 && <p className="c-ohne-rand">{an ? 'Heute noch kein Ticket verdient.' : 'Ausgeschaltet.'}</p>}
      {vonHeute.map((t) => (
        <div key={t.nr} className="row tk-eltern-zeile">
          <div className="grow">
            <b>Heute: {t.minuten} Min</b>
            <div className="small muted">
              verdient um {uhrzeit(t.verdient)} Uhr{t.eingeloest ? ` · eingelöst um ${uhrzeit(t.eingeloest)} Uhr` : ''}
            </div>
          </div>
          {t.eingeloest ? (
            <Knopf k="sm nc" onClick={() => setzen(t, false)}>
              Zurücknehmen
            </Knopf>
          ) : (
            <Knopf k="sm okb" onClick={() => setzen(t, true)}>
              <Icon name="haken" groesse={16} /> Eingelöst
            </Knopf>
          )}
        </div>
      ))}
      {frueher.length > 0 && (
        <ul className="tk-verlauf" aria-label="Tickets der letzten 14 Tage">
          {frueher.map((t) => {
            const s = ticketStatus(t, heute);
            return (
              <li key={`${t.datum}-${t.nr}`}>
                <span>{datumLang(t.datum)}</span>
                <span className="muted">{t.minuten} Min</span>
                <span className={s === 'eingeloest' ? 'ok' : 'dim'}>{STATUS[s]}</span>
              </li>
            );
          })}
        </ul>
      )}
      <p className="feld-hinweis">Ein Ticket gilt nur an dem Tag, an dem es verdient wurde. Die App schaltet YouTube nicht selbst frei.</p>
    </section>
  );
}

export function TicketEinstellungen({ p, onGespeichert }: { p: Profil; onGespeichert: (p: Profil) => void }) {
  const e = ticketEinstellung(p);
  const setzen = (neu: Partial<TicketEinstellung>) => {
    const x = { ...p, ticket: { ...e, ...neu } };
    void aendereProfil(x).then(() => onGespeichert(x));
  };
  const chip = (key: string | number, an: boolean, text: string, onClick: () => void) => (
    <button key={key} type="button" className={'chip' + (an ? ' on' : '')} aria-pressed={an} onClick={onClick}>
      {text}
    </button>
  );
  return (
    <>
      <div className="el-zeile">
        <div className="grow">
          <div className="el-zeile-titel">YouTube-Ticket</div>
          <div className="small dim">Wer nach dem Tagesziel weiterlernt, verdient YouTube-Zeit. Es zählen nur Runden mit mindestens 60 % richtig. Gilt nur für {p.name}.</div>
        </div>
        <div className="row el-chips" role="group" aria-label="YouTube-Ticket">
          {chip('aus', !e.an, 'Aus', () => setzen({ an: false }))}
          {chip('an', e.an, 'An', () => setzen({ an: true }))}
        </div>
      </div>
      {e.an && (
        <>
          <div className="el-zeile tk-unter">
            <div className="grow">
              <div className="el-zeile-titel">Minuten pro Ticket</div>
              <div className="small dim">So lange extra lernen, so lange YouTube.</div>
            </div>
            <div className="row el-chips" role="group" aria-label="Minuten pro Ticket">
              {TICKET_MINUTEN.map((n) => chip(n, e.minuten === n, `${n} Min`, () => setzen({ minuten: n })))}
            </div>
          </div>
          <div className="el-zeile tk-unter">
            <div className="grow">
              <div className="el-zeile-titel">Tickets pro Tag</div>
              <div className="small dim">Höchstens so viele.</div>
            </div>
            <div className="row el-chips" role="group" aria-label="Tickets pro Tag">
              {TICKET_PRO_TAG.map((n) => chip(n, e.proTag === n, String(n), () => setzen({ proTag: n })))}
            </div>
          </div>
          <div className="el-zeile tk-unter">
            <div className="grow">
              <div className="el-zeile-titel">An diesen Tagen</div>
              <div className="small dim">{e.tage.length === 0 ? 'Kein Tag gewählt – so gibt es keine Tickets.' : 'Antippen zum An- und Abwählen.'}</div>
            </div>
            <div className="row el-chips" role="group" aria-label="Tage mit Ticket">
              {WOCHENTAGE.map((w, i) => chip(w, e.tage.includes(i), w, () => setzen({ tage: e.tage.includes(i) ? e.tage.filter((x) => x !== i) : [...e.tage, i].sort() })))}
            </div>
          </div>
        </>
      )}
    </>
  );
}
