# 3. Bigwater + gym (Lunker Badge)
`bigwater` 44x38. Lake town behind a dike. Bass fishing, sugar trucks, big sky.

**Map.** The lake fills the west third; a grassy dike runs north-south beside it with stairs (path gaps) and a pier `B`. Main street x22-23 north to south; three east roads meet it (rows 8-9 Citrus Ridge, 20-21 Cypress River, 30-31 Canefield Road). Gym = a big tackle barn on the pier foot (recolor an existing gym). Inn center, market south, 4 houses, gauge station on the dike.
```json
{"id": "bigwater", "name": "BIGWATER", "size": [44, 38],
 "exits": [["E", 8, "ridge", "W", 13], ["E", 20, "lox", "W", 20], ["E", 30, "cane", "W", 17], ["N", 22, "prairie", "S", 16], ["S", 20, "glades", "N", 24]],
 "gym": {"area": "gym5", "name": "TACKLE BARN", "leader": "lou", "leaderName": "Lou", "type": "WATER", "badge": "lunker", "gift": "skill_brine_soak",
  "plan": "ATTRITION: badly poison or frostbite you, then stall with healing and bulk while it ticks; the ace cleans up.",
  "strategy": {"name": "attrition", "status": ["poison", "frostbite"], "setup": {"def": 1}, "heal": 0.55},
  "poolTiers": {"0": [109, 132, 95], "1": [109, 132, 140, 95], "3": [109, 132, 92, 140, 95], "5": [109, 132, 92, 140, 173, 95]},
  "sets": {"110": ["toxic_sting", "brine_soak", "harden", "undertow", "dusk_pulse", "riptide"], "133": ["venom_spray", "toxic_sting", "coil_crush", "undertow", "jet_squirt", "riptide"], "92": ["deep_chill", "frost_lance", "ice_toll", "riptide", "mist_coat", "spray_burst"], "141": ["bubble_shell", "brine_soak", "geode_beam", "steam_vent", "shell_crush", "riptide"], "173": ["harden", "geode_beam", "echo_pulse", "riptide", "tide_flow", "mist_coat"], "96": ["tide_ram", "gnash", "flipper_beat", "tide_turn", "jet_squirt", "war_cry"]},
  "aceItem": "mend_berry", "teamItem": [4, "honeycomb"],
  "support": {
   "dale": ["DECKHAND", "Dale", "sailor", [109, 140], "bring a cure, or a monster that shrugs poison off"],
   "minnow": ["BAIT SELLER", "Minnow", "girl", [132, 95], "waiting is what they want, end it fast"],
   "skeet": ["NIGHT FISHER", "Skeet", "hiker", [92, 109], "they dig in and heal, so hit their weak side"]}},
 "quests": {
  "show_riverlash": ["show", "Boyd", "bigwater", 47, {"money": 1500, "item": "kelp_pod", "n": 3}, "wants to see a river monster that can box"],
  "ice_bigwater": ["deliver", "Etta", "bigwater", "Rook@beacon", {"money": 1500, "item": "herb_elixir", "n": 1}, "lake catch, on ice, to the fisherman by the south wall"],
  "seed_chomp_lou": ["give", "Junior", "bigwater", "skill_chomp", {"item": "full_bloom", "n": 1}, "his monster nibbles, it should bite"]},
 "shop": {"id": "bigwater_market", "name": "LAKE MARKET", "extra": ["muck_pod", "herb_elixir", "burn_balm", "clear_berry", "last_leaf", "coal_bead", "clay_charm"], "seeds": ["skill_burrow_strike", "skill_hot_breath", "skill_whirl_trap", "skill_headlong"],
  "items": {"muck_pod": {"pod": ["Ground", "Fire"], "bonus": 3}, "coal_bead": {"boost": "Fire"}, "clay_charm": {"boost": "Ground"}, "skill_burrow_strike": 1200, "skill_hot_breath": 1200, "skill_whirl_trap": 900, "skill_brine_soak": 1000}},
 "beats": {"b2_gauge": {"area": "bigwater", "person": "Gauge Keeper Ro", "need": {"badges": 1, "beats": ["b1_lab"]}, "battle": null, "gist": "On the dike. The lake dropped a foot in one night, then came back by breakfast. Dr. Amaya measured it, laughed, and went north to look at springs. Gives 2 herb_elixir she left for whoever comes looking."}},
 "pickups": ["herb_elixir", "skill_spray_burst"], "hidden": ["full_bloom"]}
```
Lou = "BIG LOU" in signs and talk (trainer name `Lou`, class LEADER, she/her): fishing guide, patient, loud laugh, cousin of Captain Lou at the lagoon. Leader lines: a fight is like a fish, let it tire itself out.
**Signs:** town (BIGWATER, "The lake looks back."), gym (leader and type), inn, market, dike (LAKE DIKE, built after the great storm), and one per road: north Route 9, east Routes 6, 4, 3, south Route 15 (airboats, six badges).
**Doors:** gauge station (paper charts, one line dips straight down), 3 houses.
**Talk:** 1 the dike keeps the lake out, or the town in. 2 bass here have won trophies for eating anglers' hats. 3 snail birds circle at noon. 4 sugar trucks never sleep in winter. 5 the south road floods, only airboats run it. 6 Big Lou once waited nine hours for one bite.
