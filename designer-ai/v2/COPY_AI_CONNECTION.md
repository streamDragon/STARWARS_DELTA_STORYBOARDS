# COPY AI — GitHub connection from Unity (Windows)

Updated 2026-12-01 after inspecting the current DELTA wave publisher. The wave-specific COPY AI code calls the atomic REST API transport directly; neither GitHub CLI (`gh`) nor Git for Windows (`git.exe`) is required by that path. This statement does not apply to unrelated publishing tools or an older installed Unity project.

1. Sync the current DELTA MAIN workspace through Plastic. Use a GitHub account authorized to write to `streamDragon/STARWARS_DELTA_STORYBOARDS`.
2. In Unity: STAR WARS DELTA → Publishing → GitHub Connection Settings.
3. Create your own token. Prefer a fine-grained token limited to this repository with Contents read/write, if available; the current Unity button opens the classic public_repo token page. Never send the token to ChatGPT or put it in project files.
4. Paste only into the masked token field. Click SAVE AND CONNECT (NO CLI), then CHECK CONNECTION. The credential is kept locally; do not share it or commit it.
5. Open the intended scene, Refresh, then COPY AI. Require a successful atomic publish and a new capture URL. A successful connection check alone does not prove publication.
6. Open Devora or the Spatial Wave Lab. The shared verifier requires the current contract, matching immutable capture identities and file hashes. It rejects retired 8×6 spawn paths even if their hashes match. Without a verified capture, no wave plan can be created; without valid designer-authored Stage End Lines, the verified capture is read-only.

## From the website back to Unity

1. Open the Spatial Wave Lab from Devora, select a verified authoring-ready level, and choose spawn points and prefabs from the loaded capture. Add the waves to the draft.
2. Select **ייצוא ל־Reverse (JSON)**. This exports the canonical `planTitle` and `waves` fields, rather than the planning-only `draftWaves`. The button is disabled for empty drafts or read-only captures and rechecks the immutable capture identity before exporting.
3. Open the same saved scene in Unity. In **Reverse Wave Authoring**, load the downloaded `*-reverse-wave-plan.json`, validate and preview automatic Stage assignment. Choose **Add Waves** to preserve existing waves. Replace Waves is an explicit destructive alternative and is not required for ordinary additions.
4. Verify the saved scene and run the intended PlayMode checks. Refresh and COPY AI again after approved changes to publish the new scene context.

Reading public captures and exporting a plan in the browser do not require a token. The one personal repository credential belongs in Unity's masked GitHub connection settings for publication, never in the browser's JSON or a conversation. A verified browser export is not a substitute for Unity validation, application and runtime testing.

## Developer acceptance
`MY_WaveAiTempGitHubPublisher.PublishCanonicalCurrent` calls `ValidateAndWriteManifest`, `BuildCanonicalFileMap`, then `MY_DesignerAiGitHubClient.PutFilesAtomicallyWithApi`. The existing API implementation verifies its publish transaction. CURRENT locates the immutable STACK package, with matching snapshot ID, wave-plan hash and per-file SHA-256. Preserve unrelated repository content and do not force a ref update.

The old 8×6 grid has been removed from DELTA source prefabs and scene references. The website additionally rejects its old path/name identities. The website verifier has passing synthetic Node regression tests (`node --test tests/wave-capture-contract.test.cjs`). These are not real Unity publication tests. On 2026-12-01, actual COPY AI publications for GRAD_33, Third_Level and EXODUS_L01_THE_LAST_SHIELD were verified by matching all CURRENT and STACK Git blobs. EXODUS was initially read-only; the fresh saved capture EXODUS_L01_THE_LAST_SHIELD-ffee83a0b55d includes a designer-authored Stage End Line and is marked stageLayoutReady=true. The wave list is empty. All three current packages passed CURRENT/STACK Git blob comparison (92/92 files). This does not prove Devora's own workstation can publish, or runtime acceptance. Always verify the current manifest and browser readback.

## Humanity in the spatial planner
The verified component-derived Humanity catalog is separate from enemies. Browser planning uses the captured prefab's Spline or SpriteShapeTrack mode, an explicit passenger count, and an existing spline or eligible road. It emits the normal Auto wave contract, never an additional `movementMode` override. The browser deliberately requires an explicit road selection rather than assuming a nearest road is suitable. Unity must still validate marker attachment and rescue outcome. The browser's planning checks do not establish gameplay rescue, scoring or despawn acceptance.

## Current spatial preview and effects
Stage end lines are authored in Layer0-local X. The browser draws them in world coordinates only when the captured Layer0 hierarchy and non-collinear active marker pairs verify the same planar translation. Otherwise it shows local values without drawing guessed geometry. Selected roads and draft tracks use the exact sampled SpriteShape paths. Spawn search uses existing identities and preserves the selected marker. The effects catalog shows active/enabled ParticleSystemRenderer scene instances from the verified snapshot; it is not a full effect-prefab library or proof of particle playback.

## SpriteShape attachment preflight
For explicit captured road selections, the browser estimates nearest XY distance to the sampled road polyline. The current native default `trackMaxAttachDistance` is 12 world units. The planner can filter to nearby captured Spawn points and rejects explicit-road drafts outside that planning distance. This is intentionally conservative, not proof of native attachment, movement, collision clearance or arrival. For custom distances or native route constraints, author and validate in Unity. The default is not a new importer field or movement override.

