#!/usr/bin/env python3
"""Every finding of one check script as Markdown, for the GitHub job summary.

GitHub keeps only 10 error and 10 warning annotations per step; this lists all of them.
    python3 -I summary.py <title> <captured-output>
Reads GitHub annotation lines (::error file=F,line=L::message) and local lines ([error] F:L message).
Prints nothing when there are no findings.
"""
import re
import sys
from collections import Counter

MAX_ROWS = 1000  # the summary is capped at 1 MiB per step

title, path = sys.argv[1], sys.argv[2]
gh = re.compile(r'^::(error|warning|notice)\s+(?:[^:]*?file=([^,:]+))?(?:[^:]*?line=(\d+))?[^:]*::(.*)$')
local = re.compile(r'^\[(error|warning|notice)\]\s+(\S+?):(\d+)\s+(.*)$')
rule_re = re.compile(r'\[([a-z0-9][a-z0-9:._-]*)\](?=:|\s*$)', re.I)

rows = []
with open(path, encoding='utf-8', errors='replace') as fh:
    for raw in fh:
        line = raw.rstrip('\n')
        m = gh.match(line) or local.match(line)
        if not m:
            continue
        level, file, num, msg = m.group(1), m.group(2) or '', m.group(3) or '', m.group(4)
        msg = msg.replace('%0A', ' ').replace('%25', '%')
        if file == '.github' or 'Node.js 20 is deprecated' in msg:
            continue  # runner notices, not findings
        rule = rule_re.search(msg)
        rows.append((level, file, num, msg, rule.group(1) if rule else ''))

if not rows:
    sys.exit(0)

errors = sum(1 for r in rows if r[0] == 'error')
warnings = sum(1 for r in rows if r[0] == 'warning')


def cell(s):
    return s.replace('|', '\\|').replace('\n', ' ')[:300]


out = [f'### {cell(title)}: {errors} error(s), {warnings} warning(s)', '']
if errors + warnings > 20:
    out.append(f'> GitHub annotates at most 10 errors and 10 warnings per step; all {len(rows)} findings are listed here.')
    out.append('')
counts = Counter((r[0], r[4] or '(no rule id)') for r in rows)
out += ['| Level | Rule | Count |', '| --- | --- | ---: |']
for (level, rule), n in sorted(counts.items(), key=lambda kv: (kv[0][0] != 'error', -kv[1], kv[0][1])):
    out.append(f'| {level} | `{cell(rule)}` | {n} |')
out += ['', '<details><summary>Every finding</summary>', '', '| Level | File | Line | Message |', '| --- | --- | ---: | --- |']
order = {'error': 0, 'warning': 1, 'notice': 2}
for level, file, num, msg, _ in sorted(rows, key=lambda r: (order[r[0]], r[1], int(r[2] or 0)))[:MAX_ROWS]:
    out.append(f'| {level} | `{cell(file)}` | {num} | {cell(msg)} |')
if len(rows) > MAX_ROWS:
    out.append(f'| | | | {len(rows) - MAX_ROWS} more not shown: run ci-local.sh for the full list |')
out += ['', '</details>', '']
print('\n'.join(out))
