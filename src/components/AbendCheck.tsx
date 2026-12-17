// Abend-Check auf der Startseite: ab 16 Uhr vor jedem Schultag „Was brauchst du morgen?“ zum Abhaken.
// Die Sachen pro Fach legt das Kind selbst fest („Liste ändern“).
import { useEffect, useState } from 'react';
import { abendJetzt, abendSerie, allesAbgehakt, checkPunkte, sachenFuer, setzeSachen, vorschlagSachen } from '../lib/abendcheck';
import { alleArbeiten } from '../lib/content';
import { abendChecksVon, speichereAbendCheck, type AbendCheck as Check, type Profil } from '../lib/db';
import { fachVars } from '../lib/faecher';
import { Icon } from './Icon';

type Props = {
  profil: Profil;
  jetzt: number;
  onProfilAendern: (p: Profil) => void;
  /** Wenn der Check fertig wurde (z. B. um Abzeichen neu zu prüfen) */
  onFertig: () => void;
};

export function AbendCheck({ profil, jetzt, onProfilAendern, onFertig }: Props) {
  const abend = abendJetzt(profil.stundenplan, jetzt);
  const [check, setCheck] = useState<Check | null>(null);
  const [serie, setSerie] = useState(0);
  const [aendern, setAendern] = useState(false);
  const [zu, setZu] = useState(false);
  const [neu, setNeu] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!abend) return;
    let aktiv = true;
    abendChecksVon(profil.id).then((liste) => {
      if (!aktiv) return;
      const da = liste.find((c) => c.datum === abend.datum);
      const heute = da ?? { profilId: profil.id, datum: abend.datum, abgehakt: [] };
      // Gleich speichern: so sehen die Eltern, ab wann es den Check gibt und welche Abende offen blieben
      if (!da) speichereAbendCheck(heute);
      setCheck(heute);
      const erledigt = new Set(liste.filter((c) => c.fertig).map((c) => c.datum));
      setSerie(abendSerie(erledigt, profil.stundenplan, abend.datum).laenge);
    });
    return () => {
      aktiv = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profil.id, profil.stundenplan, abend?.datum]);

  if (!abend || !check) return null;

  const arbeiten = alleArbeiten().filter((a) => a.datum === abend.morgen);
  const punkte = checkPunkte(abend.faecher, profil.packliste, arbeiten);
  const fertig = !!check.fertig;
  const anzahl = punkte.filter((p) => check.abgehakt.includes(p.id)).length;

  const umschalten = (id: string) => {
    const abgehakt = check.abgehakt.includes(id) ? check.abgehakt.filter((x) => x !== id) : [...check.abgehakt, id];
    const jetztFertig = allesAbgehakt(punkte, abgehakt);
    // Einmal fertig bleibt fertig – auch wenn danach noch etwas abgewählt wird
    const neuCheck: Check = { ...check, abgehakt, fertig: check.fertig ?? (jetztFertig ? Date.now() : undefined) };
    setCheck(neuCheck);
    speichereAbendCheck(neuCheck);
    if (jetztFertig && !check.fertig) {
      setSerie((s) => s + 1);
      onFertig();
    }
  };

  const sachenSpeichern = (fach: string, sachen: string[]) => onProfilAendern({ ...profil, packliste: setzeSachen(profil.packliste, fach, sachen) });

  if (fertig && zu) return null;

  return (
    <section className={'c-karte abend-check' + (fertig ? ' fertig' : '')} aria-label="Abend-Check">
      <div className="abend-kopf">
        <span className="c-label c-akzent">Abend-Check</span>
        {serie > 0 && (
          <span className="c-label-text abend-serie">
            <Icon name="ziel" groesse={16} /> {serie} {serie === 1 ? 'Abend' : 'Abende'} am Stück
          </span>
        )}
      </div>

      {fertig ? (
        <>
          <p className="abend-titel">
            <Icon name="haken" groesse={22} className="abend-ok" /> Ranzen gepackt – alles bereit für morgen!
          </p>
          <div className="c-knoepfe">
            <button type="button" className="c-leise" onClick={() => setZu(true)}>
              Ausblenden
            </button>
          </div>
        </>
      ) : (
        <>
          <p className="abend-titel">Was brauchst du morgen?</p>
          <p className="c-label-text c-ohne-rand">
            Morgen: {abend.faecher.join(', ')} · {anzahl} von {punkte.length} abgehakt
          </p>
          {arbeiten.map((a) => (
            <p key={a.id} className="c-hinweis-zeile abend-arbeit">
              <Icon name="warnung" groesse={18} /> Morgen schreibst du die {a.fach}-Arbeit: {a.titel}. Viel Erfolg!
            </p>
          ))}
        </>
      )}

      {!fertig && !aendern && (
        <div className="abend-gruppen">
          <Gruppe titel="Allgemein" punkte={punkte.filter((p) => !p.fach)} abgehakt={check.abgehakt} onKlick={umschalten} />
          {abend.faecher.map((f) => (
            <Gruppe key={f} titel={f} fach={f} punkte={punkte.filter((p) => p.fach === f)} abgehakt={check.abgehakt} onKlick={umschalten} />
          ))}
        </div>
      )}

      {aendern && (
        <div className="abend-gruppen">
          <p className="c-label-text c-ohne-rand">Was packst du für jedes Fach ein? Das gilt dann für jeden Abend.</p>
          {abend.faecher.map((f) => {
            const sachen = sachenFuer(f, profil.packliste);
            const hinzu = () => {
              if (!neu[f]?.trim()) return;
              sachenSpeichern(f, [...sachen, neu[f]]);
              setNeu({ ...neu, [f]: '' });
            };
            return (
              <div key={f} className="abend-gruppe fach-thema" style={fachVars(f)}>
                <span className="abend-fach">
                  <span className="c-quadrat" />
                  {f}
                </span>
                <ul className="abend-sachen">
                  {sachen.map((s) => (
                    <li key={s}>
                      <span>{s}</span>
                      <button type="button" className="c-leise c-icon-knopf" aria-label={`${s} entfernen`} onClick={() => sachenSpeichern(f, sachen.filter((x) => x !== s))}>
                        <Icon name="kreuz" groesse={18} />
                      </button>
                    </li>
                  ))}
                </ul>
                <div className="abend-neu">
                  <input
                    type="text"
                    className="eingabe"
                    value={neu[f] ?? ''}
                    placeholder="z. B. Wörterbuch"
                    aria-label={`Neue Sache für ${f}`}
                    maxLength={40}
                    onChange={(e) => setNeu({ ...neu, [f]: e.target.value })}
                    onKeyDown={(e) => e.key === 'Enter' && hinzu()}
                  />
                  <button type="button" className="c-neben" onClick={hinzu}>
                    Hinzufügen
                  </button>
                </div>
                {sachen.join('|') !== vorschlagSachen(f).join('|') && (
                  <button type="button" className="c-leise c-klein-knopf" onClick={() => sachenSpeichern(f, vorschlagSachen(f))}>
                    Vorschlag wiederherstellen
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {!fertig && (
        <div className="c-knoepfe">
          <button type="button" className="c-leise" onClick={() => setAendern(!aendern)}>
            {aendern ? 'Fertig mit Ändern' : 'Liste ändern'}
          </button>
        </div>
      )}
    </section>
  );
}

function Gruppe({ titel, fach, punkte, abgehakt, onKlick }: { titel: string; fach?: string; punkte: { id: string; text: string }[]; abgehakt: string[]; onKlick: (id: string) => void }) {
  if (punkte.length === 0) return null;
  return (
    <div className={'abend-gruppe' + (fach ? ' fach-thema' : '')} style={fach ? fachVars(fach) : undefined}>
      <span className="abend-fach">
        {fach && <span className="c-quadrat" />}
        {titel}
      </span>
      {punkte.map((p) => (
        <label key={p.id} className="haken abend-punkt">
          <input type="checkbox" checked={abgehakt.includes(p.id)} onChange={() => onKlick(p.id)} />
          <span>{p.text}</span>
        </label>
      ))}
    </div>
  );
}
