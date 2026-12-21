# Technische Architektur

## Stack
PlayCanvas Engine 2.x, TypeScript strict, Vite, Blender und GLB/glTF. GitHub ist die Quelle der Wahrheit.

## Zielmodule
- engine/: Engine-Bootstrap, Renderer, Kamera, Input, Asset-Lader
- world/: Regionen, Streaming, Interaktionen, Tageszeit/Wetter
- player/: Bewegung, Interaktion, Inventar
- creatures/: Definitionen, KI, Bindung, Team, Wachstum
- combat/: Encounter, Turn Manager, Fähigkeiten, Status
- quests/: Questzustände, Dialoge, Trigger
- crafting/: Ressourcen, Rezepte, Bauplatzierung
- save/: versionierte Savegames
- ui/: HUD, Menüs, Dialoge, Team- und Inventaransichten
- data/: deklarative Inhaltsdefinitionen ohne Engine-Abhängigkeit

## Regeln
- Gameplay-Regeln möglichst unabhängig von PlayCanvas halten.
- Kreaturen, Items, Fähigkeiten, Dialoge und Quests datengetrieben definieren.
- Assets asynchron laden; große Regionen in Zellen/Chunks aufteilen.
- Vegetation und wiederholte Objekte instanzieren.
- Savegames versionieren und Migrationen vorsehen.
- Früh auf schwächeren Mobilgeräten profilieren.
- WebGL 2 als Kompatibilitätsbasis; WebGPU nur progressiv mit Fallback.

## Vertical Slice
1. Player Controller + Kamera + Testregion.
2. Interaktion + Dialog + Questzustand.
3. Erste Kreatur mit Follow-AI und Bindungsquest.
4. Encounter und rundenbasierter Kampf.
5. Inventar, Sammeln, Crafting.
6. Save/Load.
7. Bauen und Ausbau des Heimatlagers.
8. Story-Dungeon und Boss.
