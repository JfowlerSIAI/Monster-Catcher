# Contributing

Standing rules:

1. **Map test must pass.** `build.sh` runs `tools/maptest.js` (every warp/entry/exit walkable, round-trips, reachable) and `tools/shoptest.js`. A failing build does not ship. `SKIP_MAPTEST=1` is for local emergencies only, never for a shipped APK. New spawn points go in `entries` in `staticCheck()`.
2. **Version numbers are never reused.** Any change after an APK is shipped bumps `versionName` + `versionCode` in `source/AndroidManifest.xml` and the version text in `web/game.js` (e.g. 0.26.10 → 0.26.11). Battle sim: bump `battle-sim/AndroidManifest.xml` the same way.
3. **Original IP only.** Inspired by classic monster-catchers, but no copied names, monsters, characters, art, music, maps or coined move names. Generic move names (Tackle, Quick Attack) are fine. Third-party art must be CC0 (or compatible) and listed in `source/CREDITS.txt`.
4. **Keep saves compatible.** Don't break existing save data; master Index IDs in `data/monsters.json` are fixed. Moves can be rebalanced, never removed.
5. **Master data lives in `source/data/*.json`.** `web/data.js` is generated — edit the JSON, then build.
6. **UI rule:** A always confirms / digs deeper, B always backs out.
7. **No secrets in the repo:** no keystores, API keys (`GEMINI_API_KEY` / `OPENAI_API_KEY` come from your environment), or personal info.

8. **Spoiler/dev-only data stays out of the repo.** Line niches, per-species access to future mechanics (hazards, weather, screens, Hand Off, etc.), and per-gym-leader plans live in gitignored `private/` folders (`source/data/private/`, `design/private/`). `build_data.py` merges `source/data/private/niches.json` when present. If `monsters.json` ever gains `niche` fields, run `python3 -I source/tools/split_private.py source` before committing.

Work on a branch and open a pull request.
