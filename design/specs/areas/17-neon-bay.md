# 17. Neon Bay (town; league city)
`neon` 52x44, `paved: true`. Pastel towers, neon trim, music from every door. Biggest shopping town besides Starlight.

**Map.** Ocean Avenue along the east beach with six deco buildings (recolor `apt*`, add neon strips that light at night), a grid of two avenues and three streets, cafe district in the southwest with domino tables, boat basin, **league arena** (big building, center north, closed until eight badges), Inn, market, Night Market (gifts), two cafes, ability counter. Beach strip with ledges, a causeway south to the Keys.
```json
{"id": "neon", "name": "NEON BAY", "size": [52, 44],
 "exits": [["N", 26, "coast", "S", 20], ["W", 24, "tamiami", "E", 18], ["S", 12, "bridges", "N", 50]], "gate": {"bridges": "badges:7"},
 "quests": {
  "show_mimicaw": ["show", "DJ Coco", "neon", 125, {"item": "chrome_pin", "n": 1}, "needs a backup singer that never forgets a line"],
  "dominoes": ["deliver", "Abuelo Rey", "neon", "Opal@town", {"money": 4000, "item": "neon_pod", "n": 3}, "forty years of dominoes by mail, his next move"],
  "seed_night": ["give", "Vince", "neon", "skill_blind_spot", {"money": 2500, "item": "herb_elixir", "n": 3}, "bouncer wants a gentler way to say no"]},
 "shop": {"id": "neon_market", "name": "BAY MARKET", "extra": ["neon_pod", "herb_elixir", "full_bloom", "grand_remedy", "panacea_moss", "burn_balm", "unknot_root", "rouse_mint", "ember_charm", "last_leaf", "reshuffle_seed", "keystone"], "seeds": ["skill_flurry", "skill_gear_grind", "skill_numb_spark", "skill_volt_ram"],
  "items": {"neon_pod": {"podCond": {"night": true}, "bonus": 2.5}, "chrome_pin": {"boost": "Steel"}, "sparring_tape": {"boost": "Fighting"}, "skill_flurry": 1400, "skill_gear_grind": 1400, "skill_numb_spark": 1500, "skill_volt_ram": 1500}},
 "cafe": {"id": "neon_cafe", "stock": ["mend_berry", "clear_berry", "orange_peel", "herb_salve", "herb_tonic"]},
 "gifts": {"id": "neon_gifts", "stock": ["chrome_pin", "sparring_tape", "coal_bead", "velvet_ribbon", "night_glass", "static_coil"]},
 "trainers": {
  "tully3": ["NEIGHBOR", "Tully", "boy", 40, [[5, 10], [3, 11]], "will be in the stands, front row"],
  "marco": ["DANCER", "Marco", "beach", 44, [[91, 46], [137, 47]], "the city wakes up at sundown, and so do the pods"],
  "yara": ["STREET ARTIST", "Yara", "girl", 42, [[101, 46], [185, 47]], "the arena opens for eight badges, not one less"]},
 "beats": {"b9_tully": {"area": "neon", "person": "Tully", "need": {"badges": 7, "beats": ["b7_high"]}, "battle": "tully3", "gist": "By the causeway. Tully's best team and best mood. After: they give you the last note she left at the arena desk, addressed to 'whoever gets here first': 'Come through the front door. Bring eight.'"}},
 "pickups": ["skill_overdrive"], "hidden": ["keystone"]}
```
**Signs:** town (NEON BAY, "Open late."), arena (SABALIA LEAGUE, eight badges), inn, market, cafe, gifts, three roads.
**Doors:** 5 towers and homes (salsa through the wall, a doorman in sunglasses at midnight, laundry with sequins).
**Talk:** 1 the buildings were gray once, someone had leftover paint. 2 coffee here is small and very serious. 3 dominoes elder never loses, never smiles. 4 kid counts lizards. 5 pods with a neon ring work best after dark. 6 the arena lights only come on for challengers. 7 sailor: Keys bridge is open to seven badges, wind is no joke. 8 the ability counter in the market, same as Starlight's.
