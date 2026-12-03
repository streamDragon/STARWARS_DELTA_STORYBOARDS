(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.My2DCatalog=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const kinds=Object.freeze({OneShot:'אפקט חד־פעמי',Visual:'אפקט / קישוט',ShieldVisual:'מגן חזותי בלבד',Water:'מים',Attachment:'רכיב הצמדה',GameplayShield:'מגן משחקי'});
const safeRoles=new Set(['Decoration','Foreground','Water']);
function validate(doc){
 if(doc?.schema!=='my2d-native-qa-v2'||doc.domain!=='LevelBuilder'||!Array.isArray(doc.assets)||!doc.assets.length||!Number.isFinite(Date.parse(doc.qaUtc))||!/^[a-f0-9]{64}$/.test(doc.qaSha256||'')||!Number.isFinite(Date.parse(doc.projectionUtc))||typeof doc.catalogRevision!=='string'||!/^-?\d+$/.test(doc.catalogRevision)||!Number.isSafeInteger(doc.sourceWorkspaceChangeset)||doc.sourceWorkspaceChangeset<1)throw Error('Invalid MY_2D receipt');
 const paths=new Set(),ids=new Set();
 for(const a of doc.assets){
  if(!a||typeof a.path!=='string'||!a.path.startsWith('Assets/_Game/MY_2D/')||!a.path.endsWith('.prefab')||/[\r\n\\]/.test(a.path)||a.path.split('/').some(s=>!s||s==='.'||s==='..')||paths.has(a.path)||!Object.hasOwn(kinds,a.kind)||typeof a.placement!=='boolean'||!Array.isArray(a.roles)||a.roles.some(r=>!safeRoles.has(r))||!Number.isSafeInteger(a.particles)||a.particles<0||typeof a.loop!=='boolean')throw Error('Invalid MY_2D item');
  paths.add(a.path);
  const restricted=a.kind==='Attachment'||a.kind==='GameplayShield';
  if(a.placement===restricted||(!a.placement&&a.roles.length)||(a.placement&&!(a.roles.includes(a.kind==='Water'?'Water':'Decoration'))))throw Error('Unsafe placement classification');
  if(a.placement){if(typeof a.assetId!=='string'||!/^[0-9a-f]{32}:-?\d+$/.test(a.assetId)||ids.has(a.assetId)||typeof a.supportsAmbientEmitter!=='boolean'||typeof a.prefabOwned!=='boolean'||(a.kind==='Water'&&(!a.prefabOwned||a.supportsAmbientEmitter))||(a.kind==='OneShot'&&a.supportsAmbientEmitter))throw Error('Invalid native placement facts');ids.add(a.assetId);}
  else if(Object.hasOwn(a,'assetId')||Object.hasOwn(a,'supportsAmbientEmitter')||Object.hasOwn(a,'prefabOwned'))throw Error('Restricted item cannot carry placement authority');
 }
 if(doc.count!==paths.size||doc.placeableCount!==doc.assets.filter(a=>a.placement).length)throw Error('MY_2D count mismatch');
 return doc;
}
function filter(doc,scope,kind,query){
 const terms=String(query||'').toLowerCase().trim().split(/\s+/).filter(Boolean);
 return doc.assets.filter(a=>(scope==='reference'?!a.placement:a.placement)&&(kind==='all'||a.kind===kind)&&terms.every(q=>(a.path+' '+(a.assetId||'')+' '+a.kind+' '+a.roles.join(' ')+' '+kinds[a.kind]).toLowerCase().includes(q)));
}
function name(a){return a.path.split('/').pop().replace(/^MY_2D_/,'').replace(/\.prefab$/,'');}
function referenceText(a){return a.placement?a.roles.join(' / '):'Reference only — not an approved Level Builder placement';}
function prompt(doc){
 validate(doc);
 const url='https://raw.githubusercontent.com/streamDragon/STARWARS_DELTA_STORYBOARDS/main/designer-ai/v2/MY2D_CATALOG.json';
 return ['STARWARS_DELTA — MY_2D LEVEL BUILDER REFERENCE','Read '+url,'Native catalogRevision: '+doc.catalogRevision,'QA UTC: '+doc.qaUtc+'; native projection UTC: '+doc.projectionUtc+'; workspace file check: CS '+doc.sourceWorkspaceChangeset,doc.placeableCount+' approved placement candidates; '+(doc.count-doc.placeableCount)+' reference-only components.','Require matching catalogRevision and QA metadata; reload this page and use a fresh receipt if they differ.','Use only placement=true entries and their exact native assetId and allowed roles. Cross-check these identities with the target scene’s current Unity Level Builder Copy Context (REQUEST.liveLevelBuilderCatalog) before constructing any placement operations. No invented geometry, dimensions, paths, assetIds or render previews.','Water is prefab-owned; visual shields do not block shots or grant HP; OneShot is not AmbientEmitter. Use supportsAmbientEmitter from the native projection, not loop alone. Attachments and GameplayShield are reference-only and require their own existing integration workflow.','This is a placement shortlist, not a complete scene request, wave catalog or proof of live rendering. Do not put these paths in enemyPrefabName or add MY_2D fields to Reverse Wave JSON. Validate and preview in Unity.'].join('\n');
}
return {kinds,validate,filter,name,referenceText,prompt};
});
