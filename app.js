const DB_NAME="legacy27-db", DB_VERSION=1;
let db, activeSessionId=null, selectedType="Leg-break", selectedResult="Dot", selectedTags=new Set();
let practiceContext="Solo target", mapMode="target", intendedTarget=null, actualPitch=null;
let currentFielders=[], selectedFielderId=null, groundMode="field", shotEndpoint=null, batterHand="Right-handed";
const $=id=>document.getElementById(id);
const now=()=>new Date().toISOString();
function openDB(){return new Promise((resolve,reject)=>{const req=indexedDB.open(DB_NAME,DB_VERSION);req.onupgradeneeded=()=>{const d=req.result;if(!d.objectStoreNames.contains("sessions")){const s=d.createObjectStore("sessions",{keyPath:"id"});s.createIndex("date","date");}if(!d.objectStoreNames.contains("deliveries")){const b=d.createObjectStore("deliveries",{keyPath:"id"});b.createIndex("sessionId","sessionId");}};req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);});}
function store(name,mode="readonly"){return db.transaction(name,mode).objectStore(name)}
function all(name){return new Promise((res,rej)=>{const r=store(name).getAll();r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)})}
function put(name,value){return new Promise((res,rej)=>{const r=store(name,"readwrite").put(value);r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)})}
function del(name,id){return new Promise((res,rej)=>{const r=store(name,"readwrite").delete(id);r.onsuccess=()=>res();r.onerror=()=>rej(r.error)})}
function uid(){return crypto.randomUUID?crypto.randomUUID():`${Date.now()}-${Math.random().toString(16).slice(2)}`}
function toast(message){const t=$("toast");t.textContent=message;t.classList.add("show");setTimeout(()=>t.classList.remove("show"),1800)}
function showScreen(name){document.querySelectorAll(".screen").forEach(s=>s.classList.toggle("active",s.id===name));document.querySelectorAll("[data-screen].nav-item").forEach(b=>b.classList.toggle("active",b.dataset.screen===name));if(name==="tracker")refreshTracker();if(name==="pitchlab"){loadPitchSettings();loadFieldSettings();$("pitchSessionLabel").textContent=$("activeSessionName").textContent;renderPitchPoints();renderPitchAnalytics()}if(name==="history")renderHistory();if(name==="fieldlab")renderFieldStudio();if(name==="analytics")renderAnalytics();if(name==="dashboard")refreshDashboard();window.scrollTo(0,0)}
document.querySelectorAll("[data-screen]").forEach(b=>b.addEventListener("click",()=>showScreen(b.dataset.screen)));
const MODE_KEY="legacy27-workspace-mode";
let workspaceMode=localStorage.getItem(MODE_KEY)==="analysis"?"analysis":"ground";
function applyWorkspaceMode(mode,announce=true){
  workspaceMode=mode==="analysis"?"analysis":"ground";
  localStorage.setItem(MODE_KEY,workspaceMode);
  document.body.classList.toggle("ground-mode",workspaceMode==="ground");
  document.body.classList.toggle("analysis-mode",workspaceMode==="analysis");
  const ground=workspaceMode==="ground";
  $("modeToggle").textContent=ground?"SWITCH TO ANALYSIS":"SWITCH TO GROUND";
  $("modeToggle").setAttribute("aria-pressed",String(!ground));
  $("modeToggle").setAttribute("aria-label",ground?"Switch to Analysis Mode":"Switch to Ground Mode");
  $("modeSummaryTitle").textContent=ground?"Ground Mode":"Analysis Mode";
  $("modeSummaryText").textContent=ground
    ?"Fast recording for live practice. Detailed analysis stays available when you switch modes."
    :"Review mode for detailed records, Pitch Intelligence and session analysis.";
  $("modeSummaryMark").textContent=ground?"● LIVE":"◉ REVIEW";
  $("trackerModeEyebrow").textContent=ground?"GROUND MODE · QUICK ENTRY":"ANALYSIS MODE · DETAILED REVIEW";
  if(announce)toast(ground?"Ground Mode enabled":"Analysis Mode enabled");
}
$("modeToggle").addEventListener("click",()=>applyWorkspaceMode(workspaceMode==="ground"?"analysis":"ground"));
applyWorkspaceMode(workspaceMode,false);
$("sessionForm").addEventListener("submit",async e=>{e.preventDefault();const session={id:uid(),name:$("sessionName").value.trim(),practiceType:$("practiceType").value,surface:$("surface").value,focus:$("sessionFocus").value.trim(),readiness:$("readiness").value,notes:$("sessionNotes").value.trim(),date:now(),status:"active",schemaVersion:1};await put("sessions",session);activeSessionId=session.id;$("sessionForm").reset();await refreshTracker();showScreen("tracker");toast("Session created and saved offline")});
$("deliveryTypes").addEventListener("click",e=>{const b=e.target.closest("[data-type]");if(!b)return;selectedType=b.dataset.type;document.querySelectorAll("#deliveryTypes .choice").forEach(x=>x.classList.toggle("selected",x===b))});
$("results").addEventListener("click",e=>{const b=e.target.closest("[data-result]");if(!b)return;selectedResult=b.dataset.result;document.querySelectorAll("#results .choice").forEach(x=>x.classList.toggle("selected",x===b))});
$("tags").addEventListener("click",e=>{const b=e.target.closest("[data-tag]");if(!b)return;const tag=b.dataset.tag;selectedTags.has(tag)?selectedTags.delete(tag):selectedTags.add(tag);b.classList.toggle("selected",selectedTags.has(tag))});
$("sessionPicker").addEventListener("change",e=>{activeSessionId=e.target.value||null;refreshTracker()});
$("saveDelivery").addEventListener("click",async()=>{if(!activeSessionId){$("saveFeedback").textContent="Choose or create a session first.";return}const sessions=await all("sessions");const session=sessions.find(s=>s.id===activeSessionId);if(!session){$("saveFeedback").textContent="Session not found. Select it again.";return}
 const existing=(await all("deliveries")).filter(d=>d.sessionId===activeSessionId);const validBall=existing.length+1;
 const delivery={id:uid(),schemaVersion:1,sessionId:activeSessionId,sequence:validBall,overNumber:Math.floor((validBall-1)/6)+1,ballNumber:((validBall-1)%6)+1,type:selectedType,result:selectedResult,runs:["1","2","3","4","6"].includes(selectedResult)?Number(selectedResult):0,wicket:selectedResult==="Wicket",tags:[...selectedTags],intendedLine:$("intendedLine").value||null,lengthZone:$("lengthZone").value||null,turnDirection:$("turnDirection").value||null,flight:$("flight").value||null,notes:$("deliveryNotes").value.trim(),actualPitch:actualPitch?{...actualPitch}:null,intendedTarget:intendedTarget?{...intendedTarget}:null,practiceContext,landingError:(actualPitch&&intendedTarget)?Math.hypot(actualPitch.x-intendedTarget.x,actualPitch.y-intendedTarget.y):null,fieldSnapshot:currentFielders.map(f=>({...f})),fieldSnapshotSource:"manual-user-placement",batterHand,shot:{type:$("shotType")?.value||"",direction:$("shotDirection")?.value||"",endpoint:shotEndpoint?{...shotEndpoint}:null,fielderInvolved:$("shotFielder")?.value||"",outcome:selectedResult},recordSource:"manual-tap",timestamp:now(),dataStatus:"user-entered"};
 await put("deliveries",delivery);actualPitch=null;shotEndpoint=null;savePitchSettings();saveFieldSettings();renderPitchPoints();renderPitchAnalytics();$("deliveryNotes").value="";if($("shotType"))$("shotType").value="";if($("shotDirection"))$("shotDirection").value="";if($("shotFielder"))$("shotFielder").value="";selectedTags.clear();document.querySelectorAll("#tags .tag").forEach(x=>x.classList.remove("selected"));$("saveFeedback").textContent=`Saved ball ${validBall}.`;await refreshTracker();toast("Delivery saved offline")});
