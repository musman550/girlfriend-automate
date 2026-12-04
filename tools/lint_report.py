#!/usr/bin/env python3
"""Turns Android lint XML and Kotlin compiler output into one readable report (lint.txt)
and a few GitHub annotations. Goal of the project: zero warnings."""
import glob
import re
import sys
import xml.etree.ElementTree as ET

items = []
for f in glob.glob("app/build/reports/lint-results*.xml"):
    for issue in ET.parse(f).getroot().iter("issue"):
        loc = issue.find("location")
        where = ""
        if loc is not None:
            where = f"{loc.get('file', '').replace('/home/runner/work/girlfriend-automate/girlfriend-automate/', '')}:{loc.get('line', '')}"
        items.append((issue.get("severity", "?"), issue.get("id", "?"), issue.get("message", ""), where))

try:
    for line in open("gradle-full.log", encoding="utf-8", errors="ignore"):
        m = re.match(r"^w: (?:file://)?(.*?):(\d+):\d+ (.*)$", line.strip())
        if m:
            items.append(("Warning", "kotlin", m.group(3), f"{m.group(1).split('girlfriend-automate/')[-1]}:{m.group(2)}"))
        elif line.startswith("w: "):
            items.append(("Warning", "kotlin", line[3:].strip(), ""))
except FileNotFoundError:
    pass

order = {"Fatal": 0, "Error": 1, "Warning": 2, "Informational": 3}
items = sorted(set(items), key=lambda x: (order.get(x[0], 9), x[1], x[3]))
with open("lint.txt", "w", encoding="utf-8") as out:
    out.write(f"{len(items)} findings\n\n")
    for sev, rid, msg, where in items:
        out.write(f"[{sev}] {rid} {where}\n    {msg}\n")
counts = {}
for sev, *_ in items:
    counts[sev] = counts.get(sev, 0) + 1
print("LINT SUMMARY", counts or "clean")
for sev, rid, msg, where in items[:8]:
    kind = "error" if sev in ("Fatal", "Error") else "warning"
    f, _, ln = where.partition(":")
    print(f"::{kind} file={f},line={ln or 1}::{rid}: {msg[:180]}")
sys.exit(0)
