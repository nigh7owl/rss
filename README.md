# RSS 📰

Ein kleiner RSS-Leser im schlichten Stil von [Books](https://github.com/nigh7owl/books). Er ruft deine Feeds regelmäßig ab, zeigt die Meldungen Tag für Tag und schickt jeden Tag eine **Zusammenfassung aller Meldungen als Markdown-Datei an Books** – über die Schnittstelle „Quellen und Webclipper“, die Books schon hat. Keine Datenbank, keine Konten: ein paar JSON-Dateien im Datenordner.

## Funktionen

- **Feeds abonnieren:** RSS 2.0, RSS 1.0 (RDF) und Atom. Statt der Feed-Adresse reicht auch die Adresse der Webseite, wenn sie auf ihren Feed verweist.
- **Kategorien:** Jeder Feed kann einer Kategorie angehören (z. B. „Nachrichten“, „Technik“). Tagesansicht, Feed-Liste und Zusammenfassung sind danach gegliedert; links lässt sich der Tag auf eine Kategorie beschränken.
- **Feeds bearbeiten:** eigener kurzer Name statt des langen Titels aus dem Feed, Kategorie, ob der Feed in die Zusammenfassung kommt und ob sein Volltext mitgeht.
- **Tagesansicht:** alle Meldungen eines Tages – **nach Feeds** (einklappbar) oder **nach Uhrzeit**, **kompakt** oder **mit Kurztext** (die Wahl merkt sich der Browser); links Kategorien und die letzten Tage, rechts die Aktionen und Feeds mit Fehlern. Vor- und zurückblättern, „Heute“.
- **Volltext:** Liefert ein Feed den ganzen Artikel mit (`content:encoded` bzw. Atom `content`), lässt er sich in RSS lesen (Symbol rechts neben der Meldung) und auf Wunsch je Feed mit an Books schicken. Artikelseiten selbst ruft RSS nicht ab.
- **An Books senden:** **automatisch** – einmal am Tag zur eingestellten Uhrzeit (Standard 23:30; dabei auch der Vortag, falls nach dem letzten Versand noch etwas kam) oder **alle x Stunden** (der laufende Tag, beim ersten Mal nach Mitternacht auch der Vortag) – eingeschaltet, sobald Adresse und Schlüssel eingetragen sind. Oder von Hand je Tag. Eine Markdown-Datei je Tag. Books speichert nur, wenn sich etwas geändert hat; der vorige Stand bleibt im Versionsverlauf der Seite.
- **Ordnung in Books:** im Regal der Quelle ein **Buch je Jahr**, darin ein **Kapitel je Monat** und eine **Seite je Tag**, alles in der richtigen Reihenfolge.
- **Im Tagebuch von Books:** Die Zusammenfassung trägt `daily: JJJJ-MM-TT` – ist in Books „Quellen im Tagebuch“ an, erscheint sie in der täglichen Notiz.
- **Markdown herunterladen** und als Vorschau ansehen, genau so, wie es an Books geht.
- Abruf alle 30 Minuten (einstellbar), mit ETag/Last-Modified; alte Meldungen werden nach 60 Tagen (einstellbar) entfernt.
- **Schlichte Oberfläche** wie Books: Graustufen, Hell/Dunkel/Automatisch über das Paletten-Symbol, mobile Ansicht.

## Installation & Start

Voraussetzung: [Node.js](https://nodejs.org/) 20 oder neuer.

```bash
npm install
```

```bash
npm start
```

Danach ist RSS unter <http://localhost:3001> erreichbar. Die Daten liegen in `./data`.

### Optionen

```
rss [Datenordner] [Optionen]

  -p, --port <port>        Port (Standard: 3001, Umgebung RSS_PORT)
      --host <adresse>     Adresse (Standard: 127.0.0.1, für alle: 0.0.0.0, Umgebung RSS_HOST)
      --senden [Tag]       Feeds abrufen, den Tag (Standard: heute) an Books senden und beenden
  -h, --help               Diese Hilfe
```

Datenordner: Standard `./data` (Umgebung `RSS_DATA`). Mit `RSS_PASSWORD` fragt der Browser nach einem Passwort (HTTP-Basic, Benutzername beliebig) – sinnvoll, sobald RSS nicht nur auf `127.0.0.1` läuft.

`--senden` passt zu einem eigenen Zeitplan (cron, Aufgabenplaner der NAS), wenn RSS nicht dauerhaft läuft:

```bash
node bin/rss.js /pfad/zu/daten --senden
```

## Mit Books verbinden

1. In Books unter **Konto → Quellen und Webclipper** eine neue **Quelle** anlegen, z. B. „RSS“. Der Zielordner ist dann das Regal „RSS“ (später änderbar). Den Schlüssel (`books_…`) kopieren – Books zeigt ihn nur einmal.
2. In RSS unter **Einstellungen** die Adresse von Books (z. B. `http://nas:3000`) und den Schlüssel eintragen, speichern, „Verbindung zu Books prüfen“.
3. Fertig: Ab jetzt geht jeden Tag um 23:30 die Zusammenfassung an Books (Uhrzeit und Schalter unter *Zeitplan*). Auf einer Tagesseite schickt „An Books senden“ einen Tag sofort.

Die Datei landet unter `RSS/2026/11 November/2026-11-20 Tageszusammenfassung.md`. Books zeigt das so:

```
RSS                         ← Regal (Zielordner der Quelle)
├── 2025                    ← Buch je Jahr
└── 2026
    ├── Oktober             ← Kapitel je Monat (Ordner „10 Oktober“, sortiert nach der Zahl)
    └── November
        ├── Dienstag, 3. November 2026   ← Seite je Tag (sortiert über order = Tag im Monat)
        └── Freitag, 20. November 2026
```

Läuft Books ohne Regale (`--no-shelves`), ist der Zielordner das Buch und Jahre und Monate sind Kapitel. Der Pfad im Zielordner ist einstellbar (Platzhalter `{jahr}`, `{monat}`, `{monatsname}`, `{tag}`, `{datum}`). Eine Datei sieht so aus:

```markdown
---
title: "Freitag, 20. November 2026"
order: 20
daily: 2026-11-20
tags:
  - rss
meldungen: 3
feeds: 2
---

**3 Meldungen** aus 2 Feeds – Nachrichten 2 · Technik 1

## Nachrichten

### Tagesschau

- **[Wetter: Erster Schnee in den Alpen](https://www.tagesschau.de/…)** · 05:40  
  Oberhalb von 1200 Metern fällt am Wochenende Schnee.

- **[Bundestag beschließt Haushalt für 2027](https://www.tagesschau.de/…)** · 08:30

## Technik

### heise online

- **[Node.js 26 erschienen](https://www.heise.de/…)** · 07:30  
  Die neue Version bringt einen schnelleren Test-Runner …
```

Ohne Kategorien entfällt die oberste Ebene (`## Feed`). Ist bei einem Feed „Volltext an Books“ an, folgt nach der Liste je Meldung mit Volltext ein eigener Abschnitt (`#### Titel`, Uhrzeit, Text als Markdown).

`source` und `source_updated` ergänzt Books beim Speichern. Die Seite ist in Books schreibgeschützt (sie gehört der Quelle); mit „Eigene Adresse“ in den Einstellungen zeigt Books „Original öffnen“ mit einem Link zurück auf den Tag in RSS. Zeichen, die Books als Markdown oder Obsidian-Syntax lesen würde (`#tag`, `[[…]]`, `$…$` …), werden in Titeln und Kurztexten entschärft.

## Docker

```bash
mkdir -p data
```

```bash
docker compose up -d
```

RSS ist dann unter <http://localhost:3001> erreichbar, die Daten liegen in `./data`. Anpassen über eine Datei `.env` neben der `compose.yaml`:

```dotenv
RSS_DIR=/pfad/zu/rss-daten
RSS_PUBLISH=127.0.0.1:3001
RSS_UID=1026
RSS_GID=100
RSS_TZ=Europe/Berlin
RSS_PASSWORD=
```

Der Container läuft als `RSS_UID:RSS_GID` (Standard 1000:1000); diesem Benutzer muss `RSS_DIR` gehören. Darf RSS dort nicht schreiben, zeigt jede Seite einen Hinweis mit dem Benutzer, als der RSS läuft – Änderungen gingen sonst beim Neustart verloren. Abhilfe z. B. `sudo chown -R 1026:100 /pfad/zu/rss-daten` oder `RSS_UID`/`RSS_GID` passend setzen. Laufen Books und RSS in derselben Compose-Umgebung, ist die Adresse von Books der Dienstname, z. B. `http://books:3000`.

## Daten

| Datei | Inhalt |
| --- | --- |
| `settings.json` | Einstellungen, auch Adresse und Schlüssel für Books (Rechte 0600) |
| `feeds.json` | abonnierte Feeds mit Abrufstatus, Name, Kategorie und Schaltern |
| `items.json` | Meldungen der aufbewahrten Tage (mit Volltext, sofern der Feed ihn liefert) |
| `sends.json` | wann welcher Tag an Books ging (und Fehler) |

## Datenschutz und Sicherheit

- RSS verbindet sich nur mit deinen Feeds und deinem Books – keine Telemetrie, keine Schriften oder Skripte von fremden Servern.
- Standardmäßig nur auf `127.0.0.1` erreichbar; für das Heimnetz `--host 0.0.0.0` und `RSS_PASSWORD` setzen.
- Formulare nehmen nur Anfragen von RSS selbst an (Schutz vor fremden Seiten), eine Content-Security-Policy erlaubt nur eigene Skripte, Texte aus Feeds werden nie als HTML ausgegeben.
- Der Schlüssel für Books wird nie angezeigt und nie an eine geänderte Adresse geschickt. Ohne HTTPS geht er im Klartext über das Netz.

## Entwicklung

```bash
npm test
```

| Datei | Inhalt |
| --- | --- |
| `src/feeds.js` | Feeds abrufen und lesen (RSS, RDF, Atom), Feed-Suche in Webseiten |
| `src/summary.js` | Tageszusammenfassung als Markdown, Gliederung nach Kategorie und Feed |
| `src/fulltext.js` | Volltext: HTML aus dem Feed → sicheres HTML und Markdown |
| `src/books.js` | Anbindung an Books (`/api/sources`) |
| `src/service.js` | Abrufen, Aufräumen, Zeitplan |
| `src/store.js` | JSON-Dateien, Einstellungen prüfen |
| `src/days.js` | Tage und Uhrzeiten in der Zeitzone |
| `src/views.js`, `public/style.css` | Oberfläche im Stil „Schlicht“ von Books |
| `src/app.js` | Express-Routen |

Projektregeln und Ideen: [`docs/projekt.md`](docs/projekt.md).
