// Modulseite (Vorlage docs/design/seiten/03-modulseite.html).
import { useEffect, useState } from 'react';
import { anzahlAusgeblendet, sichtbar } from '../lib/ausgeblendet';
import { alleArbeiten } from '../lib/content';
import { blendeEin, kartenFuerModul, letzteProbe, type ProbeErgebnis, type Profil } from '../lib/db';
import { fachVars } from '../lib/faecher';
import { modulStatus, type ModulStatus } from '../lib/fortschritt';
import { istVorbei, tageBis } from '../lib/klassenarbeit';
import { RUNDEN_LAENGE, RUNDEN_LAENGE_GRUNDSCHULE } from '../lib/lernkartei';
import { istGrundschule } from '../lib/profil';
import { tagIso } from '../lib/lernzeit';
import type { Modul } from '../lib/types';
import { Knopf } from '../components/Knopf';
import { SeitenKopf } from '../components/SeitenKopf';

type Props = {
  modul: Modul;
  profil: Profil;
  onRunde: () => void;
  onFehlerheft: () => void;
  /** Nur eine Regel üben */
  onRegel: (regelId: string) => void;
  onBlatt: () => void;
  onProbe: () => void;
  /** Wissens-Check über alle Bereiche (nur Module mit `check`) */
  onCheck: () => void;
  onMerkzettel: () => void;
  onZurueck: () => void;
};

const aufgaben = (n: number) => `${n} ${n === 1 ? 'Aufgabe' : 'Aufgaben'}`;

/** Farbe für einen Prozentwert: grün ab 80 %, gelb ab 60 %, sonst rot */
function standFarbe(wert: number | null): string {
  if (wert === null) return 'var(--text-muted)';
  if (wert >= 0.8) return 'var(--success)';
  if (wert >= 0.6) return 'var(--warning)';
  return 'var(--danger)';
}

const KARTEI_FARBEN = ['var(--danger)', 'var(--warning)', 'var(--accent)', 'var(--info)', 'var(--success)'];

