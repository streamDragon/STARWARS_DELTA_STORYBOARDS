#!/usr/bin/env node
// Transform existing native Unity QA/Level Builder receipts; no editor control, asset edits or network writes.
'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const M=require('../assets/my2d-catalog-model.js');
const prefix='Assets/_Game/MY_2D/';
const fail=m=>{throw Error(m)};
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
function readJson(file){return JSON.parse(fs.readFileSync(file,'utf8').replace(/^\uFEFF/,''));}
function index(rows,key,label){if(!Array.isArray(rows)||!rows.length)fail('Missing '+label);const out=new Map();for(const r of rows){const k=r?.[key];if(typeof k!=='string'||!k||out.has(k))fail('Invalid or duplicate '+label+' identity');out.set(k,r);}return out;}
function validAsset(s,root='Assets/'){return typeof s==='string'&&s.startsWith(root)&&s.endsWith('.prefab')&&!/[\r\n\\:]/.test(s)&&s.split('/').every(p=>p&&p!=='.'&&p!=='..');}
function inside(project,relative){if(!validAsset(relative))fail('Invalid prefab path: '+relative);const base=fs.realpathSync(project),file=fs.realpathSync(path.join(base,relative));if(!file.startsWith(base+path.sep)||!fs.statSync(file).isFile())fail('Prefab outside project: '+relative);return file;}
function inventory(project){const base=path.join(project,prefix),out=[];function walk(dir){for(const ent of fs.readdirSync(dir,{withFileTypes:true})){const p=path.join(dir,ent.name);if(ent.isSymbolicLink())fail('Symlink in MY_2D library');if(ent.isDirectory())walk(p);else if(ent.isFile()&&ent.name.endsWith('.prefab'))out.push(path.relative(project,p).split(path.sep).join('/'));}}walk(base);return out.sort();}
function equal(a,b){return JSON.stringify([...a].sort())===JSON.stringify([...b].sort());}
function exactRevision(raw,projection){if(typeof projection.catalogRevision==='string'&&/^-?\d+$/.test(projection.catalogRevision))return projection.catalogRevision;
 // Native JsonUtility writes a 64-bit integer. Never round it through JS Number.
 const beforeAssets=raw.slice(0,raw.indexOf('"assets"'));
 const matches=[...beforeAssets.matchAll(/"catalogRevision"\s*:\s*(-?\d+)\s*[,}]/g)];
 if(matches.length!==1||!Number.isFinite(projection.catalogRevision))fail('Missing exact native catalogRevision');
 return matches[0][1];}