$("undoDelivery").addEventListener("click",async()=>{if(!activeSessionId)return;const list=(await all("deliveries")).filter(d=>d.sessionId===activeSessionId).sort((a,b)=>b.sequence-a.sequence);if(!list.length){toast("Nothing to undo");return}await del("deliveries",list[0].id);await refreshTracker();toast("Last delivery removed")});

// Version 2 Pitch Intelligence: manual normalized coordinates on the pitch map.
function pitchPoint(evt){const r=$("pitchSvg").getBoundingClientRect();return{x:+Math.max(0,Math.min(1,(evt.clientX-r.left)/r.width)).toFixed(4),y:+Math.max(0,Math.min(1,(evt.clientY-r.top)/r.height)).toFixed(4),source:"manual-tap",recordedAt:now()}}
function setPitchMarker(id,p){const el=$(id);if(!p){el.setAttribute("visibility","hidden");return}el.setAttribute("transform",`translate(${8+p.x*284} ${8+p.y*484})`);el.setAttribute("visibility","visible")}
function renderPitchPoints(){setPitchMarker("targetMarker",intendedTarget);setPitchMarker("actualMarker",actualPitch);$("targetReadout").textContent=intendedTarget?`${(intendedTarget.x*100).toFixed(0)}% across · ${(intendedTarget.y*100).toFixed(0)}% length`:"Not set";$("actualReadout").textContent=actualPitch?`${(actualPitch.x*100).toFixed(0)}% across · ${(actualPitch.y*100).toFixed(0)}% length`:"Not set";$("mapInstruction").textContent=mapMode==="target"?"Tap the pitch to set your intended landing point.":"Tap the pitch to record the actual bounce point."}
function loadPitchSettings(){if(!activeSessionId){intendedTarget=null;actualPitch=null;return}try{const v=JSON.parse(localStorage.getItem("legacy27-pitch-"+activeSessionId)||"{}");intendedTarget=v.intendedTarget||null;actualPitch=v.pendingActualPitch||null;practiceContext=v.practiceContext||"Solo target"}catch{intendedTarget=null;actualPitch=null}}
function savePitchSettings(){if(activeSessionId)localStorage.setItem("legacy27-pitch-"+activeSessionId,JSON.stringify({intendedTarget,pendingActualPitch:actualPitch,practiceContext}))}
$("pitchSvg").addEventListener("click",evt=>{if(!activeSessionId){toast("Create or select a session first");return}if(mapMode==="target"){intendedTarget=pitchPoint(evt);savePitchSettings();toast("Intended target set")}else{actualPitch=pitchPoint(evt);savePitchSettings();toast("Actual bounce point set")}renderPitchPoints()});
$("mapModes").addEventListener("click",evt=>{const b=evt.target.closest("[data-mapmode]");if(!b)return;mapMode=b.dataset.mapmode;document.querySelectorAll(".map-mode-button").forEach(x=>x.classList.toggle("active",x===b));renderPitchPoints()});
$("practiceContexts").addEventListener("click",evt=>{const b=evt.target.closest("[data-context]");if(!b)return;practiceContext=b.dataset.context;document.querySelectorAll("#practiceContexts .choice").forEach(x=>x.classList.toggle("selected",x===b));savePitchSettings()});
$("clearMapPoints").addEventListener("click",()=>{intendedTarget=null;actualPitch=null;savePitchSettings();renderPitchPoints();toast("Pitch points cleared")});
async function renderPitchAnalytics(){const records=(await all("deliveries")).filter(d=>d.sessionId===activeSessionId&&d.intendedTarget&&d.actualPitch);const errors=records.map(d=>Math.hypot(d.actualPitch.x-d.intendedTarget.x,d.actualPitch.y-d.intendedTarget.y));const hits=errors.filter(e=>e<=.08).length;$("pairedCount").textContent=records.length;$("hitRate").textContent=records.length?`${Math.round(hits/records.length*100)}%`:"—";$("avgError").textContent=records.length?`${(errors.reduce((a,b)=>a+b,0)/records.length*100).toFixed(1)}%`:"—";const mapped=(await all("deliveries")).filter(d=>d.sessionId===activeSessionId&&(d.intendedTarget||d.actualPitch)).sort((a,b)=>b.sequence-a.sequence).slice(0,8);$("mappedDeliveries").innerHTML=mapped.length?mapped.map(d=>{const e=d.intendedTarget&&d.actualPitch?Math.hypot(d.actualPitch.x-d.intendedTarget.x,d.actualPitch.y-d.intendedTarget.y):null;return `<div class="delivery-item"><div><b>${escapeHTML(d.type)} · ${escapeHTML(String(d.result))}</b><small>Ball ${d.sequence} · ${escapeHTML(d.practiceContext||"Context not recorded")} · ${e===null?"Incomplete map":`Landing error ${(e*100).toFixed(1)}%`}</small></div><span class="pill">${e===null?"PARTIAL":e<=.08?"ON TARGET":"OFF TARGET"}</span></div>`}).join(""):'<div class="empty-state">No mapped deliveries in this session yet.</div>'}


