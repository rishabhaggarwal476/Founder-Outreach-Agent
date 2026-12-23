#!/usr/bin/env python3
"""Open a finished Founder Prep Word brief and check it. Standard library only.
   python3 check_docx.py brief.docx "Company name" """
import re, sys, zipfile
import xml.etree.ElementTree as ET
W = "{http://schemas.openxmlformats.org/wordprocessingml/2006/main}"
R = "{http://schemas.openxmlformats.org/officeDocument/2006/relationships}"
def main(path, company=""):
    z = zipfile.ZipFile(path)
    if z.testzip(): return [("File is intact", False)]
    for n in z.namelist():
        if n.endswith((".xml", ".rels")): ET.fromstring(z.read(n))
    doc = ET.fromstring(z.read("word/document.xml")); rels = ET.fromstring(z.read("word/_rels/document.xml.rels"))
    text = lambda e: "".join(t.text or "" for t in e.iter(W + "t"))
    paras = [text(p) for p in doc.iter(W + "p")]
    nums, tables = [], list(doc.iter(W + "tbl"))
    for t in tables:
        rows = list(t.iter(W + "tr"))
        if rows and text(rows[0]).startswith("Question and why"):
            nums = [int(m.group(1)) for r in rows[1:] if (m := re.match(r"(\d+)\. ", text(r)))]
    ext = {r.get("Id"): r.get("Target") for r in rels if r.get("TargetMode") == "External"}
    marks = {b.get(W + "name") for b in doc.iter(W + "bookmarkStart")}
    links = list(doc.iter(W + "hyperlink"))
    inner = [l.get(W + "anchor") for l in links if l.get(W + "anchor")]; outer = [l.get(R + "id") for l in links if l.get(R + "id")]
    return [("File opens and all parts parse", True), ("Contains the right case", company.lower() in " ".join(paras[:3]).lower()),
        ("Exactly ten numbered questions", nums == list(range(1, 11))), ("Three questions marked Priority", sum(p.rstrip().endswith("Priority") for p in paras) == 3),
        (f"Tables present and filled ({len(tables)})", len(tables) >= 5 and all(text(t).strip() for t in tables)),
        (f"Citations reach the appendix ({len(inner)})", bool(inner) and all(a in marks for a in inner)),
        (f"Web links are well formed ({len(outer)})", all(ext.get(i, "").startswith("http") for i in outer)),
        ("Page numbers present", b"NUMPAGES" in z.read("word/footer1.xml"))]
if __name__ == "__main__":
    res = main(*sys.argv[1:3]); [print("ok   " if ok else "FAIL ", n) for n, ok in res]; sys.exit(0 if all(o for _, o in res) else 1)
