"""Enter, leave, re-enter and reset Demo Mode, and prove that real records never change.
Claude, storage and downloads are stand-ins. Needs Python Playwright.
   python3 test_demo_mode.py path/to/founder-prep [screenshot folder]"""
import base64, json, sys, pathlib, tempfile, shutil
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(sys.argv[1]).resolve(); SHOTS = pathlib.Path(sys.argv[2]) if len(sys.argv) > 2 and sys.argv[2] else None
CASE = json.loads((ROOT/"assets/example/example.case.json").read_text()); results = []
def ok(n, c, d=""): results.append(bool(c)); print(("ok    " if c else "FAIL  ") + n + (f"  [{d}]" if d and not c else ""))
STUB = r"""
(()=>{const OPT=__OPT__,CASE=__CASE__,child=window!==window.top,wait=ms=>new Promise(r=>setTimeout(r,ms));
const mk=key=>{const all=()=>JSON.parse(localStorage.getItem(key)||'{}'),subs=[];const put=o=>{localStorage.setItem(key,JSON.stringify(o));subs.forEach(f=>f())};const col=c=>({docs:Object.entries(all()).filter(([k])=>k.startsWith(c+'/')).map(([k,v])=>({id:k.split('/')[1],data:()=>Object.freeze(v)}))});
 return {doc:p=>({get:async()=>{const v=all()[p];return {exists:v!==undefined,data:()=>Object.freeze(v)}},set:async v=>{await wait(3);const o=all();o[p]=v;put(o)},delete:async()=>{const o=all();delete o[p];put(o)}}),collection:c=>({get:async()=>col(c),onSnapshot:f=>{const g=()=>f(col(c));subs.push(g);setTimeout(g,0);return ()=>{}}})}};
if(child){let last=null;const fs=[];addEventListener('message',e=>{if(e.data&&e.data.__in!==undefined){const s=JSON.stringify(e.data.__in);if(s===last)return;last=s;fs.forEach(f=>f(JSON.parse(s)))}});
 const embed={host:()=>({id:OPT.host}),input:()=>last&&JSON.parse(last),onInput:f=>{fs.push(f);return ()=>{}},emit:m=>parent.postMessage({__out:JSON.parse(JSON.stringify(m))},'*'),fit(){}};
 window.claude={use:async n=>({embed,db:mk('other')})[n]||null};return}
window.__calls=[];window.__renders=[];
const sample=async()=>({text:''});sample.limits=async()=>({maxPromptBytes:262144,webSearch:true});
sample.json=async(p,o={})=>{window.__calls.push({p,web:!!o.webSearch});await wait(5);const n=JSON.parse(JSON.stringify(CASE));
 if(p.startsWith('Read all'))return {company:'Larkfield Sensors',founder:'Tara Example',candidates:[],facts:[],publicTopics:['compressed air leak detection','factory maintenance']};
 if(/^Today is/.test(p))return p.includes('"company":"Larkfield')&&!OPT.webOk?{people:[],findings:[],sources:[]}:{people:[],findings:[{topic:'t',finding:'f',url:'https://example.com/m',date:'2026'}],sources:[{title:'Market source',url:'https://example.com/m',date:'2026'}]};
 if(p.startsWith('Write the first')){const ids=[...p.matchAll(/source="(S\d+)"/g)].map(m=>m[1]);return {company:'Larkfield Sensors',founder:'Tara Example',...n.meta,oneLiner:n.oneLiner+' Market note. ['+(p.match(/"id":"(S\d+)","title":"Market source"/)||[])[1]+']',recommendation:n.recommendation,outreach:n.outreach,sections:[{title:'Internal history',blocks:[{p:ids.length?'Earlier records exist. ['+ids.join(', ')+']':'None.'}]},...n.sections],claims:n.claims.map(({id,...k})=>k),gaps:n.gaps}}
 if(p.startsWith('Write the second'))return {questions:n.questions,priorityTopics:n.priorityTopics,redFlags:n.redFlags,evidenceRequests:n.evidenceRequests};return {}};
const embed={render:async(el,call)=>{window.__renders.push(call);const id=call.input.slug;if(OPT.blocked)return {status:'blocked',update(){},remove(){},onStatus(){},onMessage(){}};const f=document.createElement('iframe');f.style='width:100%;height:100%;border:0';f.src=OPT.silent?'about:blank':OPT.page;el.replaceChildren(f);const fs=[];const h=e=>{if(e.source===f.contentWindow&&e.data&&e.data.__out)fs.forEach(g=>g(e.data.__out))};addEventListener('message',h);
 const send=c=>{const m=()=>f.contentWindow&&f.contentWindow.postMessage({__in:c.input.input},'*');m();setTimeout(m,150)};f.onload=()=>send(call);let cur=call;return {status:'live',update:c=>{cur=c;send(c)},remove(){removeEventListener('message',h);f.remove()},onStatus(){return ()=>{}},onMessage:g=>{fs.push(g);return ()=>{}}}}};
window.claude={use:async n=>({db:mk('mine'),sample,embed:OPT.noEmbed?null:embed,downloads:{save:async({filename,data})=>{const u=new Uint8Array(data);let s='';for(const b of u)s+=String.fromCharCode(b);(window.__saved=window.__saved||[]).push([filename,btoa(s)]);return {status:'saved'}}}})[n]||null}})();
"""

