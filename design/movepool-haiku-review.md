# Move pool expansion #1: Haiku moveset review (2026-12-14)

10 Haiku agents, each given 10 random dex numbers (1-1000), proposed 20 moves each = **200 proposals**.

| Result | Count | Why |
|---|---|---|
| Accepted (v0.41) | 35 | Engine-ready, fills a type/role gap, renamed to original generic names |
| Parked: needs new mechanic | 84 | Protect, screens, entry hazards, stat reset, multi-hit, sleep/burn/paralysis/confusion, trapping, forced switch, two-turn/recharge, weather, taunt, stat swap/steal, item steal, fixed/HP-scaled damage, misc |
| Rejected: duplicate | 76 | Same as an existing move (e.g. 40-power priority, 50% heals, +2 DEF) or another proposal |
| Rejected: rule | 5 | Drain outside Grass/Bug/Ghost themes, Dark moves that poison, Dragon self-heal |

## Accepted moves (added_in 0.41)
| Move | Type | Cat | Pow | Acc | Effect |
|---|---|---|---|---|---|
| MEND | Normal | status | - | 100 | heal 50% |
| STOKE | Fire | status | - | 100 | SPA +2 |
| SEARING ARC | Fire | special | 85 | 90 | - |
| CINDER RAM | Fire | physical | 80 | 100 | 1/4 recoil |
| FORGE HAMMER | Fire | physical | 95 | 90 | user SPE -1 |
| MIST COAT | Water | status | - | 100 | SPD +2 |
| TIDE FLOW | Water | special | 80 | 100 | - |
| STEAM VENT | Water | special | 70 | 100 | 30% ACC -1 |
| TIDE TURN | Water | physical | 60 | 100 | pivot |
| ROOT CLASP | Grass | physical | 70 | 95 | drain 50% |
| SAP CHURN | Grass | special | 80 | 90 | drain 50% |
| SLOW SPORES | Grass | status | - | 90 | foe SPE -2 |
| VOLT RAM | Electric | physical | 90 | 100 | 1/3 recoil |
| WIRE SPOOL | Electric | special | 75 | 100 | 30% SPE -1 |
| SHOCK NET | Electric | status | - | 90 | foe SPE -2 |
| ICE TOLL | Ice | special | 75 | 95 | 20% frostbite |
| DEEP CHILL | Ice | status | - | 85 | frostbite (needs 3-line engine patch) |
| FROST ANCHOR | Ice | physical | 65 | 95 | foe SPE -1 |
| SAND CLOAK | Ground | status | - | 100 | EVA +1 |
| SHALE CHIP | Rock | physical | 50 | 100 | 30% DEF -1 |
| GRIT BLAST | Rock | special | 60 | 100 | 30% ACC -1 |
| HARD EDGE | Steel | physical | 75 | 100 | high crit |
| FILING SPRAY | Steel | special | 65 | 100 | 20% SPD -1 |
| GEAR GRIND | Steel | physical | 75 | 95 | 20% SPE -1 |
| BREAK GUARD | Fighting | physical | 75 | 100 | 30% DEF -1 |
| SHOVE OFF | Fighting | physical | 65 | 100 | pivot |
| SLIP AWAY | Dark | physical | 60 | 100 | pivot |
| GRAVE TOLL | Ghost | special | 70 | 100 | 30% SPA -1 |
| SCALE BREAKER | Dragon | physical | 100 | 85 | 1/3 recoil |
| MOON GLINT | Fairy | special | 50 | 100 | user SPD +1 |
| GLITTER SHOT | Fairy | special | 65 | 100 | 30% ACC -1 |
| MIND BLADE | Psychic | physical | 75 | 100 | high crit |
| HUSK BURST | Bug | physical | 90 | 90 | 1/3 recoil |
| SNIPE CUT | Bug | physical | 65 | 100 | high crit |
| FLY BY | Flying | physical | 60 | 100 | pivot |

Learnsets: tools/roster/movepool1.py (idempotent). Avg learnable moves per species 12.7 -> 15.8 (level-up 10.7 -> 12.4, Skill Seed 2.0 -> 3.5). Status moves only go to species of that type. Per-species access is dev data only.

## Parked for engine work (see source/data/battle-roadmap.md)
Most-proposed: screens (12), multi-hit (9), entry hazards (8), protect (6), stat reset (6), trapping/binding (6), burn (6), two-turn/recharge (6), sleep (4), paralysis (3), forced switch (3). Revisit as each mechanic lands; the review's best names are kept below as candidates.
Candidates: TACK STRIP / SHARD FIELD (hazards), WARD OFF (protect), MIRROR WALL / PRISM DOME (screens), CLEAR SLATE (stat reset), BLOW AWAY (forced switch), HUSH SONG (sleep), NUMB SPARK (paralysis), HOT BREATH (burn), PELT BARRAGE / NEEDLE RAIN (multi-hit), SEED TRAP (leech), EVEN SPLIT (HP average), FOCUS EDGE (crit setup), BELLY BOOST (HP-for-ATK).