// Version 4 Session Intelligence. All calculations are derived from saved user entries.
let analyticsSessionId = null;
let analyticsContext = "All";
let analyticsReportText = "";

function isExtraDelivery(d){
  const result=String(d.result||"").toLowerCase();
  return result==="wide" || result==="no-ball";
}
function deliveryRuns(d){
  const n=Number(d.runs);
  return Number.isFinite(n)?n:0;
}
function groupCounts(records,key){
  const counts={};
  records.forEach(d=>{
    const value=d[key];
    if(value!==null && value!==undefined && String(value).trim()!==""){
      const label=String(value);
      counts[label]=(counts[label]||0)+1;
    }
  });
  return counts;
}
function renderBars(targetId,counts){
  const target=$(targetId);
  const entries=Object.entries(counts).sort((a,b)=>b[1]-a[1]);
  if(!entries.length){target.innerHTML='<div class="empty-state">No values recorded.</div>';return}
  const max=Math.max(...entries.map(x=>x[1]),1);
  target.innerHTML=entries.map(([label,count])=>`<div class="bar-row"><div class="bar-label"><span>${escapeHTML(label)}</span><b>${count}</b></div><div class="bar-track"><i style="width:${Math.max(4,count/max*100)}%"></i></div></div>`).join("");
}
function makeLegalOverGroups(records){
  const sorted=[...records].sort((a,b)=>(Number(a.sequence)||0)-(Number(b.sequence)||0));
  const groups=[];
  let legalBalls=0;
  sorted.forEach(d=>{
    const overIndex=Math.floor(legalBalls/6)+1;
    if(!groups[overIndex-1])groups[overIndex-1]={number:overIndex,deliveries:[]};
    groups[overIndex-1].deliveries.push(d);
    if(!isExtraDelivery(d))legalBalls++;
  });
  return groups;
}
function variationSummary(records){
  const groups={};
  records.forEach(d=>{
    const key=d.type||"Unspecified";
    if(!groups[key])groups[key]={count:0,runs:0,wickets:0,dots:0,boundaries:0,paired:0,hits:0};
    const g=groups[key];g.count++;g.runs+=deliveryRuns(d);
    if(d.wicket||String(d.result).toLowerCase()==="wicket")g.wickets++;
    if(String(d.result).toLowerCase()==="dot")g.dots++;
    if(["4","6"].includes(String(d.result)))g.boundaries++;
    if(d.intendedTarget&&d.actualPitch){
      g.paired++;
      const e=Math.hypot(Number(d.actualPitch.x)-Number(d.intendedTarget.x),Number(d.actualPitch.y)-Number(d.intendedTarget.y));
      if(Number.isFinite(e)&&e<=.08)g.hits++;
    }
  });
  return groups;
}
function reportFor(session,records,stats,variationGroups,contextLabel){
  const lines=[
    "LEGACY 27 · SESSION PERFORMANCE REPORT",
    "========================================",
    `Session: ${session?.name||"Unknown session"}`,
    `Date: ${session?.date?new Date(session.date).toLocaleString():"Not recorded"}`,
    `Practice type: ${session?.practiceType||"Not recorded"}`,
    `Surface: ${session?.surface||"Not recorded"}`,
    `Focus: ${session?.focus||"Not recorded"}`,
    `Readiness: ${session?.readiness||"Not recorded"}`,
    `Report filter: ${contextLabel}`,
    "",
    "RECORDED SNAPSHOT",
    `Deliveries entered: ${stats.deliveries}`,
    `Legal balls (wide/no-ball excluded): ${stats.legalBalls}`,
    `Runs recorded: ${stats.runs}`,
    `Wickets recorded: ${stats.wickets}`,
    `Explicit dot outcomes: ${stats.dots}`,
    `Boundaries (4s + 6s): ${stats.boundaries}`,
    `Wides + no-balls: ${stats.extras}`,
    "",
    "VARIATION BREAKDOWN"
  ];
  Object.entries(variationGroups).forEach(([name,g])=>{
    lines.push(`${name}: ${g.count} entries | ${g.runs} runs | ${g.wickets} wickets | ${g.dots} dots | ${g.boundaries} boundaries | ${g.paired?`${Math.round(g.hits/g.paired*100)}% target hits from ${g.paired} paired map records`:"no paired target/bounce records"}`);
  });
  lines.push("","SESSION NOTES",session?.notes||"No session notes recorded.","","DATA QUALITY NOTE","This report summarises manually entered records. It does not measure bowling speed, spin, turn, or physical accuracy automatically. Missing values are not inferred.","");
  return lines.join("\n");
}
async function renderAnalytics(){
  const sessions=(await all("sessions")).sort((a,b)=>b.date.localeCompare(a.date));
  const picker=$("analyticsSessionPicker");
  if(!sessions.length){
    picker.innerHTML='<option value="">No sessions yet</option>';
    ["aDeliveries","aLegalBalls","aRuns","aWickets","aDots","aBoundaries"].forEach(id=>$(id).textContent="0");
    $("analyticsScopeNote").textContent="Create a session and record deliveries to see analysis.";
    $("variationComparison").innerHTML='<div class="empty-state">No delivery records yet.</div>';
    $("lengthDistribution").innerHTML='<div class="empty-state">No data.</div>';
    $("lineDistribution").innerHTML='<div class="empty-state">No data.</div>';
    $("analyticsPitchMap").innerHTML='<span class="empty-state">No manually recorded bounce points.</span>';
    $("analyticsShotMap").innerHTML='<span class="empty-state">No shot endpoints recorded.</span>';
    $("overReplayPicker").innerHTML='<option value="">No overs available</option>';
    $("overReplay").innerHTML='<div class="empty-state">No deliveries yet.</div>';
    $("sessionReportPreview").textContent="No session selected.";
    analyticsReportText="";
    return;
  }
  if(!analyticsSessionId||!sessions.some(s=>s.id===analyticsSessionId))analyticsSessionId=activeSessionId&&sessions.some(s=>s.id===activeSessionId)?activeSessionId:sessions[0].id;
  picker.innerHTML=sessions.map(s=>`<option value="${escapeHTML(s.id)}">${escapeHTML(s.name)} · ${new Date(s.date).toLocaleDateString()}</option>`).join("");
  picker.value=analyticsSessionId;
  const session=sessions.find(s=>s.id===analyticsSessionId);
  const allRecords=(await all("deliveries")).filter(d=>d.sessionId===analyticsSessionId).sort((a,b)=>(Number(a.sequence)||0)-(Number(b.sequence)||0));
  const records=allRecords.filter(d=>analyticsContext==="All"||
    (analyticsContext==="Unspecified"?!d.practiceContext:d.practiceContext===analyticsContext));
  $("analyticsContextPicker").value=analyticsContext;
  $("analyticsScopeNote").textContent=`${session.name} · ${records.length} of ${allRecords.length} saved deliveries in this view.`;
  const stats={
    deliveries:records.length,
    legalBalls:records.filter(d=>!isExtraDelivery(d)).length,
    runs:records.reduce((sum,d)=>sum+deliveryRuns(d),0),
    wickets:records.filter(d=>d.wicket||String(d.result).toLowerCase()==="wicket").length,
    dots:records.filter(d=>String(d.result).toLowerCase()==="dot").length,
    boundaries:records.filter(d=>["4","6"].includes(String(d.result))).length,
    extras:records.filter(isExtraDelivery).length
  };
  $("aDeliveries").textContent=stats.deliveries;
  $("aLegalBalls").textContent=stats.legalBalls;
  $("aRuns").textContent=stats.runs;
  $("aWickets").textContent=stats.wickets;
  $("aDots").textContent=stats.dots;
  $("aBoundaries").textContent=stats.boundaries;

  const variants=variationSummary(records);
  const variantEntries=Object.entries(variants).sort((a,b)=>b[1].count-a[1].count);
  $("variationComparison").innerHTML=variantEntries.length?variantEntries.map(([name,g])=>{
    const hit=g.paired?`${Math.round(g.hits/g.paired*100)}%`:"—";
    return `<div class="comparison-row"><div class="comparison-title"><b>${escapeHTML(name)}</b><span>${g.count} recorded</span></div><div class="comparison-metrics"><span>${g.runs} runs</span><span>${g.wickets} wkts</span><span>${g.dots} dots</span><span>${g.boundaries} boundaries</span><span>${hit} target hits <small>(${g.paired} pairs)</small></span></div></div>`;
  }).join(""):'<div class="empty-state">No variation records in this selection.</div>';

  renderBars("lengthDistribution",groupCounts(records,"lengthZone"));
  renderBars("lineDistribution",groupCounts(records,"intendedLine"));

  const mapped=records.filter(d=>d.actualPitch&&Number.isFinite(Number(d.actualPitch.x))&&Number.isFinite(Number(d.actualPitch.y)));
  $("analyticsPitchMap").innerHTML=mapped.length?
    `<div class="heatmap-surface" role="img" aria-label="${mapped.length} manually recorded bounce points">${mapped.map((d,i)=>`<span class="heat-dot" title="${escapeHTML(d.type||"Delivery")} · ${escapeHTML(String(d.result||""))}" style="left:${Math.max(0,Math.min(100,Number(d.actualPitch.x)*100))}%;top:${Math.max(0,Math.min(100,Number(d.actualPitch.y)*100))}%"></span>`).join("")}</div><div class="heatmap-caption">${mapped.length} manually recorded bounce point${mapped.length===1?"":"s"} · dot labels identify recorded delivery type and result</div>`:
    '<span class="empty-state">No manually recorded bounce points for this selection.</span>';

  const shotRecords=records.filter(d=>d.shot?.endpoint&&Number.isFinite(Number(d.shot.endpoint.x))&&Number.isFinite(Number(d.shot.endpoint.y)));
  $("analyticsShotMap").innerHTML=shotRecords.length?
    `<div class="heatmap-surface shot-heatmap" role="img" aria-label="${shotRecords.length} manually recorded shot endpoints">${shotRecords.map(d=>`<span class="shot-heat-dot" title="${escapeHTML(d.shot.type||"Shot")} · ${escapeHTML(d.shot.direction||"Direction not recorded")}" style="left:${Math.max(0,Math.min(100,Number(d.shot.endpoint.x)*100))}%;top:${Math.max(0,Math.min(100,Number(d.shot.endpoint.y)*100))}%"></span>`).join("")}</div><div class="heatmap-caption">${shotRecords.length} approximate shot endpoint${shotRecords.length===1?"":"s"} · manually placed</div>`:
    '<span class="empty-state">No shot endpoints recorded for this selection.</span>';

  const overs=makeLegalOverGroups(records);
  const overPicker=$("overReplayPicker");
  overPicker.innerHTML=overs.length?overs.map(o=>`<option value="${o.number}">Over ${o.number} · ${o.deliveries.length} entries</option>`).join(""):'<option value="">No overs available</option>';
  if(overs.length){
    if(!overs.some(o=>String(o.number)===overPicker.value))overPicker.value=String(overs[0].number);
    renderSelectedOver(overs,Number(overPicker.value));
  }else $("overReplay").innerHTML='<div class="empty-state">No deliveries recorded for this session/context.</div>';

  analyticsReportText=reportFor(session,records,stats,variants,analyticsContext);
  $("sessionReportPreview").textContent=analyticsReportText;
}
function renderSelectedOver(overs,number){
  const over=overs.find(o=>o.number===number);
  if(!over){$("overReplay").innerHTML='<div class="empty-state">Choose an over to review.</div>';return}
  $("overReplay").innerHTML=over.deliveries.map((d,i)=>{
    const extra=isExtraDelivery(d);
    const result=String(d.result??"Not recorded");
    const badge=extra?result.toUpperCase():`LEGAL ${over.deliveries.slice(0,i+1).filter(x=>!isExtraDelivery(x)).length}`;
    return `<div class="replay-ball"><div class="replay-ball-number">${i+1}</div><div class="replay-ball-main"><b>${escapeHTML(d.type||"Unspecified")} · ${escapeHTML(result)}</b><small>${escapeHTML((d.tags||[]).join(" · ")||d.notes||"No observation saved")}${d.shot?.type?` · Shot: ${escapeHTML(d.shot.type)}`:""}${d.shot?.direction?` · ${escapeHTML(d.shot.direction)}`:""}${Array.isArray(d.fieldSnapshot)?` · ${d.fieldSnapshot.length} fielders snapshot`:""}</small></div><span class="pill ${extra?"extra-pill":""}">${escapeHTML(badge)}</span></div>`;
  }).join("");
}
$("analyticsSessionPicker").addEventListener("change",e=>{analyticsSessionId=e.target.value||null;renderAnalytics()});
$("analyticsContextPicker").addEventListener("change",e=>{analyticsContext=e.target.value||"All";renderAnalytics()});
$("overReplayPicker").addEventListener("change",async()=>{
  const records=(await all("deliveries")).filter(d=>d.sessionId===analyticsSessionId&&
    (analyticsContext==="All"||(analyticsContext==="Unspecified"?!d.practiceContext:d.practiceContext===analyticsContext)));
  renderSelectedOver(makeLegalOverGroups(records),Number($("overReplayPicker").value));
});
$("downloadSessionReport").addEventListener("click",()=>{
  if(!analyticsReportText){toast("Select a session with recorded data first");return}
  download(`legacy27-session-report-${new Date().toISOString().slice(0,10)}.txt`,analyticsReportText,"text/plain;charset=utf-8");
  toast("Session report downloaded");
});


