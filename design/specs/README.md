# Sabalia build specs (DEV ONLY: spoilers)

One build thread = one file in `areas/`. Read **this file + your area file**, nothing else in `design/` unless the area file names it. Every design decision is already made here; if something is missing, pick the simplest option that fits and note it in the PR.
Checked by `python3 -I design/specs/check_specs.py` (ids, evolution levels, encounter sums, exit pairs, legal gym moves). Run it after editing a spec.

**Spoiler rule:** Rob reads PRs and thread replies. Never list there: which species learn or roll something, gym/league plans, hidden niches, story beats, legend details. Say "gym built and tested", not how it fights.

## Build order (one row = one thread)
| # | File | Opens | Needs |
|---|---|---|---|
| 0 | 00-engine | story beats, strategy keys, pods, badge slots | - |
| 1 | 01-canefield | Route 3 | 0 |
| 2 | 02-loxahatchee | Route 4 | 0 |
| 3 | 03-bigwater | town, gym 5th slot (Lunker) | 1, 2 |
| 4 | 04-cowpen | Route 9 | 3 |
| 5 | 05-ocala | Route 10 | 0 |
| 6 | 06-silverrun | town | 5 |
| 7 | 07-springrun | Route 11, 1 new line | 6 |
| 8 | 08-prairieton | town, gym 6th slot (Sinkhole) | 7 |
| 9 | 09-suwannee | Route 14, 1 new line | 8 |
| 10 | 10-falling-waters | dead end | 9 |
| 11 | 11-sugarsand | town | 9 |
| 12 | 12-river-of-grass | Route 15 | 3, 8 |
| 13 | 13-sawgrass | town, gym 7th slot (Fang) | 12 |
| 14 | 14-cypress-strand | dead end | 13 |
| 15 | 15-gold-coast | Route 16 | 8 |
| 16 | 16-tamiami | Route 17 | 13 |
| 17 | 17-neon-bay | town | 15, 16 |
| 18 | 18-overseas-bridges | Route 18 | 17 |
| 19 | 19-farthest-key | town, gym 8th slot (Sunset) | 18 |
| 20 | 20-league | league in Neon Bay | 19 |
| 21 | 21-great-sink | post-game, finale | 20 |
| 22 | 22-dry-tortugas | post-game | 20 |
| 23 | 23-storm-days | June-Nov storms | 15 |

Ship in order. An exit to an unbuilt area keeps a "closed" message; the later thread opens it on both sides.

## Per-area checklist
1. Fresh clone of `origin/main` (it is ahead of `/mnt/project-files/monster-catcher/source`), plus the signing key (see Old saves). Branch, never commit to main.
2. Draft the map as ROWS (`design/maps/lib.py` has a reachability check), render a preview (`design/maps/prev4.js`), **post the PNG to Rob and wait for his OK before shipping**. Do data and text while waiting.
3. Paste the JSON block from the area file into `source/data/*.json` via one idempotent script `source/tools/roster/<area>.py` (pattern: `starlight.py`).
4. Fill text with `TEXT-TEMPLATE.md` (Haiku can do this step).
5. Code: `build<Area>()` in game.js, `AREAS`, exits both sides, `RMAP.built`/`areas`, `RM_ROUTES` or `RM_SPURS`, `RM_BUILT_ROADS`, `SHOP_NAME`, `BADGES`/`BADGE_ORDER`/`RM_GYM` for gyms. Remove "(Coming soon!)" / closed lines that mention the area (grep its name).
6. Update species `home`: drop "not yet wild" for species now in a table.
7. Bump version (main + sim), run `source/build.sh` with all tests, open the PR.

