# rewrite buildBigwater's ROWS in game.js from bigwater.py
import re, sys, os; sys.path.insert(0, os.path.dirname(__file__)); import bigwater as b
g = os.path.join(os.path.dirname(__file__), '..', '..', 'source', 'web', 'game.js'); s = open(g).read()
rows = ',\n'.join("    '%s'" % r for r in b.rows)
s, n = re.subn(r"(function buildBigwater\(\) \{\n  const ROWS = \[\n).*?(,\n  \];)", lambda m: m[1] + rows + m[2], s, flags=re.S)
assert n == 1; open(g, 'w').write(s)
