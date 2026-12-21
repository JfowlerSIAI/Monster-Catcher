# 19. Farthest Key + gym (Sunset Badge)
`farkey` 36x28. End of the road. Shutters, porches, roosters in the street, cats with too many toes.

**Map.** One sloping main street, sunset pier `B` on the west side (crowd of NPCs only between 17:00 and 20:00 real time, otherwise 2), wreckers' tower, buoy marker, Inn, market, 4 houses, boat dock west (Dry Tortugas, champion only). Gym = an old wreck-salvage warehouse. Always reached with seven or more badges: one tier.
```json
{"id": "farkey", "name": "FARTHEST KEY", "size": [36, 28], "exits": [["E", 14, "bridges", "W", 50], ["W", 18, "tortugas", "E", 14]], "gate": {"tortugas": "champion"},
 "gym": {"area": "gym8", "name": "THE WRECK HOUSE", "leader": "nell", "leaderName": "Nell", "type": "DRAGON and WATER", "badge": "sunset", "gift": "skill_call_rain",
  "plan": "STORM FRONT: the lead calls rain, rain partners outspeed, heal and hit harder with Water; the dragon ace finishes.",
  "strategy": {"name": "storm", "weather": "rain", "setup": {"atk": 1}, "heal": 0.35},
  "poolTiers": {"0": [109, 118, 93, 26, 46, 97]},
  "sets": {"110": ["call_rain", "riptide", "toxic_sting", "brine_soak", "dusk_pulse", "slip_away"], "119": ["tide_flow", "gale_burst", "steam_vent", "eddy_turn", "perch_rest", "spray_burst"], "94": ["tide_flow", "sap_churn", "brine_soak", "slow_spores", "bramble_burst", "steam_vent"], "27": ["riptide", "mind_surge", "tide_flow", "echo_pulse", "steam_vent", "tide_ram"], "180": ["tide_ram", "flurry", "flipper_beat", "shove_off", "jet_squirt", "double_step"], "99": ["lie_low", "aeon_jaws", "tide_ram", "gnash", "marsh_lunge", "primal_bite"]},
  "abil": {"119": ["rain_dish"], "27": ["momentum"], "99": ["dragon_heart"]},
  "aceItem": "wyrm_scale", "teamItem": [7, "mend_berry"],
  "support": {
   "barnaby": ["SALVAGER", "Barnaby", "sailor", [109, 46], "she makes her own weather, so bring yours or wait it out"],
   "solana": ["SUNSET SINGER", "Solana", "girl", [118, 26], "rain never lasts, unless you let it"],
   "keel": ["SHIPWRIGHT", "Keel", "hiker", [93, 97], "old scales fear cold and old stories"]}},
 "quests": {
  "show_crowbrawl": ["show", "Conchita", "farkey", 139, {"money": 5000, "item": "sunset_pod", "n": 3}, "rooster mayor election needs a candidate"],
  "log_farkey": ["deliver", "Purser Finch", "farkey", "Hank@reef", {"money": 5000, "item": "wreck_lantern", "n": 1}, "an old ship's log for the treasure hunter"],
  "seed_song": ["give", "Mel", "farkey", "skill_bellow", {"item": "full_bloom", "n": 2}, "conch-blowing contest, no lungs left"]},
 "shop": {"id": "farkey_market", "name": "LAST STOP STORE", "extra": ["sunset_pod", "herb_elixir", "full_bloom", "grand_remedy", "panacea_moss", "last_leaf", "wreck_lantern", "wyrm_scale"], "seeds": ["skill_call_rain", "skill_wyrm_pulse", "skill_peck_burst", "skill_grave_toll"],
  "items": {"sunset_pod": {"podCond": {"minLv": 50}, "bonus": 2.5}, "wreck_lantern": {"boost": "Ghost"}, "wyrm_scale": {"boost": "Dragon"}, "skill_call_rain": 1500, "skill_wyrm_pulse": 2000, "skill_peck_burst": 1000, "skill_grave_toll": 1500}},
 "beats": {"b10_tide": {"area": "farkey", "person": "Lightkeeper Iola", "need": {"badges": 8}, "battle": null, "gist": "The night the springs stopped, the tide here ran out and forgot to come back. Nell rowed out, sang at it, and it came. The league in NEON BAY has asked for you by name."}},
 "pickups": ["sunset_pod"], "hidden": ["wreck_lantern"]}
```
`Hank` is trainer `hank` on the reef: put the quest receiver beside him as a separate NPC named Hank's Mate if one tile cannot do both. Nell (she/her) = CAPTAIN NELL in signs and talk: old wrecker, dry humor, watches the west.
**Signs:** town (FARTHEST KEY, "You can stop now."), gym, inn, market, buoy (END OF THE ROAD), pier (sunset nightly, weather permitting), dock.
**Doors:** 4 houses (six-toed paw prints on the step, a doll in the window that was facing the other way before).
**Talk:** 1 cats here have six toes and strong opinions. 2 roosters vote, probably. 3 we clap for the sun every evening, it has never missed. 4 wreckers used to race for sinking ships. 5 that doll moves, say hello to it. 6 boat captain: islands out west, champions only, the old fort does not like visitors. 7 elder came for a day, that was the seventies.
