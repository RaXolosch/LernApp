// Startseite im Design C (Vorlage docs/design/vorlagen/01-startseite, hochkant 02, hell 03).
import { useEffect, useState } from 'react';
import { Icon, type IconName } from '../components/Icon';
import { NeueAbzeichen, TageszielKarte } from '../components/Belohnung';
import { sichtbar } from '../lib/ausgeblendet';
import { alleArbeiten, findeModul, modulFehler, module, nachFach } from '../lib/content';
import { alleKarten, letzteSicherung, type Karte, type Profil } from '../lib/db';
import { fachSchluessel, fachVars } from '../lib/faecher';
import { modulStatus, type ModulStatus } from '../lib/fortschritt';
import { istVorbei, noteFehlt, spickzettelSichtbar, tageBis } from '../lib/klassenarbeit';
import { tagIso } from '../lib/lernzeit';
import { NEUIGKEITEN, VERSION, neuigkeitGesehen, ungeseheneNeuigkeit } from '../lib/neuigkeiten';
import { neuesSchuljahr, schuljahr } from '../lib/profil';
import { sicherungFaellig } from '../lib/sicherung';
import { naechsterSchultag, vorschlagFuerFach } from '../lib/stundenplan';
import { countdownSichtbar, heuteErledigt, heutigerFokus, kartenSchluessel, type KartenAlle } from '../lib/tagesplan';
import { leseThemaWahl, setzeThemaWahl, THEMA_REIHE, THEMA_TEXT, type ThemaWahl } from '../lib/thema';
import type { Klassenarbeit, Modul } from '../lib/types';
import { useBelohnung } from '../lib/useBelohnung';
import { AbendCheck } from '../components/AbendCheck';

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
  onEltern: () => void;
  onStundenplan: () => void;
  onLernzettel: () => void;
  onSicherung: () => void;
  onProfilAendern: (p: Profil) => void;
  onProfilWechsel: () => void;
};

const THEMA_ICON: Record<ThemaWahl, IconName> = { dunkel: 'mond', hell: 'sonne', auto: 'automatisch' };

function datumKopf(jetzt: number): string {
  const d = new Date(jetzt);
  return `${d.toLocaleDateString('de-DE', { weekday: 'long' })} · ${d.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' })}`;
}

function wochentag(iso: string): string {
  const [j, m, t] = iso.split('-').map(Number);
  return new Date(j, m - 1, t).toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'numeric' });
}

function vorTagen(zeit: number, jetzt: number): string {
  const tage = -tageBis(tagIso(zeit), jetzt);
  return tage <= 0 ? 'zuletzt heute' : tage === 1 ? 'zuletzt gestern' : `zuletzt vor ${tage} Tagen`;
}

const karten = (n: number) => `${n} ${n === 1 ? 'Karte' : 'Karten'}`;

function arbeitWann(tage: number): string {
  return tage === 0 ? 'Arbeit heute' : tage === 1 ? 'Arbeit morgen' : `Arbeit in ${tage} Tagen`;
}

/** Mittlerer Lernstand (0..1) der geübten Module, null wenn noch keins geübt */
function mittel(module: Modul[], status: Record<string, ModulStatus>): number | null {
  const werte = module.map((m) => status[m.id]?.lernstand).filter((x): x is number => typeof x === 'number');
  return werte.length ? werte.reduce((a, b) => a + b, 0) / werte.length : null;
}

