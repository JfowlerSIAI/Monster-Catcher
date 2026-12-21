# 20. Sabalia League (inside Neon Bay)
Five indoor rooms in a row: `league1` to `league4`, `league5` (12x12 each, one style per room). Enter from the arena door with 8 badges.

**Flow.** Beating a room opens its north door. No Inn inside; bag items work between rooms. Losing or leaving by the south door resets the run (`leagueRun` is not saved mid-run; save is blocked inside). Winning sets save flag `champion: true`, shows a short credits card (team shown, date), returns you to Palm Haven. Rematch any time, all five again. Static teams, no scaling; new trainer field `league: true` skips the 24-hour reset. Level cap stays 100.
```json
{"id": "league", "league": {
  "delphine": {"room": "league1", "title": "Delphine", "type": "DARK", "sprite": "keeper", "pay": 90, "who": "she/her, owns the oldest nightclub on Ocean Avenue",
   "plan": "SPOILER: ruin your numbers. Stat drops, traps, pivots.", "strategy": {"name": "spoiler", "debuff": {"spa": -1, "acc": -1}},
   "team": [[135, 86], [87, 87], [70, 87], [142, 88], [115, 89]], "aceItem": "mend_berry",
   "sets": {"135": ["jeer", "blind_spot", "pilfer", "slip_away", "ambush", "night_nip"], "87": ["jeer", "snipe_cut", "ambush", "sly_jab", "slip_away", "dusk_pulse"], "70": ["jeer", "pin_down", "dusk_pulse", "rail_shot", "gear_grind", "slip_away"], "142": ["blind_spot", "scoop_dive", "ambush", "slip_away", "dive_peck", "fly_by"], "115": ["gnash", "coil_crush", "death_roll", "miasma", "blind_spot", "slip_away"]}},
  "rafa": {"room": "league2", "title": "Rafa", "type": "FIGHTING", "sprite": "beach", "pay": 90, "who": "he/him, runs a free boxing gym on the sand",
   "plan": "COMBINATIONS: speed up once, then multi-hits, flinches and guard breakers.", "strategy": {"name": "combo", "setup": {"spe": 1, "atk": 1}, "priority": true},
   "team": [[167, 87], [91, 88], [74, 88], [139, 89], [180, 90]], "aceItem": "sparring_tape",
   "sets": {"167": ["limber_up", "flurry", "flipper_beat", "break_guard", "double_step", "jet_squirt"], "91": ["gut_check", "flurry", "hind_kick", "spur_kick", "quick_jab", "shove_off"], "74": ["limber_up", "spur_kick", "scoop_dive", "break_guard", "double_step", "quick_jab"], "139": ["gut_check", "flurry", "dive_peck", "break_guard", "quick_jab", "air_dart"], "180": ["flurry", "tide_ram", "double_step", "counter_throw", "jet_squirt", "break_guard"]}},
  "aurelio": {"room": "league3", "title": "Aurelio", "type": "FLYING", "sprite": "sailor", "pay": 90, "who": "he/him, seaplane pilot, flew mail to the Keys for forty years",
   "plan": "FLIGHT PLAN: scouts pivot in and out until the matchup is right, clears the field, then heavy wind.", "strategy": {"name": "flight", "heal": 0.4, "priority": true},
   "team": [[176, 88], [103, 88], [125, 89], [182, 90], [131, 91]], "aceItem": "down_plume",
   "sets": {"103": ["fly_by", "grave_toll", "soul_flare", "scoop_dive", "wail", "wing_cut"], "125": ["gale_burst", "echo_pulse", "jet_stream", "perch_rest", "mind_ping", "mend"], "182": ["fly_by", "hard_edge", "girder_swing", "reentry", "air_dart", "rail_shot"], "131": ["gale_burst", "jet_stream", "perch_rest", "limber_up", "air_dart", "scoop_dive"]}},
  "magda": {"room": "league4", "title": "Magda", "type": "STEEL", "sprite": "ranger", "pay": 90, "who": "she/her, engineer of the Overseas Bridges",
   "plan": "SLOW BUILD: one brace, then heavy blows; screens the body while the ace winds up.", "strategy": {"name": "build", "setup": {"def": 1}, "heal": 0.45},
   "team": [[151, 89], [123, 90], [153, 90], [164, 91], [155, 92]], "aceItem": "chrome_pin",
   "sets": {"151": ["arc_flare", "rail_shot", "storm_lance", "girder_swing", "glow_charge", "plate_brace"], "123": ["plate_brace", "brine_soak", "anvil_drop", "hard_edge", "tide_turn", "gear_grind"], "153": ["plate_brace", "cryo_burst", "frost_lance", "filing_spray", "rail_shot", "deep_chill"], "164": ["soul_flare", "grave_toll", "filing_spray", "rail_shot", "plate_brace", "scorch"], "155": ["plate_brace", "anvil_drop", "cave_in", "gear_grind", "ward_off", "rivet_jab"]}},
  "amaya": {"room": "league5", "title": "Amaya", "class": "CHAMPION", "type": "mixed", "sprite": "keeper2", "pay": 150, "who": "she/her, Dr. Amaya of the Sprout Lab",
   "plan": "FIELD NOTES: screens first, then a balanced core that covers its own weaknesses; the ace is the final form of the player's own first partner.", "strategy": {"name": "notes", "screen": true, "heal": 0.45},
   "team": [[183, 92], [79, 92], [18, 93], [89, 93], [99, 94], [179, 95]], "aceItem": "honeycomb",
   "sets": {"183": ["guard_wall", "mirror_wall", "crossing_over", "soul_flare", "astral_ray", "grave_toll"], "79": ["arc_flare", "storm_lance", "sap_churn", "sun_soak", "bramble_burst", "hot_breath"], "18": ["rock_slam", "toxic_sting", "brine_soak", "husk_burst", "gear_grind", "grit_wall"], "89": ["lumen_burst", "riptide", "nectar_sip", "wonder_beam", "tide_flow", "hush_song"], "99": ["aeon_jaws", "gnash", "tide_ram", "marsh_lunge", "lie_low", "death_roll"], "179": ["sun_lance", "sap_churn", "sun_soak", "timber_slam", "bloom", "bramble_burst"]}}},
 "beats": {"b11_champ": {"area": "league5", "person": "Dr. Amaya", "need": {"badges": 8}, "battle": "amaya", "gist": "Before: she turns round, muddy boots, clipboard. 'You found all my notes. Good. I left them for you.' After: she needs a calm partner for one more sample. Meet her at the GREAT SINK, west of PRAIRIETON. The Sprout Lab is open again."}}}
```
After the win, the Sprout Lab door in Palm Haven opens (`lab_ph`, 12x10 room): assistant NPC, wall of her notes (reread the beats), 1 `keystone`.
**Text needed:** `before` 2-3 lines, `lose` 1-2, `after` 1 for each of the five.
