# 3D Asset Sources

## Animated Capuchin Monkey (preferred)

- Catalogue: https://vinish.dev/free-3d-models/monkeys-and-apes
- Model: Capuchin Monkey, approximately 22,348 triangles and 616 KB.
- License: Creative Commons Attribution 4.0 (CC BY 4.0).
- Required credit: "Capuchin Monkey" by vinish.dev (https://vinish.dev/free-3d-models/), CC BY 4.0.
- Rig and clips: separate named body/head/tail/limb nodes with Idle, Walk and Run animation clips. The source describes a node rig rather than a skinned skeleton.
- Build behavior: `scripts/download-monkey.mjs` attempts to discover and bundle the animated GLB into `public/models/capuchin-animated.glb`. If the catalogue markup or network prevents discovery, the existing static Capuchin is retained as a fallback.
- Runtime behavior: the game loads local bundled model files; gameplay does not fetch the model from a remote CDN.

## Static Capuchin fallback

- Source: https://mint.gg/free-3d-models/capuchin-monkey
- Model file: https://cdn.mint.gg/owned-artifacts/24a574f958b4280c64db58d2b553ea1a0519cba985b7c06febe1c498bb6eaff4
- License: CC0 1.0 Universal.
- Format: GLB, approximately 1.8 MB, with embedded textures.
- Important: this source model is a static mesh and contains no skeletal rig or animation clips.
- Runtime behavior: the existing procedural arms, legs and tail remain visible and animated with this fallback.

## Offline behavior and safeguards

- Runtime: the model is loaded from the local `/models/` folder. No CDN request is made during gameplay.
- Build/setup: the first development or production build needs internet to fetch model assets. If the animated model cannot be discovered, the static model is attempted; if both downloads fail, the built-in procedural monkey remains available.
- The animated Capuchin uses its own Idle/Run/Walk node clips. Jump and slide gameplay states currently continue using the Run clip because the source does not provide dedicated jump or slide clips.
- Existing movement, swipe controls, collision rules, scoring, six regions, collectibles and save data are not intentionally changed.
