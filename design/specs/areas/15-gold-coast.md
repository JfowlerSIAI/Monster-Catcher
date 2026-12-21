# 15. Gold Coast (Route 16)
`coast` 36x64. Palm Haven south to Neon Bay. Beach highway, marinas, big houses, storm damage.

**Map.** Gate: six badges at the north end (storm crew, wrecked bridge). Palm Haven side: extend the main path south, x15-16, rows 25-27. Three parts: broken bridge with a detour over sandbars; marina of docks `B` and moored boats, a real maze; avenue of royal palms with hedged gardens (butterfly and parrot spots) beside an open beach with ledges. The skyline of Neon Bay shows on the last screen (signs and paved tiles start).

```json
{"id": "coast", "name": "GOLD COAST", "size": [36, 64], "exits": [["N", 16, "town", "S", 15], ["S", 20, "neon", "N", 26]], "gate": {"town": "badges:6"},
 "routes": {"coast": {"name": "GOLD COAST", "levels": [27, 33], "band": [23, 68],
  "day": [[124, 25], [122, 20], [13, 20], [126, 15], [127, 10], [23, 10]],
  "night": [[122, 25], [126, 20], [22, 20], [15, 15], [124, 10], [14, 10]]}},
 "trainers": {
  "chip": ["BRIDGE CREW", "Chip", "ranger", 36, [[154, 32], [70, 33]], "the last storm took the bridge in one bite"],
  "bianca": ["YACHT OWNER", "Bianca", "keeper", 60, [[148, 33], [27, 36]], "you can cross the marina deck to deck"],
  "sol": ["JOGGER", "Sol", "beach", 34, [[139, 33], [57, 34]], "the east ledges drop you onto the beach"],
  "winnie": ["GARDENER", "Winnie", "grower", 34, [[101, 33], [34, 34], [32, 34]], "striped fliers blow in with storms and stay for the flowers"],
  "ernesto": ["RETIREE", "Ernesto", "elder", 38, [[137, 34], [142, 35]], "wild parrots, the whole flock gossips"]},
 "pickups": ["herb_elixir", "kelp_pod", "full_bloom", "skill_fly_by"], "hidden": ["velvet_ribbon", "herb_elixir"]}
```
**Signs:** both ends (ROUTE 16), bridge (STORM DAMAGE, crews only, six badges), marina (no wake, no naps).
**Talk:** 1 crew at the gate, before and after. 2 neighbor: feral parrots learned my phone ringtone.
