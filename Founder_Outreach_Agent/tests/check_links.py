"""Check every link and image in the repository's guides. Standard library only.
   python3 tests/check_links.py [repository folder]
Relative links must match a real file or folder exactly, capitals included, and section links must match a heading."""
import os, re, sys, pathlib
from urllib.parse import unquote
root = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else ".").resolve(); bad, web, n = [], {}, 0
names = {str(p.relative_to(root)).replace(os.sep, "/") for p in root.rglob("*") if ".git" not in p.relative_to(root).parts}
def slug(h): h = re.sub(r"\[([^\]]*)\]\([^)]*\)", r"\1", h); return re.sub(r"[^\w\- ]", "", h.strip().lower()).replace(" ", "-")
def anchors(p): return {slug(m) for m in re.findall(r"^#{1,6}\s+(.+)$", re.sub(r"```.*?```", "", p.read_text("utf-8"), flags=re.S), re.M)}
for md in sorted(root.rglob("*.md")):
    here = str(md.relative_to(root)).replace(os.sep, "/"); text = md.read_text("utf-8"); prose = re.sub(r"```.*?```", "", text, flags=re.S)
    for t in re.findall(r"!?\[[^\]]*\]\(([^)\s]+)\)", prose) + re.findall(r'(?:src|href)="([^"]+)"', prose):
        n += 1
        if re.match(r"https?://", t): web.setdefault(t, here); continue
        if re.match(r"[a-z]+:|/", t): bad.append((here, t, "not a relative link")); continue
        path, _, frag = t.partition("#"); path = unquote(path.split("?")[0]); full = os.path.normpath(os.path.join(os.path.dirname(here), path)).replace(os.sep, "/") if path else here
        if full.startswith(".."): bad.append((here, t, "leaves the repository"))
        elif full not in names: bad.append((here, t, "no such file, or capitals differ"))
        elif frag and frag not in anchors(root/full): bad.append((here, t, "no such section"))
    for pat, why in [(r"/home/|/mnt/|/tmp/|sandbox:|file://|localhost", "local path"), (r"claude\.ai/(?:code/)?artifact/[\w-]{20,}", "someone's own Artifact"), (r"(?i)your[-_]?(?:user|github)[-_]?name|<username>|github\.com/(?:user|username|example)/", "placeholder"), (r"raw\.githubusercontent\.com|github\.com/[\w-]+/[\w-]+/(?:blob|tree|raw|releases)/", "fixed to one repository")]:
        for m in re.finditer(pat, text): bad.append((here, m.group(0), why))
zips = [root/"Founder_Outreach_Agent_Skill.zip", root/"releases/Founder_Outreach_Agent_Skill.zip"]
if all(z.exists() for z in zips) and zips[0].read_bytes() != zips[1].read_bytes(): bad.append(("releases", "Skill ZIP", "the two copies differ"))
for b in bad: print("FAIL  {}: {}  ({})".format(*b))
print("Web links to open by hand:", *sorted(web), sep="\n  "); print(f"{n} links checked, {len(bad)} problems"); sys.exit(1 if bad else 0)
