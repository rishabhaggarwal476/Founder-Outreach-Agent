#!/usr/bin/env node
/* Founder Prep commands. Needs only Node, no packages.
   node founder-prep.js check   case.json
   node founder-prep.js build   case.json OUTDIR            Word brief, claim register, source register, case record
   node founder-prep.js next    previous.json fresh.json OUT.json   next version, keeping the person's edits
   node founder-prep.js compare before.json after.json OUT.docx ["note"]
   node founder-prep.js bundle  case.json OUTDIR            one ZIP with everything for the case */
const fs = require("fs"), path = require("path"), FP = require("./brief-lib.js");
const [cmd, ...a] = process.argv.slice(2), read = f => JSON.parse(fs.readFileSync(f, "utf8"));
const check = c => { const r = FP.validate(c); for (const k of r) console.log((k.ok ? "ok    " : "FAIL  ") + k.label + (k.detail ? ": " + k.detail : "")); return r.every(k => k.ok); };
const save = (f, d) => { fs.mkdirSync(path.dirname(path.resolve(f)), { recursive: true }); if (fs.existsSync(f) && Buffer.compare(fs.readFileSync(f), Buffer.from(d)) !== 0 && !process.env.FP_OVERWRITE) throw new Error(`${path.basename(f)} already exists with different content. Raise the version, or set FP_OVERWRITE=1 while drafting.`); fs.writeFileSync(f, d); console.log("wrote " + f); };
try {
  if (cmd === "check") process.exit(check(read(a[0])) ? 0 : 1);
  else if (cmd === "build") { const c = read(a[0]); if (!check(c)) { console.error("Not built: fix the FAIL lines first."); process.exit(1); }
    const f = e => path.join(a[1] || ".", FP.fileName(c, e)); save(f("docx"), FP.buildDocx(c)); save(f("claims.csv"), FP.claimsCsv(c)); save(f("sources.csv"), FP.sourcesCsv(c)); save(f("case.json"), JSON.stringify(c, null, 1)); }
  else if (cmd === "next") save(a[2], JSON.stringify(FP.nextVersion(read(a[0]), read(a[1])), null, 1));
  else if (cmd === "compare") { const d = FP.diff(read(a[0]), read(a[1])); for (const r of d.rows) console.log(`${r.kind.padEnd(8)} ${r.area}: ${r.item}`); save(a[2], FP.buildChanges(read(a[0]), read(a[1]), a[3])); }
  else if (cmd === "bundle") { const c = read(a[0]); save(path.join(a[1] || ".", FP.fileName(c, "zip")), FP.caseZip(c)); }
  else { console.log(fs.readFileSync(__filename, "utf8").match(/\/\*([\s\S]*?)\*\//)[1]); process.exit(cmd ? 1 : 0); }
} catch (e) { console.error("Error: " + e.message); process.exit(1); }
