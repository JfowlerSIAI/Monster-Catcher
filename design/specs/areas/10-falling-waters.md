# 10. Falling Waters (dead end)
`falls` 36x30, off Route 14. A creek drops seventy feet into a round green sink and vanishes. The only real waterfall in the region.

**Map.** Enter south. A stair path (ledges down, ramp up on the far side) spirals round a central sink; the waterfall is a 4x6 animated water column on the north wall. Rim loop up top: rocks and rare monsters. Bottom ledge behind the fall: hidden pocket with the best item.

```json
{"id": "falls", "name": "FALLING WATERS", "size": [36, 30], "exits": [["S", 18, "suwannee", "N", 30]],
 "routes": {"falls": {"name": "FALLING WATERS", "levels": [29, 35], "band": [23, 68],
  "day": [[167, 25], [49, 20], [52, 20], [47, 15], [50, 15], [168, 5]],
  "night": [[167, 25], [186, 20], [49, 20], [54, 15], [168, 10], [9, 10]]}},
 "trainers": {
  "dell": ["ROCK CLIMBER", "Dell", "hiker", 34, [[63, 34], [17, 35]], "the old stone one only shows itself on the rim"],
  "nadia": ["WATERFALL MONK", "Nadia", "keeper2", 36, [[74, 34], [139, 34], [91, 35]], "there is a dry spot behind the falling water"]},
 "pickups": ["grand_remedy", "crystal_pod"], "hidden": ["sparring_tape"]}
```
Create `sparring_tape` here if Neon Bay is not built yet: boost Fighting, $5000.
**Signs:** entry (FALLING WATERS, nobody knows where the water goes). **Talk:** 1 ranger: we put dye in once, it never came out anywhere.