// Version 5: field placement and batter shot capture.
// Field setups are device-local preferences; each delivery stores an immutable inline snapshot.
function fieldSetupKey(){return activeSessionId?`legacy27-field-${activeSessionId}`:""}
function loadFieldSettings(){
  currentFielders=[];selectedFielderId=null;shotEndpoint=null;batterHand="Right-handed";
  if(!activeSessionId)return;
  try{const v=JSON.parse(localStorage.getItem(fieldSetupKey())||"{}");currentFielders=Array.isArray(v.fielders)?v.fielders:[];batterHand=v.batterHand||"Right-handed";shotEndpoint=v.pendingShotEndpoint||null}catch{currentFielders=[]}
  if($("batterHand"))$("batterHand").value=batterHand;
}
function saveFieldSettings(){if(activeSessionId)localStorage.setItem(fieldSetupKey(),JSON.stringify({fielders:currentFielders,batterHand,pendingShotEndpoint:shotEndpoint}))}
function groundPoint(evt){
  const r=$("groundSvg").getBoundingClientRect();
  return {x:+Math.max(.04,Math.min(.96,(evt.clientX-r.left)/r.width)).toFixed(4),y:+Math.max(.04,Math.min(.96,(evt.clientY-r.top)/r.height)).toFixed(4)};
}
function suggestedFielderRole(p){
  const x=p.x,y=p.y;
  if(y<.2)return x<.35?"Third man":x>.65?"Fine leg":"Wicketkeeper";
  if(y<.38)return x<.28?"Point":x<.47?"Cover":x<.68?"Mid-off":"Mid-on";
  if(y<.65)return x<.25?"Deep point":x<.45?"Extra cover":x<.65?"Midwicket":"Square leg";
  return x<.3?"Deep cover":x<.5?"Long-off":x<.72?"Long-on":"Deep square leg";
}
function renderGroundMap(){
  const fg=$("groundFielderMarkers"),sg=$("groundShotMarkers");if(!fg||!sg)return;
  fg.innerHTML=currentFielders.map(f=>`<g class="ground-fielder ${f.id===selectedFielderId?"selected":""}" data-fielder-id="${escapeHTML(f.id)}" transform="translate(${f.x*400} ${f.y*500})" role="button" aria-label="${escapeHTML(f.role)}"><circle r="13"></circle><text y="4">${escapeHTML(f.role.split(" ").map(w=>w[0]).join("").slice(0,3))}</text></g>`).join("");
  sg.innerHTML=shotEndpoint?`<g class="shot-endpoint" transform="translate(${shotEndpoint.x*400} ${shotEndpoint.y*500})"><path d="M0 -10 L10 0 L0 10 L-10 0 Z"></path></g>`:"";
  $("fielderCount").textContent=`${currentFielders.length} fielder${currentFielders.length===1?"":"s"}`;
  $("fielderList").innerHTML=currentFielders.length?currentFielders.map(f=>`<button type="button" class="fielder-row ${f.id===selectedFielderId?"selected":""}" data-select-fielder="${escapeHTML(f.id)}"><span>${escapeHTML(f.role)}</span><small>${Math.round(f.x*100)}%, ${Math.round(f.y*100)}%</small></button>`).join(""):'<div class="empty-state">No fielders placed yet.</div>';
  const role=$("fielderRole");if(role){role.disabled=!selectedFielderId;role.value=currentFielders.find(f=>f.id===selectedFielderId)?.role||""}
  const sf=$("shotFielder");if(sf){const old=sf.value;sf.innerHTML='<option value="">Not recorded</option>'+currentFielders.map(f=>`<option value="${escapeHTML(f.id)}">${escapeHTML(f.role)}</option>`).join("");if(currentFielders.some(f=>f.id===old))sf.value=old}
  $("shotEndpointReadout").textContent=shotEndpoint?`Approximate endpoint: ${Math.round(shotEndpoint.x*100)}% across · ${Math.round(shotEndpoint.y*100)}% down`:"Shot endpoint not set.";
  $("fieldInstruction").textContent=groundMode==="shot"?"Tap the ground to mark the approximate shot endpoint.":"Tap an empty area to add a fielder. Select a marker, then tap elsewhere to move it.";
}
async function renderFieldStudio(){
  if(!activeSessionId){$("savedShotSummary").innerHTML='<div class="empty-state">Choose a session in Delivery Tracker first.</div>';renderGroundMap();return}
  const records=(await all("deliveries")).filter(d=>d.sessionId===activeSessionId&&d.shot?.endpoint);
  $("savedShotSummary").innerHTML=records.length?`<div class="shot-summary-count">${records.length} recorded shot endpoint${records.length===1?"":"s"}</div>`+records.slice(-8).reverse().map(d=>`<div class="delivery-item"><div><b>${escapeHTML(d.shot.type||"Shot not classified")}</b><small>Ball ${d.sequence} · ${escapeHTML(d.shot.direction||"Direction not recorded")} · ${Math.round(d.shot.endpoint.x*100)}%, ${Math.round(d.shot.endpoint.y*100)}%</small></div><span class="pill">${escapeHTML(String(d.result||""))}</span></div>`).join(""):'<div class="empty-state">No shot endpoints recorded in this session yet.</div>';
  renderGroundMap();
}
$("groundSvg").addEventListener("click",evt=>{
  if(!activeSessionId){toast("Choose a session first");return}
  const marker=evt.target.closest("[data-fielder-id]");
  if(groundMode==="shot"){shotEndpoint=groundPoint(evt);saveFieldSettings();renderGroundMap();return}
  if(marker){selectedFielderId=marker.dataset.fielderId;renderGroundMap();return}
  const p=groundPoint(evt);
  if(selectedFielderId){const f=currentFielders.find(x=>x.id===selectedFielderId);if(f){f.x=p.x;f.y=p.y;f.role=suggestedFielderRole(p)}}
  else{const f={id:uid(),x:p.x,y:p.y,role:suggestedFielderRole(p)};currentFielders.push(f);selectedFielderId=f.id}
  saveFieldSettings();renderGroundMap();
});
document.querySelectorAll("[data-groundmode]").forEach(b=>b.addEventListener("click",()=>{groundMode=b.dataset.groundmode;document.querySelectorAll("[data-groundmode]").forEach(x=>x.classList.toggle("active",x===b));renderGroundMap()}));
$("fielderList").addEventListener("click",evt=>{const b=evt.target.closest("[data-select-fielder]");if(!b)return;selectedFielderId=b.dataset.selectFielder;renderGroundMap()});
$("fielderRole").addEventListener("change",e=>{const f=currentFielders.find(x=>x.id===selectedFielderId);if(f&&e.target.value){f.role=e.target.value;saveFieldSettings();renderGroundMap()}});
$("batterHand").addEventListener("change",e=>{batterHand=e.target.value;saveFieldSettings()});
$("removeFielder").addEventListener("click",()=>{if(!selectedFielderId){toast("Select a fielder first");return}currentFielders=currentFielders.filter(f=>f.id!==selectedFielderId);selectedFielderId=null;saveFieldSettings();renderGroundMap()});
$("clearField").addEventListener("click",()=>{currentFielders=[];selectedFielderId=null;saveFieldSettings();renderGroundMap();toast("Current field cleared")});
$("clearShotEndpoint").addEventListener("click",()=>{shotEndpoint=null;saveFieldSettings();renderGroundMap()});

