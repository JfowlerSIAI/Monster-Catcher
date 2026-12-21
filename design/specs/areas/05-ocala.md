# 5. Ocala Scrub (Route 10)
`scrub` 40x56. Starlight City north to Silverrun. In-game name **SANDPINE SCRUB**. White sand, short twisted pines, very quiet.

**Map.** Old dunes: long north-south ridges with ledges, so east-west moves are one-way until you find the gaps. Antlion pits (sand circles with a boulder rim) as obstacles. Spider hollow in the southwest: dead-end grass pocket with a good item. Fire tower in the middle, visible from everywhere. North end: sand gives way to oaks and a first tiny spring pool. Open Starlight's north road.

```json
{"id": "scrub", "name": "SANDPINE SCRUB", "size": [40, 56], "exits": [["S", 10, "starlight", "N", 10], ["N", 24, "silverrun", "S", 16]],
 "routes": {"scrub": {"name": "SANDPINE SCRUB", "levels": [22, 28], "band": [19, 55],
  "day": [[80, 20], [82, 20], [64, 20], [84, 15], [58, 15], [56, 10]],
  "night": [[86, 30], [84, 20], [80, 20], [82, 15], [9, 15]]}},
 "trainers": {
  "burt": ["FIRE LOOKOUT", "Burt", "ranger", 30, [[77, 27], [5, 27]], "from the tower you can see gaps in the ridges"],
  "ivy": ["BUG HUNTER", "Ivy", "bugkid", 26, [[32, 26], [50, 27], [67, 27]], "round pits in the sand are traps, walk the rim"],
  "moss": ["CAMPER", "Moss", "girl", 28, [[107, 27], [90, 28]], "the singing at night comes from one very shy bug"],
  "dunn": ["HIKER", "Dunn", "hiker", 30, [[154, 27], [62, 28]], "these dunes were beaches when the sea was higher"]},
 "pickups": ["herb_elixir", "full_bloom", "skill_burrow_strike"], "hidden": ["last_leaf", "orbit_pod"]}
```
**Signs:** south and north (ROUTE 10), tower (FIRE TOWER 6), bears (keep your lunch closed).
**Doors:** tower: locked, a radio murmurs weather upstairs.
**Talk:** 1 ranger: half the things here live nowhere else. 2 camper: heard water under the sand last night, there is no river here.
