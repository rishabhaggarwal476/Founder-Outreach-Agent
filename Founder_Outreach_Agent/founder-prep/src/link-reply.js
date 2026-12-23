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
