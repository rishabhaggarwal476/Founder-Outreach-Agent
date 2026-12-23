/* ---- Demo Mode and Live Mode ---- */
const DEMO=JSON.parse($("demodata").textContent),stash={};
const savedMode=()=>{try{return localStorage.getItem("founder-prep-mode")==="demo"?"demo":"live"}catch(e){return "live"}};
const allDemos=()=>[...DEMO.demos,...[...S.demos].sort((a,b)=>(a.order||0)-(b.order||0))];
// Original samples are rebuilt from the page every time. Only changes a reviewer makes are stored, in "demospace".
async function seedDemo(){for(const k of [...S.mem.keys()])if(k.startsWith("demospace/"))S.mem.delete(k);S.index=[];S.sent=[];S.quiet=true;
 try{const list=allDemos().filter(d=>d.finished).reverse();for(const d of list)for(const c of d.earlier?[J(d.earlier),J(d.finished)]:[J(d.finished)])await saveCase(c);
  S.links=[{id:"sample-deal-review",name:"Sample Deal Review",url:"",purpose:"Invented deal log",info:"Assessments, meeting notes, concerns, decisions",direction:"both",sync:"manual",on:true,demo:true,status:"reference",note:""}];await st.put("links/sample-deal-review",S.links[0]);
  S.linked=DEMO.records.map(r=>({...r,linkId:"sample-deal-review",linkName:"Sample Deal Review",linkUrl:"",via:"sample"}));for(const r of S.linked)await st.put("linked/sample-deal-review--"+r.id,r);await st.put("settings/main",{...DEF,done:true})}
 finally{S.quiet=false}}
async function loadSpace(){if(S.mode==="demo"){await seedDemo();if(S.db)try{for(const d of (await S.db.collection("demospace").get()).docs)S.mem.set("demospace/"+d.id,J(d.data()))}catch(e){}}
 const [set,idx,links,linked,sent]=await Promise.all([st.get("settings/main"),st.list("cases"),st.list("links"),st.list("linked"),st.list("sent")]);
 S.set={...DEF,...(set||{})};S.index=idx.filter(k=>k&&k.id&&Array.isArray(k.versions));S.links=links;S.linked=linked;S.sent=sent}
const drawSetup=()=>{const on=S.mode==="live"&&!S.set.done;$("setup").hidden=!on;if(on)$("setup").replaceChildren(settingsForm(true))};
function drawMode(){const d=S.mode==="demo";document.body.classList.toggle("demomode",d);$("badge").textContent=d?"Demo Mode":"Live Mode";$("modebtn").textContent=d?"Exit Demo Mode":"Enter Demo Mode";$("demobar").hidden=!d;if($("demobtns").hidden)endAsk()}
async function setMode(m,quiet){if(!S.booted){S.wantDemo=m==="demo";return}if(m===S.mode){if(m==="demo")go("demo");return}if(S.busy||S.ops){say("Finish or stop what is running before you switch modes.",true);return}
 return hold(async()=>{clearTimeout(tick);if(S.dirty){const c=S.dirty;S.dirty=null;await saveCase(c).catch(()=>{})}await st.q;
  const old=S.mode==="demo"?null:{set:S.set,index:S.index,links:S.links,linked:S.linked,sent:S.sent};
  stash[S.mode]={old,cur:S.cur&&[S.cur.id,S.cur.meta.version],inputs:S.inputs,text:$("free").value,link:$("link").value,priv:$("priv").checked,ref:S.ref,skip:S.skip};
  S.mode=m;try{localStorage.setItem("founder-prep-mode",m)}catch(e){}const b=stash[m]||{};
  if(m==="live"&&b.old)Object.assign(S,b.old);else await loadSpace();
  endRef();S.ref=b.ref||null;S.skip=b.skip||new Set();S.inputs=b.inputs||[];$("free").value=b.text||"";$("link").value=b.link||"";$("priv").checked=!!b.priv;S.cur=null;S.prev=null;for(const k of ["prog","linkmsg","linkform","seen"])$(k).replaceChildren();$("find").value="";
  say(m==="demo"?"Showing sample data":S.db?"Saved to this workspace":"Temporary session: download the case ZIP to keep your work",m!=="demo"&&!S.db);drawMode();drawInputs();drawUse();drawSetup();
  const latest=[...S.index].sort((x,y)=>String(y.updated).localeCompare(String(x.updated)))[0];const want=b.cur&&S.index.some(k=>k.id===b.cur[0])?b.cur:latest&&[latest.id];if(want)await openCase(want[0],want[1]);else drawCase();
  if(S.ref&&S.cur){$("in-title").textContent="Add to "+S.cur.company;$("cancelref").hidden=false}go(m==="demo"?"demo":"new");if(!quiet)scrollTo(0,0)})}
