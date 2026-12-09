# Jungle Adventure Kids

A full-screen, third-person 3D jungle runner built with **React**, **TypeScript**, **Three.js (WebGL)**, **Tailwind CSS**, and **Web Audio API**. Designed for mobile touchscreens with zero on-screen control buttons — controlled entirely via natural touch swipe gestures (or desktop arrow keys / WASD).

---

## Controls

- **Touch / Drag Swipes (Full-Screen)**:
  - **Swipe Left**: Shift to the left lane (or take Secret Left Branch)
  - **Swipe Right**: Shift to the right lane
  - **Swipe Up**: Jump over logs, rocks, and broken bridge gaps
  - **Swipe Down**: Slide under low jungle branches, temple lintels, and cave stalactites (or fast-fall mid-air into a slide)
- **Desktop Keyboard**: `Arrow Keys` / `WASD` / `Space` to jump, `Esc` / `P` to pause.

---

## 6 Connected 3D World Regions

1. **Deep Green Jungle** — Sunlit rainforest canopy, curved dirt trails, mossy logs, and giant ferns.
2. **Waterfall Valley** — Cascading cliff waterfalls, wet cobblestones, river rapids, and secret branch paths.
3. **Ancient Wooden Bridge** — Elevated canyon suspension bridges with broken plank gaps to leap across.
4. **Mystery Cave** — Bioluminescent stone tunnels, glowing cyan crystals, and low stalactite arches.
5. **Ancient Temple** — Carved sandstone ruins, colonnades, low temple lintels, and stone pillars.
6. **Golden Jungle Valley** — Golden-hour skyways, golden temple arches, and bonus banana trails.

---

## Running & Building

```bash
npm install
npm run dev
```

Build production static bundle:

```bash
npm run build
```

For Android APK packaging with Capacitor:

```bash
npm run build
npx cap add android
npx cap sync android
npx cap open android
```
