#!/usr/bin/env node
/* Turn finished case records into the documents the workspace stores.
   node workspace-records.js OUTDIR case-v01.json [case-v02.json ...]   (all versions of ONE case)
   node workspace-records.js OUTDIR --index existing-index.json case-v02.json   (add a version to a saved case)
   Prints the storage path for each file: write each one to that path in the workspace database. */
const fs = require("fs"), path = require("path"), FP = require("./brief-lib.js");
let [out, ...f] = process.argv.slice(2), e = { versions: [] };
if (f[0] === "--index") { e = JSON.parse(fs.readFileSync(f[1], "utf8")); f = f.slice(2); }
if (!out || !f.length) { console.error("Give an output folder and at least one case file."); process.exit(1); }
fs.mkdirSync(out, { recursive: true });
const all = f.map(p => JSON.parse(fs.readFileSync(p, "utf8")));
if (new Set(all.map(c => c.id)).size > 1 || (e.id && e.id !== all[0].id)) { console.error("These files belong to different cases."); process.exit(1); }
for (const c of all) {
  const key = c.id + "-" + FP.vtag(c.meta.version), p = path.join(out, "run-" + key + ".json"); c.print = c.print || FP.fingerprint(c.inputs);
  if (Buffer.byteLength(JSON.stringify(c)) > 250000) { console.error("Too large for the workspace: shorten the stored input text."); process.exit(1); }
  fs.writeFileSync(p, JSON.stringify(c)); console.log(`runs/${key}\t${p}`);
  if (!e.versions.includes(c.meta.version)) e.versions.push(c.meta.version);
  if (c.meta.version >= Math.max(...e.versions)) Object.assign(e, { id: c.id, company: c.company, founder: c.founder, view: c.recommendation.view, decision: c.decision || "", draft: c.outreach.status, date: c.meta.date, runMode: c.meta.runMode, print: c.print, updated: new Date().toISOString() });
}
const p = path.join(out, "case-" + e.id + ".json"); fs.writeFileSync(p, JSON.stringify(e)); console.log(`cases/${e.id}\t${p}`);
