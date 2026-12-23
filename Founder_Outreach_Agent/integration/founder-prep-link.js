/* Shared by the workspace, the reply module and the chat scripts: how records are cleaned, matched and de-duplicated. */
(function (root) {
  "use strict";
  const s = (v, n) => String(v === undefined || v === null ? "" : v).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").trim().slice(0, n || 200);
  const L = { VERSION: 1, TYPES: ["Investment assessment", "Funding history", "Team observation", "Meeting note", "Competitor research", "Sector intelligence", "Concern", "Decision", "Founder profile", "Call brief", "Outreach status", "Other"],
    DIRECTIONS: { read: "Read only", write: "Write only", both: "Two-way" } };
  const STOP = /\b(private|pvt|limited|ltd|llp|inc|corp|corporation|company|co|plc|gmbh|technologies|technology|tech|labs?|india|the|fictional)\b/g;
  L.norm = v => s(v, 300).toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/&/g, " and ").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  L.name = v => { const n = L.norm(v), t = n.replace(STOP, " ").replace(/\s+/g, " ").trim(); return t || n; };
  L.person = v => L.norm(v).replace(/\b(dr|mr|mrs|ms|prof|shri|smt)\b/g, " ").replace(/\s+/g, " ").trim();
  L.hash = v => { let h = 0x811c9dc5; for (const c of s(v, 1e6)) { h ^= c.codePointAt(0); h = Math.imul(h, 0x01000193); } return (h >>> 0).toString(16).padStart(8, "0"); };
  L.slug = v => L.norm(v).normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "x" + L.hash(v);
  const B58 = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
  // A short share link and a long ID can name the same Artifact. Compare both in the long form.
  L.uuid = v => { const id = L.linkId(v); if (!id) return ""; if (id.includes("-")) return id.toLowerCase(); let n = 0n; for (const ch of id) { const i = B58.indexOf(ch); if (i < 0) return ""; n = n * 58n + BigInt(i); } const h = n.toString(16).padStart(32, "0"); return h.length > 32 ? "" : h.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, "$1-$2-$3-$4-$5"); };
  L.linkId = v => { const m = /\/artifact\/(?:[a-z0-9-]*?-)?([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}|[1-9A-HJ-NP-Za-km-z]{20,24})/i.exec(s(v, 500)) || /^([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})$/i.exec(s(v, 500)); return m ? m[1] : ""; };
  // Never trust a record from another page: keep known fields, as plain text, within limits.
  L.clean = r => { if (!r || typeof r !== "object") return null; const o = { id: s(r.id, 120), company: s(r.company), founder: s(r.founder), type: L.TYPES.includes(r.type) ? r.type : "Other", title: s(r.title, 160), text: s(r.text, 4000), date: s(r.date, 40), author: s(r.author, 80), human: r.human === true, tags: Array.isArray(r.tags) ? r.tags.slice(0, 12).map(t => s(t, 60)) : [], origin: s(r.origin, 40) };
    const u = s(r.url, 500); if (/^https:\/\//i.test(u)) o.url = u; if (!o.text && !o.title) return null; o.id = L.slug(o.id || [o.company, o.type, o.title, o.date].join("|")); return o; };
  const near = (a, b) => a && b && Math.min(a.length, b.length) >= 4 && (a.split(" ").join("") === b.split(" ").join("") || (" " + a + " ").includes(" " + b + " ") || (" " + b + " ").includes(" " + a + " "));
  // "same": company name matches. "possible": only the founder name or part of a name matches, so a person should confirm. "sector": background on the market.
  L.match = (r, q) => { const c = L.name(q.company), f = L.person(q.founder), rc = L.name(r.company), rf = L.person(r.founder);
    if (c && rc && c.replace(/ /g, "") === rc.replace(/ /g, "")) return "same";
    if (f && rf && f === rf && f.includes(" ")) return !c || !rc ? "same" : "possible";
    if (near(c, rc)) return "possible";
    if (["Sector intelligence", "Competitor research"].includes(r.type)) { const words = new Set((q.topics || []).flatMap(t => L.norm(t).split(" ")).filter(w => w.length > 3)); const hay = L.norm([r.title, r.tags.join(" ")].join(" ")).split(" "); if (new Set(hay.filter(w => words.has(w))).size >= 2) return "sector"; }
    return ""; };
  L.search = (list, q) => { const seen = new Set(), out = []; for (const raw of list || []) { const r = L.clean(raw); if (!r || r.origin === "founder-prep") continue; const m = L.match(r, q); if (!m) continue; const k = L.hash([L.name(r.company), r.type, L.norm(r.text)].join("|")); if (seen.has(k)) continue; seen.add(k); out.push({ ...r, match: m }); }
    const rank = { same: 0, possible: 1, sector: 2 }; return out.sort((a, b) => rank[a.match] - rank[b.match] || b.date.localeCompare(a.date)).slice(0, 40); };
  // What Founder Prep can offer to another Artifact. Each has a fixed key, so sending twice cannot create a second copy.
  L.KINDS = [["brief", "Call brief summary", "Call brief"], ["founder", "Founder profile", "Founder profile"], ["observations", "Investment observations and open concerns", "Concern"], ["outreach", "Outreach status", "Outreach status"], ["decision", "Your decision and notes", "Decision"]];
  L.outgoing = (c, kind) => { const strip = t => String(t || "").replace(/\*\*/g, "").replace(/\s*\[S\d+(?:,\s*S\d+)*\]/g, ""), r = c.recommendation, sec = n => ((c.sections || []).find(k => k.title.toLowerCase().includes(n)) || { blocks: [] }).blocks.map(b => b.p || b.implication || "").filter(Boolean).join("\n");
    const v = "v" + String(c.meta.version).padStart(2, "0"), t = {
      brief: ["Call brief " + v, [strip(c.oneLiner), "Recommendation (agent): " + r.view, ...r.reasons.map(k => "- " + strip(k)), "Unresolved: " + strip(r.unresolved), "Would change the view: " + strip(r.wouldChange), "Priority questions:", ...c.questions.filter(q => q.priority).map(q => "- " + q.q)].join("\n")],
      founder: ["Founder profile", strip(sec("founder"))], observations: ["Open concerns", (c.redFlags || []).map((f, i) => `${i + 1}. ${f.title}. ${strip(f.evidence)} To resolve: ${strip(f.resolve)}`).join("\n")],
      outreach: ["Outreach status", `Draft status: ${c.outreach.status}. Founder Prep never sends messages, so this does not show that the founder was contacted.`],
      decision: ["Investor decision", `Decision: ${c.decision || "Not decided"}.${c.notes ? "\nNotes: " + c.notes : ""}`] }[kind], type = L.KINDS.find(k => k[0] === kind)[2];
    const rec = { id: `founder-prep-${L.slug(c.id)}-${kind}`, company: c.company, founder: c.founder, type, title: t[0], text: s(t[1], 4000), date: c.meta.date, author: kind === "decision" ? "Investor, through Founder Prep" : "Founder Prep agent", human: kind === "decision", origin: "founder-prep" };
    return { ...rec, hash: L.hash(rec.title + "|" + rec.text) }; };
  // Decide what a write does to what is already there. A person's edit is never replaced.
  L.merge = (old, rec) => { if (!old) return { action: "created", id: rec.id, data: rec }; const now = L.hash(s(old.title, 160) + "|" + s(old.text, 4000)); if (now !== old.hash) return old.hash === rec.hash ? { action: "unchanged", id: rec.id } : { action: "kept_human_edit", id: rec.id + "-" + rec.hash, data: { ...rec, id: rec.id + "-" + rec.hash } }; return old.hash === rec.hash ? { action: "unchanged", id: rec.id } : { action: "updated", id: rec.id, data: rec }; };
  if (typeof module !== "undefined" && module.exports) module.exports = L; else root.FPLinkCore = L;
})(typeof window !== "undefined" ? window : globalThis);