async function refreshTracker(){const sessions=(await all("sessions")).sort((a,b)=>b.date.localeCompare(a.date));const picker=$("sessionPicker");const previous=activeSessionId;picker.innerHTML='<option value="">Select a session</option>'+sessions.map(s=>`<option value="${s.id}">${escapeHTML(s.name)} · ${new Date(s.date).toLocaleDateString()}</option>`).join("");if(previous&&sessions.some(s=>s.id===previous))picker.value=previous;else if(sessions.length){activeSessionId=sessions[0].id;picker.value=activeSessionId}else{activeSessionId=null}
 const session=sessions.find(s=>s.id===activeSessionId);$("activeSessionName").textContent=session?session.name:"No active session";loadPitchSettings();$("pitchSessionLabel").textContent=session?session.name:"No session";const cb=document.querySelector(`#practiceContexts [data-context="${practiceContext}"]`);document.querySelectorAll("#practiceContexts .choice").forEach(x=>x.classList.toggle("selected",x===cb));renderPitchPoints();renderPitchAnalytics();const list=(await all("deliveries")).filter(d=>d.sessionId===activeSessionId).sort((a,b)=>b.sequence-a.sequence);$("ballCounter").textContent=`${list.length} balls`;$("recentDeliveries").innerHTML=list.length?list.slice(0,8).map(d=>`<div class="delivery-item"><div><b>${escapeHTML(d.type)} · ${escapeHTML(String(d.result))}</b><small>Ball ${d.sequence} · ${d.tags.map(escapeHTML).join(" · ")||"No tags"}</small></div><span class="pill">${d.wicket?"WICKET":d.runs?`${d.runs} RUN${d.runs>1?"S":""}`:"DOT"}</span></div>`).join(""):'<div class="empty-state">No deliveries recorded yet.</div>'}
