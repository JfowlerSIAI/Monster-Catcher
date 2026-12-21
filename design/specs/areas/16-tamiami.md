# 16. Tamiami Trail (Route 17)
`tamiami` 64x34. Sawgrass Landing east to Neon Bay. In-game name **CANAL TRAIL**. One long road, one long canal, glades on both sides.

**Map.** The road and canal run west-east but are broken three times by culverts, sending you north into cypress heads or south into marsh. Roadside stops: a tiny post office (smallest building in the region, a 3-wide house), a campground (night raiders), an old cabin with a cryptid "museum". Boardwalk spur north with a birding deck. Ledges from the canal bank down to the road.

```json
{"id": "tamiami", "name": "CANAL TRAIL", "size": [64, 34], "exits": [["W", 16, "sawgrass", "E", 14], ["E", 18, "neon", "W", 24]],
 "routes": {"tamiami": {"name": "CANAL TRAIL", "levels": [40, 46], "band": [27, 78],
  "day": [[130, 20], [98, 20], [132, 20], [131, 15], [134, 15], [116, 10]],
  "night": [[134, 25], [98, 25], [132, 20], [170, 15], [120, 10], [99, 5]]}},
 "trainers": {
  "mercy": ["MAIL CARRIER", "Mercy", "girl", 38, [[137, 42], [6, 40]], "smallest post office anywhere, she is the whole staff"],
  "grady": ["CRYPTID HUNTER", "Grady", "hiker", 36, [[83, 43], [168, 43]], "saw it, smelled it, camera was in the truck"],
  "inez": ["BIRDER", "Inez", "birder", 38, [[45, 42], [129, 43], [74, 43]], "a snake-necked diver spears fish under the culverts"],
  "bart": ["CAMPER", "Bart", "boy", 36, [[144, 43], [146, 43]], "lock up your food at night, masks everywhere"],
  "selma": ["GATOR WRESTLER", "Selma", "beach", 42, [[91, 43], [180, 44], [47, 43]], "the real old ones only surface after dark"]},
 "quests": {"cryptid_photo": ["show", "Dusty", "tamiami", 121, {"money": 5000, "item": "neon_pod", "n": 3}, "runs the cryptid museum, needs one real mystery"]},
 "pickups": ["herb_elixir", "fang_pod", "full_bloom", "skill_scale_rake"], "hidden": ["down_plume", "grand_remedy"]}
```
If Neon Bay is not built yet, create `neon_pod` here (see 17).
**Signs:** both ends (ROUTE 17), post office, museum (SWAMP MYSTERY MUSEUM, the smell is included), deck.
**Doors:** post office (stamps, one at a time), cabin museum.
**Talk:** 1 museum kid sells swamp-thing hair, looks like their dog. 2 ranger: the canal was dug to build the road, now everyone lives in the canal.
