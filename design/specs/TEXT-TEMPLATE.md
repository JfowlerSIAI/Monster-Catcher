# Text template (for Haiku 5.5)

You get one area file and this page. Return **only** the JSON below, complete, no comments. Do not invent ids, items, monsters, places or facts beyond the area file. Do not change numbers.

## Limits (tests fail otherwise)
| Field | Lines | Max characters per line |
|---|---|---|
| trainer `before` | 1-2 | 70 |
| trainer `lose` | 1 | 45 |
| trainer `after` | 1-2 | 75 |
| leader `before` / `lose` / `after` | 3 / 2 / 2-3 | 75 |
| npc | 1-2 | 75 |
| sign | title + 1 | title 24, line 70 |
| locked door | 1-2 | 65 |
| quest `title` | 1 | 22 |
| quest `ask` / `remind` / `thanks` / `after` / `deliverLines` | 2 / 1 / 2 / 1 / 2 | 75 |
| item `desc` | 1 | 85 |

## Voice
- Plain, warm, a little funny. Short sentences. One idea per line. Reading age 10.
- Monster, place, item, move and leader names in CAPITALS (`BIGWATER`, `HERB TONIC`). People in talk: normal case, except leaders.
- Straight quotes, three dots `...`, no em dashes, no emoji.
- Real Florida names never appear (say BIGWATER, not Okeechobee).
- Never say "Pokemon", "Pokedex", "gym badge number", level numbers, or which monster learns a move.
- `after` for a trainer must carry the `hint` from the area file, in the trainer's own words. Gym support hints suggest the plan, never name moves or monsters.
- People with no stated pronouns: they/them or their name. Tully is they/them. Dr. Amaya is she/her.

## Output
```json
{
 "signs": {"<sign key>": ["TITLE", "line"]},
 "doors": {"<building key>": ["line"]},
 "npcs": {"<npc key>": ["line", "line"]},
 "trainers": {"<id>": {"before": [], "lose": [], "after": []}},
 "quests": {"<id>": {"title": "", "ask": [], "remind": [], "thanks": [], "after": [], "deliverLines": []}},
 "items": {"<id>": "desc"},
 "beats": {"<beat id>": {"lines": [], "after": []}}
}
```
`deliverLines` only for deliver quests. Keys come from the area file; `npcs` keys are `n1`, `n2`... in the order of its **Talk** list, `signs` from **Signs**, `doors` from **Doors**. Leave a group out if the area has none.

## Example (Starlight City, shipped)
`"cass": {"before": ["Pick a card, any card! ...Wrong card. Battle!"], "lose": ["You found the trick!"], "after": ["Their tricks only work if you stay in.", "Switching out wipes the slate clean."]}`

## Check before returning
Every trainer, quest, item, sign, door, npc and beat in the area file has an entry; every line is under its limit; the JSON parses.
