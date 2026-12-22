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
let player=null;
function reset(){player?.stop();player=null;$('player').hidden=true;$('playNote').hidden=true;bundle=null;rows=[];capture='';$('mapBox').replaceChildren(node('p','המפה תופיע לאחר אימות החבילה.','muted'));$('metrics').replaceChildren();$('sources').replaceChildren();$('stages').replaceChildren();$('stageDetails').hidden=true;$('checks').replaceChildren();$('groups').replaceChildren();$('mapToggles').hidden=true;$('wavesPanel').hidden=true;$('waveRows').replaceChildren();$('copyAi').disabled=true;$('manualCopy').hidden=true;$('captureTime').textContent='';}
async function json(path){const r=await fetch(path,{cache:'no-store'});if(!r.ok)throw Error(path+' HTTP '+r.status);return r.json();}
function metric(label,value){const d=node('div',undefined,'metric');d.append(node('b',String(value)),node('span',label));$('metrics').append(d);}
function link(label,path){const a=node('a',label);a.href=href(path);a.target='_blank';a.rel='noopener';return a;}
async function copy(text,message){try{await navigator.clipboard.writeText(text);if(message)message.textContent='הועתק';}catch{if(message)message.textContent='העתקה אוטומטית אינה זמינה. העתיקו מהתיבה.';$('manualCopy').value=text;$('manualCopy').hidden=false;$('manualCopy').focus();$('manualCopy').select();}}
// The real picture with this capture's spawn points on it. It scrolls along the whole level.
function artMap(l,b,frame,fallback,waves=[],play=null){
 // The level can continue past the picture, up to its last End Line.
 const right=Math.max(frame.maxX,...(play?.stages||[]).map(s=>s.x+3)),W=right-frame.minX,H=frame.maxY-frame.minY,NS='http://www.w3.org/2000/svg';
 const el=(tag,attrs,text)=>{const e=document.createElementNS(NS,tag);for(const k in attrs)e.setAttribute(k,attrs[k]);if(text!==undefined)e.textContent=text;return e;};
 const X=x=>(x-frame.minX).toFixed(2),Y=y=>(frame.maxY-y).toFixed(2),pts=a=>a.map(p=>X(p.x)+','+Y(p.y)).join(' ');
 const wrap=node('div',undefined,'art-map'),scroll=node('div',undefined,'art-scroll'),info=node('p','גללו לצדדים לכל אורך הרמה. לחיצה על נקודה מציגה את הפרטים שלה. אדום = מוצק, תכלת = רובוטים, כתום = אנושות.','small');
 const svg=el('svg',{viewBox:'0 0 '+W+' '+H,role:'img','aria-label':l.title+' — תמונת הרמה עם נקודות Spawn'});svg.style.aspectRatio=W+'/'+H;
 const art=el('image',{href:href(b.sources.artView),width:frame.maxX-frame.minX,height:H,preserveAspectRatio:'none'});art.addEventListener('error',()=>$('mapBox').replaceChildren(fallback));svg.append(art);
 const o=M.artOverlay(b.snapshot,frame);
 for(const c of o.solids)svg.append(el('polygon',{points:pts(c.points),class:'solid'}));
 for(const r of o.roads){svg.append(el('polyline',{points:pts(r.points),class:'road '+r.kind}));const m=r.points[Math.floor(r.points.length/2)];svg.append(el('text',{x:X(m.x),y:(frame.maxY-m.y-1).toFixed(2),class:'road-name '+r.kind},r.kind==='humanity'?'כביש אנושות':r.kind==='robot'?'מסלול רובוטים':r.name));}
 for(const s of o.spawns){const p=s.worldPosition,g=el('g',{class:'spawn'});g.append(el('circle',{cx:X(p.x),cy:Y(p.y),r:2.4,class:'hit'}),el('circle',{cx:X(p.x),cy:Y(p.y),r:.42,class:'dot'}),el('text',{x:X(p.x),y:(frame.maxY-p.y-.8).toFixed(2)},s.visualId));
  g.addEventListener('click',()=>{svg.querySelector('.spawn.on')?.classList.remove('on');g.classList.add('on');info.textContent=s.visualId+' · X '+p.x.toFixed(1)+' · Y '+p.y.toFixed(1)+' · '+M.leaf(s.hierarchyPath);});svg.append(g);}
 // Waves that start at the same point share one marker, so their numbers never cover each other.
 const starts=new Map();for(const w of waves)if(w.x!==null&&w.y!==null&&w.x>=frame.minX&&w.x<=frame.maxX&&w.y>=frame.minY&&w.y<=frame.maxY){const k=w.x+','+w.y;starts.set(k,[...(starts.get(k)||[]),w]);}
 for(const list of starts.values()){const p=list[0],g=el('g',{class:'wave-start'+(list.some(w=>w.boss)?' boss':'')});g.append(el('circle',{cx:X(p.x),cy:Y(p.y),r:1.3}),el('text',{x:X(p.x),y:(frame.maxY-p.y+.45).toFixed(2)},list.length>2?list[0].number+'+'+(list.length-1):list.map(w=>w.number).join(',')));g.addEventListener('click',()=>{info.textContent=list.map(w=>'גל '+w.number+' · '+w.enemy+' × '+w.count).join(' | ');});svg.append(g);}
 scroll.append(svg);wrap.append(scroll,info);if(play)player=mountPlayer(play,{svg,scroll,el,X,Y,pts,info,W,H,frame});return wrap;
}
const clock=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
// Ship pictures rendered from the Unity prefabs. An enemy without one keeps the round marker.
const shipArt=new Set('Muhic_enemy,FIRE_BIRD_enemy,EVAC_RESCUE_BOAT_V2,NAV_4_AmberInterceptor,EVAC_RESCUE_FERRY_V3,EVAC_CITY_BUS_V2,atomBIG_enemy,Cube_Enemy,atom_enemy,My_Big_Boss,MY_Robot_Heavy,CARRIER_SHIP,My_Slicer_enemy,gunner_enemy,Gradius_enemy,My_BLADE_Boss,MY_Pinch_Enemy,MY_BOMBER_enemy,MY_Robot_Walker,Red_Enemy,Cone_homing_Enemy,StarKnife_Enemy,EVAC_CITY_BUS_2_V2,myTank_A,MY_Mini_Boss,MY_VORAK_COMMAND_DREADNOUGHT'.split(','));
const color=n=>'hsl('+(n*137.5%360).toFixed(0)+' 90% 66%)';
// Playback on the level picture itself: the yellow gameplay rectangle travels along the level and the waves follow the same clock.
function mountPlayer(play,{svg,scroll,el,X,Y,pts,info,W,H,frame}){
 const B=play.bounds,range=$('playTime'),button=$('playButton'),rate=$('playRate'),bw=B.maxX-B.minX,bh=B.maxY-B.minY;
 let t=0,playing=false,last=0,raf=0;
 for(const s of play.stages)svg.append(el('line',{x1:X(s.x),x2:X(s.x),y1:0,y2:H,class:'stage-line'}),el('text',{x:X(s.x-.8),y:2.6,class:'stage-name'},'סוף '+s.name));
 const traces=new Map();
 for(const i of play.items)if(i.trace){const p=el('polyline',{points:pts(i.trace),class:'trace',stroke:color(i.wave.number)});traces.set(i,p);svg.append(p);}
 const rect=el('g',{class:'play-rect'}),grip=el('rect',{x:0,y:0,width:bw,height:bh,class:'grip'}),tab=el('g',{class:'grip-tab'});
 tab.append(el('rect',{x:bw/2-7,y:-1.6,width:14,height:3.2,rx:1.6}),el('text',{x:bw/2,y:.55},'◀ גרירה ▶'));
 rect.append(el('rect',{x:0,y:0,width:bw,height:bh,class:'edge'}),grip,tab);
 const ships=el('g',{class:'ships'});svg.append(ships,rect);
 const rowOf=n=>$('waveRows').querySelector('tr[data-wave="'+n+'"]');
 // Isolated, so an English wave name never reorders the Hebrew sentence around it.
 const label=w=>'\u2068'+(w.title||w.enemy||'').replace(/_/g,' ')+'\u2069';
 const how={spline:'נע על Spline',road:'נוסע על מסלול',boss:'בוס: מוצג בנקודת הכניסה עד סוף השלב, התנועה והקרב נקבעים במשחק',unknown:'מוצג בנקודת הכניסה בלבד, התנועה נקבעת במשחק'};
 const pool=[];
 // One reusable marker per ship on screen, so playing does not rebuild the picture every frame.
 function marker(k){
  if(!pool[k]){const g=el('g',{class:'ship'}),ring=el('circle',{r:3.6,class:'mother'}),dot=el('circle',{r:1.7}),art=el('image',{x:-3.5,y:-3.5,width:7,height:7}),text=el('text',{y:.5});g.append(ring,dot,art,text);art.addEventListener('error',()=>{g.classList.remove('has-art');dot.setAttribute('r',1.7);text.setAttribute('x',0);text.setAttribute('y',.5);});g.addEventListener('click',()=>{const i=pool[k].item,w=i.wave;info.textContent='גל '+w.number+' · '+label(w)+' · '+(w.enemy||'').replace(/_/g,' ')+' × '+w.count+' · מהירות '+w.speed+' · '+how[i.motion]+(w.launches.length?' · משגר '+w.launches.join(', '):'');});ships.append(g);pool[k]={g,ring,dot,art,text};}
  return pool[k];
 }
 function follow(){const k=scroll.scrollWidth/W;scroll.scrollLeft=(B.minX+play.speed*t+bw/2-frame.minX)*k-scroll.clientWidth/2;}
 function draw(){
  const shift=play.speed*t;let n=0,inside=0;const live=[];
  rect.setAttribute('transform','translate('+(B.minX+shift-frame.minX).toFixed(3)+' '+(frame.maxY-B.maxY).toFixed(3)+')');
  for(const i of play.items){
   const list=M.shipsAt(play,i,t,LevelTimeline),w=i.wave,on=list.length>0||(t>=i.at&&t<i.at+Math.max(1,i.count)*i.interval);
   traces.get(i)?.classList.toggle('on',on);rowOf(w.number)?.classList.toggle('live',on);if(list.some(s=>s.inside))live.push(w);
   for(const s of list){const m=marker(n++);m.item=i;m.g.style.display='';m.g.setAttribute('transform','translate('+X(s.x)+' '+Y(s.y)+')'+(w.boss?' scale(2)':''));m.g.classList.toggle('out',!s.inside);m.g.classList.toggle('still',i.motion==='boss'||i.motion==='unknown');const key=String(w.enemy||'').replace(/ /g,'_'),pic=shipArt.has(key);if(m.key!==key){m.key=key;m.g.classList.toggle('has-art',pic);m.art.style.display=pic?'':'none';if(pic)m.art.setAttribute('href',href('assets/ships/'+key+'.png'));m.dot.setAttribute('r',pic?.9:1.7);m.dot.setAttribute('cx',pic?2.8:0);m.dot.setAttribute('cy',pic?2.5:0);m.text.setAttribute('x',pic?2.8:0);m.text.setAttribute('y',pic?2.95:.5);}m.dot.setAttribute('fill',color(w.number));m.ring.style.display=w.launches.length?'':'none';m.text.textContent=w.number;if(s.inside)inside++;}
  }
  for(let k=n;k<pool.length;k++)pool[k].g.style.display='none';
  range.value=t;button.textContent=playing?'⏸ השהיה':'▶ נגן';
  const stage=play.stages.find(s=>t<s.at)||play.stages.at(-1),next=play.items.filter(i=>i.at>t).sort((a,b)=>a.at-b.at)[0];
  $('playClock').textContent=clock(t)+' / '+clock(play.end);
  $('playNow').textContent=(stage?stage.name+' · ':'')+'ק״מ '+t.toFixed(1)+' · '+inside+' אויבים ורכבים במלבן'+(live.length?' · עכשיו: '+live.map(w=>w.number+' '+label(w)).join(', '):'')+(next?' · הבא: '+next.wave.number+' '+label(next.wave)+' בעוד '+Math.ceil(next.at-t)+' שנ׳':' · אין גלים נוספים');
 }
 function go(v,move=true){t=Math.max(0,Math.min(play.end,v));draw();if(move)follow();}
 function stop(){playing=false;cancelAnimationFrame(raf);}
 function tick(now){if(!playing)return;const step=last?Math.min(.25,(now-last)/1000)*Number(rate.value):0;last=now;if(t+step>=play.end)stop();go(t+step);if(playing)raf=requestAnimationFrame(tick);}
 button.onclick=()=>{if(playing){stop();draw();return;}if(t>=play.end)t=0;playing=true;last=0;raf=requestAnimationFrame(tick);draw();};
 $('playRestart').onclick=()=>{stop();go(0);};
 $('playBack').onclick=()=>{stop();go(t-5);};$('playForward').onclick=()=>{stop();go(t+5);};
 range.max=play.end;range.oninput=()=>{stop();go(Number(range.value));};
 let grab=null;
 for(const handle of [grip,tab]){
  handle.addEventListener('pointerdown',e=>{stop();grab=e.clientX;handle.setPointerCapture(e.pointerId);e.preventDefault();});
  handle.addEventListener('pointermove',e=>{if(grab===null)return;const units=(e.clientX-grab)/(scroll.scrollWidth/W);grab=e.clientX;go(t+units/play.speed);});
  for(const end of ['pointerup','pointercancel'])handle.addEventListener(end,()=>{grab=null;draw();});
 }
 $('player').hidden=false;
 // Shown once the rows and the picture are in the page: the whole rectangle fits the visible width.
 function fit(){const full=$('mapPanel').classList.contains('full'),room=full?innerHeight-(scroll.getBoundingClientRect().top+$('mapPanel').scrollTop)-8:Math.max(430,innerHeight*.56);svg.style.height=Math.max(full?180:220,Math.min(room,scroll.clientWidth/(bw+4)*H))+'px';follow();}
 return {stop,go,fit,items:play.items};
}
addEventListener('resize',()=>player?.fit());
const toggles=[...document.querySelectorAll('#mapToggles input')],spawnToggle=document.querySelector('#mapToggles [data-hide="spawn"]');
function applyToggles(){for(const t of toggles)$('mapBox').classList.toggle('hide-'+t.dataset.hide,!t.checked);$('spawnButton').textContent=spawnToggle.checked?'הסתר Spawn':'הצג Spawn';$('spawnButton').setAttribute('aria-pressed',String(spawnToggle.checked));}
$('spawnButton').onclick=()=>{spawnToggle.checked=!spawnToggle.checked;applyToggles();};
// Full view: the map panel covers the screen. Where the browser allows it, the phone also turns sideways.
function setFull(on){
 const panel=$('mapPanel');if(panel.classList.contains('full')===on)return;
 panel.classList.toggle('full',on);document.body.classList.toggle('no-scroll',on);$('fullButton').textContent=on?'✕ סגור':'⛶ מסך מלא';
 if(on)panel.requestFullscreen?.().then(()=>screen.orientation?.lock?.('landscape')).catch(()=>{});
 else if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});
 requestAnimationFrame(()=>player?.fit());
}
$('fullButton').onclick=()=>setFull(!$('mapPanel').classList.contains('full'));
document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement)setFull(false);else requestAnimationFrame(()=>player?.fit());});
document.addEventListener('keydown',e=>{if(e.key==='Escape')setFull(false);});
applyToggles();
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
const motion={Spline:'מסלול קבוע',NavMesh:'רודף אחרי השחקן',Chase:'רודף אחרי השחקן',BossAnchor:'נקודת עיגון',Bouncy:'קופץ',PositionSpriteShapeTrack:'מסלול SpriteShape',Unsupported:'לא נתמך: Unity לא ייצור אותו'};
const seconds=n=>Number(n.toFixed(1)).toString();
// The waves in play order. A detail that this capture does not hold is shown as missing, never guessed.
function renderWaves(waves){
 $('wavesPanel').hidden=!waves.length;if(!waves.length)return;
 let stage=null;
 for(const w of waves){
  if(w.stage!==stage){stage=w.stage;const tr=node('tr',undefined,'stage-row'),td=node('td',stage);td.colSpan=7;tr.append(td);$('waveRows').append(tr);}
  const tr=node('tr',undefined,w.boss?'boss':'');tr.dataset.wave=w.number;const item=player?.items.find(i=>i.wave===w);if(item){tr.classList.add('jump');tr.title='מעבר לגל הזה במפה';tr.onclick=()=>{player.stop();player.go(item.at+item.teleportDelay+1);$('mapBox').scrollIntoView({block:'nearest'});};}
  const enemy=node('td',(w.enemy||'—').replace(/_/g,' '));enemy.dir='ltr';
  if(w.title&&w.title!==w.enemy)enemy.prepend(node('strong',w.title,'wave-title'));
  if(w.boss)enemy.append(node('span','בוס','badge'));
  for(const x of w.launches)enemy.append(node('span','משגר: '+x,'small muted launch'));
  const last=w.start!==null&&w.count>1&&w.interval!==null?' עד '+seconds(w.start+(w.count-1)*(w.interval+(w.teleport||0))):'';
  tr.append(node('td',String(w.number)),node('td',w.start===null?'—':seconds(w.start)+last),enemy,node('td',w.count===null?'—':String(w.count)),node('td',w.speed===null?'—':String(w.speed)),node('td',(motion[w.movesAs||w.type]||w.movesAs||w.type||'—')+(w.route?' · '+w.route:'')),node('td',w.x===null?'—':'X '+w.x+' · Y '+w.y));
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
 const frame=b.sources.artView?M.artFrame(b.context):null,play=frame?M.playback(b,waves):null;
 if(frame){$('mapBox').replaceChildren(artMap(l,b,frame,img,waves,play));$('mapToggles').hidden=false;applyToggles();}
 renderChecks(b);renderWaves(waves);renderGroups();
 const missing=waves.length-(play?.items.length||0);
 if(player){player.fit();player.go(0);}
 $('playNote').hidden=!!player&&!missing;$('playNote').textContent=player?missing+' גלים לא מוצגים בניגון: חסרים להם נתוני כניסה או מהירות בפרסום הזה.':'הניגון יופיע אחרי COPY AI חדש מ־Unity: בפרסום הזה חסרים מהירות הגלילה, נקודות הכניסה או תמונת הרמה.';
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
async function init(){const n=++seq;selected=null;reset();state('טוען את רשימת הרמות…');$('levels').replaceChildren();buttons.clear();try{levels=M.validateLevels(await json(configPath));if(n!==seq)return;levels.forEach(buildLevel);const hints=await Promise.all(levels.map(async l=>{try{const m=M.manifestInfo(l,await json(l.current.manifest));if(n!==seq)return null;if(m.sceneName){l.title=m.sceneName;buttons.get(l.id).title.textContent=m.sceneName;}badge(l,m.readyHint?'פורסם':'קריאה בלבד','pending');buttons.get(l.id).sub.textContent=Number.isInteger(m.waves)?m.waves+' גלים · '+when(m.date):when(m.date);return m;}catch(e){if(n===seq){badge(l,'לא זמין','error');buttons.get(l.id).sub.textContent='נדרש COPY AI חדש';}return null;}}));if(n!==seq)return;const requested=new URLSearchParams(location.search).get('level');const shown=M.currentLevels(levels,hints);$('levels').replaceChildren(...shown.map(l=>buttons.get(l.id).button));const wanted=shown.find(l=>M.levelKey(l.id)===M.levelKey(requested));chosen=!!wanted;const first=wanted||shown[0];await select(first);}catch(e){if(n===seq)state('רשימת רמות לא זמינה: '+e.message,'error');}}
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