def main():
    with tempfile.TemporaryDirectory() as t, sync_playwright() as pw:
        t = pathlib.Path(t); shutil.copy(ROOT/"assets/workspace.html", t/"w.html"); b = pw.chromium.launch(args=["--allow-file-access-from-files"]); errs = []
        real = json.loads(json.dumps(CASE)); real.update(id="real-case", company="Real Company", notes="My private note"); real["meta"]["banner"] = ""
        idx = dict(id="real-case", company="Real Company", founder="Real Founder", versions=[1], view="Take call", decision="", draft="Draft", date="2026-01-01", runMode="full", print="", updated="2026-01-01T00:00:00Z")
        seed = {"cases/real-case": idx, "runs/real-case-v01": real, "settings/main": {"name": "Real Name", "firm": "Real Firm", "done": True}, "links/crm": {"id": "crm", "name": "Real CRM", "url": "https://claude.ai/artifact/aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee", "direction": "both", "sync": "auto", "on": True, "status": "live"}}
        def page(size=(1280, 900), data=seed, **o):
            c = b.new_context(viewport={"width": size[0], "height": size[1]}); p = c.new_page(); p.on("pageerror", lambda e: errs.append(str(e)))
            p.route("**/*", lambda r: r.continue_() if r.request.url.startswith(("file:", "about:", "data:")) else r.abort())
            p.add_init_script("if(!localStorage.getItem('seeded')){localStorage.setItem('seeded','1');localStorage.setItem('mine'," + json.dumps(json.dumps(data)) + ")}")
            p.add_init_script(STUB.replace("__OPT__", json.dumps({"host": "", "page": "", **o})).replace("__CASE__", json.dumps(CASE))); p.goto((t/"w.html").as_uri()); p.wait_for_function("window.__fpReady"); return p
        store = lambda p: p.evaluate("JSON.parse(localStorage.getItem('mine')||'{}')"); live = lambda p: {k: v for k, v in store(p).items() if not k.startswith("demospace/")}
        shot = lambda p, n: SHOTS and p.screenshot(path=str(SHOTS/f"{n}.png"), full_page=False)
        mode = lambda p, m: p.wait_for_function("m=>document.getElementById('badge').textContent===m", arg=m)
        p = page(); before = live(p)
        ok("Starts in Live Mode and says so", p.inner_text("#badge") == "Live Mode" and "Real Company" in p.inner_text("#case h1")); shot(p, "12-live")
        for tab in ("new", "hist", "link", "set"): p.click("#tab-" + tab); ok(f"Demo button is visible on the {tab} page", p.is_visible("#modebtn") and p.inner_text("#modebtn") == "Enter Demo Mode")
        p.click("#tab-new"); p.fill("#free", "half-typed live note"); p.click("#modebtn"); mode(p, "Demo Mode"); p.wait_for_selector("#demo nav button"); ok("One click enters Demo Mode with a clear banner", p.is_visible("#demobar") and p.inner_text("#modebtn") == "Exit Demo Mode"); shot(p, "13-demo")
        ok("Demo Mode keeps the same page layout", p.evaluate("()=>{const h=document.querySelector('.top').getBoundingClientRect(),b=document.getElementById('demobar').getBoundingClientRect();return h.width===innerWidth&&h.height<90&&b.width===innerWidth&&b.height<90}"))
        p.click("#tab-hist"); g = p.inner_text("#hist"); ok("Demo History shows the samples and no real case", g.count("fictional") == 3 and "Real" not in g, g); p.click("#tab-link"); ok("Demo connections show the sample and not the real one", "Sample records built in" in p.inner_text("#linklist") and "Real CRM" not in p.inner_text("#linklist") and p.is_hidden("#addart")); shot(p, "14-demo-links")
        p.click("#tab-set"); ok("Real settings are not shown in Demo Mode", p.input_value("#s-name") == ""); p.fill("#s-name", "Demo Person"); p.click("#setform >> text=Save settings")
        p.click("#tab-demo"); p.locator("#demo nav button").nth(0).click(); p.click("text=Open the finished example"); p.wait_for_selector(".view"); original = p.input_value("#o-email")
        ok("Sample draft, questions and technical assessment are there", p.locator(".pq li").count() == 3 and "Technical assessment" in p.inner_text("#pane") and "Red flag 1" in p.inner_text("#pane")); shot(p, "15-demo-case")
        p.click("text=Download Word brief"); p.wait_for_function("window.__saved&&window.__saved.length===1"); n, d = p.evaluate("window.__saved[0]"); f = t/n; f.write_bytes(base64.b64decode(d)); sys.path.insert(0, str(ROOT/"scripts")); import check_docx; ok("Sample Word brief downloads and passes its checks", all(k for _, k in check_docx.main(str(f), "Larkfield")))
        p.fill("#o-email", "Changed in demo"); p.click(".seg >> text=Pass"); p.click("#modebtn"); mode(p, "Live Mode"); p.wait_for_selector(".view"); ok("Leaving at once, mid-edit, returns to the real case", "Real Company" in p.inner_text("#case h1")); p.wait_for_timeout(1000)
        ok("Real records are exactly as before", live(p) == before); ok("The half-typed live note is still there", p.input_value("#free") == "half-typed live note"); p.click("#tab-set"); ok("Real settings are back", p.input_value("#s-name") == "Real Name"); p.click("#tab-link"); ok("Real connections are back", "Real CRM" in p.inner_text("#linklist"))
        p.click("#modebtn"); mode(p, "Demo Mode"); p.wait_for_selector("#demo nav button"); p.click("text=Open the finished example"); p.wait_for_selector(".view"); ok("Re-entering works and keeps the demo edit", p.input_value("#o-email") == "Changed in demo")
        p.reload(); p.wait_for_function("window.__fpReady"); ok("A page reload stays in Demo Mode", p.inner_text("#badge") == "Demo Mode"); p.click("#tab-demo"); p.click("text=Open the finished example"); p.wait_for_selector(".view"); ok("Demo edits survive a reload", p.input_value("#o-email") == "Changed in demo")
        p.click("#tab-demo"); p.locator("#demo nav button").nth(3).click(); p.click("text=Run this demo live"); p.wait_for_function("document.getElementById('prog').innerText.includes('ready below')", timeout=30000); ok("A live demo run uses the built-in history", "5 records about this company" in p.inner_text("#case") and "Made in Demo Mode" in p.inner_text("#case") or "Synthetic example" in p.inner_text("#case")); ok("A demo run opens no other Artifact", p.evaluate("window.__renders.length") == 0)
        p.click("#tabs >> text=Connected Artifacts"); p.check("#k-brief"); p.click("text=Approve and send 1"); p.wait_for_selector("text=Nothing was sent"); ok("Sending in Demo Mode sends nothing and says so", p.evaluate("window.__renders.length") == 0 and "Demo only" in p.inner_text("#pane"))
        ok("Demo runs are stored apart from real cases", live(p) == before and any(k.startswith("demospace/runs__") for k in store(p)))
        p.click("#demoreset"); ok("Reset asks first", p.is_visible("#askreset")); shot(p, "16-reset"); p.click("text=Keep"); ok("Reset can be cancelled", p.is_hidden("#askreset") if p.locator("#askreset").count() else True); p.click("#demoreset"); p.click("#resetyes"); p.wait_for_selector("text=Demo reset to the original samples")
        ok("Reset clears every stored demo change", not any(k.startswith("demospace/") for k in store(p))); ok("Reset leaves real records untouched", live(p) == before); p.click("text=Open the finished example"); p.wait_for_selector(".view"); ok("Reset restores the original draft", p.input_value("#o-email") == original and p.locator(".seg [aria-pressed=true]").count() == 0); p.click("#tab-hist"); ok("Reset restores exactly the original samples", p.locator("#hist tbody tr").count() == 3)
        for _ in range(3): p.click("#modebtn"); mode(p, "Live Mode"); p.click("#modebtn"); mode(p, "Demo Mode")
        ok("Can be entered and left repeatedly", p.is_visible("#demobar")); p.click("#demoexit"); mode(p, "Live Mode"); ok("The banner's return button works", p.is_hidden("#demobar") and live(p) == before)
        p = page(noEmbed=True); p.fill("#free", "Live run"); p.evaluate("()=>{document.getElementById('prep').click();document.getElementById('modebtn').click()}"); ok("Switching is refused while a run is going", p.inner_text("#badge") == "Live Mode" and "before you switch" in p.inner_text("#store")); p.wait_for_function("document.getElementById('prog').innerText.includes('ready below')"); p.wait_for_timeout(200); ok("The live run is saved as a real case", sum(k.startswith("cases/") for k in store(p)) == 2 and not any(k.startswith("demospace/") for k in store(p)))
        p = page(data={}); ok("A new user still sees setup in Live Mode", p.is_visible("#setup")); p.click("#modebtn"); mode(p, "Demo Mode"); ok("Setup does not interrupt the demo", p.is_hidden("#setup")); p.click("#demoexit"); mode(p, "Live Mode"); ok("Setup returns afterwards", p.is_visible("#setup")); ok("Visiting the demo stores nothing for a new user", store(p) == {})
        p = page((390, 800)); p.click("#modebtn"); mode(p, "Demo Mode"); ok("Fits a phone", p.evaluate("document.documentElement.scrollWidth<=390")); shot(p, "17-phone"); ok("No page errors", not errs, "; ".join(errs[:3])); b.close()
    print(f"{sum(results)} of {len(results)} passed"); sys.exit(0 if all(results) else 1)
main()
