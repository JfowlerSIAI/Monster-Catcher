# 13. Sawgrass Landing + gym (Fang Badge)
`sawgrass` 36x30. Airboat town on stilts at the end of the swamp.

**Map.** Half the ground is boardwalk `B` over water. Airboat yard in the north, Inn and market on the central deck, gym = a long chickee-roofed hall on stilts, 4 stilt houses, jetty west to Cypress Strand, road east. Always reached with six or more badges, so the gym needs only one tier.
```json
{"id": "sawgrass", "name": "SAWGRASS LANDING", "size": [36, 30],
 "exits": [["N", 14, "glades", "S", 34], ["E", 14, "tamiami", "W", 16], ["W", 20, "strand", "E", 12]],
 "gym": {"area": "gym7", "name": "THE LONG DOCK", "leader": "gus_l", "leaderName": "Gus", "type": "POISON", "badge": "fang", "gift": "skill_toxic_barbs",
  "plan": "HAZARD WEB: lay barbs and web, trap and force switches so the floor does the work, then a fast special cleaner.",
  "strategy": {"name": "web", "hazard": true, "phaze": true, "status": ["poison"], "heal": 0.35},
  "poolTiers": {"0": [7, 35, 102, 158, 105, 84]},
  "sets": {"7": ["toxic_barbs", "venom_spray", "husk_burst", "headlong"], "35": ["snare_web", "pulp_crunch", "husk_burst", "headlong"], "103": ["bellow", "grave_toll", "wing_cut", "soul_flare", "fly_by", "scoop_dive"], "158": ["wrap_up", "brine_soak", "sludge_lob", "silt_surge", "miasma", "venom_spray"], "106": ["slow_spores", "sun_soak", "sludge_lob", "sap_churn", "venom_spray", "miasma"], "85": ["sludge_lob", "drone_hum", "long_sting", "venom_spray", "miasma", "silk_snare"]},
  "abil": {"103": ["shadow_trap"], "158": ["pressure"], "106": ["decoy"]},
  "aceItem": "hive_wax", "teamItem": [6, "mend_berry"],
  "support": {
   "birch": ["SNAKE CATCHER", "Birch", "ranger", [7, 158], "every switch costs you something, so choose who starts"],
   "mabel": ["STILT FISHER", "Mabel", "elder", [35, 105], "fliers never touch the floor"],
   "cricket": ["SWAMP GUIDE", "Cricket", "girl", [102, 84], "a good wind can sweep the whole dock clean"]}},
 "quests": {
  "show_gladecoil": ["show", "Marsh", "sawgrass", 115, {"money": 4000, "item": "fang_pod", "n": 3}, "ranger tracking runaway pets"],
  "gator_tour": ["deliver", "Trudy", "sawgrass", "Etta@bigwater", {"money": 3500, "item": "grand_remedy", "n": 1}, "stone crab claws north by airboat"],
  "seed_barbs": ["give", "Lyle", "sawgrass", "skill_bellow", {"item": "snake_tooth", "n": 1}, "needs to scare a gator off the porch, politely"]},
 "shop": {"id": "sawgrass_market", "name": "SWAMP SUPPLY", "extra": ["fang_pod", "herb_elixir", "full_bloom", "grand_remedy", "panacea_moss", "clear_berry", "snake_tooth"], "seeds": ["skill_sludge_lob", "skill_miasma", "skill_scale_rake", "skill_toxic_barbs"],
  "items": {"fang_pod": {"pod": ["Poison", "Dragon"], "bonus": 3}, "snake_tooth": {"boost": "Poison"}, "skill_sludge_lob": 1600, "skill_miasma": 900, "skill_scale_rake": 1400, "skill_toxic_barbs": 1500}},
 "beats": {"b7_high": {"area": "sawgrass", "person": "Airboat Annie", "need": {"badges": 6, "beats": ["b5_lab"]}, "battle": null, "gist": "Every monster in the glades walked to high ground one night, for no storm. Dr. Amaya went west into the STRAND to listen. She rented a boat and never brought it back, but she did pay double."}},
 "pickups": ["fang_pod"], "hidden": ["full_bloom"]}
```
Gus (he/him): airboat guide who catches runaway snakes, soft-spoken, always missing one boot. Trainer id is `gus_l` (`gus` is taken).
**Signs:** town (SAWGRASS LANDING, "Mind the edge."), gym, inn, market, yard, three roads.
**Doors:** 4 stilt houses (a boot nailed up as a mailbox, a snoring gator under the porch).
**Talk:** 1 stilts, because the glades visit every summer. 2 mosquitoes here file flight plans. 3 GUS has caught ninety snakes and named each one. 4 the hall floor creaks, watch your step. 5 kid lost a shoe, blames the swamp. 6 east road follows the canal to the city lights.
