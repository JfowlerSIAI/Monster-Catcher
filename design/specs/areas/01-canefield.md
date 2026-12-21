# 1. Canefield Road (Route 3)
`cane` 56x34. Palm Haven west to Bigwater. Flat, hot, tall cane walls, straight canals, smoke on the horizon.

**Map.** East entry: a shell-rock farm road. Cane blocks (use tall grass `,` with tree-line `T` edges, or a new cane tile) form a 3x3 grid maze; canals `~` with plank bridges `B` split it into north and south halves. North half: open, trainers. South half: grass maze, better items, one-way ledge off the canal bank back to the road. Harvested field in the west: stubble and sand, wide open, pump house (locked door). Palm Haven side: add a west road, rows 15-16, x0-4, joining the plaza along row 15.

```json
{"id": "cane", "name": "CANEFIELD ROAD", "size": [56, 34], "exits": [["E", 15, "town", "W", 15], ["W", 17, "bigwater", "E", 30]],
 "routes": {"cane": {"name": "CANEFIELD ROAD", "levels": [8, 14], "band": [6, 18],
  "day": [[36, 25], [38, 25], [40, 20], [44, 20], [3, 10]],
  "night": [[40, 25], [38, 25], [36, 20], [42, 20], [9, 10]],
  "daySeason": [{"months": [10, 11, 12, 1, 2, 3], "table": [[42, 25], [36, 20], [38, 20], [44, 20], [40, 15]]}]}},
 "trainers": {
  "ozzie": ["CANE CUTTER", "Ozzie", "picker", 20, [[56, 11], [33, 12]], "in winter the fields burn before harvest and fire moths come out by day"],
  "birdie": ["BIRDER", "Birdie", "birder", 20, [[29, 12], [24, 13]], "the birds here hunt snails along the canals"],
  "clyde": ["PUMP WORKER", "Clyde", "hiker", 22, [[158, 13]], "there is a ledge shortcut back to the road from the south bank"],
  "posy": ["SNAIL HUNTER", "Posy", "girl", 18, [[12, 11], [10, 11]], "pink eggs on the stalks are poisonous, carry a cure"]},
 "pickups": ["herb_tonic", "sprout_pod", "skill_headlong"], "hidden": ["herb_elixir"]}
```
**Signs:** east (ROUTE 3, west Bigwater, east Palm Haven), pump (PUMP STATION 3, water level marks), burn (burn season October to March).
**Doors:** pump house: gauge needle sits far below its red line.
**Talk:** 1 grower: burning clears the leaves, the cane does not mind. 2 kid: a stalk just blinked at them.
