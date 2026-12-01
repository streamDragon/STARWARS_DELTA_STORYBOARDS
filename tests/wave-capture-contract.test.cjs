const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const {createHash,webcrypto}=require('node:crypto');
const source=fs.readFileSync(path.join(__dirname,'../designer-ai/v2/capture-contract.js'),'utf8');
const contract='spatial-only-20261130';
const id='grad_33';
const base='designer-ai/copy-ai/'+id+'/';
const capture=base+'STACK/capture_test';
const current=base+'CURRENT/LAYER0_COPY_AI_MANIFEST.json';
const layer='GameSceneLayers/Layer0/04_WAVE_SPAWN_GRID/';

function fixture(change=()=>{},after=()=>{}) {
  const snapshot={snapshotId:'snap_test',waveContract:contract,sceneName:'GRAD_33',waveCount:0,
    wavePlanHash:'test_hash',stageLayoutReady:true,stageLines:[{hasEndLine:true,endLocalX:100}],
    layer0Path:'GameSceneLayers/Layer0',spawnPoints:[{hierarchyPath:layer+'SPAWN_GRID_EXTENDED/SPAWN_EXT_R01_C001',activeInHierarchy:true,stableId:"marker_1",localPosition:{x:1,y:2},worldPosition:{x:1,y:2}}]};
  const splines={snapshotId:snapshot.snapshotId,waveContract:contract,items:[]};
  const nav={snapshotId:snapshot.snapshotId,waveContract:contract,items:[]};
  change(snapshot,splines,nav);
  const files=new Map(Object.entries({
    'LAYER0_SPATIAL_SNAPSHOT.json':JSON.stringify(snapshot),
    'SPLINE_ATLAS_INDEX.json':JSON.stringify(splines),
    'NAV_ATLAS_INDEX.json':JSON.stringify(nav),
    'COPY_AI_CONTEXT.txt':'Wave contract: '+contract+'\n- snapshotId: '+snapshot.snapshotId,
    'LAYER0_GAMEPLAY_VIEW.svg':'<svg>'+snapshot.snapshotId+'</svg>'
  }).map(([name,body])=>[capture+'/'+name,Buffer.from(body)]));
  const manifest={waveContract:contract,snapshotId:snapshot.snapshotId,captureId:'capture_test',capturePath:capture,
    sceneName:snapshot.sceneName,waveCount:snapshot.waveCount,wavePlanHash:snapshot.wavePlanHash,
    stageLayoutReady:snapshot.stageLayoutReady,files:[...files].map(([p,b])=>({name:p.slice(capture.length+1),bytes:b.length,sha256:createHash('sha256').update(b).digest('hex')}))};
  after(files,manifest);
  files.set(current,Buffer.from(JSON.stringify(manifest)));
  const sandbox={window:{},crypto:webcrypto,TextDecoder,fetch:async p=>files.has(p)?new Response(files.get(p)):new Response('',{status:404})};
  vm.runInNewContext(source,sandbox);
  return sandbox.window.DeltaWaveCapture.read('',{id});
}

test('verified extended grid is accepted',async()=>assert.equal((await fixture()).ready,true));
test('valid capture with no Stage End Lines remains read-only',async()=>assert.equal((await fixture(s=>{s.stageLayoutReady=false;s.stageLines=[]})).ready,false));
test('old grid path is rejected even with matching hashes',async()=>assert.rejects(fixture(s=>s.spawnPoints.push({hierarchyPath:layer+'SPAWN_GRID_8X6/RENAMED_POINT'})),/Retired 8x6/));
test('old numbered marker outside the retired root is rejected',async()=>assert.rejects(fixture(s=>s.spawnPoints.push({hierarchyPath:layer+'SPAWN_R06_C08'})),/Retired 8x6/));
test('missing catalog is rejected',async()=>assert.rejects(fixture(s=>delete s.spawnPoints),/Missing Layer0 spawn catalog/));
test('invalid marker entry is rejected',async()=>assert.rejects(fixture(s=>s.spawnPoints.push({hierarchyPath:''})),/Invalid Layer0 spawn catalog entry/));
test('changed map bytes are rejected',async()=>assert.rejects(fixture(()=>{},f=>f.set(capture+'/LAYER0_GAMEPLAY_VIEW.svg',Buffer.from('changed'))),/Mixed or corrupted/));
test('different spline snapshot is rejected even with matching hashes',async()=>assert.rejects(fixture((s,x)=>x.snapshotId='other'),/Capture identity mismatch/));
test('wrong capture path is rejected',async()=>assert.rejects(fixture(()=>{},(f,m)=>m.capturePath=base+'CURRENT'),/Invalid or retired/));
test('old contract is rejected',async()=>assert.rejects(fixture(()=>{},(f,m)=>m.waveContract='legacy'),/Invalid or retired/));

