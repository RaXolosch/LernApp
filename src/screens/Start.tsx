// Startseite (Vorlage docs/design/seiten/01-startseite.html, hochkant ≤ 900 px).
import { useState, type CSSProperties } from 'react';
import { istGrundschule } from '../lib/profil';
import { Icon, type IconName } from '../components/Icon';
import { TageszielKarte } from '../components/Belohnung';
import { FachKachel, ModulListe, kartenText, mittel } from '../components/FachKachel';
import { NamensEmblem } from '../components/NamensEmblem';
import { alleArbeiten, kursFuer, buecherFuer, findeModul, modulFehler, nachFach } from '../lib/content';
import { leseSeiten, themenFuerSeiten, wochenplanAktiv } from '../lib/buecher';
import { letzteSicherung, type Profil } from '../lib/db';
import { fachSchluessel, fachVars } from '../lib/faecher';
import { istVorbei, noteFehlt, spickzettelSichtbar, tageBis } from '../lib/klassenarbeit';
import { tagIso } from '../lib/lernzeit';
import { NEUIGKEITEN, VERSION, neuigkeitGesehen, ungeseheneNeuigkeit } from '../lib/neuigkeiten';
import { neuesSchuljahr, schuljahr } from '../lib/profil';
import { sicherungFaellig } from '../lib/sicherung';
import { begrenze, begruessung, kalenderwoche, nameGroesse } from '../lib/startseite';
import { naechsterSchultag, vorschlagFuerFach } from '../lib/stundenplan';
import { countdownSichtbar, heuteErledigt, heutigerFokus } from '../lib/tagesplan';
import { setzeThemaWahl } from '../lib/thema';
import type { Klassenarbeit, Modul } from '../lib/types';
import { useBelohnung } from '../lib/useBelohnung';
import { useTicket } from '../lib/useTicket';
import { TicketKarte } from '../components/TicketKarte';
import { useModulStatus } from '../lib/useModulStatus';
import { AbendCheck } from '../components/AbendCheck';
import { WissenKarte } from '../components/WissenKarte';
import { Knopf } from '../components/Knopf';

type Props = {
  profil: Profil;
  onModul: (id: string) => void;
  onRunde: (id: string) => void;
  onSpickzettel: (arbeitId: string) => void;
  onTagesplan: (arbeitId: string) => void;
  onProbe: (arbeitId: string) => void;
  onKalender: () => void;
  onStatistik: () => void;
  onNoten: () => void;
  onAbzeichen: () => void;
  onTicket: () => void;
  onEltern: () => void;
  onStundenplan: () => void;
  onLernzettel: () => void;
  onSicherung: () => void;
  onAlleFaecher: () => void;
  onLeiter: () => void;
  onDuell: () => void;
  onSchaetzen: () => void;
  /** Nur Grundschule: Wochen-Check statt Probearbeit */
  onWochenCheck?: () => void;
  onProfilAendern: (p: Profil) => void;
  onProfilWechsel: () => void;
};

/** Höchstens so viele Fach-Kacheln auf der Startseite, der Rest über „Alle Fächer“ */
const KACHELN_MAX = 7;

function wochentag(iso: string, lang = false): string {
  const [j, m, t] = iso.split('-').map(Number);
  return new Date(j, m - 1, t).toLocaleDateString('de-DE', lang ? { weekday: 'long', day: 'numeric', month: 'numeric' } : { weekday: 'long' });
}

function vorTagen(zeit: number, jetzt: number): string {
  const tage = -tageBis(tagIso(zeit), jetzt);
  return tage <= 0 ? 'zuletzt heute' : tage === 1 ? 'zuletzt gestern' : `zuletzt vor ${tage} Tagen`;
}

const fachFarbe = (fach: string) => fachVars(fach) as CSSProperties;

