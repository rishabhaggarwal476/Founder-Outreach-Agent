#!/usr/bin/env node
/* Chat sync for connected Artifacts and shared files. No packages needed.
   node link-records.js read  OUTDIR link.json records.json [existing-linked.json]   records copied from another source -> documents for the workspace
   node link-records.js write OUTDIR approved.json [existing-in-target.json]         approved Founder Prep records -> what to write in the target, without replacing a person's edits
   existing-*.json is a list of the documents already stored (their data only). Prints the storage path for each file. */
const fs = require("fs"), path = require("path"), L = require("../src/link-core.js"), J = f => JSON.parse(fs.readFileSync(f, "utf8")), [mode, out, a, b, c] = process.argv.slice(2);
try {
  if (mode === "read") { const link = J(a), had = new Map((c ? J(c) : []).filter(r => r.linkId === link.id).map(r => [r.id, r])), seen = new Set(); let n = 0, skip = 0, same = 0; fs.mkdirSync(out, { recursive: true }); if (!link.id || !link.name) throw new Error("link.json needs id and name");
    const put = (p, f, d) => { fs.writeFileSync(path.join(out, f), JSON.stringify(d)); console.log(p + "\t" + path.join(out, f)); };
    for (const raw of J(b)) { const r = L.clean(raw); if (!r || r.origin === "founder-prep") { skip++; continue; } const k = L.hash([L.name(r.company), r.type, L.norm(r.text)].join("|")); if (seen.has(k)) { skip++; continue; } seen.add(k); if ([...seen].length > 400) throw new Error("More than 400 records. Sync a narrower part.");
      const d = { ...r, linkId: link.id, linkName: link.name, linkUrl: /^https:\/\//.test(link.url || "") ? link.url : "", via: "chat" }; n++; if (JSON.stringify(had.get(r.id)) === JSON.stringify(d)) { same++; continue; } put(`linked/${link.id}--${r.id}`, `linked-${link.id}--${r.id}.json`, d); }
    if (!n) throw new Error("No usable records. The connection was not marked as synced."); const now = new Date().toISOString(); put(`links/${link.id}`, `link-${link.id}.json`, { purpose: "", info: "", direction: "read", sync: "auto", on: true, status: "reference", note: "", ...link, chatSync: true, lastSync: now, lastCheck: now, count: new Set([...had.keys(), ...n ? J(b).map(r => (L.clean(r) || {}).id) : []].filter(Boolean)).size });
    console.error(`${n} records kept, ${same} unchanged, ${skip} skipped as empty, repeated or written by Founder Prep itself.`); }
  else if (mode === "write") { const had = new Map((b ? J(b) : []).map(r => [r.id, r])); fs.mkdirSync(out, { recursive: true }); for (const raw of J(a)) { const r = L.clean(raw); if (!r || raw.origin !== "founder-prep") throw new Error("Only records approved in Founder Prep can be written."); r.hash = L.hash(r.title + "|" + r.text); const m = L.merge(had.get(r.id), r); if (!m.data) { console.log(`${m.action}\t${r.id}`); continue; } const f = path.join(out, m.id + ".json"); fs.writeFileSync(f, JSON.stringify({ ...m.data, receivedAt: new Date().toISOString() })); console.log(`${m.action}\tfounder_prep_inbox/${m.id}\t${f}`); } }
  else { console.log(fs.readFileSync(__filename, "utf8").match(/\/\*([\s\S]*?)\*\//)[1]); process.exit(mode ? 1 : 0); }
} catch (e) { console.error("Error: " + e.message); process.exit(1); }
