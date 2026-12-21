# 12. River of Grass (Route 15)
`glades` 60x60, the biggest map: one open zone, not a road. Bigwater south to Sawgrass Landing.

**Map.** Gate: six badges (Bigwater's airboat pilot; message otherwise). Shallow water is walkable sawgrass here: use tall grass over a wet tile. Scatter 8-10 tree islands (hammocks) as landmarks: each has a reward, a trainer or a sign. Deep sloughs `~` cut the zone; 3 airboat jetties link distant spots both ways (warp pairs). Several valid ways south. Night: near-black water, eye-shine sparkles (reuse `AREA.glow`).

```json
{"id": "glades", "name": "RIVER OF GRASS", "size": [60, 60], "exits": [["N", 24, "bigwater", "S", 20], ["S", 34, "sawgrass", "N", 14]], "gate": {"bigwater": "badges:6"},
 "routes": {"glades": {"name": "RIVER OF GRASS", "levels": [30, 36], "band": [24, 70],
  "day": [[116, 25], [118, 25], [114, 20], [98, 15], [100, 15]],
  "night": [[98, 25], [114, 25], [116, 15], [170, 15], [120, 10], [118, 10]]}},
 "trainers": {
  "remo": ["AIRBOAT PILOT", "Remo", "sailor", 36, [[104, 34], [96, 35]], "jetties link up, learn them and the glades get small"],
  "opie": ["FROG GIGGER", "Opie", "hiker", 34, [[41, 34], [110, 35]], "tree islands are the only dry beds out here"],
  "zora": ["PARK RANGER", "Zora", "ranger", 38, [[72, 35], [74, 35], [83, 36]], "some monsters here were pets once, and they do not belong"],
  "luz": ["PHOTOGRAPHER", "Luz", "birder", 36, [[103, 35], [125, 35]], "a black shape with bright eyes, only at night, only sometimes"],
  "ash": ["HERMIT", "Ash", "elder", 40, [[163, 36], [157, 36], [85, 36]], "the water moves south so slowly you never see it"]},
 "pickups": ["herb_elixir", "full_bloom", "grand_remedy", "muck_pod", "skill_slip_away", "skill_fly_by"], "hidden": ["night_glass", "herb_elixir"]}
```
**Signs:** north (RIVER OF GRASS, it is a river, fifty miles wide and a foot deep), jetties 1-3, island (GATOR HOLE, dug by the locals).
**Talk:** 1 pilot at the gate, before and after six badges. 2 ranger: if you see a big snake, tell GUS.
