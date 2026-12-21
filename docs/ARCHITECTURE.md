# Technische Architektur

## Stack
- PlayCanvas Engine (MIT)
- TypeScript (strict)
- Vite
- Blender für eigene Modelle
- glTF/GLB für Laufzeit-Assets
- IndexedDB für lokale Spielstände (später)
- GitHub Actions für Checks und Deployment

## Zielstruktur
- `src/engine`: Engine-Bootstrap, Renderer, Kamera, Input, Asset-Lader
- `src/game`: Spielzustand und Orchestrierung
- `src/world`: Biome, Zonen, Streaming, Interaktionspunkte
- `src/player`: Bewegung, Fähigkeiten, Status
- `src/creatures`: Kreaturen-Daten, KI, Bindung, Begleiter
- `src/combat`: Begegnungen, Fähigkeiten, Treffer und Status-Effekte
- `src/inventory`: Items, Ressourcen, Ausrüstung
- `src/building`: Baupläne, Platzierung, Basiszustand
- `src/quests`: Questdefinitionen und Fortschritt
- `src/ui`: HUD, Menüs und Dialoge
- `src/persistence`: Savegames und Migrationen
- `public/assets`: optimierte Laufzeit-Assets

## Renderer-Strategie
WebGL 2 ist der kompatible Basispfad. WebGPU-Funktionen dürfen nur progressiv und mit Fallback verwendet werden. Die Engine darf nicht direkt in Domänenmodelle durchsickern.

## Datengetriebene Inhalte
Kreaturen, Gegenstände, Rezepte, Quests und Biome sollen deklarativ definiert und zur Laufzeit validiert werden. Neue Inhalte sollen möglichst ohne neue Spielsysteme hinzufügbar sein.

## Performance
Zonen-/Chunk-Streaming, LODs, Instancing, komprimierte Texturen, Asset-Budgets und Profiling von Anfang an berücksichtigen.