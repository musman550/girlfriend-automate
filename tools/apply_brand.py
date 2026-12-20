#!/usr/bin/env python3
"""Writes the brand links from brand.json into every website footer between
<!-- BRAND:START --> and <!-- BRAND:END --> markers (docs/**/*.html)."""
import glob
import json
import re

brand = json.load(open("brand.json", encoding="utf-8"))
site = brand["website"]
parts = [f'<a href="{site["url"]}">{site["label"]}</a>'] + [
    f'<a href="{l["url"]}">{l["emoji"]} {l["network"]}: {l["label"]}</a>' for l in brand["links"]]
line = "<p>🌐 " + " ".join(parts) + "</p>"
block = f"<!-- BRAND:START -->{line}<!-- BRAND:END -->"
changed = 0
for f in glob.glob("docs/**/*.html", recursive=True):
    s = open(f, encoding="utf-8").read()
    if "<!-- BRAND:START -->" not in s:
        continue
    n = re.sub(r"<!-- BRAND:START -->.*?<!-- BRAND:END -->", lambda m: block, s, flags=re.S)
    if n != s:
        open(f, "w", encoding="utf-8").write(n)
        changed += 1
print(f"apply_brand: {changed} page(s) updated")
