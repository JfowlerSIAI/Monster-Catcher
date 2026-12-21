# 2. Loxahatchee River (Route 4)
`lox` 52x36. Beacon Inlet west to Bigwater. In-game name **CYPRESS RIVER** (real river name stays out of the game). Dark water under old cypress, knees everywhere.

**Map.** The river winds west to east through the middle; a boardwalk `B` crosses it three times, so the dry route weaves north-south-north. Cypress knees = `R`-style blockers (new knee tile, solid). North bank: hammock with a hidden pocket behind knees. South bank: swamp grass maze and an otter slide (one-way ledges onto a sandbar with an item). Canoe landing halfway: safe clearing, two talkers. Remove the "high water" closure in Beacon Inlet.

```json
{"id": "lox", "name": "CYPRESS RIVER", "size": [52, 36], "exits": [["E", 12, "beacon", "W", 12], ["W", 20, "bigwater", "E", 20]],
 "routes": {"lox": {"name": "CYPRESS RIVER", "levels": [11, 17], "band": [7, 21],
  "day": [[46, 25], [48, 25], [50, 25], [52, 15], [8, 10]],
  "night": [[54, 30], [46, 20], [52, 20], [50, 15], [8, 15]]}},
 "trainers": {
  "paddy": ["CANOEIST", "Paddy", "sailor", 20, [[28, 13], [95, 14]], "the boardwalk crosses three times, the loop south hides an item"],
  "fern": ["NATURALIST", "Fern", "girl", 22, [[23, 13], [33, 14]], "something armored hunts here after dark"],
  "huck": ["ANGLER", "Huck", "hiker", 20, [[95, 13], [13, 13], [143, 14]], "the river ran backwards for a minute last week"]},
 "pickups": ["kelp_pod", "herb_tonic", "mend_berry"], "hidden": ["panacea_moss"]}
```
**Signs:** east (ROUTE 4), landing (CANOE LANDING, do not feed anything that looks like a log), knees (cypress knees: nobody knows what they are for).
**Talk:** 1 ranger: the water is brown like tea, from leaves, and perfectly clean. 2 elder: cypress here were old when the lighthouse was new.
