(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.DeltaCurrentModel=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const contract='spatial-only-20261130';
const categories={enemy:'אויבים / חלליות / בוסים',humanity:'Humanity · רכבי חילוץ',powerup:'PowerUps',spline:'Splines',nav:'NAV / רכיבים',sprite:'אמנות Layer0',effect:'אפקטים פעילים · מופעים ברמה',road:'מסילות',spawn:'נקודות Spawn'};
const leaf=x=>String(x||'').split('/').pop().replace(/\.(prefab|png|asset|jpg)$/i,'');
const asset=p=>typeof p==='string'&&p.startsWith('Assets/')&&!p.includes('..')&&!/[\r\n]/.test(p);
function validateLevels(config){
 if(config?.waveContract!==contract||!Array.isArray(config.levels)||!config.levels.length)throw Error('Invalid current level index');
 const ids=new Set();for(const l of config.levels){
  if(!l||typeof l.id!=='string'||!/^[a-z0-9_]+$/.test(l.id)||ids.has(l.id)||typeof l.title!=='string'||l.current?.manifest!=='designer-ai/copy-ai/'+l.id+'/CURRENT/LAYER0_COPY_AI_MANIFEST.json')throw Error('Invalid current level entry');ids.add(l.id);
 }return config.levels;
}
function manifestInfo(level,m){
 const prefix='designer-ai/copy-ai/'+level.id+'/STACK/';
 if(m?.waveContract!==contract||typeof m.captureId!=='string'||!/^[a-z0-9_-]+$/i.test(m.captureId)||m.capturePath!==prefix+m.captureId.toLowerCase()||!m.snapshotId||!Array.isArray(m.files))throw Error('Invalid current manifest');
 return {readyHint:m.stageLayoutReady===true,date:m.createdUtc,waves:m.waveCount,sceneName:typeof m.sceneName==='string'?m.sceneName.trim():''};
}
// Newest publish first; levels without a readable date keep their order at the end.
function newestFirst(levels,hints){const time=i=>Date.parse(hints[i]?.date)||-Infinity;return levels.map((l,i)=>({l,i})).sort((a,b)=>time(a.i)===time(b.i)?a.i-b.i:time(b.i)-time(a.i)).map(x=>x.l);}
function section(text,heading){const lines=String(text).split(/\r?\n/),i=lines.findIndex(x=>x.startsWith(heading));if(i<0)return [];const out=[];for(let k=i+1;k<lines.length;k++){const l=lines[k].trim();if(!l.startsWith('- '))break;out.push(l);}return out;}
function parseWaveCatalog(text){
 const rows=new Map(),humanity=new Map();for(const line of String(text).split(/\r?\n/)){
  if(!/^- path="/.test(line)||!/\bspawnable=true\b/i.test(line)||/\btemplateOnly=true\b/i.test(line))continue;
  const p=line.match(/^- path="([^"]+\.prefab)"/i)?.[1];if(!asset(p))continue;
  const classification=line.match(/(?:^|;\s*)classification=([^;]+)/)?.[1]?.trim();
  if(classification==='HUMANITY'){
   const mode=line.match(/(?:^|;\s*)movementMode=([^;]*)/)?.[1]?.trim()||'';
   const passengerCount=Number(line.match(/(?:^|;\s*)passengerCount=(\d+)/)?.[1]??0);
   const speed=Number(line.match(/(?:^|;\s*)speed=([0-9.]+)/)?.[1]??0);
   const previous=humanity.get(p);
   if(!previous||mode)humanity.set(p,{path:p,family:'HUMANITY',modes:mode,movementMode:mode,passengerCount,speed});
   rows.delete(p);continue;
  }
  if(humanity.has(p))continue;
  rows.set(p,{path:p,family:classification||line.match(/(?:movementFamily|movementMode)=([^;]+)/)?.[1]||'Prefab',modes:line.match(/supportedSpawnTypes=\[([^\]]*)\]/)?.[1]||''});
 }
 for(const [heading,family] of [['BOSS CATALOG','Boss'],['NAV ENEMY CATALOG','NavMesh']]){
  for(const line of section(text,heading)){
   const p=line.match(/^- "([^"]+\.prefab)"\s*$/i)?.[1];if(!asset(p)||humanity.has(p))continue;
   if(family==='Boss'&&!rows.has(p))rows.set(p,{path:p,family,modes:family});
   if(family==='NavMesh'){const old=rows.get(p);rows.set(p,{path:p,family,modes:old?.modes?.includes('NavMesh')?old.modes:'NavMesh'});}
  }
 }
 const pickups=[...new Set(section(text,'VALID POWER-UP CATALOG').map(l=>l.match(/^- id="[^"]+"; prefab="([^"]+)"/)?.[1]).filter(p=>typeof p==='string'&&p.trim()&&!/[\r\n]/.test(p)))].sort();
 return {enemies:[...rows.values()].sort((a,b)=>leaf(a.path).localeCompare(leaf(b.path))),humanity:[...humanity.values()].sort((a,b)=>leaf(a.path).localeCompare(leaf(b.path))),pickups};
}
function humanityFields(vehicle,{passengerCount,splinePath,roadId,splines=[],roads=[]}={}){
 if(vehicle?.family!=='HUMANITY')throw Error('Not a verified Humanity vehicle');
 if(!Number.isSafeInteger(passengerCount)||passengerCount<1)throw Error('יש להזין מספר נוסעים חיובי');
 if(vehicle.movementMode==='Spline'){
  if(!splinePath||!splines.some(s=>s.path===splinePath))throw Error('לרכב הזה נדרש Spline קיים מהקטלוג');
  return {passengerCount,splineName:splinePath};
 }
 if(vehicle.movementMode==='SpriteShapeTrack'){
  if(!roadId||!roads.some(r=>r.isRobotRoad===true&&r.id===roadId))throw Error('לרכב הזה נדרשת מסילת SpriteShape קיימת; יש לאמת חיבור ונקודת הגעה ב־Unity');
  return {passengerCount,trackRoadId:roadId};
 }
 throw Error('מצב התנועה של רכב החילוץ לא נתמך בייצוא הנוכחי');
}
const pos=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y);
function activeSpawns(s){return (s.spawnPoints||[]).filter(p=>p&&p.activeInHierarchy===true&&!p.groupSelection&&typeof p.hierarchyPath==='string'&&p.hierarchyPath.startsWith(s.layer0Path+'/')&&pos(p.worldPosition));}
// The wave list Unity writes into the same capture's COPY AI text, in play order. Missing fields stay null.
function parseWavePlan(context){
 const lines=String(context||'').split(/\r?\n/),start=lines.findIndex(l=>l.startsWith('CURRENT ACTIVE WAVES MANAGER PLAN'));
 if(start<0)return [];
 const waves=[];let stage='';
 for(let i=start+1;i<lines.length&&lines[i].trim();i++){
  const l=lines[i],st=/^stage\[\d+\] displayName="([^"]*)"/.exec(l);if(st){stage=st[1];continue;}
  if(!/^\s+wave kmStart=/.test(l))continue;
  const text=k=>(new RegExp('(?:^|\\s)'+k+'=(?:"([^"]*)"|(\\S+))').exec(l)||[]).slice(1).find(x=>x!==undefined)??null;
  const num=k=>{const v=text(k),n=Number(v);return v!==null&&Number.isFinite(n)?n:null;};
  const between=(a,b)=>{const m=new RegExp('\\s'+a+'=(.*?)\\s'+b+'=').exec(l);return m?m[1]:null;};
  waves.push({number:waves.length+1,stage,start:num('kmStart'),enemy:between('enemy','(?:weapon|boss)'),count:num('count'),type:text('spawnType'),boss:/\sboss=True\b/.test(l),speed:num('speed'),interval:num('interval'),x:num('spawnX'),y:num('spawnY'),route:text('route'),launches:[...l.matchAll(/ launches="([^"]*)"/g)].map(m=>m[1])});
 }
 return waves;
}
// World rectangle of LAYER0_ART_VIEW.jpg, written by Unity into the same capture's COPY AI text.
function artFrame(context){
 const m=/LAYER0_ART_VIEW\.jpg:[^\n]*?world X (-?[\d.]+)\.\.(-?[\d.]+), Y (-?[\d.]+)\.\.(-?[\d.]+)/.exec(context||'');
 if(!m)return null;
 const [minX,maxX,minY,maxY]=m.slice(1).map(Number);
 return maxX>minX&&maxY>minY?{minX,maxX,minY,maxY}:null;
}
// Everything on the art overlay uses the captured world coordinates; nothing is estimated.
function artOverlay(s,frame){
 const inside=p=>p.x>=frame.minX&&p.x<=frame.maxX&&p.y>=frame.minY&&p.y<=frame.maxY;
 const solids=(s.colliders||[]).filter(c=>c&&c.effectiveAtCapture===true&&!c.isTrigger).flatMap(c=>(c.paths||[]).filter(p=>p.closed&&(p.worldPoints||[]).length>2).map(p=>({name:leaf(c.hierarchyPath),points:p.worldPoints})));
 const roads=(s.roads||[]).map(r=>({points:r.sampledWorldPoints||[],name:leaf(r.hierarchyPath),kind:/human|bus|evac|escape/i.test((r.roadId||'')+' '+leaf(r.hierarchyPath))?'humanity':/robot/i.test((r.roadId||'')+' '+leaf(r.hierarchyPath))?'robot':'other'})).filter(r=>r.points.length>1&&r.points.every(pos));
 return {spawns:activeSpawns(s).filter(p=>inside(p.worldPosition)),solids,roads};
}
// Draw Stage End Lines only where the captured Layer0 basis proves an XY translation.
function stageWorldLines(s){
 const root=(s.hierarchy||[]).find(n=>n.hierarchyPath===s.layer0Path);
 if(!root||!pos(root.worldPosition)||!Number.isFinite(root.worldRotationZ)||Math.abs(root.worldRotationZ%360)>0.001||!pos(root.localScale)||Math.abs(root.localScale.x-1)>0.001||Math.abs(root.localScale.y-1)>0.001)return null;
 const points=activeSpawns(s).filter(p=>p.gameSceneLayerPath===s.layer0Path&&pos(p.localPosition));
 if(points.length<3)return null;
 const o=root.worldPosition,a=points[0].localPosition;
 const b=points.find(p=>Math.hypot(p.localPosition.x-a.x,p.localPosition.y-a.y)>1)?.localPosition;
 if(!b||!points.some(p=>Math.abs((b.x-a.x)*(p.localPosition.y-a.y)-(b.y-a.y)*(p.localPosition.x-a.x))>1))return null;
 if(points.some(p=>Math.abs(p.worldPosition.x-p.localPosition.x-o.x)>0.001||Math.abs(p.worldPosition.y-p.localPosition.y-o.y)>0.001))return null;
 return (s.stageLines||[]).filter(l=>l?.hasEndLine===true&&Number.isFinite(l.endLocalX)).map(l=>({...l,worldX:o.x+l.endLocalX}));
}
// Planning-only nearest distance to the captured polyline; Unity's native route binding is authoritative.
const defaultTrackAttachDistance=12;
function roadDistance(p,road){
 const q=road?.sampledWorldPoints;
 if(!pos(p)||!Array.isArray(q)||q.length<2||q.some(x=>!pos(x)))return null;
 let min=Infinity;
 const count=road.openEnded===false?q.length:q.length-1;
 for(let i=0;i<count;i++){
  const a=q[i],b=q[(i+1)%q.length],dx=b.x-a.x,dy=b.y-a.y,den=dx*dx+dy*dy;
  const t=den?Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/den)):0;
  min=Math.min(min,Math.hypot(p.x-a.x-t*dx,p.y-a.y-t*dy));
 }
 return Number.isFinite(min)?min:null;
}
function trackPreview(spawn,road){
 if(road?.isRobotRoad!==true)return {ok:false,distance:null,limit:defaultTrackAttachDistance};
 const distance=roadDistance(spawn?.worldPosition,road);
 return {ok:distance!==null&&distance<=defaultTrackAttachDistance+1e-6,distance,limit:defaultTrackAttachDistance};
}
function validateTrackPreview(spawn,road){
 const result=trackPreview(spawn,road);
 if(result.distance===null)throw Error('אין מסלול SpriteShape מדוגם ומאומת לנקודה הנבחרת');
 if(!result.ok)throw Error('נקודת Spawn מרוחקת מהמסילה בכ־'+result.distance.toFixed(1)+' יחידות (ברירת המחדל: '+result.limit+'). בחרו נקודה קרובה יותר או הגדירו במפורש ב־Unity.');
 return result;
}
function activeEffects(s){
 return (s.otherRenderers||[]).filter(r=>r?.active===true&&r.enabled===true&&r.rendererType==='ParticleSystemRenderer'&&typeof r.hierarchyPath==='string'&&r.hierarchyPath.startsWith(s.layer0Path+'/'));
}
function filterSpawns(spawns,q,selected){
 const query=String(q||'').trim().toLowerCase();
 return spawns.filter(p=>p===selected||!query||[p.visualId,p.hierarchyPath,p.stableId,p.role].some(x=>String(x||'').toLowerCase().includes(query)));
}
function catalog(bundle){
 const {snapshot:s,splines,nav,context}=bundle,c=parseWaveCatalog(context),rows=[];
 const add=(kind,path,label,detail='',preview='')=>{if(typeof path==='string'&&path.trim())rows.push({kind,path,label:label||leaf(path),detail,preview});};
 c.enemies.forEach(x=>add('enemy',x.path,leaf(x.path),x.family+' · '+x.modes));
 c.humanity.forEach(x=>add('humanity',x.path,leaf(x.path),'Humanity · '+(x.movementMode||'Movement unknown')+' · '+x.passengerCount+' prefab passengers · '+x.speed+' speed'));
 c.pickups.forEach(p=>add('powerup',p,leaf(p)));
 (splines.items||[]).filter(x=>asset(x.path)).forEach(x=>add('spline',x.path,x.displayName||leaf(x.path),[x.id,x.direction].filter(Boolean).join(' · ')));
 (nav.items||[]).filter(x=>asset(x.prefabPath)).forEach(x=>add('nav',x.prefabPath,leaf(x.prefabPath),[x.id,...(Array.isArray(x.components)?x.components:[])].filter(Boolean).join(' · '),typeof x.previewFile==='string'&&/^NAV_ATLAS_N[0-9]+\.svg$/.test(x.previewFile)?x.previewFile:''));
 const sprites=new Map();for(const x of s.sprites||[])if(x?.active===true&&x.enabled===true&&asset(x.spriteAsset)){const old=sprites.get(x.spriteAsset)||{count:0,example:x.hierarchyPath};old.count++;sprites.set(x.spriteAsset,old);}
 for(const [p,x] of sprites)add('sprite',p,leaf(p),x.count+' מופעים פעילים · '+x.example);
 activeEffects(s).forEach(x=>add('effect',x.hierarchyPath,leaf(x.hierarchyPath),'ParticleSystemRenderer · רכיב פעיל ומופעל ב־Snapshot; לא הוכחת פליטה או נתיב Prefab'));

 (s.roads||[]).forEach(x=>add('road',x.id||x.hierarchyPath,x.roadId||leaf(x.hierarchyPath),(x.isRobotRoad?'Robot road · ':'')+(x.hierarchyPath||'')));
 activeSpawns(s).forEach(x=>add('spawn',x.stableId||x.hierarchyPath,x.visualId||leaf(x.hierarchyPath),[x.role,x.hierarchyPath,'('+x.worldPosition.x.toFixed(1)+', '+x.worldPosition.y.toFixed(1)+')'].join(' · ')));
 const seen=new Set();return rows.filter(x=>{const k=x.kind+'\0'+x.path;if(seen.has(k))return false;seen.add(k);return true;});
}
function filtered(rows,kind,q){const tokens=String(q||'').toLowerCase().trim().split(/\s+/).filter(Boolean);return rows.filter(x=>(!kind||kind==='all'||x.kind===kind)&&tokens.every(t=>(x.label+' '+x.path+' '+x.detail).toLowerCase().includes(t)));}
const levelBuilderReference=Object.freeze({"catalogPath":"designer-ai/v2/MY2D_CATALOG.json","domain":"LevelBuilder","scope":"Separate native-QA placement reference; not wave prefab catalog","require":"Use only placement=true with exact assetId and allowed roles, cross-checked against target scene REQUEST.liveLevelBuilderCatalog; do not emit these assets as waves."});
function prompt(level,bundle){if(!bundle?.ready)throw Error('Stage End Lines required');const base='https://raw.githubusercontent.com/streamDragon/STARWARS_DELTA_STORYBOARDS/main/';return ['STARWARS_DELTA — '+level.title,'Verified snapshot: '+bundle.manifest.snapshotId,'Use only the exact immutable STACK capture below. Do not use old catalogs or invent paths.','Read '+base+'designer-ai/v2/IMPORT_CONTRACT.json',...Object.entries(bundle.sources).filter(([k])=>k!=='manifest').map(([k,p])=>k+': '+base+p),'Use SpatialAuto, Auto, exact active Layer0 spawnPoint, prefab-derived movement, real splines and existing Stage End Lines. Omit stageIndex and kmStart; Unity assigns and sorts. Validate in Unity before import.','For Humanity use only the separately identified component-derived catalog; choose the prefab-authored movement route and explicit passengerCount. Do not treat a rescue vehicle as an enemy or claim rescue runtime acceptance.','Optional, separate Level Builder reference for effects and water: '+base+levelBuilderReference.catalogPath,levelBuilderReference.require,'MY_2D is not part of the level snapshot, and must not add fields to Reverse Wave JSON. Read native QA/projection timestamps; validate placements separately in Unity.'].join('\n');}
return {contract,categories,validateLevels,newestFirst,manifestInfo,parseWaveCatalog,humanityFields,activeSpawns,artFrame,artOverlay,stageWorldLines,roadDistance,trackPreview,validateTrackPreview,defaultTrackAttachDistance,activeEffects,filterSpawns,catalog,filtered,prompt,levelBuilderReference,leaf,parseWavePlan};
});