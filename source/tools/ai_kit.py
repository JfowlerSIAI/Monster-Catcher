#!/usr/bin/env python3
"""Builds the art kit zip Rob runs on his PC (generate.py + pending prompts + style reference).
Usage: python3 -I tools/ai_kit.py <source_dir> <out_zip_without_.zip>   (run tools/ai_prompts.py first)"""
import sys, os, json, shutil, tempfile
from PIL import Image
SRC, OUT = sys.argv[1], sys.argv[2]
AI = os.path.join(SRC, 'art', 'ai')
have = {os.path.splitext(f)[0] for f in os.listdir(os.path.join(AI, 'raw'))}
todo = [{'id': p['id'], 'prompt': p['prompt']} for p in json.load(open(os.path.join(AI, 'prompts.json')))['prompts'] if p['id'] not in have]
tmp = tempfile.mkdtemp(); kit = os.path.join(tmp, 'mc-art-kit'); os.makedirs(kit)
for f in ('generate.py', 'README.txt'): shutil.copy(os.path.join(SRC, 'tools', 'art-kit', f), kit)
json.dump(todo, open(os.path.join(kit, 'prompts.json'), 'w'), indent=1)
shutil.copy(os.path.join(AI, 'raw', 'style-fronts.png'), os.path.join(kit, 'reference.png'))
shutil.make_archive(OUT, 'zip', tmp, 'mc-art-kit'); shutil.rmtree(tmp)
print(len(todo), 'pending sheets ->', OUT + '.zip')
