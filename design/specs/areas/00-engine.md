# 0. Engine prep (no new map)

Small, additive, all covered by `mechtest.js` / `savetest.js` / `talktest.js` cases. Ship as its own version.

**1. Story beats** `source/data/story.json` → `DATA.story` (validated in build_data.py).
`{id: {area, x, y, sprite, name, dir, need:{badges:n, beats:[ids], champion:true, legendDone:true}, lines, battle:trainerId|null, after, hide:false, give:{item,n}|null}}`
- Save key `story: []` (list of done ids; missing in old saves = none done). The person stands there once `need` is met, talks on A, battles if `battle`, then the id is added on a win (or at once without a battle). Losing leaves it open. After that they say `after`, or vanish if `hide`.
- `champion` and `legendDone` = save flags set by areas 20 and 21. `person` in the area files is `name` here; `gist` is what the `lines` must say.
- **Load order:** `resetWorld()` calls `setArea()` before `loadMonsters()`, so badges and story are not loaded yet when people are placed. Place beat people (and function-text NPCs) after `loadMonsters()`, and again right after a badge or beat is gained. If one would land on the player or the follower, move the player to `AREA.start`.
- The person must never stand on the only path. An old save with any badge count of 1 or more gets the first beat right away, then the rest in order as its count allows.

**2. NPC lines by progress.** An `npcs` entry's text may be a function returning the lines. Used for "springs run steady" and gate rangers.

**3. Strategy keys** in `strategyMove()` (same order as listed; each only if the mon knows a legal move):
| Key | Behavior |
|---|---|
| `status: [kinds]` | as today, but accepts a list; first kind it has |
| `hazard: true` | hp >= 50% and foe side lacks that hazard (spikes: < 2 layers): lay it |
| `phaze: true` | player has +2 total stages, or >= 2 hazard kinds are down and roll < 40%: use a phaze move, never twice in a row |
| `weather: 'rain'` | that weather is not active: call it |
| `screen: true` | no own screen of that kind up: raise it |
| `noSwitch: true` | trainer AI never switches voluntarily (`foeSwitchChoice` returns -1) |

**4. Trainer field `abil: {speciesId: [ids]}`**: `trainerMon` sets `m.abils` (padded from the pool to the normal count). build_data asserts each id is in that species' pool.

**5. Trainer field `scale: [base, perBadge]`** (rival): ace = base + perBadge x badges, size = min(6, 2 + floor(badges / 2)), uses `poolTiers`; no gym reset, no rematch.

**6. Pod conditions**: `cond.night: true` (night by the real clock) and `cond.minLv: n`. Show them in `podBonus`, the picker and the bag text like the others.

**7. Badges**: add `lunker` (Bigwater, Lou, #7ab0d8/#2a5a88), `sinkhole` (Prairieton, Dr. Hale, #d8b888/#7a5230), `fang` (Sawgrass Landing, Gus, #b890d8/#4a7a3a), `sunset` (Farthest Key, Nell, #f8a060/#c04868) to `BADGES`, in that order after `encore` in `BADGE_ORDER`. `RM_GYM`: bw, pr, sl, fk.

**8. Save fixtures** in `savetest.js`: two literal v0.47 saves (2 badges: coquina, blossom; 3 badges: plus liftoff) with no `story`, `champion` or `legendDone`. Each loads in every shipped town and route, keeps everything, sees Tully in Palm Haven, and saves again. Later threads reuse them.

**9. Rival trainer and first beat** (Palm Haven, by the road west, off the path):
```json
{"trainers": {"tully1": ["NEIGHBOR", "Tully", "boy", 40, [[5, 10], [3, 11]], "says Dr. Amaya's last note mentions the big lake"]},
 "tully": {"scale": [11, 10], "poolTiers": {"0": [5, 3], "2": [5, 15, 3], "4": [5, 15, 36, 3], "6": [5, 15, 36, 10, 3], "8": [5, 15, 36, 10, 46, 3]}},
 "beats": {
  "b1_lab": {"area": "town", "person": "Tully", "need": {"badges": 1}, "battle": "tully1", "gist": "Tully knocks on the locked lab door. Nobody has seen Dr. Amaya in weeks. Friendly battle to see who should go look. After: the last note on her door says BIGWATER, about the lake level."}}}
```
Until Route 3 exists, `after` points north instead. `tully1`, `tully2`, `tully3` share the `tully` block.