export function ModulSeite({ modul, profil, onRunde, onFehlerheft, onRegel, onBlatt, onProbe, onCheck, onMerkzettel, onZurueck }: Props) {
  const [status, setStatus] = useState<ModulStatus | null>(null);
  const [neuLaden, setNeuLaden] = useState(0);
  const [probe, setProbe] = useState<ProbeErgebnis | undefined>();
  const [offen, setOffen] = useState<string | null>(null);

  useEffect(() => {
    kartenFuerModul(profil.id, modul.id).then((k) => setStatus(modulStatus(modul, k, Date.now())));
    letzteProbe(profil.id, `modul:${modul.id}`).then(setProbe);
  }, [modul, profil.id, neuLaden]);

  const versteckt = anzahlAusgeblendet(modul);
  const einblenden = async () => {
    await blendeEin(profil.id, modul.id);
    setNeuLaden((n) => n + 1);
  };

  const jetzt = Date.now();
  const heute = tagIso(jetzt);
  const arbeit = alleArbeiten()
    .filter((a) => a.module.includes(modul.id) && a.datum >= heute && !istVorbei(a, jetzt))
    .sort((a, b) => a.datum.localeCompare(b.datum))[0];
  const arbeitTage = arbeit ? tageBis(arbeit.datum, jetzt) : null;
  const sichtbare = sichtbar(modul);

  // Empfehlung: was in der nächsten Runde drankommt
  let empfehlung = '';
  if (status) {
    const schwach = modul.regeln
      .map((r) => ({ r, w: status.regelLernstand[r.id] }))
      .filter((x): x is { r: (typeof modul.regeln)[number]; w: number } => x.w !== null && x.w < 0.8)
      .sort((a, b) => a.w - b.w)
      .slice(0, 2)
      .map((x) => x.r.titel);
    if (status.faellig > 0) empfehlung = `${aufgaben(status.faellig)} zum Wiederholen`;
    else if (status.neu > 0) empfehlung = `${aufgaben(status.neu)} noch neu`;
    else empfehlung = 'Heute ist alles wiederholt – du kannst trotzdem weiterüben.';
    if (schwach.length > 0) empfehlung += ` · Schwerpunkt: ${schwach.join(' und ')}`;
  }
  const kartei = status?.kartei ?? [0, 0, 0, 0, 0];
  const karteiMax = Math.max(...kartei, 1);

  return (
    <main className="seite fach-thema c-modulseite" style={fachVars(modul.fach)}>
      <SeitenKopf
        label={`${modul.fach}${modul.eigen ? ' · Eigenes Modul' : ''}${arbeitTage !== null ? ` · Arbeit ${arbeitTage === 0 ? 'heute' : arbeitTage === 1 ? 'morgen' : `in ${arbeitTage} Tagen`}` : ''}`}
        titel={modul.titel}
        onZurueck={onZurueck}
        className="ms-kopf"
      >
        {status && (
          <>
            <span className="disp ms-prozent">{status.lernstand === null ? '–' : `${Math.round(status.lernstand * 100)} %`}</span>
            <span className="small muted lab ms-prozent-text">{status.lernstand === null ? 'noch nicht geübt' : 'sicher beherrscht'}</span>
          </>
        )}
      </SeitenKopf>

      <div className="c-modul-spalten">
        <section className="c-karte c-regeln" aria-label="Regeln">
          <div className="c-zeile-zwischen c-regeln-kopf">
            <span className="c-label">Regeln</span>
            <span className="c-label-text">Tippe auf eine Regel für die Erklärung</span>
          </div>
          {modul.regeln.map((r) => {
            const wert = status?.regelLernstand[r.id] ?? null;
            const ist = offen === r.id;
            const ueben = sichtbare.some((a) => a.regel === r.id);
            return (
              <div key={r.id} className={'c-regel' + (ist ? ' offen' : '')}>
                <button type="button" className="c-regel-name" aria-expanded={ist} onClick={() => setOffen(ist ? null : r.id)}>
                  <span className="c-regel-titel">{r.titel}</span>
                  <span className="c-label-text">{r.beispiel}</span>
                </button>
                <span className="c-balken c-regel-balken" aria-hidden="true">
                  <span style={{ width: `${(wert ?? 0) * 100}%`, background: standFarbe(wert) }} />
                </span>
                <span className="c-regel-zahl" style={{ color: standFarbe(wert) }}>
                  {wert === null ? '–' : `${Math.round(wert * 100)} %`}
                </span>
                {ueben ? (
                  <Knopf k="sm" className="c-regel-ueben" onClick={() => onRegel(r.id)} aria-label={`Nur ${r.titel} üben`}>
                    Üben
                  </Knopf>
                ) : (
                  <span />
                )}
                {ist && (
                  <div className="c-regel-text">
                    <p>{r.text}</p>
                    {r.merkspruch && (
                      <p className="c-merkspruch">
                        <span className="c-label c-akzent">Merkspruch</span> {r.merkspruch}
                      </p>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </section>

        <aside className="c-modul-rechts">
          <section className="c-karte c-empfohlen" aria-label="Empfohlen">
            <span className="c-label c-akzent">Empfohlen</span>
            <span className="c-ueberschrift">Runde: {istGrundschule(profil) ? RUNDEN_LAENGE_GRUNDSCHULE : RUNDEN_LAENGE} Aufgaben</span>
            {empfehlung && <span className="c-text-muted-14">{empfehlung}</span>}
            <Knopf k="pri wide" className="c-voll" onClick={onRunde}>
              Runde starten
            </Knopf>
          </section>

          <section className="c-karte c-kartei" aria-label="Lernkartei">
            <span className="c-zeile-zwischen">
              <span className="c-label">Lernkartei</span>
              {status && status.faellig > 0 && <span className="c-text-klein c-akzent-text">{status.faellig} fällig</span>}
            </span>
            <div className="c-kartei-faecher">
              {kartei.map((n, i) => (
                <div key={i} className="c-kartei-fach">
                  <span className="c-kartei-saeule" aria-hidden="true">
                    <span style={{ height: n > 0 ? `${Math.max(6, (n / karteiMax) * 100)}%` : '3px', background: n > 0 ? KARTEI_FARBEN[i] : 'var(--track)' }} />
                  </span>
                  <span className="c-kartei-zahl">{n}</span>
                  <span className="c-klein c-muted">Fach {i + 1}</span>
                </div>
              ))}
            </div>
          </section>

          <div className="g2 ms-knoepfe">
            <Knopf k="sm nc" onClick={onMerkzettel}>
              Merkzettel
            </Knopf>
            {modul.check && (
              <Knopf k="sm nc" onClick={onCheck}>
                Check: {modul.check} Fragen
              </Knopf>
            )}
            {!istGrundschule(profil) && (
              <Knopf k="sm nc" onClick={onProbe}>
                Probearbeit
              </Knopf>
            )}
            {status && status.fehler > 0 && (
              <>
                <Knopf k="sm nc" onClick={onBlatt}>
                  Übungsblatt
                </Knopf>
                <Knopf k="sm nc" onClick={onFehlerheft} marke={status.fehler}>
                  Fehlerheft
                </Knopf>
              </>
            )}
          </div>
          {status && status.fehler > 0 && (
            <p className="c-label-text c-modul-hinweis">
              {status.fehler === 1 ? '1 Aufgabe wartet' : `${status.fehler} Aufgaben warten`} im Fehlerheft. Eine Aufgabe verschwindet, wenn du sie 3-mal hintereinander richtig hast.
            </p>
          )}
          {probe && (
            <p className="c-label-text c-modul-hinweis">
              Letzte Probearbeit: <strong className="c-text">Note {probe.note}</strong> ({probe.richtig} von {probe.gesamt} richtig,{' '}
              {new Date(probe.zeit).toLocaleDateString('de-DE', { day: 'numeric', month: 'long' })})
            </p>
          )}

          {versteckt > 0 && (
            <section className="c-karte c-ausgeblendet">
              <p className="c-label-text">
                <strong className="c-text">{aufgaben(versteckt)}</strong> ausgeblendet („Hatten wir noch nicht“). Wenn ihr das Thema im Unterricht hattet, hol sie zurück.
              </p>
              <Knopf type="button" onClick={einblenden}>
                Wieder einblenden
              </Knopf>
            </section>
          )}
        </aside>
      </div>
    </main>
  );
}