const optional='LAYER0_RELATIVE_SPAWN_GRID.svg';
function declareOptional(files,manifest,body='optional map') {
  const data=Buffer.from(body);
  files.set(capture+'/'+optional,data);
  manifest.files.push({name:optional,bytes:data.length,sha256:createHash('sha256').update(data).digest('hex')});
}
test('no markers is read-only',async()=>assert.equal((await fixture(s=>s.spawnPoints=[])).ready,false));
test('inactive-only markers are read-only',async()=>assert.equal((await fixture(s=>s.spawnPoints[0].activeInHierarchy=false)).ready,false));
test('group-only markers are read-only',async()=>assert.equal((await fixture(s=>s.spawnPoints[0].groupSelection=true)).ready,false));
test('outside Layer0 markers are read-only',async()=>assert.equal((await fixture(s=>s.spawnPoints[0].hierarchyPath='Other/Marker')).ready,false));
test('invalid world coordinates cannot enable authoring',async()=>assert.equal((await fixture(s=>s.spawnPoints[0].worldPosition.x='broken')).ready,false));
test('duplicate active marker paths are rejected',async()=>assert.rejects(fixture(s=>s.spawnPoints.push({...s.spawnPoints[0],stableId:'marker_2'})),/Duplicate active spawn/));
test('duplicate stable IDs are rejected even on distinct paths',async()=>assert.rejects(fixture(s=>s.spawnPoints.push({...s.spawnPoints[0],hierarchyPath:layer+'SPAWN_GRID_EXTENDED/SPAWN_EXT_R01_C002'})),/Duplicate active spawn/));
test('coincident Stage End Lines are read-only',async()=>assert.equal((await fixture(s=>s.stageLines.push({hasEndLine:true,endLocalX:100}))).ready,false));
test('null Stage End Line is read-only',async()=>assert.equal((await fixture(s=>s.stageLines.push(null))).ready,false));
test('capture of another level is rejected even if internally consistent',async()=>assert.rejects(fixture(s=>s.sceneName='Third_Level'),/Capture level mismatch/));
test('correct optional map is accepted',async()=>assert.equal((await fixture(()=>{},declareOptional)).ready,true));
test('corrupted declared optional map is rejected',async()=>assert.rejects(fixture(()=>{},(f,m)=>{declareOptional(f,m);f.set(capture+'/'+optional,Buffer.from('corrupt'))}),/Mixed or corrupted/));
test('missing declared optional map is rejected',async()=>assert.rejects(fixture(()=>{},(f,m)=>{declareOptional(f,m);f.delete(capture+'/'+optional)}),/HTTP 404/));
test('interrupted upload missing required map is rejected',async()=>assert.rejects(fixture(()=>{},f=>f.delete(capture+'/LAYER0_GAMEPLAY_VIEW.svg')),/HTTP 404/));
test('duplicated manifest file entry is rejected',async()=>assert.rejects(fixture(()=>{},(f,m)=>m.files.push({...m.files[0]})),/Invalid manifest file entry/));

test('Unity mixed-case timestamp ID maps to canonical lowercase STACK directory',async()=>assert.equal((await fixture(()=>{},(f,m)=>m.captureId='CAPTURE_TEST')).ready,true));
test('mixed-case noncanonical STACK directory is rejected',async()=>assert.rejects(fixture(()=>{},(f,m)=>{m.captureId='CAPTURE_TEST';m.capturePath=base+'STACK/CAPTURE_TEST'}),/Invalid or retired/));
test('invalid traversal capture ID is rejected before any path read',async()=>assert.rejects(fixture(()=>{},(f,m)=>{m.captureId='../capture_test';m.capturePath=base+'STACK/../capture_test'}),/Invalid or retired/));
