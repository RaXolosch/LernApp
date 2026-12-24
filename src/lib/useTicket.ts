// YouTube-Ticket laden: verdiente Tickets anlegen und den Stand von heute melden (Logik in ticket.ts).
import { useEffect, useState } from 'react';
import { tagesziel } from './belohnung';
import { db, type Profil } from './db';
import { tagIso } from './lernzeit';
import { bonusZeit, neueTickets, restZeit, ticketEinstellung, ticketTag, type Ticket } from './ticket';

export type TicketStand = {
  /** Heute gibt es Tickets (eingeschaltet und erlaubter Wochentag) */
  aktiv: boolean;
  /** Tickets von heute */
  tickets: Ticket[];
  zielGeschafft: boolean;
  /** Fortschritt zum nächsten Ticket */
  restMs: number;
  minuten: number;
  /** Heute ist noch ein weiteres Ticket möglich */
  nochEins: boolean;
};

export async function ladeTicketStand(profil: Profil): Promise<TicketStand> {
  const jetzt = Date.now();
  const heute = tagIso(jetzt);
  const e = ticketEinstellung(profil);
  const aktiv = ticketTag(e, heute);
  const zielMs = tagesziel(profil, heute) * 60_000;
  // In einer Transaktion, damit dasselbe Ticket nie doppelt entsteht
  return db.transaction('rw', db.tickets, db.lernzeit, async () => {
    const zeilen = await db.lernzeit.where('[profilId+datum]').equals([profil.id, heute]).toArray();
    const tickets = (await db.tickets.where('profilId').equals(profil.id).toArray()).filter((t) => t.datum === heute).sort((a, b) => a.nr - b.nr);
    const bonus = bonusZeit(zeilen, zielMs);
    if (aktiv) {
      const neu = neueTickets(e, bonus, tickets);
      for (let i = 0; i < neu; i++) {
        const t: Ticket = { profilId: profil.id, datum: heute, nr: (tickets.at(-1)?.nr ?? 0) + 1, minuten: e.minuten, verdient: jetzt };
        await db.tickets.put(t);
        tickets.push(t);
      }
    }
    return {
      aktiv,
      tickets,
      zielGeschafft: zeilen.reduce((s, z) => s + z.aktivMs, 0) >= zielMs,
      restMs: restZeit(bonus, tickets),
      minuten: e.minuten,
      nochEins: aktiv && tickets.length < e.proTag,
    };
  });
}

/** `bereit` = false: noch nicht laden (z. B. solange die Runde läuft). `neuLaden` hochzählen, um neu zu laden. */
export function useTicket(profil: Profil, bereit = true, neuLaden = 0): TicketStand | null {
  const [stand, setStand] = useState<TicketStand | null>(null);
  useEffect(() => {
    if (!bereit) {
      setStand(null);
      return;
    }
    let aktiv = true;
    void ladeTicketStand(profil).then((s) => {
      if (aktiv) setStand(s);
    });
    return () => {
      aktiv = false;
    };
  }, [profil, bereit, neuLaden]);
  return stand;
}
