(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.My2DCatalog=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const kinds=Object.freeze({OneShot:'אפקט חד־פעמי',Visual:'אפקט / קישוט',ShieldVisual:'מגן חזותי בלבד',Water:'מים',Attachment:'רכיב הצמדה',GameplayShield:'מגן משחקי'});
const safeRoles=new Set(['Decoration','Foreground','Water']);
function validate(doc){
 if(doc?.schema!=='my2d-native-qa-v1'||doc.domain!=='LevelBuilder'||!Array.isArray(doc.assets)||!doc.assets.length||!Number.isFinite(Date.parse(doc.qaUtc))||!/^[a-f0-9]{64}$/.test(doc.qaSha256||'')||!Number.isSafeInteger(doc.sourceWorkspaceChangeset)||doc.sourceWorkspaceChangeset<1)throw Error('Invalid MY_2D receipt');
 const paths=new Set();
 for(const a of doc.assets){
  if(!a||typeof a.path!=='string'||!a.path.startsWith('Assets/_Game/MY_2D/')||!a.path.endsWith('.prefab')||/[\r\n\\]/.test(a.path)||a.path.split('/').some(s=>!s||s==='.'||s==='..')||paths.has(a.path)||!Object.hasOwn(kinds,a.kind)||typeof a.placement!=='boolean'||!Array.isArray(a.roles)||a.roles.some(r=>!safeRoles.has(r))||!Number.isSafeInteger(a.particles)||a.particles<0||typeof a.loop!=='boolean')throw Error('Invalid MY_2D item');
  paths.add(a.path);
  const restricted=a.kind==='Attachment'||a.kind==='GameplayShield';
  if(a.placement===restricted||(!a.placement&&a.roles.length)||(a.placement&&!(a.roles.includes(a.kind==='Water'?'Water':'Decoration'))))throw Error('Unsafe placement classification');
 }
 if(doc.count!==paths.size||doc.placeableCount!==doc.assets.filter(a=>a.placement).length)throw Error('MY_2D count mismatch');
 return doc;
}
function filter(doc,scope,kind,query){
 const terms=String(query||'').toLowerCase().trim().split(/\s+/).filter(Boolean);
 return doc.assets.filter(a=>(scope==='reference'?!a.placement:a.placement)&&(kind==='all'||a.kind===kind)&&terms.every(q=>(a.path+' '+a.kind+' '+a.roles.join(' ')+' '+kinds[a.kind]).toLowerCase().includes(q)));
}
function name(a){return a.path.split('/').pop().replace(/^MY_2D_/,'').replace(/\.prefab$/,'');}
function referenceText(a){return a.placement?a.roles.join(' / '):'Reference only — not an approved Level Builder placement';}
return {kinds,validate,filter,name,referenceText};
});
