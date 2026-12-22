/* One verifier for the existing Devora page and Spatial Wave Lab.
   CURRENT only locates the immutable export. No legacy planning fallback. */
window.DeltaWaveCapture = (() => {
  const contract = "spatial-only-20261130";
  const manifestName = "LAYER0_COPY_AI_MANIFEST.json";
  const names = {context:"COPY_AI_CONTEXT.txt",snapshot:"LAYER0_SPATIAL_SNAPSHOT.json",splines:"SPLINE_ATLAS_INDEX.json",nav:"NAV_ATLAS_INDEX.json",map:"LAYER0_GAMEPLAY_VIEW.svg",cleanMap:"LAYER0_CLEAN_SCHEMATIC.svg",spawnGrid:"LAYER0_RELATIVE_SPAWN_GRID.svg",splinePreview:"SPLINE_ATLAS_01.png",artView:"LAYER0_ART_VIEW.jpg"};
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
       typeof m.captureId!=="string" || !/^[a-z0-9_-]+$/i.test(m.captureId) ||
       m.capturePath!==prefix+m.captureId.toLowerCase() ||
       !Array.isArray(m.files)) throw Error("Invalid or retired COPY AI manifest");
    const entries=new Map();
    for(const file of m.files){
      if(!file || typeof file.name!=="string" || !/^[A-Za-z0-9_.-]+$/.test(file.name)||entries.has(file.name)||
         !/^[a-f0-9]{64}$/i.test(file.sha256)||!Number.isSafeInteger(file.bytes)||file.bytes<0)
        throw Error("Invalid manifest file entry");
      entries.set(file.name,file);
    }
    const sources={};
    for(const [key,name] of Object.entries(names)) if(entries.has(name)) sources[key]=m.capturePath+"/"+name;
    sources.manifest=base+manifestName;
    async function verifiedBytes(key) {
      const name=names[key],f=entries.get(name);
      if(!f) throw Error("Missing capture file "+name);
      const bytes=await (await response(root,sources[key])).arrayBuffer();
      const hash=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)),n=>n.toString(16).padStart(2,"0")).join("");
      if(bytes.byteLength!==f.bytes||hash!==f.sha256.toLowerCase()) throw Error("Mixed or corrupted capture file "+name);
      return bytes;
    }
    async function verified(key,asJson=true) {
      const t=new TextDecoder().decode(await verifiedBytes(key));
      return asJson?JSON.parse(t):t;
    }
    const [snapshot,splines,nav,context,map]=await Promise.all([verified("snapshot"),verified("splines"),verified("nav"),verified("context",false),verified("map",false)]);
    if([snapshot,splines,nav].some(x=>x.snapshotId!==m.snapshotId||x.waveContract!==contract)||
       snapshot.waveCount!==m.waveCount||snapshot.wavePlanHash!==m.wavePlanHash||
       snapshot.stageLayoutReady!==m.stageLayoutReady||snapshot.sceneName!==m.sceneName||
       !context.includes("- snapshotId: "+m.snapshotId)||!context.includes("Wave contract: "+contract)||
       !map.includes(m.snapshotId)) throw Error("Capture identity mismatch");
    // All exposed optional assets must belong to this same verified package.
    await Promise.all(["cleanMap","spawnGrid","splinePreview","artView"].filter(key=>sources[key]).map(verifiedBytes));
    const levelKey=value=>typeof value==="string"?value.toLowerCase().replace(/[^a-z0-9]/g,""):"";
    if(!levelKey(snapshot.sceneName)||levelKey(snapshot.sceneName)!==levelKey(level.id))
      throw Error("Capture level mismatch");
    // A valid hash is not enough: reject retired grid identities even if an
    // older exporter accidentally packages them with the current contract.
    if(!Array.isArray(snapshot.spawnPoints)) throw Error("Missing Layer0 spawn catalog");
    const layer0=typeof snapshot.layer0Path==="string"?snapshot.layer0Path.trim():"";
    const validPosition=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y);
    const paths=new Set(),identities=new Set();
    let activeCount=0;
    for(const point of snapshot.spawnPoints){
      if(!point || typeof point.hierarchyPath!=="string" || !point.hierarchyPath.trim())
        throw Error("Invalid Layer0 spawn catalog entry");
      const parts=point.hierarchyPath.split(/[\\/]/).filter(Boolean);
      if(parts.some(p=>/^SPAWN_GRID_8X6$/i.test(p)) ||
         /^SPAWN_R0[1-6]_C0[1-8]$/i.test(parts[parts.length-1]||""))
        throw Error("Retired 8x6 spawn point in capture: "+point.hierarchyPath);
      if(point.activeInHierarchy!==true||point.groupSelection||!layer0||
         !point.hierarchyPath.startsWith(layer0+"/")||!validPosition(point.worldPosition)) continue;
      const identity=point.stableId||point.hierarchyPath;
      if(typeof identity!=="string"||!identity.trim()) throw Error("Invalid active spawn identity");
      if(paths.has(point.hierarchyPath)||identities.has(identity))
        throw Error("Duplicate active spawn identity: "+identity);
      paths.add(point.hierarchyPath); identities.add(identity); activeCount++;
    }
    const ends=new Set();
    const ready=activeCount>0&&m.stageLayoutReady===true&&Array.isArray(snapshot.stageLines)&&snapshot.stageLines.length>0&&
      snapshot.stageLines.every(s=>{
        if(!s||s.hasEndLine!==true||!Number.isFinite(s.endLocalX)||ends.has(s.endLocalX)) return false;
        ends.add(s.endLocalX); return true;
      });
    return {manifest:m,snapshot,splines,nav,context,sources,ready};
  }
  return {contract,read};
})();
