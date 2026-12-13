#!/usr/bin/env python3
"""Move dev-only spoiler data out of tracked files into data/private/ (gitignored).
Usage: python3 -I tools/split_private.py <source dir>
- species "niche" fields in data/monsters.json -> data/private/niches.json ({id: niche})
Idempotent. Run before committing if monsters.json gained niche fields."""
import json, os, re, sys
SRC = sys.argv[1] if len(sys.argv) > 1 else '.'
mp = os.path.join(SRC, 'data', 'monsters.json'); pdir = os.path.join(SRC, 'data', 'private'); np = os.path.join(pdir, 'niches.json')
M = json.load(open(mp))
found = {str(s['id']): s['niche'] for s in M['species'] if 'niche' in s}
if not found: print('no niche fields in monsters.json'); sys.exit(0)
os.makedirs(pdir, exist_ok=True)
N = json.load(open(np)) if os.path.exists(np) else {}
N.update(found)
json.dump(N, open(np, 'w'), indent=1, ensure_ascii=False)
txt = re.sub(r'\n[ \t]*"niche": "(?:[^"\\]|\\.)*",?(?=\n)', '', open(mp).read())
M2 = json.loads(txt)
assert not any('niche' in s for s in M2['species']) and len(M2['species']) == len(M['species'])
open(mp, 'w').write(txt)
print(f'moved {len(found)} niches -> {np}')
