#!/usr/bin/env python3
"""Findings that only a phpcs:ignore comment hides.

    python3 -I phpcs-reviewed.py <report-with-annotations.json> <report-ignoring-annotations.json>
Prints one "file<TAB>line<TAB>message [sniff]" line per finding in the second report but not the first.
"""
import json
import sys


def load(path):
    try:
        with open(path, encoding='utf-8', errors='replace') as fh:
            data = json.load(fh)
    except (OSError, ValueError):
        return {}
    found = {}
    for file, info in (data.get('files') or {}).items():
        for m in info.get('messages', []):
            found[(file, m.get('line', 1), m.get('source', ''))] = m.get('message', '')
    return found


kept, everything = load(sys.argv[1]), load(sys.argv[2])
for (file, line, source), message in sorted(everything.items()):
    if (file, line, source) not in kept:
        print(f'{file}\t{line}\t{message} [{source}]'.replace('\n', ' '))
