// Versionsnummer und „Was ist neu“ – die oberste Version ist die aktuelle.
// Bei jedem Hochladen: neue Version oben eintragen (und in package.json "version" anpassen,
// ein Test prüft, dass beides übereinstimmt).
// Nummern: 1.2 → 1.3 bei neuen Funktionen, 1.2.1 bei kleinen Korrekturen.
// Texte kurz und kindgerecht – die Kinder lesen das.

export type Neuigkeit = { version: string; datum: string; punkte: string[] };

export const NEUIGKEITEN: Neuigkeit[] = [
  {
    version: '1.6.0',
    datum: '2026-12-24',
    punkte: [
      'Entdecke die USA: Erst kommen kurze Karten mit Bildern, dann ein paar Fragen. Für jedes Kapitel gibt es einen Stempel in deinen Reisepass.',
      'Staaten-Karte: Tippe auf die 50 Staaten der USA oder such sie um die Wette.',
      'Allgemeinwissen: jeden Tag eine neue Frage und die Wissens-Leiter mit 15 Sprossen, 3 Leben und 3 Jokern.',
      'Duell zu zweit auf einem Gerät und Schätz-Profi: Wer liegt am nächsten dran?',
      'Tagesziel geschafft? Dann siehst du, was du heute gelernt hast und was als Nächstes passt.',
      'Neu in Klasse 4: Subtrahieren mit Übertrag, Deutschland-Check, Arbeit und Berufe.',
      'Die Statistik zeigt jetzt auch den Monat und das ganze Schuljahr.',
      'Für Eltern: Tagesziel, Pausen-Timer und YouTube-Ticket pro Kind einstellen. Das Ticket ist am Anfang aus.',
    ],
  },
  {
    version: '1.5.0',
    datum: '2026-12-21',
    punkte: [
      'Questlog gibt es jetzt auch für die Grundschule: Beim Profil kommt zuerst die Schulform, dann die passende Klasse.',
      'Grundschule: kürzere Runden mit 6 Aufgaben, größere Schrift und eine Vorlese-Taste bei jeder Aufgabe.',
      'Wochen-Check für die Grundschule: 8 Aufgaben zu dem, was du diese Woche geübt hast – mit Sternen statt Note.',
      '10 neue Themen für Klasse 4, zum Beispiel Kopfrechnen, schriftlich rechnen, Sachaufgaben, Längen und Wortbausteine.',
      'Große Zahlen darfst du mit Leerzeichen eintippen, zum Beispiel 537 000.',
      'Eltern können die Seiten aus dem Wochenplan eintragen. Dann zeigt die Startseite, was diese Woche in der Schule dran ist.',
    ],
  },
  {
    version: '1.4.0',
    datum: '2026-12-19',
    punkte: [
      'Die App heißt jetzt Questlog – mit neuem Symbol und einem Startbildschirm. Antippen überspringt ihn.',
      'Alles sieht neu aus: Karten mit schrägen Ecken, kräftige Knöpfe und neue Schriften.',
      '44 Abzeichen in deiner Vitrine – von Bronze bis Legendär, manche mit drei Stufen und ein paar geheime. Deine bisherigen Abzeichen bleiben erhalten.',
      'Neues Abzeichen? Dann gibt es eine große Freischalt-Animation, danach fliegt es in die Vitrine.',
      'Deine Serie läuft jetzt über Wochenenden, Feiertage und Ferien weiter.',
      'Hell oder Dunkel stellt jetzt jedes Kind für sich ein.',
    ],
  },
  {
    version: '1.3.0',
    datum: '2026-12-17',
    punkte: [
      '🎒 Abend-Check: Ab 16 Uhr fragt die Startseite „Was brauchst du morgen?“. Hak ab, was im Ranzen ist – mit eigener Serie und zwei neuen Abzeichen. Unter „Liste ändern“ legst du fest, was du pro Fach einpackst.',
      '📷 Lernzettel: Fotografiere Arbeitsblätter oder Hefteinträge und schick sie weiter. Daraus wird ein eigenes Modul, das du hier einliest.',
      '⏸️ Der Fokus-Timer schlägt jetzt nach 15 Minuten eine kurze Pause vor.',
      '📚 Neue Themen für Klasse 6 in vielen Fächern.',
    ],
  },
  {
    version: '1.2.0',
    datum: '2026-12-17',
    punkte: [
      '🌙 Neues Aussehen: dunkel, mit neuen Schriften, aufgeräumten Seiten und einem neuen App-Symbol. Hell gibt es weiter über den Knopf oben rechts.',
      '🎯 Tagesziel: Wie viele Minuten willst du jeden Tag üben? Die Startseite zeigt, wie weit du heute bist.',
      '🔥 Serie: Jeder Tag mit geschafftem Tagesziel zählt. Einen Tag pro Woche darfst du aussetzen.',
      '🏅 Abzeichen für echtes Können – zum Beispiel wenn Regeln sitzen oder die Probearbeit richtig gut war.',
      '💡 Tipps: Wenn du nicht weiterkommst, gibt es nach kurzem Nachdenken einen Tipp – bis zu zwei Hinweise, dann die Lösung. Mit Tipp zählt die Aufgabe halb.',
      '🎒 Stundenplan: Trag ein, welche Fächer du wann hast – die Startseite zeigt dann, was du für den nächsten Schultag üben kannst.',
      '🔒 Neu für Eltern: der Eltern-Bereich mit PIN – Lernzeit, Trefferquote, schwierige Regeln, Fokus-Timer und „Modul zurücksetzen“. Profile löschen geht nur noch mit der PIN.',
    ],
  },
  {
    version: '1.1.0',
    datum: '2026-12-17',
    punkte: [
      'Nach der Probearbeit siehst du jede Aufgabe: deine Antwort, die Lösung und „Nur Fehler“ zum Durchgehen.',
      'Frühere Probearbeiten kannst du dir jederzeit wieder ansehen.',
      'Zahlen im Lückentext werden großzügiger bewertet: 0,5 und 1/2 gelten beide.',
      'Neu: 🎓 Noten – trag die Note ein, sobald die Arbeit zurück ist. Mit Durchschnitt pro Fach.',
      'Geschriebene Arbeiten verschwinden ab 13 Uhr von der Startseite.',
      'Jedes Profil hat jetzt seine Klasse: Du siehst nur die Themen deiner Klasse. Profile kann man bearbeiten und löschen.',
      'Mit der Enter-Taste prüfen und weiter – ganz ohne Tippen auf den Bildschirm.',
      'Klassenarbeiten trägt jeder selbst im 📅 Kalender ein.',
      'Neu in Deutsch: Satzglieder und Attribute, Aussageweisen (Modus), Getrennt- und Zusammenschreibung, Inhaltsangabe und Charakterisierung.',
      '💾 Datensicherung (ganz unten): Sichere deinen Lernstand, damit nie etwas verloren geht.',
    ],
  },
  {
    version: '1.0.0',
    datum: '2026-12-15',
    punkte: [
      'Kalender für Klassenarbeiten mit automatischem Spickzettel',
      'Lernzeit: Wie lange hast du heute und diese Woche geübt?',
      'Probearbeiten sind jedes Mal anders.',
      '„Hatten wir noch nicht“ blendet Aufgaben aus, die ihr noch nicht hattet.',
      'Jede Regel und jedes Thema einzeln üben.',
    ],
  },
];

export const VERSION = NEUIGKEITEN[0].version;

const SCHLUESSEL = 'lernapp.gesehenVersion';

/** Neuigkeiten, die auf diesem Gerät noch nicht gezeigt wurden (nur die aktuelle Version). */
export function ungeseheneNeuigkeit(): Neuigkeit | null {
  try {
    return localStorage.getItem(SCHLUESSEL) === VERSION ? null : NEUIGKEITEN[0];
  } catch {
    return null;
  }
}

export function neuigkeitGesehen() {
  try {
    localStorage.setItem(SCHLUESSEL, VERSION);
  } catch {
    // Privater Modus o. Ä. – dann eben beim nächsten Mal wieder
  }
}
