# MegaMonsterMaster

Ein eigenständiges 3D-Monster-RPG für den Browser: klassisches Abenteuergefühl mit Heimatort, Rivalität, Regionen und großen Entdeckungen – verbunden mit postapokalyptischer Erkundung, taktischen Kreaturenkämpfen und kreativem Basisbau.

## SuperEvolutionGame — Zellphase
Eigenständiges Evolutions-Browserspiel (Urzelle im Urmeer: fressen, wachsen,
DNA sammeln, mutieren, Partner finden). Live spielen:
https://andrew2k-maker.github.io/MegaMonsterMaster-/superspore.html
Details, Dateien und Regeln für andere KIs: [docs/SUPEREVOLUTIONGAME.md](docs/SUPEREVOLUTIONGAME.md)

## Aktueller Prototyp
- PlayCanvas Engine + TypeScript + Vite
- Third-Person-Kamera
- WASD-Bewegung und Shift-Sprint
- Kleine überwucherte Testregion mit Ruinen, Wasserlauf und Signalfragment
- Eröffnungswahl des dauerhaften Hauptbegleiters: Hund oder Katze
- Erste 3D-Begleiterdarstellung, die dem Spieler folgt
- Spieler- und Begleiternamen mit lokaler Profilspeicherung
- Erste Wildtier-Begegnung mit einem Fuchs: Vertrauen über E aufbauen, Leine mit L ruhig halten (kurze Haltephase), anschließend benennen
- Meridian-Signalfragment mit E untersuchen und Fund lokal speichern
- Bewegungsgrenzen für das Testgebiet und kompaktere mobile HUD-Darstellung
- Mira-Tal-NPC mit mehrstufigem Eröffnungsdialog und gespeicherter Quest
- Tiermenü mit T öffnen, Tiere zwischen aktivem Team und Refugium verschieben
- Erstes rundenbasiertes Begleitertraining gegen eine Meridian-Drohne: Pfotenstoß, Deckung, Bindung stärken, Gegnerzug und gespeicherter Sieg
- Erste Interaktion mit E

## Lokal starten
```bash
npm install
npm run dev
```
```bash
npm run typecheck
npm run build
```

## Story-Prämisse
Der Spieler lebt in Dämmerhain, einer Grenzsiedlung am Rand des Grünen Beckens. Als das Saatarchiv ausfällt, erwacht ein Signal aus einer vergessenen Anlage. Die Suche nach seiner Quelle führt zu den Geheimnissen des alten Meridian-Netzwerks und zu Kreaturen, die eine besondere Verbindung zu ihm haben.

## Begleiter- und Kreaturenstil
Zu Beginn wählt der Spieler einen Hund oder eine Katze als dauerhaften, nicht sammelbaren Hauptbegleiter. Weitere Kreaturen orientieren sich überwiegend an echten Tierarten und bleiben in Körperbau und Verhalten klar tierisch erkennbar. Fantastische Elemente werden sparsam und nachvollziehbar eingesetzt.

## Begleitertraining
Nach dem Bergen des Meridian-Fragments kannst du bei der Trainingsdrohne im Grünen Becken mit E ein rundenbasiertes Training starten. Pfotenstoß verursacht Schaden, Deckung reduziert den nächsten Treffer und Bindung stärken regeneriert einmalig 10 HP. Ein Sieg wird lokal gespeichert; nach einer Niederlage kannst du das Training erneut versuchen.

## Eröffnungsquest und Tiermenü
Sprich mit Mira Tal (E), um den ersten Auftrag zu erhalten. Danach untersuchst du das Meridian-Fragment. Der Questfortschritt wird lokal gespeichert. Das Tiermenü öffnest du mit T; mit Esc schließt du es. Dort kannst du zusätzliche Tiere zwischen Team und Refugium tauschen.

## Tierverwaltung
Das aktive Team bietet Platz für maximal drei zusätzliche Tiere neben dem dauerhaften Hauptbegleiter. Weitere erfolgreich gezähmte Tiere werden im Tierrefugium verwaltet. Die zugehörige Teamlogik liegt in `src/game/systems/animalRoster.ts`.

## Grundsatz
Eigene Figuren, Kreaturen, Namen, Welt, Dialoge, Musik und Assets. Genre-Inspirationen werden nicht als konkrete geschützte Inhalte kopiert.
