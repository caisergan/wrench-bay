#!/usr/bin/env python3
"""How full is each asset-remake session's context window?
  context.py                  the lead and every agent (newest session per worktree)
  context.py --here           only the session of the current folder (agents: run this from your worktree root)
  context.py --watch 55       wait until some agent reaches 55 %, print it and exit
Reads the token usage the Claude CLI writes to its own transcripts. The window of claude-opus-5-6 is 1,000,000 tokens."""
import glob, json, os, re, sys, time
WINDOW = 1_000_000
BASE = os.path.expanduser('~/.claude/projects')
slug = lambda path: re.sub(r'[^A-Za-z0-9]', '-', path)

def used(path):
    last = 0
    with open(path, errors='ignore') as f:
        for line in f:
            if '"usage"' not in line: continue
            try: o = json.loads(line)
            except ValueError: continue
            m = o.get('message')
            u = m.get('usage') if isinstance(m, dict) else None
            if not u or o.get('isSidechain'): continue
            n = sum(u.get(k) or 0 for k in ('input_tokens', 'cache_read_input_tokens', 'cache_creation_input_tokens', 'output_tokens'))
            last = n or last
    return last

def newest(folder):
    files = glob.glob(folder + '/*.jsonl')
    return max(files, key=os.path.getmtime) if files else None

def rows(here=False):
    folders = [os.path.join(BASE, slug(os.getcwd()))] if here else sorted(
        glob.glob(BASE + '/*wrench-bay-worktrees-mc-agent-*') + [BASE + '/-Users-egeayyildiz-Desktop-personal-projects-wrench-bay'])
    for d in folders:
        p = newest(d)
        if p:
            m = re.search(r'mc-agent-(.+)-\d+$', d)
            yield (m.group(1) if m else 'lead' if not here else 'this session'), used(p), time.time() - os.path.getmtime(p)

def show(r): print(f'{r[0]:<14} {r[1] / WINDOW:6.1%}  {r[1]:>8,} tokens   last activity {r[2] / 60:.0f} min ago')

if '--watch' in sys.argv:
    limit = float(sys.argv[sys.argv.index('--watch') + 1]) / 100
    while True:
        over = [r for r in rows() if r[1] / WINDOW >= limit and r[2] < 900]
        if over:
            for r in over: show(r)
            break
        time.sleep(60)
else:
    for r in rows('--here' in sys.argv): show(r)