## Verified native round-trip and runtime scope

On 2026-12-01, six website-derived wave entries (Spline, NAV GuardArea, SpriteShapeTrack robot, Humanity track, Bouncy and BossAnchor) passed native Reverse validation. An isolated copy of the saved Third_Level was used to verify Add Waves, scene save and reload: 8 existing + 6 new = 14 waves, original wave identities and Stage End Lines preserved, correct sorted order. The original scenes were unchanged and the temporary test copy was removed. A separate PlayMode smoke of the original Third_Level confirmed natural spawning, actual Spline/NAV/track movement, automatic Stage transition and a boss holding progression at KM 83.46. Boss defeat/release, full Humanity rescue gameplay and four local players were not covered by that smoke.

The public browser supports NAV GoToDestination with an explicit existing Layer0 destination. Its preview line is a planning direction, not a calculated NavMesh path. Unity must validate the destination and physical navigation. All new plans use Auto and exact existing identities; do not use legacy movement names as overrides. Development-side regression receipts and local Unity changes must not be confused with a published Plastic revision or complete gameplay acceptance.

## MY_2D placement library

The separate [MY_2D catalog](../../my2d.html) uses metadata from native `MY2D_CATALOG_QA.json` dated 2026-12-02 (18:05 UTC). The last checked receipt covers 183 prefabs; 143 are projected into the Level Builder placement catalog, while 39 attachments and one gameplay shield remain reference-only. The catalog data is [MY2D_CATALOG.json](MY2D_CATALOG.json). Existing prefab paths, GUIDs and file timestamps were rechecked in workspace CS 10490; dependencies and rendering were not re-tested. This is not a new live COPY AI capture or a wave-prefab catalog. Never use MY_2D decoration paths as enemyPrefabName or confuse visual shields with functional gameplay shields. Validate placement in Unity. Update this separate metadata from a fresh native QA receipt, not legacy film catalogs.

### Verified native placement identities

The saved native Level Builder projection (`LevelBuilderEligibleAssets.json`, produced 2026-12-02 18:05:50 UTC, catalogRevision `7637421184354077741`) matches all 143 eligible MY_2D paths, roles and GUIDs in the QA receipt; the 40 reference-only paths are absent from the projection. `MY2D_CATALOG.json` v2 includes the exact native assetId, prefabOwned and supportsAmbientEmitter for placement entries only. The MY_2D COPY AI button identifies the receipt and the catalog revision. The wave portal and compact planning context link to it separately. These are metadata and a saved native projection, not a live scene request. Cross-check REQUEST.liveLevelBuilderCatalog from the target scene before authoring placement operations. Never add MY_2D placement fields or use its reference-only components as waves.

### Repeatable metadata refresh (read-only source processing)

Use `tools/export-my2d-catalog.cjs` from this website repository with Node.js. First refresh the existing Unity MY_2D build/QA receipts and native Level Builder projection using the owning native workflow; the tool does not perform a Unity scan. Supply the actual canonical project, native QA/build receipt files, persisted projection, and verified Plastic changeset:

```powershell
node tools/export-my2d-catalog.cjs --project <UnityProject> --qa <MY2D_CATALOG_QA.json> --build <MY2D_BUILD_RECEIPT.json> --projection <LevelBuilderEligibleAssets.json> --changeset <verifiedCS> --output <new-output.json>
```

The exporter checks the complete library inventory, exact native asset IDs and roles, GUIDs, QA flags, and prefab/linked-source modification times. It refuses to overwrite inputs or an existing output and never edits Unity Assets or publishes directly. Review the generated metadata and commit it as `designer-ai/v2/MY2D_CATALOG.json` using the existing atomic MAIN publication workflow. Do not hand-edit receipts or touch their timestamps to force acceptance. Native dependency changes and visual/PlayMode tests still require Unity. A changed library must get fresh native QA rather than a fabricated updated receipt.

## Native validation performance receipt (2026-12-07)

At Plastic MAIN CS10524, Unity 7000.0.0a22 loaded the operation-local catalog resolver and its new regression. All three changed source/test files were independently compared with the server and matched byte for byte. In the native Editor on 2026-12-07, a fresh unified wave catalog contained 102 entries, of which 86 were spawnable. The existing snapshot-resolution regression assertions passed (exact path, missing entry, non-spawnable entry, ambiguous name), and 100/100 exact prefab resolutions and membership checks passed using that single catalog. The measured catalog build took 33,443.54 ms and the 100 combined lookups took 3.2248 ms; these are measurements of the resolver and catalog build, not an end-to-end Validate/Apply wall-clock benchmark. The active GRADIUS_HIDDEN_WORLD scene was unchanged. Each new Validate/Apply operation constructs a fresh catalog; no cross-operation cache or new publishing authority is introduced.

The permanent native BossFinalDeath regression passed in Unity Test Runner on 2026-12-06, and its file was verified in MAIN. It exercises the actual final-death handler, rejects wrong and duplicate events and allows the next Stage after the correct final death. It does not substitute for a real gameplay combat/rescue capture. Earlier focused Humanity ledger (2/2), WavesManager stabilization (35/35), Auto movement (4/4), and road validation (3/3) receipts are separate runs. A fresh full catalog-suite XML has not been captured; do not infer its result from the focused native checks. The canonical project scope is PC desktop, not online multiplayer; network host/client acceptance is not a delivery prerequisite.
