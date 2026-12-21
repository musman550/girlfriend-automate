#!/usr/bin/env python3
"""Keeps the website data fresh: docs/version.json (latest release), sitemap <lastmod> dates,
the "Latest release" line in llms.txt, and the brand footers. Run by site-refresh.yml."""
import datetime
import json
import os
import re
import subprocess
import urllib.request

REPO = os.environ.get("GITHUB_REPOSITORY", "musman550/girlfriend-automate")
BASE = "https://musman550.github.io/girlfriend-automate/"
WANT = ["GirlfriendAutomate.apk", "GirlfriendAutomate-Windows.exe", "GirlfriendAutomate-macOS.dmg",
        "GirlfriendAutomate-Linux.AppImage", "SHA256SUMS.txt"]


def api(path):
    h = {"Accept": "application/vnd.github+json", "User-Agent": "site-refresh"}
    if os.environ.get("GITHUB_TOKEN"):
        h["Authorization"] = "Bearer " + os.environ["GITHUB_TOKEN"]
    with urllib.request.urlopen(urllib.request.Request("https://api.github.com" + path, headers=h), timeout=60) as r:
        return json.load(r)


def write_if_changed(path, text):
    old = open(path, encoding="utf-8").read() if os.path.exists(path) else None
    if old != text:
        open(path, "w", encoding="utf-8").write(text)
        print("updated", path)


def version_json():
    rels = [r for r in api(f"/repos/{REPO}/releases?per_page=30") if not r["prerelease"] and not r["draft"]]
    rel = max(rels, key=lambda r: [int(x) for x in re.findall(r"\d+", r["tag_name"])])  # highest version, not newest by date
    assets = {a["name"]: {"url": a["browser_download_url"], "size": a["size"]} for a in rel["assets"]}
    data = {"tag": rel["tag_name"], "version": rel["tag_name"].lstrip("v"), "date": rel["published_at"][:10],
            "url": rel["html_url"], "assets": {k: assets[k] for k in WANT if k in assets}}
    write_if_changed("docs/version.json", json.dumps(data, indent=2) + "\n")
    return data


def git_date(path):
    out = subprocess.run(["git", "log", "-1", "--format=%cs", "--", path], capture_output=True, text=True).stdout.strip()
    return out or datetime.date.today().isoformat()


def sitemap():
    s = open("docs/sitemap.xml", encoding="utf-8").read()

    def fix(m):
        loc = m.group(1)
        rel = loc.replace(BASE, "")
        path = "docs/" + (rel + "index.html" if rel == "" or rel.endswith("/") else rel)
        pri = re.search(r"<priority>.*?</priority>", m.group(0))
        return f"<url><loc>{loc}</loc><lastmod>{git_date(path)}</lastmod>{pri.group(0) if pri else ''}</url>"

    write_if_changed("docs/sitemap.xml", re.sub(r"<url><loc>(.*?)</loc>.*?</url>", fix, s, flags=re.S))


def llms(data):
    s = open("docs/llms.txt", encoding="utf-8").read()
    line = f"- Latest release: {data['tag']} ({data['date']})"
    if "- Latest release:" in s:
        s = re.sub(r"- Latest release:.*", line, s)
    else:
        s = s.rstrip() + "\n" + line + "\n"
    write_if_changed("docs/llms.txt", s)


if __name__ == "__main__":
    d = version_json()
    sitemap()
    llms(d)
    subprocess.run(["python3", "tools/apply_brand.py"], check=False)
