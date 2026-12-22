(()=>{'use strict';
const $=id=>document.getElementById(id),M=DeltaCurrentModel;
const configPath='designer-ai/v2/AI_START.json';
// Only a level the user picked is kept in the address, so a plain visit always opens the newest.
let chosen=false,levels=[],buttons=new Map(),selected=null,bundle=null,rows=[],seq=0,capture='',checking=null;
const node=(tag,text,cls)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;};
const state=(text,kind='pending')=>{$('status').textContent=text;$('status').dataset.state=kind;};
const badge=(l,text,kind)=>{const b=buttons.get(l.id)?.badge;if(b){b.textContent=text;b.dataset.state=kind;}};
const when=v=>{const d=new Date(v);return Number.isFinite(d.getTime())?'עודכן '+new Intl.DateTimeFormat('he-IL',{dateStyle:'short',timeStyle:'short',timeZone:'Asia/Jerusalem'}).format(d):'Manifest נמצא';};
function href(path){return new URL(path,document.baseURI).href;}
function reset(){bundle=null;rows=[];capture='';$('mapBox').replaceChildren(node('p','המפה תופיע לאחר אימות החבילה.','muted'));$('metrics').replaceChildren();$('sources').replaceChildren();$('stages').replaceChildren();$('stageDetails').hidden=true;$('checks').replaceChildren();$('groups').replaceChildren();$('mapToggles').hidden=true;$('wavesPanel').hidden=true;$('waveRows').replaceChildren();$('copyAi').disabled=true;$('manualCopy').hidden=true;$('captureTime').textContent='';}
async function json(path){const r=await fetch(path,{cache:'no-store'});if(!r.ok)throw Error(path+' HTTP '+r.status);return r.json();}
function metric(label,value){const d=node('div',undefined,'metric');d.append(node('b',String(value)),node('span',label));$('metrics').append(d);}
function link(label,path){const a=node('a',label);a.href=href(path);a.target='_blank';a.rel='noopener';return a;}
async function copy(text,message){try{await navigator.clipboard.writeText(text);if(message)message.textContent='הועתק';}catch{if(message)message.textContent='העתקה אוטומטית אינה זמינה. העתיקו מהתיבה.';$('manualCopy').value=text;$('manualCopy').hidden=false;$('manualCopy').focus();$('manualCopy').select();}}
// The real picture with this capture's spawn points on it. It scrolls along the whole level.
function artMap(l,b,frame,fallback,waves=[]){
 const W=frame.maxX-frame.minX,H=frame.maxY-frame.minY,NS='http://www.w3.org/2000/svg';
 const el=(tag,attrs,text)=>{const e=document.createElementNS(NS,tag);for(const k in attrs)e.setAttribute(k,attrs[k]);if(text!==undefined)e.textContent=text;return e;};
 const X=x=>(x-frame.minX).toFixed(2),Y=y=>(frame.maxY-y).toFixed(2),pts=a=>a.map(p=>X(p.x)+','+Y(p.y)).join(' ');
 const wrap=node('div',undefined,'art-map'),scroll=node('div',undefined,'art-scroll'),info=node('p','גללו לצדדים לכל אורך הרמה. לחיצה על נקודה מציגה את הפרטים שלה. אדום = מוצק, תכלת = רובוטים, כתום = אנושות.','small');
 const svg=el('svg',{viewBox:'0 0 '+W+' '+H,role:'img','aria-label':l.title+' — תמונת הרמה עם נקודות Spawn'});svg.style.aspectRatio=W+'/'+H;
 const art=el('image',{href:href(b.sources.artView),width:W,height:H,preserveAspectRatio:'none'});art.addEventListener('error',()=>$('mapBox').replaceChildren(fallback));svg.append(art);
 const o=M.artOverlay(b.snapshot,frame);
 for(const c of o.solids)svg.append(el('polygon',{points:pts(c.points),class:'solid'}));
 for(const r of o.roads){svg.append(el('polyline',{points:pts(r.points),class:'road '+r.kind}));const m=r.points[Math.floor(r.points.length/2)];svg.append(el('text',{x:X(m.x),y:(frame.maxY-m.y-1).toFixed(2),class:'road-name '+r.kind},r.kind==='humanity'?'כביש אנושות':r.kind==='robot'?'מסלול רובוטים':r.name));}
 for(const s of o.spawns){const p=s.worldPosition,g=el('g',{class:'spawn'});g.append(el('circle',{cx:X(p.x),cy:Y(p.y),r:2.4,class:'hit'}),el('circle',{cx:X(p.x),cy:Y(p.y),r:.42,class:'dot'}),el('text',{x:X(p.x),y:(frame.maxY-p.y-.8).toFixed(2)},s.visualId));
  g.addEventListener('click',()=>{svg.querySelector('.spawn.on')?.classList.remove('on');g.classList.add('on');info.textContent=s.visualId+' · X '+p.x.toFixed(1)+' · Y '+p.y.toFixed(1)+' · '+M.leaf(s.hierarchyPath);});svg.append(g);}
 // Waves that start at the same point share one marker, so their numbers never cover each other.
 const starts=new Map();for(const w of waves)if(w.x!==null&&w.y!==null&&w.x>=frame.minX&&w.x<=frame.maxX&&w.y>=frame.minY&&w.y<=frame.maxY){const k=w.x+','+w.y;starts.set(k,[...(starts.get(k)||[]),w]);}
 for(const list of starts.values()){const p=list[0],g=el('g',{class:'wave-start'+(list.some(w=>w.boss)?' boss':'')});g.append(el('circle',{cx:X(p.x),cy:Y(p.y),r:1.3}),el('text',{x:X(p.x),y:(frame.maxY-p.y+.45).toFixed(2)},list.length>2?list[0].number+'+'+(list.length-1):list.map(w=>w.number).join(',')));g.addEventListener('click',()=>{info.textContent=list.map(w=>'גל '+w.number+' · '+w.enemy+' × '+w.count).join(' | ');});svg.append(g);}
 scroll.append(svg);wrap.append(scroll,info);return wrap;
}
const toggles=[...document.querySelectorAll('#mapToggles input')];
function applyToggles(){for(const t of toggles)$('mapBox').classList.toggle('hide-'+t.dataset.hide,!t.checked);}
toggles.forEach(t=>t.onchange=applyToggles);
// What the level still needs before waves can be planned, in one glance.
function renderChecks(b){
 const s=b.snapshot,stages=(s.stageLines||[]).length,roads=(s.roads||[]).length,solids=(s.colliders||[]).filter(c=>c&&c.effectiveAtCapture===true&&!c.isTrigger).length;
 const add=(state,text)=>{const li=node('li',text);li.dataset.state=state;$('checks').append(li);};
 add(stages?'ok':'missing',stages?stages+' Stages עם End Line':'חסר Stage עם End Line');
 add(solids?'ok':'missing',solids?solids+' קוליידרים מוצקים':'אין קוליידרים מוצקים');
 add(roads?'ok':'note',roads?roads+' מסלולי SpriteShape':'אין מסלולי SpriteShape לרובוטים ולאוטובוסים');
 add(s.waveCount?'ok':'note',s.waveCount?s.waveCount+' גלים':'עוד אין גלים');
}
const motion={Spline:'מסלול קבוע',NavMesh:'רודף אחרי השחקן',Chase:'רודף אחרי השחקן',BossAnchor:'נקודת עיגון',Bouncy:'קופץ',PositionSpriteShapeTrack:'מסילה'};
const seconds=n=>Number(n.toFixed(1)).toString();
// The waves in play order. A detail that this capture does not hold is shown as missing, never guessed.
function renderWaves(waves){
 $('wavesPanel').hidden=!waves.length;if(!waves.length)return;
 let stage=null;
 for(const w of waves){
  if(w.stage!==stage){stage=w.stage;const tr=node('tr',undefined,'stage-row'),td=node('td',stage);td.colSpan=7;tr.append(td);$('waveRows').append(tr);}
  const tr=node('tr',undefined,w.boss?'boss':''),enemy=node('td',(w.enemy||'—').replace(/_/g,' '));enemy.dir='ltr';
  if(w.boss)enemy.append(node('span','בוס','badge'));
  for(const x of w.launches)enemy.append(node('span','משגר: '+x,'small muted launch'));
  const last=w.start!==null&&w.count>1&&w.interval!==null?' עד '+seconds(w.start+(w.count-1)*w.interval):'';
  tr.append(node('td',String(w.number)),node('td',w.start===null?'—':seconds(w.start)+last),enemy,node('td',w.count===null?'—':String(w.count)),node('td',w.speed===null?'—':String(w.speed)),node('td',(motion[w.type]||w.type||'—')+(w.route?' · '+w.route:'')),node('td',w.x===null?'—':'X '+w.x+' · Y '+w.y));
  $('waveRows').append(tr);
 }
 $('wavesCount').textContent=waves.length+' גלים';
 // A column with nothing in it for this capture is hidden instead of showing a row of dashes.
 $('wavesPanel').classList.toggle('no-speed',waves.every(w=>w.speed===null));$('wavesPanel').classList.toggle('no-entry',waves.every(w=>w.x===null));
 const partial=waves.some(w=>w.speed===null);
 $('wavesNote').textContent='ההתחלה היא הערכת ק״מ של Unity. נקודת יציאה אינה מיוצאת.'+(partial?' מהירות, מסלול ונקודת כניסה יופיעו אחרי הפרסום הבא מ־Unity.':'');
}
// One short, readable line per asset. Full technical details stay in the search view.
function groupDetail(x){
 if(x.kind==='humanity')return x.detail.includes('SpriteShapeTrack')?'נוסע על מסלול SpriteShape':x.detail.includes('Spline')?'נוסע על Spline':'';
 if(x.kind==='enemy')return x.detail.split(' · ')[0];
 return '';
}
// Closed groups with a count; the rows are created only when a group is opened.
function renderGroups(){
 for(const kind of ['enemy','humanity','powerup','spline','nav','road','effect','sprite']){
  const items=rows.filter(x=>x.kind===kind);if(!items.length)continue;
  const box=node('details',undefined,'fold'),head=node('summary',M.categories[kind]);head.append(node('span',String(items.length),'count'));box.append(head);
  box.addEventListener('toggle',()=>{if(!box.open||box.dataset.filled)return;box.dataset.filled='1';const list=node('ul',undefined,'asset-list');
   for(const x of items){const li=node('li');li.append(node('strong',x.label));const text=groupDetail(x);if(text)li.append(node('span',text,'small muted'));list.append(li);}
   box.append(list);});
  $('groups').append(box);
 }
}
function readyUI(l,b){
 bundle=b;capture=b.manifest.captureId;rows=M.catalog(b);const waves=M.parseWavePlan(b.context);const s=b.snapshot,c=M.parseWaveCatalog(b.context);
 const d=new Date(b.manifest.createdUtc);$('captureTime').textContent=Number.isFinite(d.getTime())?new Intl.DateTimeFormat('he-IL',{dateStyle:'short',timeStyle:'short',timeZone:'Asia/Jerusalem'}).format(d)+' · ישראל':'';
 const img=node('img');img.alt=l.title+' — מפת Unity מאומתת';img.src=href(b.sources.map);img.decoding='async';$('mapBox').replaceChildren(img);
 const frame=b.sources.artView?M.artFrame(b.context):null;
 if(frame){$('mapBox').replaceChildren(artMap(l,b,frame,img,waves));$('mapToggles').hidden=false;applyToggles();}
 renderChecks(b);renderWaves(waves);renderGroups();
 img.onerror=()=>{$('mapBox').replaceChildren(node('p','תצוגת המפה לא נטענה. פתחו את קישור המפה המקורית.','muted'));};
 metric('גלים',s.waveCount);metric('Spawn פעיל',M.activeSpawns(s).length);metric('Stages',(s.stageLines||[]).length);metric('Splines',(b.splines.items||[]).length);metric('אויבים / בוסים',c.enemies.length);metric('Humanity',c.humanity.length);metric('PowerUps',c.pickups.length);metric('מסילות',(s.roads||[]).length);metric('אפקטים פעילים',M.activeEffects(s).length);
 for(const [k,label] of [['artView','תמונת הרמה'],['map','מפת משחק'],['cleanMap','מפה נקייה'],['spawnGrid','Spawn Grid'],['splinePreview','אטלס Splines'],['splines','אינדקס Splines'],['nav','אינדקס NAV'],['snapshot','Snapshot JSON'],['context','COPY AI TXT'],['manifest','Manifest']])if(b.sources[k])$('sources').append(link(label,b.sources[k]));
 const worldLines=M.stageWorldLines(s);for(const st of s.stageLines||[]){if(st){const line=worldLines?.find(x=>x.stageId===st.stageId);$('stages').append(node('li',(st.name||st.stageId||'Stage')+' · Local X='+st.endLocalX+(line?' · World X='+line.worldX.toFixed(2):' · ללא מיפוי World מאומת')+' · '+st.waveCount+' גלים'));}}$('stageDetails').hidden=!(s.stageLines||[]).length;
 $('copyAi').disabled=!b.ready;$('copyAi').hidden=!b.ready;
 $('authoringNote').textContent=b.ready?'אפשר לתכנן ולהעתיק ל־AI. Unity עדיין חייב לאמת את הייבוא.':'החבילה מאומתת לקריאה. צרו Stage End Lines ב־Unity ופרסמו COPY AI מחדש כדי לפתוח תכנון.';
 badge(l,b.ready?'מאומת':'קריאה בלבד',b.ready?'verified':'readonly');state((b.ready?'חבילה מאומתת · ':'חבילה מאומתת לקריאה בלבד · ')+b.manifest.snapshotId+(b.ready?'':' · '+(s.stageLayoutError||'חסרים Stage End Lines')),b.ready?'verified':'readonly');
}
async function select(l){const n=++seq;selected=l;for(const [id,v] of buttons)v.button.setAttribute('aria-pressed',String(id===l.id));const strip=$('levels'),card=buttons.get(l.id)?.button;if(card)strip.scrollLeft+=card.getBoundingClientRect().right-strip.getBoundingClientRect().right;reset();$('sceneTitle').textContent=l.title;state('מאמת Snapshot, מפה, אינדקסים והאש של הקבצים…');badge(l,'מאמת','pending');if(chosen){const u=new URL(location.href);u.searchParams.set('level',l.id);u.searchParams.delete('view');history.replaceState(null,'',u);}try{const b=await DeltaWaveCapture.read('',l);if(n!==seq)return;readyUI(l,b);}catch(e){if(n!==seq)return;reset();badge(l,'לא זמין','error');state('אין חבילה עדכנית תקינה: '+e.message,'error');}}
function buildLevel(l){const b=node('button',undefined,'level'),meta=node('span'),title=node('strong',l.title),sub=node('small','בודק Manifest…'),tag=node('span','ממתין','badge');tag.dataset.state='pending';meta.append(title,sub);b.append(meta,tag);b.setAttribute('aria-pressed','false');b.onclick=()=>{chosen=true;select(l);};title.dir='ltr';buttons.set(l.id,{button:b,badge:tag,sub,title});$('levels').append(b);}
async function init(){const n=++seq;selected=null;reset();state('טוען את רשימת הרמות…');$('levels').replaceChildren();buttons.clear();try{levels=M.validateLevels(await json(configPath));if(n!==seq)return;levels.forEach(buildLevel);const hints=await Promise.all(levels.map(async l=>{try{const m=M.manifestInfo(l,await json(l.current.manifest));if(n!==seq)return null;if(m.sceneName){l.title=m.sceneName;buttons.get(l.id).title.textContent=m.sceneName;}badge(l,m.readyHint?'פורסם':'קריאה בלבד','pending');buttons.get(l.id).sub.textContent=Number.isInteger(m.waves)?m.waves+' גלים · '+when(m.date):when(m.date);return m;}catch(e){if(n===seq){badge(l,'לא זמין','error');buttons.get(l.id).sub.textContent='נדרש COPY AI חדש';}return null;}}));if(n!==seq)return;const requested=new URLSearchParams(location.search).get('level');for(const l of M.newestFirst(levels,hints))$('levels').append(buttons.get(l.id).button);const wanted=levels.find(l=>l.id===requested);chosen=!!wanted;const first=wanted||M.newestFirst(levels,hints)[0];await select(first);}catch(e){if(n===seq)state('רשימת רמות לא זמינה: '+e.message,'error');}}
$('copyAi').onclick=()=>{if(bundle?.ready)copy(M.prompt(selected,bundle),$('authoringNote'));};
// Coming back to the page asks only for the small manifest, and reloads the level only when Unity published a new one.
function checkFresh(){
 if(checking||document.hidden||!selected||!capture)return;
 const l=selected,was=capture;
 checking=json(l.current.manifest).then(m=>{if(selected===l&&capture===was&&m.captureId&&m.captureId!==was)return init();}).catch(()=>{}).finally(()=>{checking=null;});
}
document.addEventListener('visibilitychange',checkFresh);window.addEventListener('focus',checkFresh);
init();
})();