## Old saves must keep working (Rob is mid-game with 2-3 badges)
1. **Same signing key.** Before any APK build, copy `/mnt/project-files/monster-catcher/source/debug.keystore` into `source/` (never commit it). Without it build.sh makes a new key, the APK won't install over Rob's, and uninstalling **erases the save**. Check that the new APK's certificate matches the last shipped one. Keep the package name and the page URL unchanged; versionCode only goes up.
2. **Only add.** Never rename, reuse or remove an id: area, species, move, ability, item, trainer, quest, badge, beat. Renaming a place changes its displayed text only.
3. **New save fields** are written in `monsterSave()`, given a default in `loadMonsters()` when missing, and reset for a new game. No existing field changes meaning.
4. **Old maps:** opening an exit may only turn blocked tiles into walkable ones. Don't move shipped pickups (saves store `area:x,y`); if one must move, add it to `legacyPickups`.
5. **Progress is by count.** Gates and beats use "at least n badges", never a specific badge, and only block the way in, never the way out. No gate on an area that is already open today.
6. **Nothing is missable.** Beats, quests and gifts for a lower badge count still work with more badges.
7. **Test every build:** `savetest.js` must pass, plus CONTINUE from a literal v0.47 save with 2 badges and one with 3, standing in each old area you edited. Team, boxes, bag, money, badges, quests, Index and position must be unchanged.

## Reading the JSON
- `exits`: `[side, first tile, other area, other side, its first tile]`; every exit is 2 tiles wide, tiles pair in order. N/S use x, E/W use y.
- `routes`: paste into monsters.json `routes` as is. `levels` only sets the spread and which evolved forms may be listed; `band` sets real levels.
- `trainers`: `id: [class, name, sprite, pay, team, hint]`. `hint` = what the `after` lines must tell the player. Place them yourself, sight 3-5, off the only path at least once per route.
- `gym`: leader + support. Pools list first-stage ids; `evolveFit` evolves them by level, so never set `underLevelOk`. **Last id in a pool is the ace.** `sets` only cover final forms; earlier stages use their level-up moves.
- `quests`: `id: [type, giver, giver's area, target, reward, idea]`. target = species id, item id, or `person@area`.
- `shop`: `extra` goes on top of the core five (seed_pod, herb_salve, herb_tonic, spark_bloom, cleanse_leaf). `items` are new items to create.
- `pickups` / `hidden`: item list; choose tiles in side pockets.

## Standing rules (short)
- Maps: branches, loops, one-way ledges, hidden pockets, no straight corridor. Exits match real compass directions.
- **No bypass (Rob, v0.49):** getting through a route must force the player through the maze, water and obstacles. Every way from entrance to exit crosses tall grass and passes at least one trainer's sight, ideally three; no open road or lane around them. Shortcuts are one-way ledges that only help on the way back. Put `noBypass: [entryTile, exitTile]` on the area so maptest enforces it.
- Every town: Inn (two floors), market with its own pod ($300), 1-3 quests, 6-10 talkers.
- Gym: 12x14 room, 3 support trainers, talk-only (sight 0), each hints at the plan after losing. Leader pay 60, support 30.
- Permanent held items cost $5000. Species in gym teams must not be wild next door.
- Every species: a fantastical feature, never a plain animal; Steel = grown plating, never an object.
- Move names and texts stay generic. No hidden abilities. Saves stay compatible: new keys only, never rename ids.
- Area ids used below are final (saves store them).
- Real place names stay out of the game. Five areas got in-game names: CYPRESS RIVER (Route 4), SANDPINE SCRUB (10), LONGLEAF TRAIL (14), CANAL TRAIL (17), LAST FORT (Dry Tortugas). Replace the old names on shipped signs when you open the area.
- Six badges = every gym north of the glades. Seven = plus Sawgrass Landing. Gates count badges, never which ones.

## Story in ten lines: "The Quiet Springs"
Light, no villain, never blocks a route except where a gate is named. Beats live in the area files under **Beat**; they fire in any gym order.
1. The Sprout Lab has been locked since day one: **Dr. Amaya** is "out collecting samples". Neighbor kid **Tully** (friendly rival, they/them) is looking for her too.
2. Her notes turn up along the way: lakes drop overnight, springs stop for an hour, then everything flows again.
3. Prairieton's campus works it out: all water in Sabalia is one body under the limestone, and something there has a pulse.
4. Six badges open the south: storm crews clear the Gold Coast bridge, and the airboats run.
5. In the glades and the Keys the same pulse moves tides and monsters. Tully battles you three times on the way.
6. The league's champion turns out to be Dr. Amaya. She was testing who could go down with her.
7. Post-game: the Great Sink. The pulse is the breathing of an old guardian that is waking, not dying.
8. Calm it (catch or beat it) and the springs run steady. Every town gets one new line about it.