export function Start({ profil, onModul, onRunde, onSpickzettel, onTagesplan, onProbe, onKalender, onStatistik, onNoten, onAbzeichen, onEltern, onStundenplan, onLernzettel, onSicherung, onProfilAendern, onProfilWechsel }: Props) {
  const [status, setStatus] = useState<Record<string, ModulStatus>>({});
  const [kartenAlle, setKartenAlle] = useState<KartenAlle | null>(null);
  const [zuletzt, setZuletzt] = useState<{ modulId: string; zeit: number } | null>(null);
  const [thema, setThema] = useState<ThemaWahl>(leseThemaWahl);
  const [neu, setNeu] = useState(ungeseheneNeuigkeit);
  const [alleNeuigkeiten, setAlleNeuigkeiten] = useState(false);
  const [offenesFach, setOffenesFach] = useState<string | null>(null);
  const [belohnungNeu, setBelohnungNeu] = useState(0);
  const { belohnung, gesehen } = useBelohnung(profil, belohnungNeu);

  const themaWechseln = () => {
    const naechstes = THEMA_REIHE[(THEMA_REIHE.indexOf(thema) + 1) % THEMA_REIHE.length];
    setzeThemaWahl(naechstes);
    setThema(naechstes);
  };

  useEffect(() => {
    alleKarten(profil.id).then((karten) => {
      const proModul = new Map<string, Map<string, Karte>>();
      let letzte: Karte | null = null;
      for (const k of karten) {
        if (!proModul.has(k.modulId)) proModul.set(k.modulId, new Map());
        proModul.get(k.modulId)!.set(k.aufgabeId, k);
        if (!letzte || k.zuletzt > letzte.zuletzt) letzte = k;
      }
      const jetzt = Date.now();
      const s: Record<string, ModulStatus> = {};
      for (const m of module) s[m.id] = modulStatus(m, proModul.get(m.id) ?? new Map(), jetzt);
      setStatus(s);
      setKartenAlle(new Map(karten.map((k) => [kartenSchluessel(k.modulId, k.aufgabeId), k])));
      setZuletzt(letzte && findeModul(letzte.modulId) ? { modulId: letzte.modulId, zeit: letzte.zuletzt } : null);
    });
  }, [profil.id]);

  const jetzt = Date.now();
  const heute = tagIso(jetzt);
  const faecher = nachFach();
  const eigeneModule = faecher.flatMap(([, liste]) => liste);
  const weiter = zuletzt ? findeModul(zuletzt.modulId) : undefined;
  const klassenarbeiten = alleArbeiten();
  const spickzettel = klassenarbeiten.filter((a) => spickzettelSichtbar(a, jetzt));
  const anstehend = klassenarbeiten.filter((a) => countdownSichtbar(a, jetzt));
  const kommend = klassenarbeiten.filter((a) => a.datum >= heute && !istVorbei(a, jetzt));
  const notenFehlen = klassenarbeiten.filter((a) => noteFehlt(a, jetzt)).length;
  const schultag = naechsterSchultag(profil.stundenplan, jetzt);
  const wtag = (new Date(jetzt).getDay() + 6) % 7;
  const heuteFaecher = profil.stundenplan && wtag < 5 ? profil.stundenplan[wtag] : null;

  // Fächer: mit der nächsten Arbeit zuerst
  const naechsteArbeit = (fach: string): Klassenarbeit | undefined => kommend.find((a) => fachSchluessel(a.fach) === fachSchluessel(fach));
  const faecherSortiert = faecher
    .map(([fach, liste], i) => ({ fach, liste, i, arbeit: naechsteArbeit(fach) }))
    .sort((a, b) => (a.arbeit ? tageBis(a.arbeit.datum, jetzt) : 9999) - (b.arbeit ? tageBis(b.arbeit.datum, jetzt) : 9999) || a.i - b.i);
  const offen = faecherSortiert.find((f) => f.fach === offenesFach);

  const vorschlaege = schultag
    ? schultag.faecher.map((f) => vorschlagFuerFach(f, eigeneModule, status)).filter((m, i, a): m is Modul => !!m && a.indexOf(m) === i)
    : [];

  const leiste: { name: IconName; text: string; onClick: () => void; zahl?: number; label?: string }[] = [
    { name: 'kalender', text: 'Kalender', onClick: onKalender, zahl: kommend.length || undefined, label: kommend.length ? `Kalender, ${kommend.length} anstehende Arbeiten` : undefined },
    { name: 'statistik', text: 'Statistik', onClick: onStatistik },
    ...(spickzettel.length ? [{ name: 'spickzettel' as IconName, text: 'Spickzettel', onClick: () => onSpickzettel(spickzettel[0].id) }] : []),
    {
      name: 'noten',
      text: 'Noten',
      onClick: onNoten,
      zahl: notenFehlen || undefined,
      label: notenFehlen ? `Noten – bei ${notenFehlen} ${notenFehlen === 1 ? 'Arbeit fehlt' : 'Arbeiten fehlt'} noch die Note` : undefined,
    },
    { name: 'abzeichen', text: 'Abzeichen', onClick: onAbzeichen },
    { name: 'kamera', text: 'Lernzettel', onClick: onLernzettel, label: 'Lernzettel fotografieren und eigene Module' },
  ];

  return (
    <main className="seite c-start">
      <header className="c-kopf">
        <div className="c-kopf-text">
          <span className="c-label">{datumKopf(jetzt)}</span>
          <h1 className="c-titel">
            {weiter ? 'Willkommen zurück' : 'Hallo'}, {profil.name}
          </h1>
        </div>
        <nav className="c-leiste" aria-label="Bereiche">
          {leiste.map((k) => (
            <button key={k.name} type="button" className="c-neben" onClick={k.onClick} aria-label={k.label}>
              <Icon name={k.name} className="c-icon-akzent" />
              <span>{k.text}</span>
              {k.zahl !== undefined && <span className="c-marke">{k.zahl}</span>}
            </button>
          ))}
          <span className="c-leiste-icons">
            <button type="button" className="c-neben c-icon-knopf" onClick={themaWechseln} aria-label={`Farben: ${THEMA_TEXT[thema].text}. Tippen zum Wechseln.`}>
              <Icon name={THEMA_ICON[thema]} />
            </button>
            <button type="button" className="c-leise c-icon-knopf" onClick={onEltern} aria-label="Eltern-Bereich">
              <Icon name="schloss" />
            </button>
            <button type="button" className="c-leise c-icon-knopf c-avatar" onClick={onProfilWechsel} aria-label="Profil wechseln">
              {profil.avatar}
            </button>
          </span>
        </nav>
      </header>

      {neuesSchuljahr(profil, jetzt) && (
        <section className="c-karte c-hinweis" aria-label="Neues Schuljahr">
          <span className="c-label c-akzent">Neues Schuljahr</span>
          <p>
            Bist du jetzt in <strong>Klasse {profil.klasse! + 1}</strong>?
            {profil.schulform === 'Grundschule' && profil.klasse! >= 4 && ' Wenn du die Schule gewechselt hast: Unter „Profil wechseln → Bearbeiten“ kannst du die Schulform ändern.'}
          </p>
          <div className="c-knoepfe">
            <button type="button" className="knopf haupt" onClick={() => onProfilAendern({ ...profil, klasse: profil.klasse! + 1, schuljahr: schuljahr(jetzt) })}>
              Ja, Klasse {profil.klasse! + 1}
            </button>
            <button type="button" className="knopf" onClick={() => onProfilAendern({ ...profil, schuljahr: schuljahr(jetzt) })}>
              Nein, noch Klasse {profil.klasse}
            </button>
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
            <button
              type="button"
              className="knopf haupt"
              onClick={() => {
                neuigkeitGesehen();
                setNeu(null);
              }}
            >
              Alles klar
            </button>
          </div>
        </section>
      )}

      {belohnung && belohnung.neue.length > 0 && <NeueAbzeichen neue={belohnung.neue} onOk={gesehen} onAnsehen={onAbzeichen} />}

      <AbendCheck profil={profil} jetzt={jetzt} onProfilAendern={onProfilAendern} onFertig={() => setBelohnungNeu((n) => n + 1)} />

      {/* Stundenplan: heute und Vorschläge für den nächsten Schultag */}
      <section className="c-streifen" aria-label="Stundenplan">
        <div className="c-streifen-zeile">
          {profil.stundenplan ? (
            <>
              <span className="c-label">Heute</span>
              {heuteFaecher && heuteFaecher.length > 0 ? (
                heuteFaecher.map((f) => (
                  <span key={f} className="c-tag-fach fach-thema" style={fachVars(f)}>
                    <span className="c-quadrat" />
                    {f}
                  </span>
                ))
              ) : (
                <span className="c-muted">schulfrei</span>
              )}
            </>
          ) : (
            <>
              <span className="c-label">Stundenplan</span>
              <span className="c-muted">Trag ihn ein – dann siehst du, was du für den nächsten Schultag üben kannst.</span>
            </>
          )}
          <button type="button" className="c-leise c-klein-knopf" onClick={onStundenplan}>
            <Icon name="stundenplan" groesse={18} />
            {profil.stundenplan ? 'Stundenplan' : 'Eintragen'}
          </button>
        </div>
        {schultag && vorschlaege.length > 0 && (
          <div className="c-streifen-zeile">
            <span className="c-akzent-text">{schultag.wann}: {schultag.faecher.join(', ')} – kurz üben?</span>
            <span className="c-vorschlaege">
              {vorschlaege.map((m) => {
                const st = status[m.id];
                const info = st && st.faellig > 0 ? `${st.faellig} fällig` : st?.lernstand == null ? 'neu' : `${Math.round(st.lernstand * 100)} %`;
                return (
                  <button key={m.id} type="button" className="c-vorschlag fach-thema" style={fachVars(m.fach)} onClick={() => onRunde(m.id)}>
                    <span className="c-quadrat" />
                    <span className="c-vorschlag-titel">{m.titel}</span>
                    <span className="c-klein c-muted">{info}</span>
                    <Icon name="play" groesse={16} className="c-icon-akzent" />
                  </button>
                );
              })}
            </span>
          </div>
        )}
      </section>

      <div className="c-oben">
        {anstehend.map((a) => {
          const tage = tageBis(a.datum, jetzt);
          const erledigt = heuteErledigt(profil.id, a.id, jetzt);
          const mods = a.module.map((id) => findeModul(id)).filter((m): m is Modul => !!m);
          const fokus = kartenAlle ? heutigerFokus(a, mods, kartenAlle, jetzt) : [];
          const vorbereitung = Math.round((mittel(mods, status) ?? 0) * 5);
          return (
            <section key={a.id} className="c-karte c-arbeit" aria-label={`Nächste Arbeit: ${a.titel}`}>
              <span className="c-label c-akzent">Nächste Arbeit</span>
              <div className="c-arbeit-kopf">
                {tage <= 1 ? (
                  <span className="c-countdown c-countdown-wort">{tage === 0 ? 'Heute' : 'Morgen'}</span>
                ) : (
                  <span className="c-countdown" aria-label={`noch ${tage} Tage`}>
                    {String(tage).padStart(2, '0')}
                  </span>
                )}
                <span className="c-arbeit-text">
                  <span className="c-arbeit-fach">{a.fach}</span>
                  <span className="c-muted">
                    {a.titel} · {wochentag(a.datum)}
                  </span>
                </span>
              </div>
              <span className="c-segmente fuenf" aria-hidden="true">
                {[0, 1, 2, 3, 4].map((i) => (
                  <span key={i} className={i < vorbereitung ? 'an' : ''} />
                ))}
              </span>
              <span className="c-label-text">
                Vorbereitung: {vorbereitung} von 5
                {erledigt ? ' · Tagesplan für heute geschafft' : fokus.length > 0 ? ` · Heute dran: ${fokus.map((f) => f.titel).join(' und ')}` : ''}
              </span>
              <div className="c-knoepfe">
                <button type="button" className={'knopf' + (erledigt ? '' : ' haupt')} onClick={() => onTagesplan(a.id)}>
                  {erledigt ? 'Noch eine Runde' : 'Tagesplan starten'}
                </button>
                <button type="button" className={'knopf' + (erledigt ? ' haupt' : '')} onClick={() => onProbe(a.id)}>
                  Probearbeit
                </button>
                {spickzettelSichtbar(a, jetzt) && (
                  <button type="button" className="knopf" onClick={() => onSpickzettel(a.id)}>
                    Spickzettel
                  </button>
                )}
              </div>
            </section>
          );
        })}

        {weiter && zuletzt && (
          <section className="c-karte c-weiter fach-thema" style={fachVars(weiter.fach)} aria-label="Weiterlernen">
            <span className="c-label">Weiterlernen</span>
            <span className="c-ueberschrift">{weiter.titel}</span>
            <span className="c-label-text">
              {weiter.fach} · {vorTagen(zuletzt.zeit, jetzt)}
            </span>
            <span className="c-zeile-zwischen c-label-text">
              <span>Fortschritt</span>
              <span className="c-fach-zahl">{Math.round((status[weiter.id]?.lernstand ?? 0) * 100)} %</span>
            </span>
            <span className="c-balken" aria-hidden="true">
              <span style={{ width: `${(status[weiter.id]?.lernstand ?? 0) * 100}%` }} />
            </span>
            <span className="c-text-klein">
              {(status[weiter.id]?.faellig ?? 0) > 0 ? `Dazu fällig: ${karten(status[weiter.id]!.faellig)} aus der Lernkartei` : 'Gerade nichts fällig – weiter mit neuen Aufgaben'}
            </span>
            <button type="button" className="c-weiter-knopf" onClick={() => onRunde(weiter.id)}>
              Weiter
            </button>
          </section>
        )}

        {belohnung && <TageszielKarte b={belohnung} heute={heute} onAbzeichen={onAbzeichen} />}
      </div>

      <section className="c-faecher" aria-label="Fächer">
        <div className="c-zeile-zwischen">
          <h2 className="c-ueberschrift-h2">Fächer</h2>
          {kommend.length > 0 && faecherSortiert.length > 1 && <span className="c-label-text">Sortiert nach: nächste Arbeit</span>}
        </div>

        {faecher.length === 0 && <p className="c-karte">Für Klasse {profil.klasse} gibt es noch keine Themen – die kommen bald!</p>}

        <div className="c-fach-raster">
          {faecherSortiert.map(({ fach, liste, arbeit }) => {
            const wert = mittel(liste, status);
            const faellig = liste.reduce((s, m) => s + (status[m.id]?.faellig ?? 0), 0);
            const tage = arbeit ? tageBis(arbeit.datum, jetzt) : null;
            const info = [`${liste.length} ${liste.length === 1 ? 'Modul' : 'Module'}`, tage !== null ? arbeitWann(tage) : liste.length === 1 ? liste[0].titel : ''].filter(Boolean).join(' · ');
            return (
              <button
                key={fach}
                type="button"
                className={'c-fach fach-thema' + (offenesFach === fach ? ' offen' : '')}
                style={fachVars(fach)}
                aria-expanded={liste.length > 1 ? offenesFach === fach : undefined}
                onClick={() => (liste.length === 1 ? onModul(liste[0].id) : setOffenesFach(offenesFach === fach ? null : fach))}
              >
                <span className="c-zeile-zwischen">
                  <span className="c-fach-name">{fach}</span>
                  {wert === null ? <span className="c-neu">NEU</span> : <span className="c-fach-zahl">{Math.round(wert * 100)} %</span>}
                </span>
                <span className="c-label-text">{info}</span>
                <span className={'c-label-text' + (faellig > 0 ? ' c-akzent-text' : '')}>{faellig > 0 ? `${karten(faellig)} fällig` : 'nichts fällig'}</span>
                {wert !== null && (
                  <span className="c-balken unten" aria-hidden="true">
                    <span style={{ width: `${wert * 100}%` }} />
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {offen && (
          <section className="c-karte c-modul-liste fach-thema" style={fachVars(offen.fach)} aria-label={`Module in ${offen.fach}`}>
            <span className="c-zeile-zwischen">
              <span className="c-label">
                {offen.fach} · {offen.liste.length} Module
              </span>
              <button type="button" className="c-leise c-klein-knopf" onClick={() => setOffenesFach(null)}>
                Schließen
              </button>
            </span>
            {offen.liste.map((m) => {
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
        )}
      </section>

      <footer className="c-fuss">
        <button type="button" className="c-leise c-klein-knopf" onClick={onSicherung}>
          <Icon name="speichern" groesse={18} />
          Datensicherung
          {sicherungFaellig(letzteSicherung(), jetzt) && <span className="c-akzent-text"> · {letzteSicherung() ? 'mal wieder sichern' : 'noch nie gesichert'}</span>}
        </button>
        <button type="button" className="c-leise c-klein-knopf" aria-expanded={alleNeuigkeiten} onClick={() => setAlleNeuigkeiten(!alleNeuigkeiten)}>
          Version {VERSION} · Was ist neu?
        </button>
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
