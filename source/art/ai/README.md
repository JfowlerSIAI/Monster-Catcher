# AI art pipeline

| Step | Command (from source/) |
|---|---|
| 1. Prompts (regenerate after adding species/types) | `python3 -I tools/ai_prompts.py .` → PROMPTS.md, prompts.json, sheets.json |
| 2a. Free: ChatGPT / Gemini app | attach `raw/s1.png` (style lock), paste a prompt from PROMPTS.md, save result as `raw/<sheet id>.png` |
| 2b. Paid API (needs key in env) | `python3 -I tools/ai_batch.py list` / `gemini-batch <ids> --yes` / `gemini-poll` / `openai <ids> --yes` |
| 3. Slice | `python3 -I tools/ai_slice.py . [sheet ids]` → out/*.png, preview/<sheet>.png |
| 4. Build | `build_atlas.py` adds every out/*.png to the atlas (same name as an atlas key = replacement) |
| Variants | `python3 -I tools/recolor.py night|dusk|autumn|winter|hue|swap in out` |

Names: `mon<id>F` front 48x48, `mon<id>B` back 48x48, `mon<id>I` icon 16x16; tiles use atlas keys (tree, bush, ...); `fx_<type>_<hit|shot|aura|blast><frame>` 32x32.
Later sheets override earlier ones (s5 redraws beat s1/s2). Sheet cell options in sheets.json: size, colors, fill, anchor, key (false = ground tile, no keying), glass (re-tint see-through parts), trim, speck.
Rules: original designs only (no franchise look-alikes); keys never in files or chat.