const endAsk=()=>{$("demobtns").hidden=false;const a=$("askreset");if(a)a.remove()};
function askReset(){if(S.busy||S.ops){say("Finish or stop what is running before you reset.",true);return}$("demobtns").hidden=true;$("demobtns").after(h("span",{id:"askreset",class:"row",role:"alertdialog","aria-label":"Reset Demo"},h("b",{},"Restore every sample? Demo edits and demo runs are cleared. Your own cases are not touched."),h("button",{id:"resetyes",onclick:resetDemo},"Yes, reset"),h("button",{onclick:endAsk},"Keep")));$("resetyes").focus()}
async function resetDemo(){if(S.mode!=="demo")return;endAsk();await hold(async()=>{clearTimeout(tick);S.dirty=null;await st.q;let left=false;if(S.db)try{for(const d of (await S.db.collection("demospace").get()).docs)await S.db.doc("demospace/"+d.id).delete()}catch(e){left=true}
  await seedDemo();S.set={...DEF,done:true};S.cur=S.prev=null;S.ref=null;S.inputs=[];S.skip=new Set();S.demo=0;$("free").value=$("link").value="";$("prog").replaceChildren();endRef();drawInputs();drawUse();drawCase();go("demo");say(left?"Samples restored here, but some saved demo changes could not be cleared.":"Demo reset to the original samples",left)})}
function drawDemo(){const list=allDemos(),d=list[Math.min(S.demo,list.length-1)],t=h("textarea",{id:"demotext",style:"min-height:200px",value:d.text});
 $("demo").replaceChildren(h("div",{class:"demo"},h("nav",{"aria-label":"Examples"},list.map((k,i)=>h("button",{"aria-pressed":String(i===list.indexOf(d)),onclick:()=>{S.demo=i;drawDemo()}},h("b",{},k.title),h("div",{class:"mut"},k.kind)))),h("div",{},h("h2",{},d.title),h("p",{},d.what),
  d.needsLink?h("p",{class:"mut"},"Uses the sample connection built into Demo Mode. To test a real connection, return to Live Mode and open Connected Artifacts."):"",
  h("label",{for:"demotext"},"Input. Change anything before you run it."),t,h("div",{class:"row",style:"margin:12px 0 6px"},h("button",{class:"go",onclick:()=>{endRef();S.inputs=[];drawInputs();$("free").value=t.value;$("priv").checked=!!d.confidential;go("new");scrollTo(0,0);prepare()}},"Run this demo live"),d.finished&&h("button",{onclick:async()=>{await openCase(d.finished.id);scrollTo(0,0);$("case").scrollIntoView({block:"start"})}},"Open the finished example")),
  d.finished?"":h("p",{class:"mut"},"There is no finished example here, because the right result depends on the live search."),d.change?h("div",{},h("h3",{},"Then change one thing"),h("p",{},d.change.say),h("button",{onclick:e=>{t.value=d.change.find&&t.value.includes(d.change.find)?t.value.replace(d.change.find,d.change.put):t.value.trimEnd()+"\n"+d.change.put;e.currentTarget.textContent="Changed. Now run it"}},"Make this change")):"",
  h("h3",{},"Check the result"),h("ul",{class:"chk"},d.expect.map((k,i)=>h("li",{},h("label",{},h("input",{type:"checkbox",id:"x"+i}),h("span",{},k)))))))) }
