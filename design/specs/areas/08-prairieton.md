# 8. Prairieton + gym (Sinkhole Badge)
`prairieton` 48x40. College town at the edge of a prairie. Brick campus in the north, main street in the middle, open prairie south.

**Map.** Campus district (Rob's ask): **library, research lab, lecture hall** around a green with a bat tower. Only the lab can be entered (`lab_p`, 12x10 indoor room, beat 5 inside); library and hall are doors with text. Inn, market, 3 houses, student cafe (shop). Gym = a round barn sunk into a shallow sinkhole in the southwest. Bison-style fence line along the south edge. West road lower: Great Sink gate with a ranger.
```json
{"id": "prairieton", "name": "PRAIRIETON", "size": [48, 40],
 "exits": [["S", 12, "springrun", "N", 22], ["S", 38, "river_n", "N", 6], ["W", 18, "suwannee", "E", 14], ["W", 34, "sink", "E", 20]],
 "gate": {"sink": "champion"},
 "gym": {"area": "gym6", "name": "THE BOWL", "leader": "drhale", "leaderName": "Dr. Hale", "type": "GROUND", "badge": "sinkhole", "gift": "skill_deep_dig",
  "plan": "STAMPEDE: all-out offense. Never switches, trades recoil and stat drops for damage, and every monster survives one KO hit.",
  "strategy": {"name": "stampede", "noSwitch": true, "priority": true},
  "poolTiers": {"0": [56, 22, 71], "1": [56, 22, 154, 71], "3": [56, 75, 22, 154, 71], "5": [56, 75, 22, 154, 16, 71]},
  "sets": {"57": ["sand_dash", "burrow_strike", "silt_surge", "pulp_crunch", "flit_strike", "sand_blast"], "76": ["sand_dash", "silt_surge", "scoop_dive", "burrow_strike", "sand_blast", "swoop"], "126": ["sand_dash", "deep_dig", "burrow_strike", "silt_surge", "sand_blast", "tide_turn"], "155": ["cave_in", "anvil_drop", "girder_swing", "rivet_jab", "burrow_strike", "gear_grind"], "17": ["cave_in", "shell_crush", "rock_slam", "quake_stomp", "deep_dig", "war_cry"], "72": ["headlong", "cave_in", "trample", "dune_stomp", "body_check", "burrow_strike"]},
  "aceItem": "last_leaf", "teamItem": [2, "last_leaf"],
  "support": {
   "rowdy": ["RODEO HAND", "Rowdy", "hiker", [71, 56], "they never back out, so make them pay for it"],
   "bramwell": ["FIELD STUDENT", "Bramwell", "boy", [154, 22], "one hit is never enough here, plan for two"],
   "adele": ["SOIL RESEARCHER", "Adele", "keeper2", [56, 16], "their best swings leave them open or hurting"]}},
 "campus": {
   "prof_ito": ["PROFESSOR", "Ito", "elder", 40, [[159, 33], [161, 34]], "minds get tired, bugs and ghosts bother them"],
   "libby": ["LIBRARIAN", "Libby", "keeper", 38, [[163, 33], [102, 34]], "please return your books, or something eats them"],
   "theo": ["STUDENT", "Theo", "boy", 32, [[150, 32], [19, 33]], "exam season, everyone battles to stay awake"]},
 "quests": {
  "show_foliarch": ["show", "Dean Porter", "prairieton", 185, {"item": "thinking_cap", "n": 1}, "who is eating the rare books?"],
  "samples_prairieton": ["deliver", "Priya", "prairieton", "Gauge Keeper Ro@bigwater", {"money": 3000, "item": "full_bloom", "n": 1}, "water sample bottles for the lake gauge"],
  "seed_dizzy": ["give", "Emil", "prairieton", "skill_dizzy_pulse", {"money": 1500, "item": "scholar_pod", "n": 3}, "thesis on confusion, badly needs a demo"]},
 "shop": {"id": "prairieton_market", "name": "CAMPUS STORE", "extra": ["scholar_pod", "herb_elixir", "full_bloom", "grand_remedy", "panacea_moss", "last_leaf", "thinking_cap"], "seeds": ["skill_dizzy_pulse", "skill_guard_wall", "skill_mirror_wall", "skill_dune_stomp"],
  "items": {"scholar_pod": {"pod": ["Psychic", "Fighting"], "bonus": 3}, "thinking_cap": {"boost": "Psychic"}, "skill_guard_wall": 1500, "skill_mirror_wall": 1500, "skill_dune_stomp": 1000, "skill_deep_dig": 1800}},
 "cafe": {"id": "prairieton_cafe", "stock": ["mend_berry", "clear_berry", "orange_peel", "herb_salve", "herb_tonic"]},
 "beats": {
  "b5_lab": {"area": "lab_p", "person": "Researcher Sam", "need": {"badges": 3, "beats": ["b4_tully"]}, "battle": null, "gist": "Maps every report: lake, spring, river, all on the same beat. Under the limestone it is one body of water, with a pulse. It is strongest at the Great Sink. Dr. Amaya sealed the Sink herself and went south."},
  "b6_south": {"area": "prairieton", "person": "Ranger Cho", "need": {"badges": 6}, "battle": null, "gist": "Six badges is what the storm crews ask for. The GOLD COAST bridge is open to you, and airboats run south of BIGWATER."}},
 "pickups": ["herb_elixir", "skill_ward_off"], "hidden": ["keystone"]}
```
Quest giver Priya stands outside the lab; the researcher inside is her lab partner Sam (beat person). Dr. Hale (he/him): prairie ranger with a soil PhD, dusty, cheerful, counts the herd every dawn. Not related to Starlight's Director Hale, and tired of being asked.
**Signs:** town (PRAIRIETON, "Class is always in session."), gym, inn, market, cafe, library, lab, hall, bat tower (they leave at dusk, stand clear), four roads (sink: closed, unstable ground).
**Doors:** library (hours: always), hall (a lecture on mud, sold out), 3 houses.
**Talk:** 1 the prairie was a lake once, it drained in a week. 2 wild herds cross the south fence. 3 student has not slept since Tuesday. 4 the bats eat their weight in bugs. 5 night walkers get odd dreams near the library. 6 Dr. Hale's gym floor sinks an inch a year. 7 ranger at the Sink gate: closed until the champion says otherwise.