function escapeHTML(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
async function refreshDashboard(){const sessions=await all("sessions"),balls=await all("deliveries");$("statSessions").textContent=sessions.length;$("statBalls").textContent=balls.length;$("statOvers").textContent=`${Math.floor(balls.length/6)}.${balls.length%6}`;const recent=sessions.sort((a,b)=>b.date.localeCompare(a.date)).slice(0,3);$("recentSessions").innerHTML=recent.length?recent.map(s=>`<div class="history-item"><div><b>${escapeHTML(s.name)}</b><small>${new Date(s.date).toLocaleString()} · ${escapeHTML(s.practiceType)}</small></div><span class="pill">${balls.filter(d=>d.sessionId===s.id).length} balls</span></div>`).join(""):'<div class="empty-state">No sessions yet. Start your first training session.</div>'}
async function renderHistory(){const sessions=(await all("sessions")).sort((a,b)=>b.date.localeCompare(a.date));const balls=await all("deliveries");$("allSessions").innerHTML=sessions.length?sessions.map(s=>`<div class="history-item"><div><b>${escapeHTML(s.name)}</b><small>${new Date(s.date).toLocaleString()} · ${escapeHTML(s.practiceType)} · ${escapeHTML(s.surface)}</small><small>${escapeHTML(s.focus||"No focus added")}</small></div><span class="pill">${balls.filter(d=>d.sessionId===s.id).length} balls</span></div>`).join(""):'No saved sessions yet.'}
function download(name,content,type){const blob=new Blob([content],{type}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
$("exportJson").addEventListener("click",async()=>{const fieldSetups={},pitchSettings={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k&&k.startsWith("legacy27-field-"))fieldSetups[k]=localStorage.getItem(k);if(k&&k.startsWith("legacy27-pitch-"))pitchSettings[k]=localStorage.getItem(k)}const data={app:"LEGACY 27",formatVersion:2,exportedAt:now(),sessions:await all("sessions"),deliveries:await all("deliveries"),fieldSetups,pitchSettings};download(`legacy27-backup-${new Date().toISOString().slice(0,10)}.json`,JSON.stringify(data,null,2),"application/json");toast("JSON backup created")});
$("exportCsv").addEventListener("click",async()=>{const rows=await all("deliveries");const cols=["id","sessionId","sequence","overNumber","ballNumber","type","result","runs","wicket","tags","intendedLine","lengthZone","turnDirection","flight","notes","actualPitch","intendedTarget","practiceContext","fieldSnapshot","batterHand","shot","timestamp","recordSource","dataStatus"];const q=v=>`"${String(Array.isArray(v)?v.join("; "):v??"").replace(/"/g,'""')}"`;const csv=[cols.join(","),...rows.map(r=>cols.map(c=>q(r[c])).join(","))].join("\n");download("legacy27-deliveries.csv",csv,"text/csv");toast("CSV exported")});
$("importFile").addEventListener("change",async e=>{const file=e.target.files[0];if(!file)return;try{const data=JSON.parse(await file.text());if(data.app!=="LEGACY 27"||!Array.isArray(data.sessions)||!Array.isArray(data.deliveries))throw new Error("This does not look like a LEGACY 27 backup.");for(const s of data.sessions)await put("sessions",s);for(const d of data.deliveries)await put("deliveries",d);if(data.fieldSetups&&typeof data.fieldSetups==="object")for(const [k,v] of Object.entries(data.fieldSetups))if(k.startsWith("legacy27-field-"))localStorage.setItem(k,String(v));if(data.pitchSettings&&typeof data.pitchSettings==="object")for(const [k,v] of Object.entries(data.pitchSettings))if(k.startsWith("legacy27-pitch-"))localStorage.setItem(k,String(v));$("importFeedback").textContent=`Imported ${data.sessions.length} sessions and ${data.deliveries.length} deliveries.`;await refreshDashboard();toast("Backup imported")}catch(err){$("importFeedback").textContent=err.message||"Could not import this file."}e.target.value=""});
(async()=>{try{db=await openDB();await refreshDashboard();if("serviceWorker"in navigator&&location.protocol!=="file:")navigator.serviceWorker.register("./sw.js").catch(()=>{});}catch(e){alert("Local database could not start. Please open this app in a modern browser with site storage enabled.")}})();
