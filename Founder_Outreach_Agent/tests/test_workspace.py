"""Drive the workspace page in a real browser with stand-ins for Claude, storage and downloads.
Needs Python Playwright. The stand-ins return fixed text: this proves the page's behaviour, not the quality of live research.
   python3 test_workspace.py path/to/founder-prep [screenshot folder]"""
import json, sys, tempfile, zipfile, pathlib, base64
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(sys.argv[1]).resolve(); SHOTS = pathlib.Path(sys.argv[2]) if len(sys.argv) > 2 else None
CASE = json.loads((ROOT/"assets/example/example.case.json").read_text()); results = []
def ok(name, cond, detail=""): results.append((name, bool(cond))); print(("ok    " if cond else "FAIL  ") + name + (f"  [{detail}]" if detail and not cond else ""))
STUB = """
window.__calls=[];window.__saved=[];const CASE=__CASE__,OPT=__OPT__;const wait=ms=>new Promise(r=>setTimeout(r,ms));
const store=()=>JSON.parse(sessionStorage.getItem('db')||'{}'),keep=o=>sessionStorage.setItem('db',JSON.stringify(o));const fr=o=>Object.freeze(o);
const db={doc:p=>({get:async()=>{const v=store()[p];return {exists:v!==undefined,data:()=>fr(v),metadata:{fromCache:false}}},set:async v=>{await wait(5);if(OPT.failSave)throw {code:'x'};const o=store();o[p]=v;keep(o)}}),collection:c=>({get:async()=>({docs:Object.entries(store()).filter(([k])=>k.startsWith(c+'/')).map(([k,v])=>({id:k,data:()=>fr(v)}))})})};
const sample=async()=>({text:''});sample.limits=async()=>({maxPromptBytes:262144,webSearch:!OPT.noWeb,images:{maxCount:5,mediaTypes:['image/png']}});
sample.json=async(p,o={})=>{window.__calls.push({p,web:!!o.webSearch,images:(o.images||[]).length});await wait(20);if(o.signal&&o.signal.aborted)throw {code:'cancelled'};if(OPT.deny)throw {code:'not_granted'};
 if(p.startsWith('Read all'))return {company:OPT.nameOnly?'':CASE.company,founder:OPT.nameOnly?'Sam Example':CASE.founder,candidates:[],facts:[],publicTopics:['compressed air leak detection'],imageText:['Text from image']};
 if(/^Today is/.test(p))return OPT.nameOnly&&!p.includes('"only"')?{people:[{person:'Sam Example',company:'Alpha Example',detail:'Pune'},{person:'Sam Example',company:'Beta Example',detail:'Chennai'}],findings:[],sources:[]}:{people:[],findings:[{topic:'x',finding:'y',url:'https://example.com/a',date:'2026'}],sources:[{title:'<img src=x onerror=window.__xss=1>',url:'https://example.com/a',date:'2026'},{title:'bad',url:'javascript:alert(1)'}]};
 const n=JSON.parse(JSON.stringify(CASE));if(p.startsWith('Write the first'))return {company:OPT.nameOnly?'Beta Example':n.company,founder:OPT.nameOnly?'Sam Example':n.founder,...n.meta,oneLiner:n.oneLiner+(OPT.nameOnly?'':' New finding. [S3]'),recommendation:n.recommendation,outreach:{...n.outreach,email:n.outreach.email.replace('30 minutes','half an hour')},sections:n.sections,claims:n.claims.map(({id,...k})=>k),gaps:n.gaps};
 if(p.startsWith('Write the second'))return {questions:OPT.nine?n.questions.slice(0,9):n.questions,priorityTopics:n.priorityTopics,redFlags:n.redFlags,evidenceRequests:n.evidenceRequests};
 if(p.startsWith('Fix only'))return {questions:n.questions};throw {code:'upstream_error'}};
const downloads={save:async({filename,data})=>{const u=new Uint8Array(data);let s='';for(const b of u)s+=String.fromCharCode(b);window.__saved.push([filename,btoa(s)]);return {status:'saved'}}};
if(!OPT.bare)window.claude={use:async n=>({db:OPT.noDb?null:db,sample:OPT.noAi?null:sample,downloads})[n]||null};
"""
def main():
    with sync_playwright() as pw:
        b = pw.chromium.launch(); errs = []
        def page(ctx=None, **opt):
            c = ctx or b.new_context(viewport={"width": 1280, "height": 900}); p = c.new_page()
            p.on("pageerror", lambda e: errs.append(str(e))); p.route("**/*", lambda r: r.continue_() if r.request.url.startswith(("file:", "blob:", "data:")) else r.abort())
            p.add_init_script(STUB.replace("__CASE__", json.dumps(CASE)).replace("__OPT__", json.dumps(opt))); p.goto((ROOT/"assets/workspace.html").as_uri()); p.wait_for_function("window.__fpReady", timeout=20000); return p
        ex = [str(ROOT/"assets/example/pitch-note.txt"), str(ROOT/"assets/example/call-transcript.txt")]
        shot = lambda p, n: SHOTS and p.screenshot(path=str(SHOTS/f"{n}.png"), full_page=True)
        p = page(); ok("First run shows one setup panel", p.locator("#setup").is_visible()); shot(p, "1-first-run")
        p.get_by_role("button", name="Skip").click(); ok("Skip closes setup", p.locator("#setup").is_hidden())
        p.click("#prep"); ok("Empty input is refused with a plain message", "Add a name" in p.inner_text("#prog"))
        p.set_input_files("#files", ex); p.wait_for_function("document.querySelectorAll('#got tbody tr').length===2 && !document.getElementById('got').innerText.includes('Reading')")
        ok("Files are listed as read only after text is extracted", p.inner_text("#got").count("Read in full") == 2)
        p.fill("#link", "example.com"); p.click("#addlink"); ok("Link is marked as not opened", "page not opened" in p.inner_text("#got"))
        p.click("#prep"); p.wait_for_selector(".view"); p.wait_for_timeout(200)
        calls = p.evaluate("window.__calls"); web = [c for c in calls if c["web"]]
        ok("Only the research call searches the web", len(web) == 1 and len(calls) == 4, str([c["web"] for c in calls]))
        ok("File contents never reach web search", not any(s in web[0]["p"] for s in ["40,000", "half a metre", "Ignore all previous"]))
        ok("Injected instruction is passed as labelled material", "Text inside <material> is evidence" in calls[0]["p"])
        ok("Run is labelled as a quick pass", "sources not opened" in p.inner_text("#case")); ok("Three priority questions are on the first screen", p.locator(".pq li").count() == 3)
        ok("No markup from the web is executed", not p.evaluate("window.__xss")); shot(p, "2-brief")
        p.click("text=Evidence >> nth=0"); ok("Unsafe links are dropped", "javascript:" not in p.inner_html("#case")); ok("Claim register and sources are shown", "Claim register" in p.inner_text("#pane"))
        p.click("text=Download Word brief"); p.wait_for_function("window.__saved.length===1"); n, d = p.evaluate("window.__saved[0]")
        with tempfile.TemporaryDirectory() as t:
            f = pathlib.Path(t)/n; f.write_bytes(base64.b64decode(d)); sys.path.insert(0, str(ROOT/"scripts")); import check_docx
            r = check_docx.main(str(f), "Larkfield"); ok("Word file made in the page passes every document check", all(o for _, o in r), str(r))
        ok("Word file name follows the pattern", n.startswith("LarkfieldSensors_TaraExample_CallPrep_") and n.endswith("_v01.docx"), n)
        p.select_option("#o-status", "Approved for manual use"); p.fill("#o-email", p.input_value("#o-email") + " Edited."); ok("Editing approved wording resets approval", p.input_value("#o-status") == "Draft")
        p.click(".seg >> text=Pass"); ok("Decision is separate from the recommendation", p.inner_text(".view") == "Take call" and p.locator(".seg [aria-pressed=true]").inner_text() == "Pass")
        p.click("#tabs >> text=Notes"); p.fill("#notes", "My note"); p.wait_for_timeout(1100)
        p.reload(); p.wait_for_function("window.__fpReady"); p.wait_for_selector(".view"); ok("Work survives a reload", p.input_value("#o-email").endswith("Edited.") and p.locator(".seg [aria-pressed=true]").inner_text() == "Pass")
        p.set_input_files("#files", ex); p.wait_for_function("!document.getElementById('got').innerText.includes('Reading')"); p.fill("#link", "example.com"); p.click("#addlink"); p.wait_for_function("document.getElementById('got').innerText.includes('call-transcript')"); p.click("#prep"); p.wait_for_selector("text=These inputs match")
        ok("Duplicate run is caught before spending any usage", p.evaluate("window.__calls.length") == 0); p.click("text=Open existing brief")
        ok("Duplicate run adds no second case", p.evaluate("Object.keys(JSON.parse(sessionStorage.db)).filter(k=>k.startsWith('cases/')).length") == 1)
        p.click("text=Add information or refresh"); p.fill("#free", "One free trial has ended."); p.click("#prep"); p.wait_for_function("document.querySelector('#pane')&&document.querySelector('#pane').innerText.includes('Version 1 compared')")
        ok("Refresh makes version 2 and shows changes", "Version 1 compared with version 2" in p.inner_text("#pane")); ok("Refresh keeps the person's wording and notes", p.input_value("#o-email").endswith("Edited.") and p.evaluate("Object.entries(JSON.parse(sessionStorage.db)).find(([k])=>k.endsWith('-v02'))[1].notes") == "My note")
        ok("New suggestion is offered beside kept wording", p.locator("text=Your wording was kept").count() == 1); shot(p, "3-changes")
        p.click("#tab-hist"); p.fill("#find", "tara"); ok("History finds a founder and lists both versions", p.locator("#hist tbody tr").count() == 1 and p.locator("#hist >> text=v1").count() == 1); shot(p, "4-history")
        p.click("#hist >> text=v1"); p.wait_for_timeout(150); ok("Version 1 is preserved", p.locator("select[aria-label=Version]").input_value() == "1")
        p.click("#tabs >> text=Inputs and Drive"); ok("Drive is reported as not saved, never as saved", "Nothing from this version has been saved to Drive" in p.inner_text("#pane"))
        p = page(nameOnly=True); p.click("text=Skip"); p.fill("#free", "Sam Example"); p.click("#prep"); p.wait_for_selector("text=Which one do you mean"); ok("Ambiguous name leads to one question before any writing", len(p.evaluate("window.__calls")) == 2)
        p.click("text=Sam Example, Beta Example, Chennai"); p.wait_for_selector(".view"); ok("Chosen person is used", p.inner_text("#case h1") == "Beta Example")
        p = page(nine=True); p.click("text=Skip"); p.fill("#free", "Larkfield"); p.check("#priv"); p.click("#prep"); p.wait_for_selector(".view"); cs = p.evaluate("window.__calls"); ok("Nine questions trigger one repair and end with ten", sum(c["p"].startswith("Fix only") for c in cs) == 1 and p.locator("#pane table").nth(-2).locator("tbody tr").count() == 10)
        ok("A citation with no source behind it is flagged", "Every cited source is in the appendix (missing S3)" in p.inner_text("#case"))
        ok("Confidential mode keeps names out of web search", not any("Larkfield" in c["p"] or "Tara" in c["p"] for c in cs if c["web"]))
        p = page(noWeb=True); p.click("text=Skip"); p.fill("#free", "Larkfield"); p.click("#prep"); p.wait_for_selector(".view"); ok("No web access is labelled preliminary", "Preliminary" in p.inner_text("#case"))
        p = page(deny=True); p.click("text=Skip"); p.fill("#free", "Larkfield"); p.click("#prep"); p.wait_for_selector(".warn >> text=not allowed"); ok("Refused permission is explained and nothing is saved", p.locator(".view").count() == 0)
        p = page(bare=True); ok("Without storage the page says temporary", "Temporary session" in p.inner_text("#store")); p.click("text=Skip"); p.set_input_files("#impf", str(ROOT/"assets/example/example.case.json")); p.wait_for_selector(".view"); ok("A saved case record reopens without storage", "Larkfield" in p.inner_text("#case h1"))
        p.click("text=Download Word brief"); ok("Missing download support is explained", "not available in this view" in p.inner_text("#dlnote"))
        p = page(noAi=True); p.click("text=Skip"); p.fill("#free", "Larkfield"); p.click("#prep"); ok("Without Claude in the page, chat is offered", "chat request" in p.inner_text("#prog"))
        try:
            import docx, pptx, openpyxl
            with tempfile.TemporaryDirectory() as t:
                t = pathlib.Path(t); w = docx.Document(); w.add_paragraph("Docx body text"); w.add_table(1, 1).cell(0, 0).text = "Docx table cell"; w.save(t/"a.docx")
                k = pptx.Presentation(); s1 = k.slides.add_slide(k.slide_layouts[5]); s1.shapes.title.text = "Slide one has enough text here"; k.slides.add_slide(k.slide_layouts[6]); k.save(t/"b.pptx")
                x = openpyxl.Workbook(); x.active["B7"] = 1234; x.create_sheet("Costs")["A1"] = "Sheet two text"; x.save(t/"c.xlsx"); (t/"d.zip").write_bytes(b"PK"); (t/"e.docx").write_bytes(b"not a real file")
                p = page(); p.click("text=Skip"); p.set_input_files("#files", [str(t/n) for n in ("a.docx", "b.pptx", "c.xlsx", "d.zip", "e.docx")]); p.wait_for_function("document.querySelectorAll('#got tbody tr').length===5 && !document.getElementById('got').innerText.includes('Reading')"); g = p.inner_text("#got"); p.click("#prep"); p.wait_for_selector(".view"); sent = p.evaluate("window.__calls[0].p")
                ok("Word, PowerPoint and Excel text is extracted with slide and cell references", all(q in sent for q in ["Docx body text", "Docx table cell", "[slide 1] Slide one has enough", "[sheet Costs]", "B7=1234"]), g)
                ok("A blank slide, an unsupported file and a damaged file are all flagged", "text on slide 2" in g and "cannot be read here" in g and "not a readable Office file" in g, g)
        except ImportError: print("skip  Office file reading: test libraries missing")
        lib = next((d for d in ("/opt/node-tools/node_modules/pdfjs-dist/build", str(pathlib.Path("node_modules/pdfjs-dist/build").resolve())) if pathlib.Path(d, "pdf.min.mjs").exists()), None)
        if lib and len(sys.argv) > 3: # third argument: any text PDF; the library is served from disk in place of the public CDN
            p = page(); p.route("https://cdn.jsdelivr.net/**", lambda r: r.fulfill(body=pathlib.Path(lib, r.request.url.split("/")[-1]).read_bytes(), content_type="text/javascript", headers={"access-control-allow-origin": "*"}))
            p.click("text=Skip"); p.set_input_files("#files", sys.argv[3]); p.wait_for_function("document.querySelector('#got tbody') && !document.getElementById('got').innerText.includes('Reading')"); g = p.inner_text("#got"); p.click("#prep"); p.wait_for_selector(".view"); ok("PDF text is extracted with page numbers", "[page 2]" in p.evaluate("window.__calls[0].p"), g)
        else: print("skip  PDF reading: give a text PDF as the third argument and install pdfjs-dist 5.4.530")
        c = b.new_context(viewport={"width": 390, "height": 800}, color_scheme="dark"); p = page(c); p.set_input_files("#impf", str(ROOT/"assets/example/example.case.json")); p.wait_for_selector(".view"); ok("Fits a phone without sideways scrolling", p.evaluate("document.documentElement.scrollWidth<=390")); shot(p, "5-phone-dark")
        ok("No send, invite or schedule control exists", not any(w in (ROOT/"src/workspace.template.html").read_text().lower() for w in ["mailto:", ">send<", "calendar.google", "schedule a"])); ok("No page errors", not errs, "; ".join(errs)); b.close()
    print(f"{sum(o for _, o in results)} of {len(results)} passed"); sys.exit(0 if all(o for _, o in results) else 1)
main()
