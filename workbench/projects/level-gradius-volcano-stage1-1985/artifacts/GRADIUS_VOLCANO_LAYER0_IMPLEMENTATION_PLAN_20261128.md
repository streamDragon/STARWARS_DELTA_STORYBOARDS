# GRADIUS_VOLCANO_01 — Layer 0 layout and implementation plan

Status: **design proposal only, not imported into Unity**. Based on the published scene snapshot `GRADIUS_VOLCANO_01-3ef30a9d3d4c` in [COPY_AI_CONTEXT.txt](../../../../designer-ai/copy-ai/gradius_volcano_01/CURRENT/COPY_AI_CONTEXT.txt) and [full published Layer 0 map](../../../../designer-ai/copy-ai/gradius_volcano_01/CURRENT/LAYER0_CLEAN_SCHEMATIC.svg). The [annotated layout](GRADIUS_VOLCANO_LAYER0_LAYOUT_PROPOSAL_20261128.svg) draws new buses, hangar and grid as **proposals** over the real published geometry.

## Existing scene geometry and towers

SpriteShapes live under `GameSceneLayers/Layer0/L0_SCROLLING_CONTENT/L0_GAMEPLAY_SOLID`. The full map labels them R1–R13. R1 and R2 are two `GRADIUS_NEW_CANYON_FLOOR` shapes and have the **same** roadId, so use their distinct shape IDs or exact object paths for attachment:

| Map | Shape ID | Game role |
| --- | --- | --- |
| R1 | `SHP-C941F0D887BF` | Canyon floor, world X about -12.4 to 123.2 |
| R2 | `SHP-B07AD41993F6` | Continued canyon floor, collider world X about 113.5 to 247.4 |
| R3–R5 | see published map | Cavern ceiling |
| R6–R7 | see published map | Cliffs |
| R8–R10 | see published map | Floating rocks |
| R11 | see published map | Overhang |
| R12 | `SHP-E9883C489F5F` | Volcano A, robot road |
| R13 | `SHP-759149C24F90` | Volcano B, robot road |

The published scene already places nine `GRADIUS_BASALT_CUTE_TOWER` instances, two `GRADIUS_SILO_ROOF_VARIANT` instances, and the volcano towers A/B. Gold icons in the picture mark the nine existing basalt towers, purple squares the silos, and red V1/V2 icons the volcano towers. These positions are actual published world XY:

| Towers | World XY |
| --- | --- |
| Basalt 1–3 | (-18.066, 23.529); (-5.166, 23.129); (19.193, 29.281) |
| Basalt 4–6 | (5.946, -10.589); (26.552, -9.058); (53.693, -8.645) |
| Basalt 7–9 | (71.180, 17.738); (74.268, 19.888); (78.021, -11.709) |
| SILO floor / roof | (38.419, -8.762); (36.063, 28.982) |
| Volcano B / A | (160.598, -9.400); (183.761, -11.903) |

Keep tower roots attached to the appropriate Layer 0 terrain and re-check real SpriteShape surface tangents, collider overlap and firing direction in the Unity Scene View. The published world positions alone do not prove that every tower is correctly grounded.

## Humanity and hangar placement

The published Humanity catalog includes `EVAC_CITY_BUS_V2`, `EVAC_CITY_BUS_V2_2`, `EVAC_CITY_BUS_V2_3`, `EVAC_CITY_BUS_2_V2`. The first three are drawn in green at proposal world X=15, 45, 65, on the R1 canyon-floor stretch. In Unity, project each bus onto the actual top contour and set its Y, rotation, collider clearance and spline / SpriteShapeTrack route from measured geometry. These prefabs report movement controllers and Spline movement in the published catalog; choose a compatible route and check each arrives instead of remaining static. The positions in the SVG are illustrative, not validated bus spawn coordinates.

A single hangar is shown in purple near proposed world X=105 at the transition toward R2. The current published level hierarchy does not contain a hangar building prefab. The user's previously produced hangar art/package is a possible source once accessible; confirm its exact Unity prefab and opening orientation, place its feet on terrain, avoid covering the bus route, and verify the doorway/collider in Scene and Game views. Do not substitute the `ROBOT_*_CAVE_PIT_HANGAR` robot prefabs for a hangar building.

## Spawn grid and runtime

Published bounds: player rectangle world X [-40.065,38.621], Y [-16.505,34.854]; Layer 0 map X [-75.701,249.492], Y [-21.878,53.417]. The existing 51 markers include a 48-point grid plus three robot anchors. Proposed coverage is world X -85 through 265 every 10 units (36 columns), Y -25 through 55 every 8 units (11 rows): **396 proposed grid positions**. Proximity to towers, hangar, lava and the terrain needs a per-marker valid-spawn check; keep existing named references stable or migrate every wave reference explicitly.

1. Edit the actual shared Unity prefab `Assets/_Game/MY_Prefabs/BackGROUND_Parallax/GameSceneLayers.prefab`. Make every wave-spawn Transform a descendant of `GameSceneLayers/Layer0`; set meaningful local positions derived from intended world positions. Audit the published `04_WAVE_SPAWN_GRID` PositionConstraint and nonuniform scale (1,0.517,1) so neither pins children to a non-scrolling transform nor distorts the new grid. Do not rely on exported world coordinates as runtime spawn positions.
2. Confirm Layer0 scrolls right-to-left and each child marker moves with it. In `WavesManager`, resolve the chosen marker and read its **live `Transform.position` at each actual spawn emission**, including splines, robots and Humanity waves. Verify parent movement between two emissions changes the corresponding enemy world origin.
3. Add a `Spawn Points` Scene View toggle beside `Layer 0 Only` in the actual Unity Editor UI. Draw markers and current world-coordinate labels with Editor Handles during Scene View rendering, using zoom-dependent label decluttering; include distant points. Do not put marker SpriteRenderers in gameplay: the published grid marker leaves currently have SpriteRenderers, which must be disabled or replaced for true Scene View-only display.
4. In Unity Play Mode test shared-prefab instance, 396 unique child positions, right-to-left scrolling, actual world-position spawns, terrain/hangar collision, tower weapon orientation, and bus movement. Preserve old wave bindings when replacing the 51 published markers.
5. Rescan the real Unity project to refresh ships, NAV Jelly enemies, robots, towers, bus prefabs, spline paths, Layer 0 shape identifiers and spawn data. Run the Unity COPY AI / website publish pipeline only after the prefab and scene pass QA. Check the generated map, world-coordinate CSV/JSON, source paths and every package's same publishTransactionId on GitHub Pages. Do not overwrite `designer-ai/copy-ai/gradius_volcano_01/CURRENT` with this draft diagram.

**Needed to execute steps 1–5:** the accessible Unity source repo or the shared prefab, volcano scene, WavesManager C# files and Scene View toolbar Editor scripts, plus the chosen hangar prefab/art. The connected storyboard repository contains website exports, not those Unity source files.
