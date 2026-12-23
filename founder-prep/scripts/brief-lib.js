/* Founder Prep shared library. No dependencies. Runs in the browser (window.FP) and in Node (require).
   The same code writes the Word brief in chat and in the workspace, so both give the same document. */
(function (root) {
  "use strict";
  const FP = { schema: 1, VIEWS: ["Take call", "Research further", "Pass"], DRAFT: ["Draft", "Needs edits", "Approved for manual use"] };
  const str = v => (v === undefined || v === null ? "" : String(v));
  // XML 1.0 forbids most control characters; drop them rather than write a file Word refuses.
  const clean = s => str(s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, "");
  const x = s => clean(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const words = s => str(s).trim().split(/\s+/).filter(Boolean).length;
  FP.words = words;
  FP.vtag = n => "v" + String(n || 1).padStart(2, "0");

  /* ---------- naming ---------- */
  const slugPart = s => str(s).normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/^(dr|mr|ms|mrs|prof)\.?\s+/i, "")
    .replace(/\(.*?\)/g, "").replace(/[^A-Za-z0-9]+/g, "").slice(0, 40);
  FP.fileName = (c, ext) => [slugPart(c.shortName || c.company) || "Unnamed", slugPart(c.founder) || "Founder", "CallPrep", c.meta.date,
    FP.vtag(c.meta.version)].join("_") + "." + (ext || "docx");
  FP.caseId = (company, founder) => ([company, founder].map(s => slugPart(s).toLowerCase()).filter(Boolean).join("-") || "unnamed").slice(0, 80);

  /* ---------- ZIP (stored, no compression) ---------- */
  const T = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  const crc = b => { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = T[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
  FP.zip = files => {
    const enc = new TextEncoder(), parts = [], dir = []; let off = 0;
    const w = (n, size) => { const a = new Uint8Array(size); for (let i = 0; i < size; i++) a[i] = (n >>> (8 * i)) & 255; return a; };
    const push = (list, ...as) => { let n = 0; for (const a of as) { list.push(a); n += a.length; } return n; };
    for (const f of files) {
      const name = enc.encode(f.name), data = typeof f.data === "string" ? enc.encode(f.data) : f.data, c = crc(data), d = 0x5A21; // fixed date: 2025-01-01
      const head = [w(20, 2), w(0x800, 2), w(0, 2), w(0, 2), w(d, 2), w(c, 4), w(data.length, 4), w(data.length, 4), w(name.length, 2), w(0, 2)];
      const start = off;
      off += push(parts, w(0x04034b50, 4), ...head, name, data);
      push(dir, w(0x02014b50, 4), w(20, 2), ...head, w(0, 2), w(0, 2), w(0, 2), w(0, 4), w(start, 4), name);
    }
    const dl = dir.reduce((n, a) => n + a.length, 0);
    const all = [...parts, ...dir, w(0x06054b50, 4), w(0, 2), w(0, 2), w(files.length, 2), w(files.length, 2), w(dl, 4), w(off, 4), w(0, 2)];
    const out = new Uint8Array(all.reduce((n, a) => n + a.length, 0)); let p = 0; for (const a of all) { out.set(a, p); p += a.length; } return out;
  };

  /* ---------- Word pieces ---------- */
  const W = 9866, INK = "1E1E2D", TEAL = "023564", GREY = "585864", RULE = "D9D9D9", TINT = "EDF5EC", WARN = "023564";
  function maker(c) {
    const rels = [], known = new Set((c.sources || []).map(s => s.id));
    const rp = o => `<w:rPr>${o.b ? "<w:b/>" : ""}${o.i ? "<w:i/>" : ""}${o.color ? `<w:color w:val="${o.color}"/>` : ""}${o.sz ? `<w:sz w:val="${o.sz}"/><w:szCs w:val="${o.sz}"/>` : ""}</w:rPr>`;
    const run = (t, o = {}) => t === "" ? "" : `<w:r>${rp(o)}<w:t xml:space="preserve">${x(t)}</w:t></w:r>`;
    const link = (t, id, o) => `<w:hyperlink w:anchor="src_${id}" w:history="1">${run(t, { ...o, b: false, color: TEAL })}</w:hyperlink>`;
    const web = (t, url, o = {}) => {
      if (!/^https?:\/\//i.test(str(url))) return run(t, o);
      const id = "rIdL" + (rels.length + 1); rels.push([id, url]);
      return `<w:hyperlink r:id="${id}" w:history="1"><w:r><w:rPr><w:color w:val="${TEAL}"/>${o.sz ? `<w:sz w:val="${o.sz}"/>` : ""}<w:u w:val="single"/></w:rPr><w:t xml:space="preserve">${x(t)}</w:t></w:r></w:hyperlink>`;
    };
    // Inline marks: **bold** and source IDs such as [S1] or [S1, S4].
    const rich = (t, o = {}) => str(t).split(/(\*\*[^*]+\*\*|\[S\d+(?:,\s*S\d+)*\])/).map(k => {
      if (/^\*\*/.test(k)) return run(k.slice(2, -2), { ...o, b: true });
      if (/^\[S\d/.test(k)) { const ids = k.slice(1, -1).split(/,\s*/); return run("[", o) + ids.map(i => known.has(i) ? link(i, i, o) : run(i, o)).join(run(", ", o)) + run("]", o); }
      return run(k, o);
    }).join("");
    const p = (inner, o = {}) => `<w:p><w:pPr>${o.style ? `<w:pStyle w:val="${o.style}"/>` : ""}${o.keep ? "<w:keepNext/>" : ""}${o.brk ? "<w:pageBreakBefore/>" : ""}${o.bullet ? `<w:numPr><w:ilvl w:val="0"/><w:numId w:val="1"/></w:numPr>` : ""}${o.sp ? `<w:spacing w:before="${o.sp[0]}" w:after="${o.sp[1]}"/>` : ""}</w:pPr>${inner}</w:p>`;
    const text = (t, o = {}) => str(t).split(/\n+/).filter(s => s.trim()).map(s => p(rich(s, o), o)).join("");
    const cell = (inner, w, o = {}) => `<w:tc><w:tcPr><w:tcW w:w="${w}" w:type="dxa"/>${o.span ? `<w:gridSpan w:val="${o.span}"/>` : ""}${o.fill ? `<w:shd w:val="clear" w:color="auto" w:fill="${o.fill}"/>` : ""}</w:tcPr>${inner || p("")}</w:tc>`;
    const table = (widths, rows, o = {}) => {
      const sum = widths.reduce((a, b) => a + b, 0), ws = widths.map(v => Math.round(v / sum * W)); ws[ws.length - 1] += W - ws.reduce((a, b) => a + b, 0);
      const line = (n, on) => `<w:${n} w:val="${on ? "single" : "nil"}" w:sz="4" w:space="0" w:color="${RULE}"/>`;
      return `<w:tbl><w:tblPr><w:tblW w:w="${W}" w:type="dxa"/><w:tblBorders>${line("top", 1)}${line("left", o.box)}${line("bottom", 1)}${line("right", o.box)}${line("insideH", 1)}${line("insideV", 0)}</w:tblBorders><w:tblLayout w:type="fixed"/><w:tblCellMar><w:top w:w="50" w:type="dxa"/><w:left w:w="90" w:type="dxa"/><w:bottom w:w="50" w:type="dxa"/><w:right w:w="90" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${ws.map(v => `<w:gridCol w:w="${v}"/>`).join("")}</w:tblGrid>${rows.map((r, i) =>
        `<w:tr><w:trPr>${o.split ? "" : "<w:cantSplit/>"}${o.head && i === 0 ? "<w:tblHeader/>" : ""}</w:trPr>${r.map((k, j) => cell(k, ws[j], { fill: o.head && i === 0 ? TINT : o.fill })).join("")}</w:tr>`).join("")}</w:tbl>`;
    };
    const small = (t, o = {}) => str(t).split(/\n+/).map(s => p(rich(s, { sz: 20, ...o }), { style: "Cell" })).join("");
    const grid = (head, rows, widths) => table(widths || head.map(() => 1), [head.map(h => small(h, { b: true })), ...rows.map(r => head.map((_, i) => small(r[i] ?? "")))], { head: true });
    const h1 = (t, o = {}) => p(run(t), { style: "Heading1", ...o }), h2 = t => p(run(t), { style: "Heading2" });
    const gap = n => p("", { sp: [0, n || 60], style: "Cell" });
    return { rels, run, rich, p, text, table, small, grid, h1, h2, gap, web, link };
  }
  const NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"';
  const X = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
  const styles = () => {
    const st = (id, name, ppr, rpr, extra = "") => `<w:style w:type="paragraph" ${id === "Normal" ? 'w:default="1" ' : ""}w:styleId="${id}"><w:name w:val="${name}"/>${id === "Normal" ? "" : '<w:basedOn w:val="Normal"/>'}${extra}<w:qFormat/><w:pPr>${ppr}</w:pPr><w:rPr>${rpr}</w:rPr></w:style>`;
    const sz = n => `<w:sz w:val="${n}"/><w:szCs w:val="${n}"/>`, col = k => `<w:color w:val="${k}"/>`;
    return `${X}<w:styles ${NS}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:eastAsia="Calibri" w:cs="Calibri"/>${col(INK)}${sz(22)}<w:lang w:val="en-GB"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="100" w:line="252" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>`
      + st("Normal", "Normal", "", "") + st("Title", "Title", '<w:keepNext/><w:spacing w:before="0" w:after="20"/>', "<w:b/>" + col(INK) + sz(34))
      + st("Heading1", "heading 1", '<w:keepNext/><w:spacing w:before="260" w:after="90"/><w:outlineLvl w:val="0"/>', "<w:b/>" + col(TEAL) + sz(28))
      + st("Heading2", "heading 2", '<w:keepNext/><w:spacing w:before="160" w:after="50"/><w:outlineLvl w:val="1"/>', "<w:b/>" + col(INK) + sz(23))
      + st("Cell", "Table text", '<w:spacing w:before="0" w:after="20" w:line="240" w:lineRule="auto"/>', "") + "</w:styles>";
  };
  function pack(c, body, m, title) {
    const foot = `${X}<w:ftr ${NS}><w:p><w:pPr><w:pStyle w:val="Cell"/><w:tabs><w:tab w:val="right" w:pos="${W}"/></w:tabs></w:pPr><w:r><w:rPr><w:color w:val="${GREY}"/><w:sz w:val="18"/></w:rPr><w:t xml:space="preserve">${x(title)} · Internal. Not for distribution to the founder.</w:t></w:r><w:r><w:tab/></w:r>${["PAGE", "NUMPAGES"].map((f, i) => `<w:r><w:rPr><w:color w:val="${GREY}"/><w:sz w:val="18"/></w:rPr><w:t xml:space="preserve">${i ? " of " : "Page "}</w:t></w:r><w:fldSimple w:instr=" ${f} "><w:r><w:rPr><w:color w:val="${GREY}"/><w:sz w:val="18"/></w:rPr><w:t>1</w:t></w:r></w:fldSimple>`).join("")}</w:p></w:ftr>`;
    const R = "http://schemas.openxmlformats.org/officeDocument/2006/relationships", P = "http://schemas.openxmlformats.org/package/2006", CT = "application/vnd.openxmlformats-officedocument.wordprocessingml";
    return FP.zip([
      { name: "[Content_Types].xml", data: `${X}<Types xmlns="${P}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="${CT}.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="${CT}.styles+xml"/><Override PartName="/word/numbering.xml" ContentType="${CT}.numbering+xml"/><Override PartName="/word/footer1.xml" ContentType="${CT}.footer+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>` },
      { name: "_rels/.rels", data: `${X}<Relationships xmlns="${P}/relationships"><Relationship Id="rId1" Type="${R}/officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="${P}/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>` },
      { name: "docProps/core.xml", data: `${X}<cp:coreProperties xmlns:cp="${P}/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>${x(title)}</dc:title><dc:creator>Founder Prep</dc:creator><dcterms:created xsi:type="dcterms:W3CDTF">${x(c.meta.date)}T00:00:00Z</dcterms:created></cp:coreProperties>` },
      { name: "word/document.xml", data: `${X}<w:document ${NS}><w:body>${body}<w:sectPr><w:footerReference w:type="default" r:id="rId3"/><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="964" w:right="1020" w:bottom="907" w:left="1020" w:header="500" w:footer="450" w:gutter="0"/></w:sectPr></w:body></w:document>` },
      { name: "word/styles.xml", data: styles() },
      { name: "word/numbering.xml", data: `${X}<w:numbering ${NS}><w:abstractNum w:abstractNumId="0"><w:multiLevelType w:val="hybridMultilevel"/><w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="bullet"/><w:lvlText w:val="•"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="340" w:hanging="227"/></w:pPr></w:lvl></w:abstractNum><w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num></w:numbering>` },
      { name: "word/footer1.xml", data: foot },
      { name: "word/_rels/document.xml.rels", data: `${X}<Relationships xmlns="${P}/relationships"><Relationship Id="rId1" Type="${R}/styles" Target="styles.xml"/><Relationship Id="rId2" Type="${R}/numbering" Target="numbering.xml"/><Relationship Id="rId3" Type="${R}/footer" Target="footer1.xml"/>${m.rels.map(([id, u]) => `<Relationship Id="${id}" Type="${R}/hyperlink" Target="${x(u)}" TargetMode="External"/>`).join("")}</Relationships>` }
    ]);
  }

  /* ---------- the brief ---------- */
  FP.runLabel = c => ({ full: "Full research", mixed: "Live research; sources marked Extract were not opened in full", quick: "Quick pass: search results used, sources not opened", preliminary: "Preliminary: live research incomplete" }[c.meta.runMode] || "Preliminary");
  FP.buildDocx = c => {
    const m = maker(c), { run, rich, p, text, table, small, grid, h1, h2, gap, web } = m, r = c.recommendation, o = c.outreach, b = [];
    const lab = (k, v, q = {}) => p(run(k + " ", { b: true }) + rich(v), { sp: [0, 60], ...q });
    b.push(p(run(c.company + (c.founder ? " · " + c.founder : "")), { style: "Title" }));
    b.push(p(run(`Founder call brief · ${c.meta.date} · ${FP.vtag(c.meta.version)} · ${FP.runLabel(c)}`, { color: GREY, sz: 20 }), { sp: [0, 70] }));
    if (c.meta.banner) b.push(p(run(c.meta.banner, { b: true, color: WARN, sz: 20 }), { sp: [0, 70] }));
    const fact = (k, v) => small(k, { color: GREY }) + small(v || "Undisclosed", { b: true });
    b.push(table([1, 1, 1.15, 1], [[fact("Stage", c.meta.stage), fact("Location", c.meta.location), fact("Funding ask", c.meta.ask), fact("Review status", `Investor: ${c.decision || "not decided"}. Draft: ${o.status}.`)]]));
    b.push(p(rich(c.oneLiner), { sp: [90, 70] }));
    b.push(p(run("Recommendation: " + r.view, { b: true, color: TEAL, sz: 26 }), { keep: true, sp: [40, 40] }));
    for (const k of r.reasons) b.push(p(rich(k), { bullet: true, sp: [0, 30] }));
    b.push(lab("Biggest unresolved issue:", r.unresolved, { sp: [50, 60] }), lab("What would change the view:", r.wouldChange), lab("Objective for 30 minutes:", r.objective));
    b.push(lab("Cover first:", (c.priorityTopics || []).map(t => `${t.topic} (Q${t.q})`).join("; ") + "."));
    b.push(table([1], [[small("Draft for you to send yourself. Status: " + o.status, { b: true, color: TEAL }) + p(run("Subject: ", { b: true }) + run(o.subject), { style: "Cell", sp: [20, 50] })
      + str(o.email).split(/\n+/).filter(Boolean).map(s => p(run(s), { style: "Cell", sp: [0, 50] })).join("") + p(run("LinkedIn: ", { b: true }) + run(o.linkedin), { style: "Cell", sp: [30, 20] })]], { box: true, fill: "EDF5EC" }));
    b.push(p(rich(`Personalisation: ${o.personalisation.detail} ${o.personalisation.source ? "[" + o.personalisation.source + "]" : ""}`, { sz: 20, color: GREY }), { sp: [50, 0] }));

    b.push(h1("Research and judgement", { brk: true }));
    for (const s of c.sections) {
      b.push(h2(s.title));
      for (const k of s.blocks) {
        if (k.p) b.push(text(k.p));
        if (k.bullets) for (const t of k.bullets) b.push(p(rich(t), { bullet: true, sp: [0, 40] }));
        if (k.table) b.push(grid(k.table.head, k.table.rows, k.table.widths), gap(70));
        if (k.implication) b.push(p(run("Investment implication: ", { b: true, color: TEAL }) + rich(k.implication)));
      }
    }
    b.push(h1("Ten call questions"), p(run("In asking order. The three marked Priority come first if time runs short.", { color: GREY, sz: 20 }), { keep: true }));
    b.push(table([1.75, 1, 1], [["Question and why it matters", "A credible answer contains", "Look further if"].map(t => small(t, { b: true })),
      ...c.questions.map((q, i) => [p(run(`${i + 1}. ${q.q}`, { b: true }) + (q.priority ? run("  Priority", { b: true, color: WARN, sz: 20 }) : ""), { style: "Cell" }) + small(q.why), small(q.credible), small(q.diligence)])], { head: true }));
    b.push(h1("Red flags, ranked by impact"));
    b.push(grid(["Observed evidence and concern", "Plausible benign explanation", "What would resolve it", "Consequence"],
      c.redFlags.map((f, i) => [`**${i + 1}. ${f.title}**\n**Evidence:** ${f.evidence}\n**Concern:** ${f.concern}`, f.benign, f.resolve, f.consequence]), [1.6, 1, 1, 1]));
    b.push(h1("Three evidence requests"));
    c.evidenceRequests.forEach((t, i) => b.push(p(run(i + 1 + ". ", { b: true }) + rich(t), { sp: [0, 60] })));
    b.push(h1("Sources"));
    let bk = 1;
    b.push(table([0.45, 3.6, 1.7, 1.4], [["ID", "Source", "Published or event date", "How it was read"].map(t => small(t, { b: true })), ...c.sources.map(s => [
      p(`<w:bookmarkStart w:id="${bk}" w:name="src_${x(s.id)}"/>${run(s.id, { b: true, sz: 20 })}<w:bookmarkEnd w:id="${bk++}"/>`, { style: "Cell" }),
      p(s.url ? web(s.title, s.url, { sz: 20 }) : run(s.title + (s.file ? " (" + s.file + ")" : ""), { sz: 20 }), { style: "Cell" }) + (s.note ? small(s.note, { color: GREY }) : ""),
      small(s.date || "Not stated"), small(s.read || "")])], { head: true }));
    if ((c.gaps || []).length) { b.push(h2("Research gaps")); for (const g of c.gaps) b.push(p(rich(g), { bullet: true, sp: [0, 40] })); }
    return pack(c, b.join(""), m, `${c.company} call brief ${FP.vtag(c.meta.version)}`);
  };

  /* ---------- checks ---------- */
  FP.validate = c => {
    const out = [], ok = (cond, label, detail) => out.push({ ok: !!cond, label, detail: cond ? "" : detail || "" });
    const need = (v, f) => { try { return f(v); } catch (e) { return undefined; } };
    ok(c && c.meta && c.company, "Case has a company and run details", "company or meta missing"); if (!c || !c.meta) return out;
    const Q = c.questions || [], S = c.sources || [], ids = new Set(S.map(s => s.id)), o = c.outreach || {}, em = str(o.email);
    ok(FP.VIEWS.includes(need(c, k => k.recommendation.view)), "Recommendation is Take call, Research further or Pass");
    ok((need(c, k => k.recommendation.reasons) || []).length > 0 && need(c, k => k.recommendation.unresolved) && need(c, k => k.recommendation.wouldChange), "Recommendation has reasons, an unresolved issue and what would change it");
    ok(Q.length === 10, "Exactly ten questions", `${Q.length} found`);
    ok(Q.filter(q => q.priority).length === 3, "Exactly three priority questions", `${Q.filter(q => q.priority).length} marked`);
    const bad = Q.map((q, i) => (str(q.q).match(/\?/g) || []).length === 1 && /\?$/.test(str(q.q).trim()) ? 0 : i + 1).filter(Boolean);
    ok(!bad.length, "Each question is a single question", "check Q" + bad.join(", Q"));
    const notes = Q.map((q, i) => q.why && q.credible && q.diligence && ![q.why, q.credible, q.diligence].some(t => /\?/.test(t)) ? 0 : i + 1).filter(Boolean);
    ok(!notes.length, "Each question has three notes written as statements", "check Q" + notes.join(", Q"));
    const pt = c.priorityTopics || [];
    ok(pt.length === 3 && pt.every(t => Q[t.q - 1] && Q[t.q - 1].priority), "Priority topics point to the priority questions");
    const body = em.split(/\n+/).filter(l => l.trim()), n = words(em);
    ok(n >= 60 && n <= 100, "Email is 60 to 100 words", n + " words"); ok(body.length > 0 && str(o.subject).length > 0 && str(o.subject).length <= 70, "Email has a short subject");
    ok(str(o.linkedin).length > 0 && str(o.linkedin).length < 300, "LinkedIn message is under 300 characters", str(o.linkedin).length + " characters");
    ok(!/\[S\d/.test(em + o.linkedin + o.subject), "No citations inside the draft"); ok(FP.DRAFT.includes(o.status), "Draft status is valid");
    ok((c.redFlags || []).length > 0 && c.redFlags.every(f => f.evidence && f.concern && f.benign && f.resolve && f.consequence), "Red flags are complete");
    ok((c.evidenceRequests || []).length === 3, "Exactly three evidence requests");
    const cited = new Set((JSON.stringify([c.oneLiner, c.recommendation, c.sections, c.questions, c.redFlags, c.evidenceRequests, c.gaps]).match(/\[S\d+(?:,\s*S\d+)*\]/g) || []).flatMap(k => k.slice(1, -1).split(/,\s*/)));
    const miss = [...cited].filter(i => !ids.has(i)), idle = [...ids].filter(i => !cited.has(i) && !(c.claims || []).some(k => str(k.source).includes(i)) && need(o, k => k.personalisation.source) !== i);
    ok(S.length > 0 && !miss.length, "Every cited source is in the appendix", "missing " + miss.join(", ")); ok(!idle.length, "Every listed source is used", "unused " + idle.join(", "));
    ok(S.every(s => (s.url && /^https?:\/\//.test(s.url)) || s.file), "Each source has a link or a file reference");
    ok((c.claims || []).length > 0 && c.claims.every(k => k.claim && k.type && k.confidence && str(k.source).split(/,\s*/).every(i => ids.has(i) || i === "none")), "Claim register is complete");
    return out;
  };

  /* ---------- changes between runs ---------- */
  FP.diff = (a, b) => {
    const rows = [], same = {}, tally = (area, hit) => { if (!hit) same[area] = (same[area] || 0) + 1; };
    const cmp = (area, item, p0, p1) => { p0 = str(p0); p1 = str(p1); if (p0 !== p1) rows.push({ area, item, kind: !p0 ? "Added" : !p1 ? "Removed" : "Changed", before: p0, after: p1 }); tally(area, p0 !== p1); };
    const flat = bl => (bl || []).map(k => k.p || k.implication || (k.bullets || []).join("\n") || (k.table ? k.table.rows.map(r => r.join(" | ")).join("\n") : "")).join("\n");
    const by = (area, l0, l1, key, name, show) => { const A = new Map((l0 || []).map((v, i) => [key(v, i), v])), B = new Map((l1 || []).map((v, i) => [key(v, i), v]));
      for (const k of new Set([...A.keys(), ...B.keys()])) cmp(area, name(B.get(k) || A.get(k), k), A.has(k) ? show(A.get(k)) : "", B.has(k) ? show(B.get(k)) : ""); };
    cmp("Company", "One-sentence description", a.oneLiner, b.oneLiner); for (const [k, n] of [["stage", "Stage"], ["location", "Location"], ["ask", "Funding ask"], ["runMode", "Research depth"]]) cmp("Company", n, a.meta[k], b.meta[k]);
    for (const [k, n] of [["view", "Recommendation"], ["unresolved", "Biggest unresolved issue"], ["wouldChange", "What would change the view"], ["objective", "Call objective"]]) cmp("Conclusions", n, a.recommendation[k], b.recommendation[k]);
    cmp("Conclusions", "Reasons", a.recommendation.reasons.join("\n"), b.recommendation.reasons.join("\n"));
    by("Conclusions", a.sections, b.sections, s => s.title, s => s.title, s => flat(s.blocks));
    by("Questions", a.questions, b.questions, (q, i) => q.id || "q" + (i + 1), (q, k) => "Question " + String(k).replace(/^q/, ""), q => `${q.q}${q.priority ? " (Priority)" : ""}\nWhy: ${q.why}\nCredible: ${q.credible}\nLook further: ${q.diligence}`);
    by("Red flags", a.redFlags, b.redFlags, f => f.id || f.title, f => f.title, f => `${f.title}\nEvidence: ${f.evidence}\nConcern: ${f.concern}\nConsequence: ${f.consequence}`);
    for (const [k, n] of [["subject", "Subject"], ["email", "Email"], ["linkedin", "LinkedIn"]]) cmp("Draft wording", n, a.outreach[k], b.outreach[k]);
    by("Evidence", a.claims, b.claims, k => k.id, k => "Claim " + k.id, k => `${k.claim} (${k.type}; ${k.confidence})`); cmp("Evidence", "Evidence requests", a.evidenceRequests.join("\n"), b.evidenceRequests.join("\n"));
    by("Evidence", a.sources, b.sources, s => s.url || s.file || s.title, s => s.title, s => s.title);
    return { rows, same };
  };
  FP.buildChanges = (a, b, note) => {
    const d = FP.diff(a, b), m = maker({ sources: [] }), // no appendix here, so source IDs stay plain text
      { run, rich, p, grid, h1 } = m, out = [];
    out.push(p(run(`${b.company}: what changed`), { style: "Title" }), p(run(`${FP.vtag(a.meta.version)} (${a.meta.date}) compared with ${FP.vtag(b.meta.version)} (${b.meta.date})`, { color: GREY, sz: 20 })));
    if (b.meta.banner) out.push(p(run(b.meta.banner, { b: true, color: WARN, sz: 20 }))); if (note) out.push(p(rich(note)));
    for (const area of ["Company", "Conclusions", "Questions", "Red flags", "Draft wording", "Evidence"]) {
      const r = d.rows.filter(k => k.area === area); out.push(h1(area), p(run(`${r.length} changed, ${d.same[area] || 0} unchanged.`, { color: GREY }), { keep: r.length > 0 }));
      if (r.length) out.push(grid(["Item", "Before", "After"], r.map(k => [`**${k.item}**\n${k.kind}`, k.before || "Not present", k.after || "Removed"]), [0.8, 1.6, 1.6]).replace(/<w:cantSplit\/>/g, ""));
    }
    return pack(b, out.join(""), m, `${b.company} changes ${FP.vtag(a.meta.version)} to ${FP.vtag(b.meta.version)}`);
  };

  /* ---------- status and versions ---------- */
  FP.editDraft = (c, field, value) => { // any change to the wording resets approval
    if (str(c.outreach[field]) === str(value)) return c;
    return { ...c, outreach: { ...c.outreach, [field]: value, edited: true, status: "Draft" } };
  };
  FP.setDraftStatus = (c, s) => { if (!FP.DRAFT.includes(s)) throw new Error("Unknown draft status"); return { ...c, outreach: { ...c.outreach, status: s } }; };
  FP.setDecision = (c, d) => { if (d && !FP.VIEWS.includes(d)) throw new Error("Unknown decision"); return { ...c, decision: d || "" }; };
  // A new run never overwrites a person's work: notes, decision and edited wording carry over, approval does not.
  FP.nextVersion = (prev, fresh) => {
    const n = { ...fresh, id: prev.id, notes: prev.notes || fresh.notes || "", decision: prev.decision || "", meta: { ...fresh.meta, version: (prev.meta.version || 1) + 1 } };
    n.outreach = { ...fresh.outreach, status: "Draft" };
    if (prev.outreach && prev.outreach.edited) n.outreach = { ...n.outreach, subject: prev.outreach.subject, email: prev.outreach.email, linkedin: prev.outreach.linkedin, edited: true,
      suggested: { subject: fresh.outreach.subject, email: fresh.outreach.email, linkedin: fresh.outreach.linkedin } };
    return n;
  };
  // Same inputs as the last run: reopen it instead of making a duplicate.
  FP.fingerprint = inputs => { const s = (inputs || []).map(i => [str(i.name).trim().toLowerCase(), str(i.text).replace(/\s+/g, " ").trim()].join("|")).sort().join("\n"); return crc(new TextEncoder().encode(s)).toString(16) + "-" + s.length; };

  /* ---------- tables for export ---------- */
  const csv = rows => "\ufeff" + rows.map(r => r.map(v => { let s = str(v).replace(/\r?\n/g, " "); if (/^[=+\-@\t]/.test(s)) s = "'" + s; return /[",]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }).join(",")).join("\r\n");
  FP.claimsCsv = c => csv([["Claim ID", "Claim", "Label", "Source", "Date", "Location or link", "Confidence and why"], ...(c.claims || []).map(k => [k.id, k.claim, k.type, k.source, k.date, k.location || str(k.source).split(/,\s*/).map(i => ((c.sources || []).find(s => s.id === i) || {}).url || "").filter(Boolean).join(" "), k.confidence])]);
  FP.sourcesCsv = c => csv([["Source ID", "Title", "Link or file", "Date", "How it was read", "Note"], ...(c.sources || []).map(s => [s.id, s.title, s.url || s.file, s.date, s.read, s.note])]);
  FP.caseZip = c => FP.zip([{ name: FP.fileName(c), data: FP.buildDocx(c) }, { name: FP.fileName(c, "case.json"), data: JSON.stringify(c, null, 1) }, { name: FP.fileName(c, "claims.csv"), data: FP.claimsCsv(c) }, { name: FP.fileName(c, "sources.csv"), data: FP.sourcesCsv(c) }]);
  if (typeof module !== "undefined" && module.exports) module.exports = FP; else root.FP = FP;
})(typeof window !== "undefined" ? window : globalThis);
