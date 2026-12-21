# 9. Suwannee Trail (Route 14) + new line
`suwannee` 64x36. Prairieton west to Sugarsand. In-game name **LONGLEAF TRAIL**. Tall straight pines, wiregrass, black river, bogs.

**Map.** Three bands, east to west: (1) burnt longleaf flats, open, ledges; (2) the blackwater river with limestone shoals, crossed by a rock hop (sand and boulder path) in the south or a trestle bridge in the north; (3) pitcher-plant bog, boardwalk loops over wet grass. Trail north off the river bluff to Falling Waters. A small bat roost bridge at the east end for the night line.

```json
{"id": "suwannee", "name": "LONGLEAF TRAIL", "size": [64, 36], "exits": [["E", 14, "prairieton", "W", 18], ["W", 20, "sugarsand", "E", 14], ["N", 30, "falls", "S", 18]],
 "routes": {"suwannee": {"name": "LONGLEAF TRAIL", "levels": [27, 33], "band": [22, 65],
  "day": [[107, 25], [105, 20], [111, 20], [109, 15], [21, 10], [113, 5], [112, 5]],
  "night": [[186, 30], [109, 25], [105, 15], [111, 10], [21, 10], [9, 10]]}},
 "species": [
  {"id": 186, "name": "KNELLET", "line": "knellet", "types": ["Psychic", "Flying"], "base": [42, 34, 36, 50, 43, 50], "evolve": [187, 27]},
  {"id": 187, "name": "CAMPANOCT", "line": "knellet", "types": ["Psychic", "Flying"], "base": [66, 52, 58, 94, 65, 100], "evolve": null}],
 "trainers": {
  "jeb": ["TURPENTINER", "Jeb", "hiker", 32, [[154, 32], [158, 33]], "these pines need fire to open their cones"],
  "opaline": ["PLANT LOVER", "Opaline", "girl", 30, [[39, 33], [169, 34]], "bog flowers smell sweet right before they bite"],
  "tuck": ["CATFISHER", "Tuck", "sailor", 32, [[55, 33], [41, 34]], "the shoals are a shortcut if you mind the ledges"],
  "willa": ["BIRDER", "Willa", "birder", 32, [[119, 32], [103, 33], [74, 34]], "look for the halo of sound at dusk, by the old bridge"],
  "dov": ["CAVE DIVER", "Dov", "ranger", 34, [[149, 33], [148, 34], [173, 35]], "a waterfall hides north of the river bluff"]},
 "pickups": ["herb_elixir", "scholar_pod", "full_bloom", "skill_dune_stomp"], "hidden": ["fern_sprig", "panacea_moss"]}
```
**New line.** Identity: a night bell that decides when everyone moves.
- KNELLET: round bat with bell-shaped ears and a faint ring of light that pulses when it calls. "It hangs in old towers and hums the hour." CAMPANOCT: long-winged bat, three rings of sound-light around a bronze-furred chest. "When it calls, a halo spreads across the sky and every insect goes silent."
- Eggs Avian, Mammalian. moveTheme can Psychic, Flying, Normal; why: it thinks in echoes, flies, and shrieks.
- Moves: bump, gust (1), mind_ping 3, shrill_cry 8, swoop 13, echo_pulse 18, muddle_eye 23, fly_by 29, gale_burst 34, dizzy_pulse 39; final adds blow_away 27, astral_ray 46. Seeds: clear_wind, perch_rest.
- Sig ability DUSK BELL (hook `first_priority`: its first move after coming in strikes first; own name and text). Pool fill: echo_sense, levitate, quick_feet, momentum, scout, breezy, keen_eye. Dev niche: fast night disruptor and pivot.
**Signs:** both ends (ROUTE 14), river (BLACK RIVER, dark as coffee), bog (stay on the boards), north (FALLING WATERS).
**Talk:** 1 crew: burned it in spring, look at it now. 2 kid: a flower ate my sandwich.
