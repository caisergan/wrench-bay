"""After a merge conflict in the list of tools/gameplay-check/checks/index.mjs: keep the job names of both sides. Run at the root of the worktree."""
import re
p = 'tools/gameplay-check/checks/index.mjs'; s = open(p).read()
names = lambda t: [x.strip() for x in re.search(r'JOBS = \{(.*)\}', t, re.S).group(1).split(',') if x.strip()]
for m in reversed(list(re.finditer(r'<<<<<<< [^\n]*\n(.*?)=======\n(.*?)>>>>>>> [^\n]*\n', s, re.S))):
    a, b = m.group(1), m.group(2); la, lb = a.splitlines(True), b.splitlines(True); r = ''.join(l for l in la + [x for x in lb if x not in la] if 'JOBS = {' not in l)
    if 'JOBS = {' in a:
        A, B = names(a), names(b); new = [x for x in B if x not in A]; print('ours', len(A), 'theirs', len(B), 'new', new); r += 'export const JOBS = { ' + ', '.join(new + A) + ' };\n'
    s = s[:m.start()] + r + s[m.end():]
open(p, 'w').write(s)
