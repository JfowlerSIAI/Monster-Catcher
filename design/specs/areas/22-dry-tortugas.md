# 22. Dry Tortugas (post-game)
`tortugas` 40x32. Boat from Farthest Key, champion only. In-game name **LAST FORT**. A huge brick fort on a tiny island, reef all round, birds by the thousand.

**Map.** Dock east. Moated hexagonal fort (reuse coquina wall `K` in brick red) with an inner parade ground, two gates; outside: bird beach west, reef shallows south with sandbar loops, coal dock ruins north. Fort interior grass is ghost ground at night.
```json
{"id": "tortugas", "name": "LAST FORT", "size": [40, 32], "exits": [["E", 14, "farkey", "W", 18]],
 "routes": {"tortugas": {"name": "LAST FORT", "levels": [44, 50], "band": [34, 98],
  "day": [[14, 25], [175, 20], [18, 15], [148, 15], [149, 15], [143, 10]],
  "night": [[174, 30], [145, 20], [15, 20], [146, 15], [18, 15]]}},
 "trainers": {
  "wrenna": ["FORT RANGER", "Wrenna", "ranger", 62, [[155, 60], [66, 61], [157, 61]], "sixteen million bricks and nobody ever attacked it"],
  "caspian": ["REEF DIVER", "Caspian", "beach", 62, [[141, 61], [144, 61], [96, 62]], "the coral here has been growing since the fort was new"],
  "mora": ["NIGHT WATCH", "Mora", "keeper", 64, [[163, 61], [166, 50], [121, 62]], "the keeper still walks the wall after dark"]},
 "quests": {"tortugas_log": ["show", "Keeper Lowell", "tortugas", 174, {"money": 8000, "item": "wreck_lantern", "n": 1}, "would like to meet his predecessor, just once"]},
 "pickups": ["grand_remedy", "full_bloom", "sunset_pod", "keystone"], "hidden": ["oath_band", "star_lens"]}
```
**Signs:** dock (LAST FORT, no water, no shade, no exit until the boat), gate, bird beach (keep off, they were here first).
**Talk:** 1 captain: boat waits as long as you like. 2 birder has counted to eighty thousand and lost their place.
