// Fach-Kachel (Vorlage .k.tile in docs/design/seiten/01-startseite.html) und die aufklappbare Modulliste darunter.
import type { CSSProperties } from 'react';
import { sichtbar } from '../lib/ausgeblendet';
import { kursFuer } from '../lib/content';
import { kapitelFuer, kapitelGeschafft, kapitelModule } from '../lib/lektionen';
import { fachVars } from '../lib/faecher';
import type { ModulStatus } from '../lib/fortschritt';
import { tageBis } from '../lib/klassenarbeit';
import type { Klassenarbeit, Modul } from '../lib/types';
import { Knopf } from './Knopf';

export const kartenText = (n: number) => `${n} ${n === 1 ? 'Karte' : 'Karten'}`;

function arbeitWann(tage: number): string {
  return tage === 0 ? 'Arbeit heute' : tage === 1 ? 'Arbeit morgen' : `Arbeit in ${tage} Tagen`;
}

/** Mittlerer Lernstand (0..1) der geübten Module, null wenn noch keins geübt */
export function mittel(module: Modul[], status: Record<string, ModulStatus>): number | null {
  const werte = module.map((m) => status[m.id]?.lernstand).filter((x): x is number => typeof x === 'number');
  return werte.length ? werte.reduce((a, b) => a + b, 0) / werte.length : null;
}

const fachStil = (fach: string) => ({ ...fachVars(fach), '--fc2': 'var(--akzent)' }) as CSSProperties;

type Props = {
  fach: string;
  liste: Modul[];
  status: Record<string, ModulStatus>;
  arbeit?: Klassenarbeit;
  jetzt: number;
  offen: boolean;
  onClick: () => void;
};

export function FachKachel({ fach, liste, status, arbeit, jetzt, offen, onClick }: Props) {
  const wert = mittel(liste, status);
  const faellig = liste.reduce((s, m) => s + (status[m.id]?.faellig ?? 0), 0);
  const tage = arbeit ? tageBis(arbeit.datum, jetzt) : null;
  const kurs = kursFuer(fach);
  const info = kurs ? `Reisepass · ${kapitelModule(kurs, liste).filter(kapitelGeschafft).length} von ${kapitelFuer(kurs, liste[0].klasse).length} Stempeln` : [`${liste.length} ${liste.length === 1 ? 'Modul' : 'Module'}`, tage !== null ? arbeitWann(tage) : liste.length === 1 ? liste[0].titel : ''].filter(Boolean).join(' · ');
  return (
    <Knopf
      k={'tile' + (offen ? ' sel' : '')}
      className="fach-thema fach-kachel"
      style={fachStil(fach)}
      aria-expanded={liste.length > 1 && !kurs ? offen : undefined}
      onClick={onClick}
    >
      <span className="th">
        <span className="fdot" />
        <span className="tn">{fach}</span>
        {wert === null ? <span className="tag">Neu</span> : <span className="pct">{Math.round(wert * 100)} %</span>}
      </span>
      <span className="ts">{info}</span>
      <span className={'due' + (faellig > 0 ? ' hot' : '')}>{faellig > 0 ? `${kartenText(faellig)} fällig` : 'nichts fällig'}</span>
      {wert !== null && (
        <span className="bar" aria-hidden="true">
          <i style={{ width: `${wert * 100}%` }} />
        </span>
      )}
    </Knopf>
  );
}

/** Kachel für ein Fach aus dem Stundenplan, zu dem es noch keine Module gibt */
export function FachKachelLeer({ fach }: { fach: string }) {
  return (
    <div className="k tile dim fach-thema fach-kachel leer" style={fachStil(fach)}>
      <span className="s b" aria-hidden="true" />
      <span className="s r" aria-hidden="true" />
      <span className="s f">
        <span className="th">
          <span className="fdot" />
          <span className="tn">{fach}</span>
        </span>
        <span className="ts">noch keine Module</span>
      </span>
    </div>
  );
}

export function ModulListe({ fach, liste, status, onModul, onSchliessen }: { fach: string; liste: Modul[]; status: Record<string, ModulStatus>; onModul: (id: string) => void; onSchliessen: () => void }) {
  return (
    <section className="c-karte c-modul-liste fach-thema" style={fachVars(fach)} aria-label={`Module in ${fach}`}>
      <span className="c-zeile-zwischen">
        <span className="c-label">
          {fach} · {liste.length} Module
        </span>
        <Knopf k="sm nc" onClick={onSchliessen}>
          Schließen
        </Knopf>
      </span>
      {liste.map((m) => {
        const s = status[m.id];
        return (
          <button key={m.id} type="button" className="c-modul" onClick={() => onModul(m.id)}>
            <span className="c-modul-text">
              <span className="c-modul-titel">{m.titel}</span>
              <span className="c-label-text">
                {m.regeln.length} Regeln · {sichtbar(m).length} Aufgaben
                {s && s.faellig > 0 && <span className="c-akzent-text"> · {s.faellig} fällig</span>}
              </span>
            </span>
            <span className="c-modul-stand">
              {s?.lernstand == null ? <span className="c-neu">NEU</span> : <span className="c-fach-zahl">{Math.round(s.lernstand * 100)} %</span>}
              <span className="c-balken" aria-hidden="true">
                <span style={{ width: `${(s?.lernstand ?? 0) * 100}%` }} />
              </span>
            </span>
          </button>
        );
      })}
    </section>
  );
}
