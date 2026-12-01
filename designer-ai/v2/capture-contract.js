/* One verifier for the existing Devora page and Spatial Wave Lab.
   CURRENT only locates the immutable export. No legacy planning fallback. */
window.DeltaWaveCapture = (() => {
  const contract = "spatial-only-20261130";
  const manifestName = "LAYER0_COPY_AI_MANIFEST.json";
  const names = {context:"COPY_AI_CONTEXT.txt",snapshot:"LAYER0_SPATIAL_SNAPSHOT.json",splines:"SPLINE_ATLAS_INDEX.json",nav:"NAV_ATLAS_INDEX.json",map:"LAYER0_GAMEPLAY_VIEW.svg",cleanMap:"LAYER0_CLEAN_SCHEMATIC.svg",spawnGrid:"LAYER0_RELATIVE_SPAWN_GRID.svg",splinePreview:"SPLINE_ATLAS_01.png"};
  async function response(root,path) {
    const r = await fetch(root+path,{cache:"no-store"});
    if (!r.ok) throw Error(path+" HTTP "+r.status);
    return r;
  }
  async function read(root,level) {
    const base="designer-ai/copy-ai/"+level.id+"/CURRENT/";
    const m=await (await response(root,base+manifestName)).json();
    const prefix="designer-ai/copy-ai/"+level.id+"/STACK/";
    if(m.waveContract!==contract || !m.snapshotId || !m.captureId ||
       m.capturePath!==prefix+m.captureId || !/^[a-z0-9_-]+$/i.test(m.captureId) ||
       !Array.isArray(m.files)) throw Error("Invalid or retired COPY AI manifest");
    const entries=new Map();
    for(const file of m.files){
      if(!/^[A-Za-z0-9_.-]+$/.test(file.name)||entries.has(file.name)||
         !/^[a-f0-9]{64}$/i.test(file.sha256)||!Number.isSafeInteger(file.bytes)||file.bytes<0)
        throw Error("Invalid manifest file entry");
      entries.set(file.name,file);
    }
    const sources={};
    for(const [key,name] of Object.entries(names)) if(entries.has(name)) sources[key]=m.capturePath+"/"+name;
    sources.manifest=base+manifestName;
    async function verified(key,asJson=true) {
      const name=names[key],f=entries.get(name);
      if(!f) throw Error("Missing capture file "+name);
      const bytes=await (await response(root,sources[key])).arrayBuffer();
      const hash=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)),n=>n.toString(16).padStart(2,"0")).join("");
      if(bytes.byteLength!==f.bytes||hash!==f.sha256.toLowerCase()) throw Error("Mixed or corrupted capture file "+name);
      const t=new TextDecoder().decode(bytes);
      return asJson?JSON.parse(t):t;
    }
    const [snapshot,splines,nav,context,map]=await Promise.all([verified("snapshot"),verified("splines"),verified("nav"),verified("context",false),verified("map",false)]);
    if([snapshot,splines,nav].some(x=>x.snapshotId!==m.snapshotId||x.waveContract!==contract)||
       snapshot.waveCount!==m.waveCount||snapshot.wavePlanHash!==m.wavePlanHash||
       snapshot.stageLayoutReady!==m.stageLayoutReady||snapshot.sceneName!==m.sceneName||
       !context.includes("- snapshotId: "+m.snapshotId)||!context.includes("Wave contract: "+contract)||
       !map.includes(m.snapshotId)) throw Error("Capture identity mismatch");
    // A valid hash is not enough: reject retired grid identities even if an
    // older exporter accidentally packages them with the current contract.
    if(!Array.isArray(snapshot.spawnPoints)) throw Error("Missing Layer0 spawn catalog");
    for(const point of snapshot.spawnPoints){
      if(!point || typeof point.hierarchyPath!=="string" || !point.hierarchyPath.trim())
        throw Error("Invalid Layer0 spawn catalog entry");
      const parts=point.hierarchyPath.split(/[\\/]/).filter(Boolean);
      if(parts.some(p=>/^SPAWN_GRID_8X6$/i.test(p)) ||
         /^SPAWN_R0[1-6]_C0[1-8]$/i.test(parts[parts.length-1]||""))
        throw Error("Retired 8x6 spawn point in capture: "+point.hierarchyPath);
    }
    const ready=m.stageLayoutReady===true&&Array.isArray(snapshot.stageLines)&&snapshot.stageLines.length>0&&
      snapshot.stageLines.every(s=>s.hasEndLine===true&&Number.isFinite(s.endLocalX));
    return {manifest:m,snapshot,splines,nav,context,sources,ready};
  }
  return {contract,read};
})();
