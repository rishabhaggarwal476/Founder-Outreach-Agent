#!/usr/bin/env node
/* Rebuild the pages in assets/ and the reply module in integration/ from src/. Only needed after editing the source. */
const fs = require("fs"), p = require("path"), r = p.join(__dirname, ".."), raw = f => fs.readFileSync(p.join(r, f), "utf8"), safe = t => t.replace(/<\/script/gi, "<\\/script");
const fill = (t, map) => Object.entries(map).reduce((a, [k, v]) => { if (!a.includes(`/*__${k}__*/`)) throw new Error("placeholder missing: " + k); return a.replace(`/*__${k}__*/`, () => v); }, t);
const core = raw("src/link-core.js"), reply = core + "\n" + raw("src/link-reply.js"), json = o => JSON.stringify(o).replace(/</g, "\\u003c");
const demos = JSON.parse(raw("assets/example/demos.json")).map(d => ({ ...d, text: d.textFiles ? d.textFiles.map(f => raw("assets/example/" + f).trim()).join("\n\n") : d.text, finished: d.finished ? JSON.parse(raw("assets/example/" + d.finished)) : null, textFiles: undefined }));
const out = {
  "assets/workspace.html": fill(raw("src/workspace.template.html"), { LINKS_UI: raw("src/links-ui.js"), DEMO_UI: raw("src/demo-ui.js"), BRIEF_LIB: safe(raw("scripts/brief-lib.js")), PROMPTS: safe(raw("src/prompts.js")), LINK_CORE: safe(core), REPLY_CODE: safe(reply), DEMOS: json({ demos, records: JSON.parse(raw("assets/example/sample-deal-review.records.json")) }) }),
  "assets/sample-deal-review.html": fill(raw("src/sample-deal-review.template.html"), { LINK_CORE: safe(core), LINK_REPLY: safe(raw("src/link-reply.js")), RECORDS: json(JSON.parse(raw("assets/example/sample-deal-review.records.json"))) }),
  "integration/founder-prep-link.js": reply };
let ok = true;
for (const [f, t] of Object.entries(out)) if (process.argv[2] === "--check") { const same = raw(f) === t; ok = ok && same; console.log((same ? "ok   " : "FAIL ") + f + (same ? " matches its source" : " is out of date")); } else { fs.mkdirSync(p.dirname(p.join(r, f)), { recursive: true }); fs.writeFileSync(p.join(r, f), t); console.log("built " + f); }
process.exit(ok ? 0 : 1);
