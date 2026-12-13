# Monster Catcher – source

Build: `bash build.sh` → `build/MonsterCatcher.apk`.

## Map test (runs on every build)
`build.sh` runs `node tools/maptest.js web` after data generation. It loads the real game in headless Chromium (Playwright) and, for every map:
- finds every edge connection, door and spawn point;
- checks exit + arrival tiles are walkable (no trees/water/buildings/NPCs/trainers) and that each connection round-trips to the tile you left;
- pathfinds (ledges one-way) from every entry to every exit; flags unreachable exits and soft-locks;
- checks item sacks, hidden items, NPCs, trainers, signs and doors are reachable;
- walks the player across every connection and off every spawn in the engine.

Any FAIL stops the build. Report: `build/maptest-report.txt`. Emergency bypass: `SKIP_MAPTEST=1 bash build.sh`.
New maps are picked up automatically if they are in `AREAS` and use `exit()`; add new spawn points to the `entries` list in `staticCheck()`.
