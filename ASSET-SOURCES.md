# 3D Asset Sources

## Capuchin Monkey

- Source: https://mint.gg/free-3d-models/capuchin-monkey
- Model file: https://cdn.mint.gg/owned-artifacts/24a574f958b4280c64db58d2b553ea1a0519cba985b7c06febe1c498bb6eaff4
- License: CC0 1.0 Universal (public domain dedication)
- Format: GLB, approximately 1.8 MB, with embedded textures
- Important: this source model is a static mesh and contains no skeletal rig or animation clips.
- Runtime behavior: `scripts/download-monkey.mjs` downloads the GLB during `npm run dev` / `npm run build` into `public/models/capuchin.glb`. The game loads that bundled local file at runtime, so gameplay does not need internet after the app/site build is created. If the build-time download fails, the built-in procedural monkey remains visible.

The model is used as a visual replacement only; the existing game movement, swipe controls, collision rules, scoring, and save data are not intentionally changed.


## Offline behavior

- Runtime: the model is loaded from `/models/capuchin.glb` bundled with the app/site. No CDN request is made during gameplay.
- Build/setup: the first development or production build needs internet once to fetch the model. Keep `public/models/capuchin.glb` in the built package so it remains available offline.
- Animation: the source GLB is a static mesh (no skeleton or animation clips). The game keeps its existing procedural arms, legs, and tail visible and animates those parts for run/jump/slide, while the detailed GLB supplies the realistic main body. This is a layered visual solution, not skeletal animation of the GLB itself.
