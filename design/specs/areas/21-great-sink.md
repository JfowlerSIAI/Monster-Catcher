# 21. Great Sink (post-game finale)
`sink` 40x44 + cave `sink2` 30x36. West of Prairieton, champion only. A giant round hole in the forest, ferns dripping all the way down.

**Map.** `sink`: spiral of boardwalk steps and ledges down three rings; each ring a grass loop. Bottom: a cave mouth. `sink2`: not flagged `indoor` art-wise but dark (new flag `cave: true`: no weather, no day tint, cave wall and floor tiles); blue pools, stone columns, one-way ledges to the lowest pool. The guardian waits there.
```json
{"id": "sink", "name": "GREAT SINK", "size": [40, 44], "exits": [["E", 20, "prairieton", "W", 34]], "cave": {"id": "sink2", "size": [30, 36]},
 "routes": {"sink": {"name": "GREAT SINK", "levels": [44, 50], "band": [34, 98],
  "day": [[16, 30], [173, 25], [17, 15], [168, 15], [167, 15]],
  "night": [[173, 30], [16, 25], [186, 20], [17, 15], [168, 10]]}},
 "trainers": {
  "ito2": ["PROFESSOR", "Ito", "elder", 60, [[183, 60], [185, 61], [164, 61]], "the walls are old sea floor, count the shells"],
  "vera": ["CAVE DIVER", "Vera", "ranger", 60, [[155, 61], [146, 61], [92, 62]], "past this pool nobody has mapped anything"]},
 "legend": {"species": 172, "level": 70, "area": "sink2"},
 "beats": {
  "b12_sink": {"area": "sink", "person": "Dr. Amaya", "need": {"champion": true}, "battle": null, "gist": "At the rim with Tully. The pulse is breathing. A guardian has slept under Sabalia since the sea left, and it is waking up startled. It pulls the water when it breathes in. Someone calm should be there when it opens its eyes."},
  "b13_calm": {"area": "sink", "person": "Dr. Amaya", "need": {"beats": ["b12_sink"], "legendDone": true}, "battle": null, "gist": "The springs are running steady, all of them, at once. She closes the notebook. 'Best sample I ever collected.' Tully asks if they can name the lake that just filled."}},
 "pickups": ["grand_remedy", "full_bloom", "keystone"], "hidden": ["spring_crystal", "honeycomb"]}
```
**Guardian.** Standing sprite by the lowest pool, A to start; level 70 regardless of band. Catching or beating it sets `legendDone`. If you beat it, flee, or lose, it is back the next real day until caught (there is one per save: once caught, gone). It cannot appear anywhere else.
**After `legendDone`:** Bigwater, Silverrun, Prairieton, Sugarsand and Farthest Key each change one talker's line to say the water is behaving.
**Signs:** rim (GREAT SINK, 120 feet down, 232 steps up). **Talk:** 1 ranger: it opened in one night, long before anyone wrote things down.
