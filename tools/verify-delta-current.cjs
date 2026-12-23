#!/usr/bin/env node
// Read-only acceptance check. Uses the same capture verifier as the public portal.
const fs=require('node:fs/promises'),path=require('node:path'),vm=require('node:vm');
const {createHash,webcrypto}=require('node:crypto');
const assert=require('node:assert/strict');
const M=require('../assets/delta-current-model.js');
const root=path.resolve(__dirname,'..');
const repo='streamDragon/STARWARS_DELTA_STORYBOARDS';
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const args=process.argv.slice(2);
let ref=null;
if(args.length){if(args.length!==2||args[0]!=='--ref'||!/^[0-9a-f]{40}$/i.test(args[1]))throw Error('Usage: node tools/verify-delta-current.cjs [--ref immutable-commit-sha]');ref=args[1];}
function safe(p){if(typeof p!=='string'||!p||p.startsWith('/')||p.includes('\\')||p.split('/').some(x=>!x||x==='.'||x==='..'))throw Error('Invalid repository-relative path');return p;}
async function read(p){safe(p);if(!ref)return fs.readFile(path.join(root,p));const response=await fetch('https://raw.githubusercontent.com/'+repo+'/'+ref+'/'+p,{signal:AbortSignal.timeout(30000)});if(!response.ok)throw Error(p+' HTTP '+response.status);return Buffer.from(await response.arrayBuffer());}
async function json(p){return JSON.parse((await read(p)).toString('utf8'));}
async function verify(){
 const config=await json('designer-ai/v2/AI_START.json'),levels=M.validateLevels(config);
 const importContract=await json('designer-ai/v2/IMPORT_CONTRACT.json');
 assert.equal(importContract.version,M.contract,'import contract mismatch');
 const source=(await read('designer-ai/v2/capture-contract.js')).toString('utf8');
 // Avoid re-reading large files already validated in this level.
 const cache=new Map();
 async function cached(p){if(!cache.has(p))cache.set(p,await read(p));return cache.get(p);}
 const sandbox={window:{},crypto:webcrypto,TextDecoder,fetch:async p=>new Response(await cached(p))};
 vm.runInNewContext(source,sandbox);
 const result=[];
 for(const level of levels){
  cache.clear();
  const b=await sandbox.window.DeltaWaveCapture.read('',level),m=b.manifest;
  const current='designer-ai/copy-ai/'+level.id+'/CURRENT/';
  const stack=m.capturePath+'/';
  const manifest='LAYER0_COPY_AI_MANIFEST.json';
  assert.ok((await cached(current+manifest)).equals(await read(stack+manifest)),level.id+': manifest differs between CURRENT and STACK');
  // Compare every declared file, including atlas pages which the browser loads on demand.
  let count=1;
  for(let i=0;i<m.files.length;i+=3){
   await Promise.all(m.files.slice(i,i+3).map(async file=>{
    assert.ok(/^[A-Za-z0-9_.-]+$/.test(file.name)&&file.name!=='.'&&file.name!=='..','Unsafe manifest filename');
    const [a,b]=await Promise.all([read(current+file.name),cached(stack+file.name)]);
    assert.equal(a.length,file.bytes,current+file.name+' byte length');
    assert.equal(sha(a),file.sha256.toLowerCase(),current+file.name+' SHA256');
    assert.ok(a.equals(b),file.name+' differs between CURRENT and STACK');
    cache.delete(stack+file.name);count++;
   }));
  }
  if(!ref){
   const expected=[manifest,...m.files.map(f=>f.name)].sort();
   // COPY AI overwrites CURRENT but does not delete, so numbered pages of a larger earlier capture can
   // remain there. The manifest is the authoritative list: report those pages, fail on anything else.
   const page=/^(?:NAV_ATLAS_N\d+\.svg|SPLINE_ATLAS_\d+\.png|LAYER0_(?:CLEAN|SPATIAL_MAP)_REGION_\d+\.svg)$/;
   const found=(await fs.readdir(path.join(root,current))).sort();
   const leftover=found.filter(f=>!expected.includes(f)&&page.test(f));
   if(leftover.length)console.warn(level.id+': pages from an earlier capture remain in CURRENT: '+leftover.join(', '));
   assert.deepEqual(found.filter(f=>!leftover.includes(f)),expected,current+' contains undeclared or missing files');
   assert.deepEqual((await fs.readdir(path.join(root,stack))).sort(),expected,stack+' contains undeclared or missing files');
  }
  const assets=M.parseWaveCatalog(b.context);
  const entry={level:level.id,snapshot:m.snapshotId,verifiedFiles:count,readyForPlanning:b.ready,waves:b.snapshot.waveCount,stages:b.snapshot.stageLines?.length||0,activeSpawnPoints:M.activeSpawns(b.snapshot).length,enemies:assets.enemies.length,humanity:assets.humanity.length,effects:M.activeEffects(b.snapshot).length};
  result.push(entry);console.log(JSON.stringify(entry));
 }
 const activeKeys=new Set(levels.map(l=>l.id));
 if(!ref){
  const dirs=await fs.readdir(path.join(root,'designer-ai/copy-ai'),{withFileTypes:true});
  const currentLevels=[];
  for(const d of dirs.filter(d=>d.isDirectory())){
   try{if((await fs.stat(path.join(root,'designer-ai/copy-ai',d.name,'CURRENT'))).isDirectory())currentLevels.push(d.name);}catch(e){if(e.code!=='ENOENT')throw e;}
  }
  assert.deepEqual(currentLevels.sort(),[...activeKeys].sort(),'Unregistered CURRENT level or missing active level');
 }
 console.log(JSON.stringify({status:'PASS',levels:result.length,verifiedFiles:result.reduce((n,x)=>n+x.verifiedFiles,0),ready:result.filter(x=>x.readyForPlanning).length,nativeAcceptance:'not tested by this check'}));
}
verify().catch(e=>{console.error(e.stack||e);process.exitCode=1});
