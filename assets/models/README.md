# Imported models

Drop Meshy exports here as .glb, then check them before wiring anything up:

    npm run dev
    http://localhost:5173/tools/model-preview.html?model=/assets/models/YOURS.glb&height=3

Four views against a metre grid, with a 1.65 m post beside them for human
scale — the two things that go wrong with a bought asset are scale and origin,
and neither is visible without something known next to it.

The readout underneath is the part that decides whether an asset ships as-is:
triangle count, material count and texture size. Eyeballing a model tells you
nothing about any of them.

Budget for this world: under ~5k triangles for a prop, one material, 512 or
1024 texture. Anything bigger is not "higher quality" here, it is a draw call
and a memory cost buying detail that the haze and the screen size throw away.

The world is physically shaded (docs/24): `styliseModel` keeps a model's
normal, roughness, metalness and occlusion maps, not just its colour, so a
generator run that includes them looks markedly better. It caps metalness at
0.15 and floors roughness at 0.55 — generators like marking roofs metallic,
and under a sky-lit environment a metal roof is a mirror.

**Trees are not imported any more.** Cherry, maple and cedar are built in
`game/world/Trees.ts` from leaf cards; generated tree hulls read as faceted
rock under real light. `sakura.glb` and `momiji.glb` stay in the folder but
nothing loads them. Bamboo is still the Meshy model.

## Hero buildings: concept first, then image-to-3D

Text-to-3D was fine for a lantern and hopeless for a house: the shop came back
as a smear, the "shrine" as a Chinese pavilion, the gate with a beam growing
out of one leg at ground level. A generator working from words invents the
look; one working from a picture reproduces it.

So anything the player stands next to is made in two steps:

1. A concept image — one object, three-quarter view from slightly above, plain
   white background, no ground, no shadow, "stylised anime / Studio Ghibli
   look". The white background matters: it is what the 3D step segments on.
2. `image_to_3d` from that concept (Meshy, via either API), textured,
   8–12k triangles, then `tools/optimise-glb.mjs <file> 1024`.

Hero buildings are allowed 12k triangles and a 1024 map — they are the thing
you look at. Torii, shrine and the tea house came through this pipeline; the
concepts are worth keeping, because a re-run from the same picture gives a
model in the same family rather than a new guess.

Check every result with `node tools/shoot-model.mjs <name> <height> out.png`
before it goes in: the report catches scale and budget, the picture catches
everything else.

Generated meshes carry degenerate triangles, and a vertex touching only
those has a zero-length normal: NaN in the shader, and bloom spreads one NaN
pixel over the whole frame (docs/37). `styliseModel` mends them on load
(`repairNormals`). If a frame goes black near something new, turn
post-processing off. If the frame comes back, look for NaN in what you added.

The Spire's `keeper_cottage` (concept in `tools/concepts/`), `sea_stack` and
`rock_cluster` came through this pipeline too (docs/37), and so did Bea, the
keeper (`villager_bea`, concept `tools/concepts/bea.png`, docs/39). A resident
is a standing figure with no bones, like the others: 4–5k triangles and a 512
map, at a person's proportions beside the courier.

The `koi`, `frog` and `butterfly` are small props, so text-to-3D was enough:
about 1,300 triangles each (540 for the butterfly) and a 512 map (docs/40).
They are drawn by `game/world/Wildlife.ts`, not `addImportedProp`: they move.
The butterfly arrives standing on its tail, wings in the picture plane, and
is laid flat at load. The `gull` (986 triangles, docs/42) came the same way
and needed no turning.