function buildCatalog({project,qa,build,projection,changeset}){
 project=path.resolve(project);
 if(!Number.isSafeInteger(changeset)||changeset<1)fail('A verified Plastic changeset is required');
 const qb=fs.readFileSync(qa),qt=fs.statSync(qa).mtimeMs,qaRows=JSON.parse(qb.toString('utf8').replace(/^\uFEFF/,'')),q=index(qaRows,'dst','QA'),b=index(readJson(build),'dst','build');
 const pr=fs.readFileSync(projection,'utf8').replace(/^\uFEFF/,''),native=JSON.parse(pr);
 if(!Number.isFinite(Date.parse(native.producedUtc))||!Array.isArray(native.assets))fail('Invalid native projection');
 const p=index(native.assets.filter(x=>typeof x.path==='string'&&x.path.startsWith(prefix)),'path','native MY_2D projection');
 if(!equal(q.keys(),b.keys())||!equal(q.keys(),inventory(project)))fail('Library inventory differs from the native receipts; rerun native QA');
 if(fs.statSync(build).mtimeMs>qt)fail('Build receipt is newer than QA; rerun QA');
 const rows=[];
 for(const [dst,r] of q){
  const c=b.get(dst);
  if(!validAsset(dst,prefix)||r.kind!==c.kind||!['ok','linked','physics','visualOnly','effectSafe','roleOk','ambientOk'].every(k=>r[k]===true)||c.ok!==true||c.linked!==true||typeof r.projected!=='boolean'||!Number.isSafeInteger(c.particles)||c.particles<0||typeof c.loop!=='boolean')fail('Native QA incomplete: '+dst);
  const file=inside(project,dst),src=inside(project,c.src);
  if(fs.statSync(file).mtimeMs>qt||fs.statSync(src).mtimeMs>qt)fail('Prefab or linked source changed after QA: '+dst);
  const meta=fs.readFileSync(file+'.meta','utf8'),guid=meta.match(/^guid:\s*([0-9a-f]{32})\s*$/m)?.[1];
  if(!guid||guid!==c.guid)fail('Prefab GUID mismatch: '+dst);
  const restricted=r.kind==='Attachment'||r.kind==='GameplayShield';
  const roles=Array.isArray(r.roles)?r.roles:[];
  if(r.projected===restricted||p.has(dst)!==r.projected||(!restricted&&r.catalogued!==true))fail('Projection eligibility changed: '+dst);
  const row={path:dst,kind:r.kind,placement:r.projected,roles,particles:c.particles,loop:c.loop};
  if(r.projected){
   const n=p.get(dst);
   if(!Array.isArray(n.roles)||!equal(roles,n.roles)||typeof n.assetId!=='string'||!n.assetId.startsWith(guid+':')||typeof n.prefabOwned!=='boolean'||typeof n.supportsAmbientEmitter!=='boolean'||n.particleSystemCount!==c.particles)fail('Native placement facts differ: '+dst);
   Object.assign(row,{assetId:n.assetId,supportsAmbientEmitter:n.supportsAmbientEmitter,prefabOwned:n.prefabOwned});
  }
  rows.push(row);
 }
 const result={schema:'my2d-native-qa-v2',domain:'LevelBuilder',source:'MY2D_CATALOG_QA.json',qaUtc:new Date(qt).toISOString(),qaSha256:sha(qb),workspaceCheck:'Verified inventory, prefab and linked source timestamps, GUIDs, QA flags, native placement identities and roles; transitive dependencies and rendering not re-tested.',sourceWorkspaceChangeset:changeset,count:rows.length,placeableCount:rows.filter(x=>x.placement).length,assets:rows,projectionUtc:native.producedUtc,catalogRevision:exactRevision(pr,native),projectionSource:'LevelBuilderEligibleAssets.json; native saved projection matched QA paths, roles and GUIDs'};
 return M.validate(result);
}
function main(args){const allowed=new Set(['project','qa','build','projection','changeset','output']),opts={};
 for(let i=0;i<args.length;i+=2){const key=args[i]?.replace(/^--/,'');if(!args[i]?.startsWith('--')||!allowed.has(key)||Object.hasOwn(opts,key)||!args[i+1]||args[i+1].startsWith('--'))fail('Invalid arguments');opts[key]=args[i+1];}
 for(const k of allowed)if(!opts[k])fail('Required --'+k);
 const doc=buildCatalog({...opts,changeset:Number(opts.changeset)}),out=path.resolve(opts.output);
 const assetsRoot=path.join(path.resolve(opts.project),'Assets')+path.sep;
 if(out.toLowerCase().startsWith(assetsRoot.toLowerCase())||path.extname(out)!=='.json')fail('Output must be a JSON file outside Unity Assets');
 if([opts.qa,opts.build,opts.projection].some(p=>path.resolve(p).toLowerCase()===out.toLowerCase()))fail('Output must not replace native source receipts');
 fs.writeFileSync(out,JSON.stringify(doc)+'\n',{flag:'wx'});
 console.log(JSON.stringify({status:'PASS',count:doc.count,placeable:doc.placeableCount,reference:doc.count-doc.placeableCount,catalogRevision:doc.catalogRevision,sha256:sha(fs.readFileSync(out))}));
}
module.exports={buildCatalog};
if(require.main===module){try{main(process.argv.slice(2))}catch(e){console.error(e.message);process.exitCode=1;}}
