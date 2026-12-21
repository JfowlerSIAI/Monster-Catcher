# 4. Cowpen Prairie (Route 9)
`prairie` 40x56. Bigwater north to Starlight City. Dry prairie, cattle, huge clouds.

**Map.** Fenced pastures `F` with gates, set as a loose zigzag: the direct cattle road is blocked by a herd pen midway, so you go west (burnt field, black stubble grass) or east (wet meadow with a crane pond). Both rejoin at a cracker homestead. A lone lightning-split pine on a mound in the north is a landmark with a hidden item. Ledges on the west side drop you back south. Open Starlight's south road.

```json
{"id": "prairie", "name": "COWPEN PRAIRIE", "size": [40, 56], "exits": [["S", 16, "bigwater", "N", 22], ["N", 14, "starlight", "S", 14]],
 "routes": {"prairie": {"name": "COWPEN PRAIRIE", "levels": [18, 24], "band": [16, 47],
  "day": [[71, 25], [73, 20], [77, 20], [75, 15], [3, 15], [111, 5]],
  "night": [[75, 30], [71, 20], [73, 15], [77, 15], [9, 15], [111, 5]]}},
 "trainers": {
  "buck": ["COW HUNTER", "Buck", "hiker", 28, [[56, 21], [62, 22]], "the herd blocks the road, go around by the pond or the burnt field"],
  "loretta": ["RANCHER", "Loretta", "grower", 28, [[100, 22], [64, 22], [36, 23]], "burned fields grow back greener"],
  "sky": ["STORM WATCHER", "Sky", "birder", 26, [[60, 22], [58, 23]], "lightning hits the lone pine every summer"],
  "wiley": ["BURN CREW", "Wiley", "ranger", 26, [[42, 23], [107, 22]], "small owls live in holes and come up at night"]},
 "pickups": ["herb_elixir", "muck_pod", "spark_bloom", "skill_tangle_root"], "hidden": ["static_coil"]}
```
**Signs:** south and north (ROUTE 9), pen (HERD CROSSING, they do not move for you), burn (PRESCRIBED BURN, on purpose).
**Doors:** homestead: boots on the porch, coffee still warm.
**Talk:** 1 cowhands here crack whips, that is why they are called crackers. 2 ranger: fire keeps the prairie a prairie.
