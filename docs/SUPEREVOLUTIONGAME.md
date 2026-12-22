# SuperEvolutionGame — Zellphase

Eigenständiges Browser-Evolutionsspiel, inspiriert von der Zellphase klassischer
Evolutions-Spiele (keine kopierten Assets, Namen oder Grafiken).

## Spielen
- Live: https://andrew2k-maker.github.io/MegaMonsterMaster-/superspore.html
- Repo: https://github.com/andrew2k-maker/MegaMonsterMaster- (öffentlich)

## Dateien
| Datei | Inhalt |
|---|---|
| `superspore.html` | HUD (obere Statusleiste), Start-/Ernährungswahl, Evolutions-Editor, Radar |
| `src/superspore.ts` | Komplette Spiellogik + PlayCanvas-3D-Szene |
| `src/superspore.css` | HUD-/UI-Design, Tiefenverlauf, Vignette, Analogstick-Anzeige |

## Lokal starten / prüfen
```bash
npm install
npm run dev        # dann /superspore.html öffnen
npm run typecheck
npm run build
```
Push auf `main` veröffentlicht automatisch per GitHub Pages
(`.github/workflows/pages.yml`).

## Spielregeln (nicht ohne Andrews Go ändern)
- **Lenkung:** unsichtbarer Analogstick überall — Druckpunkt wird Stick-Mitte,
  Ziehen = Richtung/Tempo, weit ziehen = Schub. Kein fester Joystick,
  keine Biss-Buttons. WASD/Pfeile funktionieren zusätzlich.
- **Angriff automatisch:** Rammen mit Tempo greift an; Zähne (Kiefer),
  Krallen und Stacheln verstärken den Rammtreffer.
- **Obere Statusleiste:** Gesundheit, Energie, Wachstum, DNA, Generation,
  Population, Ziel, Evolutions-Zeitstrahl.
- Ernährungswahl am Start: Pflanzen-/Alles-/Fleischfresser.
- Fressen → Wachstum + DNA; bei 100 % Wachstum Partner rufen →
  nächste Generation + Evolutions-Editor (7 Mutationen, sichtbar am Körper).
- Fortschritt in `localStorage` unter `superevolutiongame-v2`.

## Systeme im Code
- Nahrung (Pflanzen/Fleisch, pulsierend, Sensor-Anziehung), fliehende
  Beutezellen, beißende Räuber mit HP, Tiefen-Gigant (Bossräuber),
  goldene Nährstoffkugel (+2 DNA), Fress-Combo, Strömungen, Radar.
- Grafik: PlayCanvas, ACES-Tonemapping, sRGB, linearer Tiefennebel,
  Korallen/Kristalle/Felsen/Seesterne, Quallen, Fischschwarm,
  Bodenschatten, Zell-Aura + Punktlicht, Boost-FOV.
- Sound: WebAudio-Oszillatoren, keine Audiodateien.

## Für andere KIs (z. B. Manus)
- Vor Änderungen aktuellen `main`-Stand ziehen (mehrere KIs arbeiten hier).
- Nur die drei SuperEvolutionGame-Dateien anfassen, außer Andrew sagt anderes.
- Nach Änderungen `npm run typecheck` und `npm run build` laufen lassen.
- Keine Kosten, keine kostenpflichtigen Dienste, nur Free-Tier.
