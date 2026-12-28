#!/usr/bin/env python3
# The purchases of one player from a minute on, on few lines: python3 tools/balance/late.py /tmp/wb-balance/curve-1.json normal 90
import json, sys
f, who, a = sys.argv[1], (sys.argv + ['normal'])[2], float((sys.argv + ['', '90'])[3] or 90)
d = next(r for r in json.load(open(f)) if r['who'] == who)
print(' | '.join(f"{b['t']:.0f} {b['id']} {b['price'] // 1000}K w{b['wait']:.1f} c{b['choice']}" for b in d['buys'] if b['t'] >= a))
