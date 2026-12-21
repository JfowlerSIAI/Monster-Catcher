# 14. Cypress Strand (dead end)
`strand` 36x32, west of Sawgrass Landing by boat. Drowned forest, orchids high in the trees, very dark.

**Map.** Enter east by jetty. Knee-deep swamp maze under solid cypress; light shafts mark the true path by day, glowing orchids mark it at night (`AREA.glow`). One loop with a fallen-log ledge back. Deep in the west: Dr. Amaya's field camp on a hummock.
```json
{"id": "strand", "name": "CYPRESS STRAND", "size": [36, 32], "exits": [["E", 12, "sawgrass", "W", 20]],
 "routes": {"strand": {"name": "CYPRESS STRAND", "levels": [32, 38], "band": [26, 75],
  "day": [[170, 30], [52, 20], [50, 20], [116, 15], [132, 10], [120, 5]],
  "night": [[170, 25], [169, 20], [120, 20], [54, 20], [9, 15]]}},
 "trainers": {
  "orla": ["ORCHID HUNTER", "Orla", "keeper", 38, [[108, 37], [101, 37]], "the ghost flower only opens after dark"],
  "pike": ["SWAMP WALKER", "Pike", "hiker", 38, [[155, 37], [96, 37], [81, 37]], "follow the light, day or night"]},
 "beats": {"b8_camp": {"area": "strand", "person": "Field camp", "need": {"badges": 6, "beats": ["b7_high"]}, "battle": null, "gist": "An object, not a person (use a tent/sign sprite). Kettle still warm. Her notebook: a drawing of a long shape curled under all of Sabalia, and one line: 'Not sick. Waking up. It will need someone calm.' Gives 1 keystone."}},
 "pickups": ["grand_remedy", "herb_elixir"], "hidden": ["last_leaf"]}
```
**Signs:** jetty (CYPRESS STRAND, boats back at dawn). **Talk:** 1 boatman at the jetty: a lady scientist went in humming and came out grinning.
