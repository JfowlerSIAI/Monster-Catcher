#!/usr/bin/env python3
"""UI rule check (Rob, v0.14): A only selects / confirms / goes deeper; B always goes back.
Fails the build if code lets A close a screen (A tested together with B or START on a close path)
or if a menu has a back-out item (BACK, CLOSE, BYE, LEAVE, LOG OFF, CANCEL) - B does that.
Dialog text advance (A or B) and the level-up stat popup (A or B to continue) are allowed."""
import re, sys, os
SRC = sys.argv[1] if len(sys.argv) > 1 else '.'
bad = []
ALLOW = ('dialog.shown', 'dialog.i', 'B.lvPop')
for f in ('game.js', 'monsters.js'):
    L = open(os.path.join(SRC, 'web', f)).read().split('\n')
    for n, line in enumerate(L, 1):
        ctx = ' '.join(L[n - 1:n + 2])  # this line + next two (dialog advance spans lines)
        if re.search(r"jp\('a'\)\s*\|\|\s*jp\('(b|start)'\)|jp\('(b|start)'\)\s*\|\|\s*jp\('a'\)", line) and not any(a in ctx for a in ALLOW):
            bad.append(f'{f}:{n}: A shares a close/back path: {line.strip()[:120]}')
        m = re.search(r"label:\s*'(BACK|CLOSE|BYE|LEAVE|LOG OFF|CANCEL|EXIT)'", line)
        if m: bad.append(f'{f}:{n}: menu has a back-out item "{m.group(1)}" (use B / onBack)')
if bad:
    print('UI CHECK FAILED:'); print('\n'.join(bad)); sys.exit(1)
print('ui check ok')
