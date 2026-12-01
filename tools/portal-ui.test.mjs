import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('public DELTA routes converge on one current portal',()=>{for(const f of ['index.html','archive.html','level-studio.html','gradius-source-map.html','catalog.html'])assert.match(read(f),/url=devora\.html/);assert.match(read('catalog.html'),/view=catalog/);});
test('portal loads only current manifest verifier and current model',()=>{const page=read('devora.html'),app=read('assets/delta-current.js');assert.match(page,/capture-contract\.js/);assert.match(app,/AI_START\.json/);assert.match(app,/DeltaWaveCapture\.read/);assert.doesNotMatch(page+app,/open-current|workbench\/index\.json/);});
test('wave lab shares the verified live catalog parser',()=>assert.match(read('designer-ai/v2/index.html'),/DeltaCurrentModel\.parseWaveCatalog/));
test('separate film workbench remains intact',()=>{const workbench=read('assets/authoring-workbench-ui.26040424df83.js');assert.match(workbench,/URLSearchParams\(location\.search\)\.get\('kind'\)/);});