/* Founder Prep link, reply side. Paste this whole file into another Artifact, then call:

   FounderPrepLink.start({
     name: "Deal Review Agent",
     allow: ["<Founder Prep workspace ID>"],            // only this workspace gets an answer
     find: async q => [ ...records ],                    // q = {company, founder, topics}
     save: true                                          // leave out for read only. Needs the page's own database
   });

   A record: {id, company, founder, type, title, text, date, author, human, url, tags}. type is one of FPLinkCore.TYPES.
   Incoming records go to their own collection, "founder_prep_inbox", so they never touch existing data. */
(function (root) {
  "use strict";
  const C = root.FPLinkCore, INBOX = "founder_prep_inbox";
  async function start(cfg) {
    const use = n => (root.claude && root.claude.use ? root.claude.use(n).catch(() => null) : Promise.resolve(null));
    const embed = await use("embed"); if (!embed || !embed.emit || !embed.onInput) return "not embedded";
    const done = new Map(), allow = (cfg.allow || []).map(v => C.uuid(v)).filter(Boolean);
    let queue = Promise.resolve();
    const save = async rec => { const db = await use("db"); if (!db) throw new Error("no_database"); const r = C.clean(rec); if (!r || rec.origin !== "founder-prep" || !/^founder-prep-/.test(r.id)) throw new Error("bad_record"); r.hash = C.hash(r.title + "|" + r.text);
      const ref = db.doc(INBOX + "/" + r.id), old = await ref.get(), m = C.merge(old.exists ? old.data() : null, r);
      if (m.data) { await db.doc(INBOX + "/" + m.id).set({ ...m.data, receivedAt: new Date().toISOString() }); const back = await db.doc(INBOX + "/" + m.id).get(); if (!back.exists || back.data().hash !== r.hash) throw new Error("not_confirmed"); }
      return { action: m.action, savedAs: m.id }; };
    const work = async m => { const seen = String(((embed.host && embed.host()) || {}).id || ""), host = C.uuid(seen) || C.uuid("https://claude.ai/artifact/" + seen) || seen.toLowerCase();
      if (!host || !allow.includes(host)) return { ok: false, error: "not_allowed", host };
      const base = { ok: true, name: String(cfg.name || document.title), can: { read: !!cfg.find, write: !!cfg.save } };
      if (m.op === "hello") return base;
      if (m.op === "search" && cfg.find) return { ...base, records: C.search(await cfg.find({ company: m.company || "", founder: m.founder || "", topics: m.topics || [] }), m) };
      if (m.op === "write" && cfg.save && m.approved === true) return { ...base, ...(typeof cfg.save === "function" ? await cfg.save(m.record) : await save(m.record)) };
      return { ok: false, error: m.op === "write" ? "write_not_enabled" : "not_supported" }; };
    const hear = m => { if (!m || m.fpLink !== 1 || typeof m.id !== "string") return; if (done.has(m.id)) { const r = done.get(m.id); if (r) embed.emit(r); return; } done.set(m.id, null);
      queue = queue.then(() => work(m)).catch(e => ({ ok: false, error: String((e && e.message) || "failed").slice(0, 80) })).then(r => { const a = { fpLink: 1, id: m.id, ...r }; done.set(m.id, a); embed.emit(a); if (a.ok && cfg.onAnswer) cfg.onAnswer(m.op); }); };
    embed.onInput(hear); hear(embed.input && embed.input()); return "ready";
  }
  root.FounderPrepLink = { start, INBOX };
})(window);
