# Arbeitsregeln für KI-Agenten

## Produktziel
MegaMonsterMaster ist ein eigenständiges, hochwertiges 3D-Browser-Abenteuer. Es verbindet die breite Abenteuer- und Charakterprogression eines JRPG, das Sammeln und Trainieren origineller Kreaturen, eine geheimnisvolle postapokalyptische Welt sowie frei gestaltbare Basen.

## Architekturprinzipien
1. TypeScript strict; keine `any`-Typen ohne begründete Ausnahme.
2. Spielregeln und Zustandsmodelle von der Rendering-Schicht trennen.
3. PlayCanvas nur in `src/engine` und Rendering-Adaptern direkt importieren; Domänenlogik soll engine-agnostisch bleiben.
4. Datengetriebene Inhalte: Kreaturen, Items, Rezepte, Quests und Biome als validierbare Daten definieren.
5. Wiederverwendbare Komponenten statt monolithischer Dateien.
6. Asset-Quellen, Lizenzen und Optimierungsinformationen dokumentieren.
7. Keine großen Änderungen an fremden Dateien ohne vorherige Prüfung.
8. Vor Abschluss `npm run typecheck` und `npm run build` ausführen.

## Zusammenarbeit mehrerer KIs
- Jede KI arbeitet möglichst in einem eigenen Branch.
- Branch-Namen: `feat/<thema>`, `fix/<thema>`, `docs/<thema>`.
- Keine direkten parallelen Änderungen an derselben Datei.
- Änderungen über Pull Requests integrieren.
- PR-Beschreibung enthält Zweck, geänderte Systeme, Tests und bekannte Risiken.
- Vor Implementierung vorhandene Systeme und offene PRs prüfen.

## Performance-Ziele
- Browser-first und skalierbar für Desktop sowie Mobilgeräte.
- WebGL-2-kompatibler Basispfad; optionale WebGPU-Verbesserungen mit Fallback.
- Asset-Budgets und Profiling früh einführen.
- Große Welten in streambare Zonen/Chunks aufteilen.

## Stil und IP
- Eigenständige Welt, Kreaturen, Figuren, UI, Lore und visuelle Identität.
- Keine Pokémon-, Final-Fantasy-, Fallout- oder Minecraft-Figuren, Logos, Musik, Namen oder geschützte Assets kopieren.
- Genre-Einflüsse nur als abstrakte Designinspiration verwenden.