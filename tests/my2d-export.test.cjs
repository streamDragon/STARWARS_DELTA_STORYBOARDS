'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {buildCatalog}=require('../tools/export-my2d-catalog.cjs');
function fixture(t){
 const project=fs.mkdtempSync(path.join(os.tmpdir(),'my2d-export-'));
 t.after(()=>fs.rmSync(project,{recursive:true,force:true}));
 const paths=['Assets/_Game/MY_2D/Fx.prefab','Assets/_Game/MY_2D/Shield.prefab'];
 const src=['Assets/Vendor/Fx.prefab','Assets/Vendor/Shield.prefab'];
 const guids=['0123456789abcdef0123456789abcdef','abcdef0123456789abcdef0123456789'];
 const at=Date.now()-60000;
 for(const [i,p] of [...paths,...src].entries()){const f=path.join(project,p);fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,'native fixture');fs.writeFileSync(f+'.meta','guid: '+guids[i%2]+'\n');fs.utimesSync(f,at/1000,at/1000);}
 const flags={ok:true,linked:true,physics:true,visualOnly:true,effectSafe:true,roleOk:true,ambientOk:true};
 const qr=paths.map((dst,i)=>({...flags,dst,kind:i?'GameplayShield':'Visual',projected:!i,catalogued:!i,roles:i?null:['Decoration','Foreground']}));
 const br=paths.map((dst,i)=>({dst,src:src[i],kind:qr[i].kind,guid:guids[i],ok:true,linked:true,particles:2,loop:true}));
 const native={projectionVersion:5,catalogRevision:'7637421184354077741',producedUtc:new Date().toISOString(),assets:[{path:paths[0],assetId:guids[0]+':1245437917675589679',roles:qr[0].roles,prefabOwned:false,supportsAmbientEmitter:true,particleSystemCount:2}]};
 const write=(file,v,time)=>{fs.writeFileSync(file,JSON.stringify(v));if(time)fs.utimesSync(file,time/1000,time/1000);};
 const opts={project,qa:path.join(project,'qa.json'),build:path.join(project,'build.json'),projection:path.join(project,'projection.json'),changeset:10493};
 write(opts.build,br,at+1000);write(opts.qa,qr,at+2000);
 const saveNative=()=>{fs.writeFileSync(opts.projection,JSON.stringify(native).replace('"7637421184354077741"','7637421184354077741'));};saveNative();
 return {opts,paths,src,qr,br,native,write,saveNative};
}
test('reproducible export retains exact Int64 revision and native IDs, excludes restricted authority',t=>{const f=fixture(t),a=buildCatalog(f.opts);assert.equal(a.catalogRevision,'7637421184354077741');assert.equal(a.placeableCount,1);assert.equal(a.assets[0].assetId,f.native.assets[0].assetId);assert.equal(a.assets[1].assetId,undefined);assert.deepEqual(buildCatalog(f.opts),a);});
test('rejects changed library and changed linked source',t=>{const f=fixture(t);const extra=path.join(f.opts.project,'Assets/_Game/MY_2D/New.prefab');fs.writeFileSync(extra,'new');assert.throws(()=>buildCatalog(f.opts),/inventory/);fs.unlinkSync(extra);fs.utimesSync(path.join(f.opts.project,f.src[0]),new Date(),new Date());assert.throws(()=>buildCatalog(f.opts),/changed after QA/);});
test('rejects unsafe roles, GUID changes and restricted placement authority',t=>{const f=fixture(t);f.native.assets[0].roles=['Hazard'];f.saveNative();assert.throws(()=>buildCatalog(f.opts),/facts differ/);f.native.assets[0].roles=f.qr[0].roles;f.native.assets.push({...f.native.assets[0],path:f.paths[1]});f.saveNative();assert.throws(()=>buildCatalog(f.opts),/eligibility/);f.native.assets.pop();f.saveNative();fs.writeFileSync(path.join(f.opts.project,f.paths[0])+'.meta','guid: 11111111111111111111111111111111\n');assert.throws(()=>buildCatalog(f.opts),/GUID mismatch/);});
