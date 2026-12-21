# 7. Spring Run (Route 11) + new line
`springrun` 44x56. Silverrun north to Prairieton. Clear river, tubing, ferns.

**Map.** The run snakes down the middle. Two tubing docks: stepping on a dock's end tile floats the player one way downstream (warp tile pair, south only) as the shortcut. East bank: fern maze with eelgrass coves. West bank: rope-swing beach and trainers. Two footbridges. Near the north end, loose book pages blow about and the bookworm line appears.

```json
{"id": "springrun", "name": "SPRING RUN", "size": [44, 56], "exits": [["S", 20, "silverrun", "N", 14], ["N", 22, "prairieton", "S", 12]],
 "routes": {"springrun": {"name": "SPRING RUN", "levels": [24, 30], "band": [20, 58],
  "day": [[90, 25], [88, 20], [93, 20], [184, 10], [46, 10], [104, 10], [92, 5]],
  "night": [[88, 20], [93, 20], [184, 20], [90, 15], [54, 15], [92, 10]],
  "daySeason": [{"months": [11, 12, 1, 2, 3], "table": [[25, 20], [90, 20], [93, 20], [88, 15], [184, 15], [92, 10]]}]}},
 "species": [
  {"id": 184, "name": "INKWEEVIL", "line": "inkweevil", "types": ["Psychic", "Bug"], "base": [48, 34, 46, 52, 50, 30], "evolve": [185, 26]},
  {"id": 185, "name": "FOLIARCH", "line": "inkweevil", "types": ["Psychic", "Bug"], "base": [78, 50, 82, 96, 88, 46], "evolve": null}],
 "trainers": {
  "gail": ["TUBER", "Gail", "beach", 28, [[149, 29], [24, 30]], "docks float you downstream, a quick way back"],
  "perry": ["SNORKELER", "Perry", "boy", 28, [[30, 29], [143, 30]], "in winter the big gentle ones come up the run to keep warm"],
  "quinn": ["STUDENT", "Quinn", "girl", 28, [[159, 30], [161, 31]], "the campus library keeps losing pages, and something is eating them"],
  "ferdie": ["FERN COLLECTOR", "Ferdie", "elder", 30, [[111, 29], [105, 30], [86, 31]], "one fish here likes water colder than anyone else can stand"]},
 "pickups": ["herb_elixir", "crystal_pod", "mend_berry", "skill_moon_glint"], "hidden": ["tide_pearl"]}
```
**New line (use `helpers.D` in a new `spec6.py`, art as code sprites until the art thread draws it).** Identity: a scholar that wins by knowing what you will do.
- INKWEEVIL: plump bookworm beetle, ink-drop horn, two tiny quill feathers for wings. "It eats one page a night and remembers every word." FOLIARCH: tall beetle with a cape of quill wings, glowing script running along its shell. "Its shell is written over in a script no one can read. It can."
- Eggs Insectoid. Female 0.5. moveTheme can Psychic, Bug, Normal, Dark (ink); why: it reads minds like pages and fights with ink and quills.
- Moves: bump, mind_ping (1), silk_snare 3, dust_glow 8, still_mind 13, echo_pulse 18, drone_hum 24, guard_wall 29, mind_surge 34, dusk_pulse 40; final adds mirror_wall 26, astral_ray 46. Seeds: dizzy_pulse, muddle_eye.
- Sig ability MARGIN NOTES (hook `copy_rises`: like Copy Stance, own name and text). Pool fill from: blind_eye, scout, mirror_hide, steady_mind, bright_mind, echo_sense, quick_trick. Dev niche: screen setter that punishes setup sweepers.
**Signs:** both ends (ROUTE 11), dock (TUBE DOCK, downstream only), swing (ROPE SWING, no monsters over 200 lb).
**Talk:** 1 swimmer: seventy-two degrees, every day, forever. 2 kid: a bug borrowed my homework.
