# 6. Silverrun (town, no gym)
`silverrun` 36x30. Spring town: water so clear the boats look like they float on air.

**Map.** A round spring basin (radius 5, bright water, white sand) in the east with a glass-bottom boat dock; its run flows out north beside the road. Shady street with oaks, Inn, market, boat kiosk, a horse paddock in the west, 3 houses. Monkeys-style mischief: one NPC on an island in the basin.
```json
{"id": "silverrun", "name": "SILVERRUN", "size": [36, 30], "exits": [["S", 16, "scrub", "N", 24], ["N", 14, "springrun", "S", 20]],
 "quests": {
  "show_springmaid": ["show", "Coralie", "silverrun", 89, {"item": "spring_crystal", "n": 1}, "performs in the underwater show, wants to meet the real thing"],
  "lens_silverrun": ["deliver", "Captain Ferris", "silverrun", "Nova@cape", {"money": 2500, "item": "crystal_pod", "n": 3}, "a boat-glass lens for the launch-watching kid"],
  "seed_ward": ["give", "Sunny", "silverrun", "skill_ward_off", {"money": 1200, "item": "herb_elixir", "n": 2}, "their monster keeps getting pushed in the spring"]},
 "shop": {"id": "silverrun_market", "name": "SPRING MARKET", "extra": ["crystal_pod", "herb_elixir", "full_bloom", "rouse_mint", "unknot_root", "mend_berry", "spring_crystal"], "seeds": ["skill_tide_flow", "skill_moon_glint", "skill_mist_coat", "skill_ward_off"],
  "items": {"crystal_pod": {"pod": ["Fairy", "Normal"], "bonus": 3}, "spring_crystal": {"boost": "Fairy"}, "skill_tide_flow": 1500, "skill_mist_coat": 700}},
 "trainers": {"tully2": ["NEIGHBOR", "Tully", "boy", 40, [[5, 10], [3, 11]], "off to ask the campus people in Prairieton"]},
 "beats": {
  "b3_boat": {"area": "silverrun", "person": "Skipper June Bell", "need": {"badges": 2, "beats": ["b2_gauge"]}, "battle": null, "gist": "Last month the spring just stopped. One hour, glass flat. Dr. Amaya timed it with a kitchen timer and said 'it's breathing'. The skipper thought it was a joke."},
  "b4_tully": {"area": "silverrun", "person": "Tully", "need": {"badges": 3, "beats": ["b3_boat"]}, "battle": "tully2", "gist": "Tully arrives out of breath and wants a rematch by the basin. After: they noticed all her stops are places where water comes up."}},
 "pickups": ["crystal_pod"], "hidden": ["grand_remedy"]}
```
**Signs:** town (SILVERRUN, "Look down."), inn, market, dock (GLASS-BOTTOM BOATS), south Route 10, north Route 11.
**Doors:** kiosk (next tour when the skipper feels like it), 3 houses, one with a costume mermaid tail drying outside.
**Talk:** 1 same temperature all year, cold in summer, warm in winter. 2 you can count coins forty feet down. 3 the little fighters in the trees steal hats. 4 horses from here win everywhere. 5 kid held their breath for a whole minute. 6 elder: springs do not stop, that is the point of a spring.
