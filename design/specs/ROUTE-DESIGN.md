# Route design guide (read before drawing any route)

A route is a place that makes sense first and a maze second. Write these down before drawing tiles.

1. **Why does it look like this?** One sentence on what the land is used for. Every wall, canal, road and building must follow from it. No obstacle that exists only to block.
2. **One goal you can see.** The road or landmark you want is visible early, and something in the world explains why you can't walk straight to it (washout, raised bridge, rockfall).
3. **Detours have causes.** Each turn of the path comes from one of those causes. Straight things (canals, roads, rows) stay straight; natural things (shore, rock) don't. Natural features are never ruler-straight; man-made ones can be. Creeks and banks wander and change width.
4. **Sections, one idea each.** 3-4 sections, each with its own look and one idea (lanes through crops, a bank walk, open burned ground, a yard). No section repeats another.
5. **Landmarks.** Each screen (10x9 tiles) has something that says where you are.
6. **Rewards seen first.** At least one item is visible before you can reach it.
7. **A way home.** One-way ledges or a loop make the walk back shorter.
8. **People where people would be.** Trainers stand at their work (cutter in the field, pump worker at the gate), mostly at crossings.
9. **No bypass** (see README): `noBypass` on the area; maptest checks it.

## Route 3, Canefield Road
Land use: drained cane farm. A farm road runs west beside fields; side canals cross it; a pump house controls the water.
- Goal: the road itself. It carries on west in plain view.
- Causes: a canal washed the road out; the next road bridge is raised by the pump station.
- Sections: working cane field (lanes, uncut rows) -> burned field (stubble, regrowth) -> pump yard.

## From comparable games' routes (lessons only, copy no layout)
- No straight run from door to door, even when the exits line up: a cause (cross fence, herd, washout) doglegs it.
- Branches that split should differ in look, feel and reward, then merge at a landmark.
- One-way ledges are return shortcuts; small side pockets hold the extras.
- Put trainers at forks and merges, where they pace the walk.

## From Rob's reference maps (design lessons only, copy no layout)
- Fill what isn't walkable with mass (trees, cane, water, cliffs) so the walkable space reads as corridors, not open fields.
- One visible track threads the whole route and leads the eye; grass flanks or crosses it.
- Irregular edges for natural things; ledges across a corridor as one-way shortcuts.
