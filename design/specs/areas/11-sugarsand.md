# 11. Sugarsand (town, no gym, optional)
`sugarsand` 34x26. White quartz beach that squeaks underfoot. Pastel cottages, slow days.

**Map.** Beach and green water along the south, dunes with sea oats, boardwalk `B` along the shore, pier, Inn, market, ice-cream stand (shop), 4 cottages. East road only.
```json
{"id": "sugarsand", "name": "SUGARSAND", "size": [34, 26], "exits": [["E", 14, "suwannee", "W", 20]],
 "quests": {
  "show_coqualith": ["show", "Shelby", "sugarsand", 178, {"item": "frost_shell", "n": 1}, "sandcastle contest judge wants a real castle"],
  "cone_sugarsand": ["deliver", "Pops", "sugarsand", "Priya@prairieton", {"money": 3000, "item": "quartz_pod", "n": 3}, "ice cream, packed in frost, for the lab"],
  "seed_glitter": ["give", "Bix", "sugarsand", "skill_glitter_shot", {"money": 1500, "item": "full_bloom", "n": 1}, "beach show at sunset needs sparkle"]},
 "shop": {"id": "sugarsand_market", "name": "DUNE MARKET", "extra": ["quartz_pod", "herb_elixir", "full_bloom", "ember_charm", "clear_berry", "salt_stone", "frost_shell"], "seeds": ["skill_rime_spray", "skill_geode_beam", "skill_sand_blast", "skill_glitter_shot"],
  "items": {"quartz_pod": {"pod": ["Rock", "Steel", "Ice"], "bonus": 3}, "frost_shell": {"boost": "Ice"}, "skill_rime_spray": 1300, "skill_geode_beam": 1500, "skill_sand_blast": 1200}},
 "cafe": {"id": "sugarsand_treats", "stock": ["mend_berry", "orange_peel", "clear_berry", "herb_tonic"]},
 "beats": {"b_sugar": {"area": "sugarsand", "person": "Old Salt Wynn", "need": {"badges": 3, "beats": ["b3_boat"]}, "battle": null, "gist": "Optional flavor. The tide here missed a turn. Twice. A scientist paid for ice cream with a water sample and said the sea was 'catching its breath'. Gives 1 grand_remedy."}},
 "pickups": ["quartz_pod"], "hidden": ["down_plume"]}
```
**Signs:** town (SUGARSAND, "Hear it squeak."), inn, market, treats, beach (sand is pure quartz, cool even at noon).
**Doors:** 4 cottages (rental notices, wet towels, a parrot answering).
**Talk:** 1 sand squeaks because the grains are all alike. 2 came for a weekend, eleven years ago. 3 kid's castle has a parking lot. 4 surfer: small waves, big lunch. 5 elder: storms take the dunes, sea oats bring them back.