export function Start({ profil, onModul, onRunde, onSpickzettel, onTagesplan, onProbe, onKalender, onStatistik, onNoten, onAbzeichen, onTicket, onEltern, onStundenplan, onLernzettel, onSicherung, onAlleFaecher, onLeiter, onDuell, onSchaetzen, onWochenCheck, onProfilAendern, onProfilWechsel }: Props) {
  const { status, kartenAlle, zuletzt } = useModulStatus(profil.id);
  const [hell, setHell] = useState(() => document.documentElement.classList.contains('light'));
  const [neu, setNeu] = useState(ungeseheneNeuigkeit);
  const [alleNeuigkeiten, setAlleNeuigkeiten] = useState(false);
  const [offenesFach, setOffenesFach] = useState<string | null>(null);
  const [belohnungNeu, setBelohnungNeu] = useState(0);
  const { belohnung } = useBelohnung(profil, belohnungNeu);
  const ticket = useTicket(profil);

  const themaWechseln = () => {
    setzeThemaWahl(hell ? 'dunkel' : 'hell');
    setHell(!hell);
  };

  const jetzt = Date.now();
  const d = new Date(jetzt);
  const heute = tagIso(jetzt);
  const faecher = nachFach();
  const eigeneModule = faecher.flatMap(([, liste]) => liste);
  const weiter = zuletzt ? findeModul(zuletzt.modulId) : undefined;
  const klassenarbeiten = alleArbeiten();
  const anstehend = klassenarbeiten.filter((a) => countdownSichtbar(a, jetzt));
  const kommend = klassenarbeiten.filter((a) => a.datum >= heute && !istVorbei(a, jetzt));
  const notenFehlen = klassenarbeiten.filter((a) => noteFehlt(a, jetzt)).length;
  const schultag = naechsterSchultag(profil.stundenplan, jetzt);
  const wtag = (d.getDay() + 6) % 7;
  const heuteFaecher = profil.stundenplan && wtag < 5 ? profil.stundenplan[wtag] : null;
  const arbeit = anstehend[0];

  // Fächer: mit der nächsten Arbeit zuerst
  const naechsteArbeit = (fach: string): Klassenarbeit | undefined => kommend.find((a) => fachSchluessel(a.fach) === fachSchluessel(fach));
  const faecherSortiert = faecher
    .map(([fach, liste], i) => ({ fach, liste, i, arbeit: naechsteArbeit(fach) }))
    .sort((a, b) => (a.arbeit ? tageBis(a.arbeit.datum, jetzt) : 9999) - (b.arbeit ? tageBis(b.arbeit.datum, jetzt) : 9999) || a.i - b.i);
  const zuViele = faecherSortiert.length > KACHELN_MAX + 1;
  const kacheln = zuViele ? faecherSortiert.slice(0, KACHELN_MAX) : faecherSortiert;
  const offen = faecherSortiert.find((f) => f.fach === offenesFach);

  const vorschlaege = schultag
    ? schultag.faecher.map((f) => vorschlagFuerFach(f, eigeneModule, status)).filter((m, i, a): m is Modul => !!m && a.indexOf(m) === i)
    : [];
  const countdowns = begrenze(kommend, 3);
  const stunden = begrenze(heuteFaecher ?? [], 3);
  const serie = belohnung?.serie.laenge ?? 0;
  const neueAbzeichen = belohnung ? Object.entries(belohnung.stand).filter(([id, e]) => !id.startsWith('_') && e.neu).length : 0;

  const leiste: { name: IconName; text: string; onClick: () => void; zahl?: number; label?: string }[] = [
    { name: 'kalender', text: 'Kalender', onClick: onKalender, zahl: kommend.length || undefined, label: kommend.length ? `Kalender, ${kommend.length} anstehende Arbeiten` : undefined },
    { name: 'statistik', text: 'Statistik', onClick: onStatistik },
    {
      name: 'noten',
      text: 'Noten',
      onClick: onNoten,
      zahl: notenFehlen || undefined,
      label: notenFehlen ? `Noten – bei ${notenFehlen} ${notenFehlen === 1 ? 'Arbeit fehlt' : 'Arbeiten fehlt'} noch die Note` : undefined,
    },
    { name: 'abzeichen', text: 'Abzeichen', onClick: onAbzeichen, zahl: neueAbzeichen || undefined, label: neueAbzeichen ? `Abzeichen, ${neueAbzeichen} neu` : undefined },
    { name: 'kamera', text: 'Foto', onClick: onLernzettel, label: 'Lernzettel fotografieren und eigene Module' },
    { name: hell ? 'mond' : 'sonne', text: hell ? 'Dunkel' : 'Hell', onClick: themaWechseln, label: hell ? 'Auf dunkle Farben umschalten' : 'Auf helle Farben umschalten' },
    { name: 'schloss', text: 'Eltern', onClick: onEltern, label: 'Eltern-Bereich' },
  ];

  return (
    <main className="seite c-start st">
      <div className="st-top">
        <div className="st-dd" aria-label={`Heute ist ${d.toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' })}`}>
          <div className="st-dd-d" aria-hidden="true">{d.toLocaleDateString('de-DE', { weekday: 'short' }).slice(0, 2).toUpperCase()}</div>
          <div className="st-dd-r" aria-hidden="true">
            <b>{d.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' })}</b>
            <span>
              KW {kalenderwoche(jetzt)} · {d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })}
            </span>
          </div>
        </div>
        <nav className="st-navs" aria-label="Bereiche">
          {leiste.map((k) => (
            <Knopf key={k.text} className="nav" onClick={k.onClick} aria-label={k.label} marke={k.zahl}>
              <Icon name={k.name} groesse={18} />
              {k.text}
            </Knopf>
          ))}
        </nav>
      </div>

      {neuesSchuljahr(profil, jetzt) && (
        <section className="c-karte c-hinweis" aria-label="Neues Schuljahr">
          <span className="c-label c-akzent">Neues Schuljahr</span>
          <p>
            Bist du jetzt in <strong>Klasse {profil.klasse! + 1}</strong>?
            {profil.schulform === 'Grundschule' && profil.klasse! >= 4 && ' Wenn du die Schule gewechselt hast: Unter „Profil wechseln → Bearbeiten“ kannst du die Schulform ändern.'}
          </p>
          <div className="c-knoepfe">
            <Knopf k="pri" onClick={() => onProfilAendern({ ...profil, klasse: profil.klasse! + 1, schuljahr: schuljahr(jetzt) })}>
              Ja, Klasse {profil.klasse! + 1}
            </Knopf>
            <Knopf onClick={() => onProfilAendern({ ...profil, schuljahr: schuljahr(jetzt) })}>Nein, noch Klasse {profil.klasse}</Knopf>
          </div>
        </section>
      )}

      {neu && (
        <section className="c-karte c-hinweis" aria-label={`Neu in Version ${neu.version}`}>
          <span className="c-label c-akzent">Neu in der App</span>
          <ul className="c-liste">
            {neu.punkte.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
          <div className="c-knoepfe">
            <Knopf
              k="pri"
              onClick={() => {
                neuigkeitGesehen();
                setNeu(null);
              }}
            >
              Alles klar
            </Knopf>
          </div>
        </section>
      )}

      <section className="card st-gc" aria-label="Begrüßung">
        <div className="st-embw">
          <NamensEmblem name={profil.name} />
        </div>
        <div className="st-gtxt">
          <div className="cap o">{begruessung(d.getHours())}</div>
          <div className="st-name-zeile">
            <div className={'st-greet ' + nameGroesse(profil.name)}>{profil.name}</div>
            <Knopf k="xs nc iconly" className="st-wechseln" onClick={onProfilWechsel} aria-label="Profil wechseln">
              <Icon name="wechseln" groesse={16} />
            </Knopf>
          </div>
          <div className="st-gsub ell">
            Schön, dass du da bist{serie > 0 && ` · ${serie} ${serie === 1 ? 'Tag' : 'Tage'} Serie`}
          </div>
        </div>
        <div className="st-mid">
          <div className="cap">Nächste Arbeiten</div>
          {kommend.length === 0 ? (
            <div className="st-none">Keine Arbeit eingetragen</div>
          ) : (
            <div className="st-cds">
              {countdowns.sichtbar.map((a) => {
                const tage = tageBis(a.datum, jetzt);
                return (
                  <div key={a.id} className={'st-cd fach-thema' + (tage <= 4 ? ' hot' : '')} style={fachFarbe(a.fach)} title={`${a.fach}: ${a.titel}`}>
                    <b>{tage}</b>
                    <span>{a.fach}</span>
                    <i>{tage === 1 ? 'Tag' : 'Tage'}</i>
                  </div>
                );
              })}
              {countdowns.mehr > 0 && <span className="tag st-mehr">+{countdowns.mehr}</span>}
            </div>
          )}
        </div>
        <div className="st-today">
          <div className="row st-today-kopf">
            <span className="cap">Heute</span>
            {profil.stundenplan && (
              <Knopf k="xs nc iconly" onClick={onStundenplan} aria-label="Stundenplan ansehen oder ändern">
                <Icon name="stundenplan" groesse={16} />
              </Knopf>
            )}
          </div>
          {!profil.stundenplan ? (
            <Knopf k="xs" onClick={onStundenplan}>
              <Icon name="stundenplan" groesse={16} />
              Stundenplan eintragen
            </Knopf>
          ) : (
            <div className="st-t2i">
              {stunden.sichtbar.length === 0 && <span className="muted">schulfrei</span>}
              {stunden.sichtbar.map((f, i) => (
                <span key={f + i} className="fach-thema" style={fachFarbe(f)}>
                  <i className="st-sq" />
                  {f}
                </span>
              ))}
              {stunden.mehr > 0 && <span className="tag st-mehr">+{stunden.mehr}</span>}
            </div>
          )}
          {schultag && vorschlaege.length > 0 && (
            <div className="hint st-hint">
              <span className="ell">
                {schultag.wann}: {schultag.faecher.slice(0, 3).join(', ')}
                {schultag.faecher.length > 3 ? ' …' : ''} – kurz üben?
              </span>
              <span className="st-vorschlaege">
                {vorschlaege.slice(0, 2).map((m) => (
                  <Knopf key={m.id} k="xs" className="fach-thema" style={fachFarbe(m.fach)} onClick={() => onRunde(m.id)} aria-label={`${m.titel} üben`}>
                    <i className="st-sq" />
                    <span className="ell">{m.titel}</span>
                  </Knopf>
                ))}
              </span>
            </div>
          )}
        </div>
      </section>

      <AbendCheck profil={profil} jetzt={jetzt} onProfilAendern={onProfilAendern} onFertig={() => setBelohnungNeu((n) => n + 1)} />

      <div className={'st-r3' + (arbeit ? '' : ' ohne-arbeit') + (weiter ? '' : ' ohne-weiter')}>
        {arbeit &&
          (() => {
            const mods = arbeit.module.map((id) => findeModul(id)).filter((m): m is Modul => !!m);
            const erledigt = heuteErledigt(profil.id, arbeit.id, jetzt);
            const fokus = kartenAlle ? heutigerFokus(arbeit, mods, kartenAlle, jetzt) : [];
            const vorbereitung = Math.round((mittel(mods, status) ?? 0) * 5);
            const tage = tageBis(arbeit.datum, jetzt);
            const wann = tage === 0 ? 'heute' : tage === 1 ? 'morgen' : `am ${wochentag(arbeit.datum)}`;
            return (
              <section className="card hot st-arbeit" aria-label={`Nächste Arbeit: ${arbeit.titel}`}>
                <div className="cap o ell">
                  Vorbereitung · {arbeit.fach}-Arbeit {wann}
                </div>
                <div className="col st-arbeit-text">
                  <span className="disp clamp2 st-arbeit-titel">{arbeit.titel}</span>
                  <span className="ell muted small">
                    {wochentag(arbeit.datum, true)}
                    {arbeit.themen.length > 0 && ` · ${arbeit.themen.length} ${arbeit.themen.length === 1 ? 'Thema' : 'Themen'}`}
                  </span>
                </div>
                <div className="segs" aria-hidden="true">
                  {[0, 1, 2, 3, 4].map((i) => (
                    <i key={i} className={i < vorbereitung ? 'on' : ''} />
                  ))}
                </div>
                <div className="small muted clamp2">
                  Vorbereitung: {vorbereitung} von 5
                  {erledigt ? ' · Tagesplan für heute geschafft' : fokus.length > 0 ? ` · Heute dran: ${fokus.map((f) => f.titel).join(' und ')}` : ''}
                </div>
                <div className="row st-arbeit-knoepfe">
                  <Knopf k={'grow' + (erledigt ? '' : ' pri')} onClick={() => onTagesplan(arbeit.id)}>
                    <Icon name="play" groesse={16} />
                    {erledigt ? 'Noch eine Runde' : 'Tagesplan starten'}
                  </Knopf>
                  {!istGrundschule(profil) && (
                    <Knopf k={erledigt ? 'pri' : ''} onClick={() => onProbe(arbeit.id)}>
                      Probearbeit
                    </Knopf>
                  )}
                  {spickzettelSichtbar(arbeit, jetzt) && (
                    <Knopf k="iconly" onClick={() => onSpickzettel(arbeit.id)} aria-label="Spickzettel">
                      <Icon name="spickzettel" />
                    </Knopf>
                  )}
                </div>
              </section>
            );
          })()}

        {weiter && zuletzt && (
          <section className="card st-weiter fach-thema" style={fachFarbe(weiter.fach)} aria-label="Weiterlernen">
            <div className="cap">Weiterlernen</div>
            <div className="disp clamp2 st-weiter-titel">{weiter.titel}</div>
            <div className="small muted ell">
              {weiter.fach} · {vorTagen(zuletzt.zeit, jetzt)}
            </div>
            <div className="row small muted">
              <span>Fortschritt</span>
              <span className="sp disp st-akzent">{Math.round((status[weiter.id]?.lernstand ?? 0) * 100)} %</span>
            </div>
            <div className="segs st-akzent-segs" aria-hidden="true">
              {[0, 1, 2, 3, 4].map((i) => (
                <i key={i} className={i < Math.round((status[weiter.id]?.lernstand ?? 0) * 5) ? 'on' : ''} />
              ))}
            </div>
            <div className="small">
              {(status[weiter.id]?.faellig ?? 0) > 0 ? (
                <>
                  Dazu fällig: <b className="o3">{kartenText(status[weiter.id]!.faellig)}</b> aus der Lernkartei
                </>
              ) : (
                'Gerade nichts fällig – weiter mit neuen Aufgaben'
              )}
            </div>
            <div className="st-weiter-knopf">
              <Knopf onClick={() => (weiter.kapitel === undefined ? onRunde(weiter.id) : onModul(weiter.id))}>
                Weiter
                <Icon name="pfeil" groesse={16} />
              </Knopf>
            </div>
          </section>
        )}

        {belohnung && <TageszielKarte b={belohnung} heute={heute} onAbzeichen={onAbzeichen} />}
      </div>

      <TicketKarte stand={ticket} onTicket={onTicket} />

      <WissenKarte profil={profil} datum={heute} onLeiter={onLeiter} onDuell={onDuell} onSchaetzen={onSchaetzen} />

      {wochenplanAktiv(profil.wochenplan?.datum, heute) && <DieseWoche text={profil.wochenplan!.text} klasse={profil.klasse} onModul={onModul} />}

      <section className="st-faecher" aria-label="Fächer">
        <div className="row st-faecher-kopf">
          <h2>Fächer</h2>
          {kommend.length > 0 && faecherSortiert.length > 1 && <span className="small dim sp">Sortiert nach: nächste Arbeit</span>}
        </div>

        {faecher.length === 0 && <p className="card">Für Klasse {profil.klasse} gibt es noch keine Themen – die kommen bald!</p>}

        <div className="st-fgrid">
          {kacheln.map(({ fach, liste, arbeit: a }) => (
            <FachKachel
              key={fach}
              fach={fach}
              liste={liste}
              status={status}
              arbeit={a}
              jetzt={jetzt}
              offen={offenesFach === fach}
              onClick={() => (liste.length === 1 || kursFuer(fach) ? onModul(liste[0].id) : setOffenesFach(offenesFach === fach ? null : fach))}
            />
          ))}
          {faecher.length > 0 && onWochenCheck && (
            <Knopf k="tile" className="st-alle" onClick={onWochenCheck}>
              <Icon name="stern" groesse={28} />
              <span className="disp st-alle-titel">Wochen-Check</span>
              <span className="small muted">Was kannst du schon?</span>
            </Knopf>
          )}
          {faecher.length > 0 && (
            <Knopf k="tile" className="st-alle" onClick={onAlleFaecher}>
              <Icon name="raster" groesse={28} />
              <span className="disp st-alle-titel">Alle Fächer</span>
              <span className="small muted">
                {faecherSortiert.length} {faecherSortiert.length === 1 ? 'Fach' : 'Fächer'}
                {zuViele ? ` · ${faecherSortiert.length - KACHELN_MAX} weitere` : ''}
              </span>
            </Knopf>
          )}
        </div>

        {offen && <ModulListe fach={offen.fach} liste={offen.liste} status={status} onModul={onModul} onSchliessen={() => setOffenesFach(null)} />}
      </section>

      <footer className="c-fuss">
        <Knopf k="sm nc" onClick={onSicherung}>
          <Icon name="speichern" groesse={18} />
          Datensicherung
          {sicherungFaellig(letzteSicherung(), jetzt) && <span className="c-akzent-text"> · {letzteSicherung() ? 'mal wieder sichern' : 'noch nie gesichert'}</span>}
        </Knopf>
        <Knopf k="sm nc" aria-expanded={alleNeuigkeiten} onClick={() => setAlleNeuigkeiten(!alleNeuigkeiten)}>
          Version {VERSION} · Was ist neu?
        </Knopf>
        {alleNeuigkeiten && (
          <div className="c-karte app-neuigkeiten">
            {NEUIGKEITEN.map((n) => (
              <section key={n.version}>
                <h3>
                  Version {n.version} <span className="c-label-text">· {n.datum.split('-').reverse().join('.')}</span>
                </h3>
                <ul className="c-liste">
                  {n.punkte.map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        )}
      </footer>

      {import.meta.env.DEV && modulFehler.length > 0 && (
        <details className="karte warnung">
          <summary>{modulFehler.length} Fehler in Modul-Dateien</summary>
          <ul>
            {modulFehler.map((f) => (
              <li key={f}>{f}</li>
            ))}
          </ul>
        </details>
      )}
    </main>
  );
}

/** Grundschule: Themen aus dem Wochenplan der Schule, mit einem Knopf zum passenden Übungsmodul. */
function DieseWoche({ text, klasse, onModul }: { text: string; klasse?: number; onModul: (modulId: string) => void }) {
  const treffer = themenFuerSeiten(buecherFuer(klasse), leseSeiten(text));
  if (treffer.length === 0) return null;
  return (
    <section className="card st-woche" aria-label="Diese Woche in der Schule">
      <div className="cap">Diese Woche in der Schule</div>
      <ul className="st-woche-liste">
        {treffer.map(({ buch, thema }) => {
          const modul = thema.module.map((id) => findeModul(id)).find((m) => !!m);
          return (
            <li key={buch.id + thema.titel} className="row st-woche-zeile fach-thema" style={fachVars(buch.fach)}>
              <span className="grow">
                <span className="small dim">{buch.fach}</span>
                <span className="st-woche-titel">{thema.titel}</span>
              </span>
              {modul && (
                <Knopf k="sm" onClick={() => onModul(modul.id)}>
                  Üben
                  <Icon name="pfeil" groesse={16} />
                </Knopf>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
