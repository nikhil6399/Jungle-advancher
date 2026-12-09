import * as THREE from 'three';
import { JungleTextureSet } from './textures';
import {
  ObstacleKind,
  PowerUpType,
  RegionId,
} from './types';
import {
  CompiledSegment,
  CompiledWorldMap,
  LANE_OFFSET,
  PATH_WIDTH,
} from './worldMap';

export interface ActiveObstacleMesh {
  id: string;
  worldPos: THREE.Vector3;
  sWorld: number;
  lane: -1 | 0 | 1 | 'ALL';
  kind: ObstacleKind;
  mesh: THREE.Object3D;
}

export interface ActiveCollectibleMesh {
  id: string;
  basePos: THREE.Vector3;
  sWorld: number;
  lane: -1 | 0 | 1;
  kind: 'coin' | 'banana' | 'golden_banana';
  mesh: THREE.Object3D;
  collected: boolean;
}

export interface ActivePowerUpMesh {
  id: string;
  basePos: THREE.Vector3;
  sWorld: number;
  lane: -1 | 0 | 1;
  kind: PowerUpType;
  mesh: THREE.Object3D;
  collected: boolean;
}

export interface ActiveCheckpointMarker {
  sWorld: number;
  region: RegionId;
  label: string;
  mesh: THREE.Object3D;
}

export interface BuiltWorldScene {
  root: THREE.Group;
  obstacles: ActiveObstacleMesh[];
  collectibles: ActiveCollectibleMesh[];
  powerUps: ActivePowerUpMesh[];
  checkpoints: ActiveCheckpointMarker[];
  animatedWaterfalls: THREE.Mesh[];
  dispose: () => void;
}

export function buildWorldGeometry(
  map: CompiledWorldMap,
  textures: JungleTextureSet
): BuiltWorldScene {
  const root = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const texturesToDispose: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  // --- Shared Region Road Materials ---
  const roadMats: Record<RegionId, THREE.MeshStandardMaterial> = {
    DEEP_GREEN_JUNGLE: trackMat(
      new THREE.MeshStandardMaterial({ map: textures.junglePath, roughness: 0.88 })
    ),
    WATERFALL_VALLEY: trackMat(
      new THREE.MeshStandardMaterial({ map: textures.waterfallStone, roughness: 0.45, metalness: 0.08 })
    ),
    ANCIENT_BRIDGE: trackMat(
      new THREE.MeshStandardMaterial({ map: textures.woodPlank, roughness: 0.78 })
    ),
    MYSTERY_CAVE: trackMat(
      new THREE.MeshStandardMaterial({ map: textures.caveRock, roughness: 0.65, metalness: 0.12 })
    ),
    ANCIENT_TEMPLE: trackMat(
      new THREE.MeshStandardMaterial({ map: textures.templeStone, roughness: 0.75 })
    ),
    GOLDEN_VALLEY: trackMat(
      new THREE.MeshStandardMaterial({
        map: textures.goldenPath,
        roughness: 0.42,
        metalness: 0.25,
      })
    ),
  };

  const barkMat = trackMat(
    new THREE.MeshStandardMaterial({ map: textures.treeBark, roughness: 0.9 })
  );
  const foliageDarkMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.85 })
  );
  const foliageBrightMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.78 })
  );
  const foliageGoldMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.65 })
  );
  const stoneMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.85 })
  );
  const sandstoneMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xc29b59, roughness: 0.78 })
  );
  const goldMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      roughness: 0.22,
      metalness: 0.85,
      emissive: 0x422006,
      emissiveIntensity: 0.25,
    })
  );
  const bananaMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfde047,
      roughness: 0.45,
      emissive: 0x713f12,
      emissiveIntensity: 0.15,
    })
  );
  const crystalMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.75,
      roughness: 0.18,
      metalness: 0.2,
    })
  );
  const caveWallMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1e2547,
      roughness: 0.9,
      side: THREE.DoubleSide,
    })
  );
  const riverMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x0ea5e9,
      roughness: 0.15,
      metalness: 0.15,
      transparent: true,
      opacity: 0.82,
    })
  );
  const waterfallMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.waterfallFlow,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.3,
      roughness: 0.2,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
    })
  );

  // --- 1. Build Ribbon Path Geometry per Segment ---
  const halfW = PATH_WIDTH / 2;
  for (const cs of map.segments) {
    buildSegmentRibbon(cs, roadMats[cs.segment.region], root, trackGeo);

    // Bridge side railings & river water plane below bridges / waterfall valley
    if (cs.segment.kind === 'bridge' || cs.segment.kind === 'broken_bridge') {
      buildBridgeRailings(cs, barkMat, root, trackGeo);
    }
    if (cs.segment.hasRiverBelow) {
      const midSample = cs.samples[Math.floor(cs.samples.length / 2)];
      const riverGeo = trackGeo(new THREE.PlaneGeometry(54, cs.segment.length + 24));
      riverGeo.rotateX(-Math.PI / 2);
      const river = new THREE.Mesh(riverGeo, riverMat);
      river.position.set(midSample.x, midSample.y - 6.5, midSample.z);
      river.rotation.y = midSample.yaw;
      root.add(river);
    }

    // Mystery Cave Tunnel Arches & Glowing Crystals
    if (cs.segment.kind === 'tunnel') {
      buildCaveTunnel(cs, caveWallMat, crystalMat, root, trackGeo);
    }

    // Ancient Temple Pillars & Ruins
    if (cs.segment.region === 'ANCIENT_TEMPLE' || cs.segment.region === 'GOLDEN_VALLEY') {
      buildTemplePillars(
        cs,
        cs.segment.region === 'GOLDEN_VALLEY' ? goldMat : sandstoneMat,
        root,
        trackGeo
      );
    }

    // Floating directional chevron indicator before sharp 90° turns or secret branches
    if (cs.segment.turnDirection || cs.segment.isBranchOptional) {
      const promptS = Math.max(8, cs.segment.length - 14);
      const p = map.sampleAt(cs.startDist + promptS);
      const chevron = buildTurnChevron(
        cs.segment.turnDirection === 'RIGHT'
          ? 'RIGHT'
          : cs.segment.isBranchOptional
            ? 'LEFT'
            : 'LEFT',
        goldMat,
        trackGeo
      );
      chevron.position.copy(p.position).add(new THREE.Vector3(0, 2.7, 0));
      chevron.rotation.y = p.yaw;
      root.add(chevron);
    }
  }

  // --- 2. Instanced Jungle Trees, Palms, Rocks & Distant Mountain Ring ---
  const treePlacements: { x: number; y: number; z: number; scale: number; rot: number; golden: boolean }[] = [];
  const rockPlacements: { x: number; y: number; z: number; scale: number; rot: number }[] = [];
  const animatedWaterfalls: THREE.Mesh[] = [];

  for (const cs of map.segments) {
    const isTunnel = cs.segment.kind === 'tunnel';
    const isBridge = cs.segment.kind === 'bridge' || cs.segment.kind === 'broken_bridge';
    if (isTunnel || isBridge) continue;

    const step = 9;
    for (let s = 3; s < cs.segment.length - 3; s += step) {
      const sample = map.sampleAt(cs.startDist + s);
      [-1, 1].forEach((side) => {
        // Inner dense tree line + outer layered canopy
        for (let layer = 0; layer < 2; layer++) {
          const offsetOut = side * (halfW + 3.8 + layer * 7.5 + ((s * 7 + layer * 3) % 4));
          const px = sample.position.x + sample.right.x * offsetOut;
          const pz = sample.position.z + sample.right.z * offsetOut;
          const py = sample.position.y - terrainDropAtOffset(Math.abs(offsetOut) - halfW);
          treePlacements.push({
            x: px,
            y: py,
            z: pz,
            scale: 0.85 + ((s + layer * 5) % 6) * 0.14,
            rot: (s + layer) * 0.9,
            golden: cs.segment.region === 'GOLDEN_VALLEY',
          });
        }

        // Roadside rocks
        if (s % 18 === 3) {
          const rOut = side * (halfW + 1.8);
          rockPlacements.push({
            x: sample.position.x + sample.right.x * rOut,
            y: sample.position.y - terrainDropAtOffset(Math.abs(rOut) - halfW),
            z: sample.position.z + sample.right.z * rOut,
            scale: 0.7 + (s % 4) * 0.2,
            rot: s * 0.6,
          });
        }
      });

      // Cascading Waterfalls in Waterfall Valley
      if (cs.segment.hasWaterfallSide && s % 27 === 12) {
        const sides =
          cs.segment.hasWaterfallSide === 'BOTH'
            ? [-1, 1]
            : cs.segment.hasWaterfallSide === 'LEFT'
              ? [-1]
              : [1];
        for (const side of sides) {
          const wfGroup = new THREE.Group();
          const out = side * (halfW + 8.5);
          wfGroup.position.set(
            sample.position.x + sample.right.x * out,
            sample.position.y - 6,
            sample.position.z + sample.right.z * out
          );
          wfGroup.rotation.y = sample.yaw + (side === -1 ? Math.PI / 2 : -Math.PI / 2);

          // Cliff rock backing
          const cliffGeo = trackGeo(new THREE.BoxGeometry(10, 26, 4));
          const cliff = new THREE.Mesh(cliffGeo, stoneMat);
          cliff.position.set(0, 12, -2.5);
          wfGroup.add(cliff);

          // Animated Waterfall sheet
          const wfGeo = trackGeo(new THREE.PlaneGeometry(7.2, 24));
          const wfMesh = new THREE.Mesh(wfGeo, waterfallMat);
          wfMesh.position.set(0, 12, -0.3);
          wfGroup.add(wfMesh);
          animatedWaterfalls.push(wfMesh);
          root.add(wfGroup);
        }
      }
    }
  }

  // Natural terrain banks follow the winding track instead of leaving the road floating above a flat plane.
  const terrainCanvas = document.createElement('canvas');
  terrainCanvas.width = 512;
  terrainCanvas.height = 512;
  const terrainCtx = terrainCanvas.getContext('2d')!;
  terrainCtx.fillStyle = '#526b35';
  terrainCtx.fillRect(0, 0, 512, 512);
  let terrainSeed = 918273;
  const terrainRand = () => {
    terrainSeed = (terrainSeed * 16807) % 2147483647;
    return (terrainSeed - 1) / 2147483646;
  };
  for (let i = 0; i < 18000; i++) {
    const x = terrainRand() * 512;
    const y = terrainRand() * 512;
    const r = 0.5 + terrainRand() * 2.4;
    terrainCtx.fillStyle = terrainRand() > 0.48
      ? 'rgba(25,55,24,0.22)'
      : 'rgba(190,166,91,0.18)';
    terrainCtx.beginPath();
    terrainCtx.ellipse(x, y, r * 1.8, r, terrainRand() * Math.PI, 0, Math.PI * 2);
    terrainCtx.fill();
  }
  for (let i = 0; i < 900; i++) {
    const x = terrainRand() * 512;
    const y = terrainRand() * 512;
    terrainCtx.strokeStyle = 'rgba(170,190,105,0.22)';
    terrainCtx.lineWidth = 1;
    terrainCtx.beginPath();
    terrainCtx.moveTo(x, y);
    terrainCtx.lineTo(x + (terrainRand() - 0.5) * 4, y - 2 - terrainRand() * 5);
    terrainCtx.stroke();
  }
  const terrainTexture = new THREE.CanvasTexture(terrainCanvas);
  terrainTexture.colorSpace = THREE.SRGBColorSpace;
  terrainTexture.wrapS = THREE.RepeatWrapping;
  terrainTexture.wrapT = THREE.RepeatWrapping;
  terrainTexture.repeat.set(18, 18);
  terrainTexture.anisotropy = Math.min(8, textures.junglePath.anisotropy);
  texturesToDispose.push(terrainTexture);
  const terrainMat = trackMat(new THREE.MeshStandardMaterial({
    map: terrainTexture,
    color: 0xb0bd8a,
    roughness: 0.98,
    metalness: 0,
  }));

  const terrainOffsets = [halfW, halfW + 0.7, halfW + 4, halfW + 12, halfW + 28, halfW + 55, halfW + 92];
  const terrainDrops = [0.03, 0.12, 0.42, 1.05, 2.15, 4.15, 7.2];
  for (const cs of map.segments) {
    if (cs.segment.kind === 'bridge' || cs.segment.kind === 'broken_bridge' || cs.segment.kind === 'tunnel') continue;
    for (const side of [-1, 1]) {
      const positions: number[] = [];
      const uvs: number[] = [];
      const indices: number[] = [];
      for (let i = 0; i < cs.samples.length; i++) {
        const sm = cs.samples[i];
        const rightX = Math.cos(sm.yaw);
        const rightZ = -Math.sin(sm.yaw);
        for (let j = 0; j < terrainOffsets.length; j++) {
          const outward = terrainOffsets[j];
          const wave = Math.sin(sm.sLocal * 0.11 + j * 1.7 + side) * 0.12
            + Math.cos(sm.sLocal * 0.047 + j * 0.8) * 0.16;
          const x = sm.x + rightX * outward * side;
          const z = sm.z + rightZ * outward * side;
          const y = sm.y - terrainDrops[j] + wave * (j / (terrainOffsets.length - 1));
          positions.push(x, y, z);
          uvs.push(sm.sLocal * 0.035, j * 0.22);
          if (i < cs.samples.length - 1 && j < terrainOffsets.length - 1) {
            const a = i * terrainOffsets.length + j;
            const b = a + terrainOffsets.length;
            if (side === 1) {
              indices.push(a, a + 1, b, a + 1, b + 1, b);
            } else {
              indices.push(a, b, a + 1, a + 1, b, b + 1);
            }
          }
        }
      }
      const terrainGeo = trackGeo(new THREE.BufferGeometry());
      terrainGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      terrainGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      terrainGeo.setIndex(indices);
      terrainGeo.computeVertexNormals();
      const bank = new THREE.Mesh(terrainGeo, terrainMat);
      bank.receiveShadow = true;
      bank.frustumCulled = false;
      root.add(bank);
    }
  }

  // Build Instanced Trees (natural tapered trunks and softer layered leaf crowns)
  if (treePlacements.length > 0) {
    const trunkGeo = trackGeo(new THREE.CylinderGeometry(0.34, 0.82, 8.2, 9));
    trunkGeo.translate(0, 4.1, 0);
    const canopyLowGeo = trackGeo(new THREE.SphereGeometry(2.9, 10, 8));
    canopyLowGeo.translate(0, 7.9, 0);
    const canopyTopGeo = trackGeo(new THREE.SphereGeometry(2.15, 10, 8));
    canopyTopGeo.translate(0.35, 10.0, 0.15);

    const trunkInst = new THREE.InstancedMesh(trunkGeo, barkMat, treePlacements.length);
    const canopyLowInst = new THREE.InstancedMesh(
      canopyLowGeo,
      foliageDarkMat,
      treePlacements.length
    );
    const canopyTopInst = new THREE.InstancedMesh(
      canopyTopGeo,
      foliageBrightMat,
      treePlacements.length
    );

    const dummy = new THREE.Object3D();
    const color = new THREE.Color();

    treePlacements.forEach((tp, idx) => {
      dummy.position.set(tp.x, tp.y, tp.z);
      dummy.rotation.set(0, tp.rot, 0);
      dummy.scale.setScalar(tp.scale);
      dummy.updateMatrix();

      trunkInst.setMatrixAt(idx, dummy.matrix);
      const canopyLow = new THREE.Object3D();
      canopyLow.position.set(tp.x, tp.y, tp.z);
      canopyLow.rotation.y = tp.rot;
      canopyLow.scale.set(tp.scale * 1.16, tp.scale * 0.92, tp.scale * 1.12);
      canopyLow.updateMatrix();
      const canopyTop = new THREE.Object3D();
      canopyTop.position.set(tp.x, tp.y, tp.z);
      canopyTop.rotation.y = tp.rot + 0.35;
      canopyTop.scale.set(tp.scale * 1.04, tp.scale * 0.95, tp.scale);
      canopyTop.updateMatrix();
      canopyLowInst.setMatrixAt(idx, canopyLow.matrix);
      canopyTopInst.setMatrixAt(idx, canopyTop.matrix);

      if (tp.golden) {
        color.setHex(idx % 2 === 0 ? 0xf59e0b : 0x65a30d);
      } else {
        color.setHSL(0.35 + ((idx % 5) - 2) * 0.015, 0.65, 0.38 + (idx % 3) * 0.06);
      }
      canopyTopInst.setColorAt(idx, color);
      canopyLowInst.setColorAt(idx, color.clone().multiplyScalar(0.72));
    });

    trunkInst.instanceMatrix.needsUpdate = true;
    canopyLowInst.instanceMatrix.needsUpdate = true;
    canopyTopInst.instanceMatrix.needsUpdate = true;
    if (canopyLowInst.instanceColor) canopyLowInst.instanceColor.needsUpdate = true;
    if (canopyTopInst.instanceColor) canopyTopInst.instanceColor.needsUpdate = true;
    trunkInst.computeBoundingSphere();
    canopyLowInst.computeBoundingSphere();
    canopyTopInst.computeBoundingSphere();
    trunkInst.frustumCulled = false;
    canopyLowInst.frustumCulled = false;
    canopyTopInst.frustumCulled = false;

    root.add(trunkInst, canopyLowInst, canopyTopInst);
  }

  // Instanced Roadside Rocks
  if (rockPlacements.length > 0) {
    const rGeo = trackGeo(new THREE.IcosahedronGeometry(1.05, 1));
    const rInst = new THREE.InstancedMesh(rGeo, stoneMat, rockPlacements.length);
    const dummy = new THREE.Object3D();
    rockPlacements.forEach((rp, idx) => {
      dummy.position.set(rp.x, rp.y + 0.35, rp.z);
      dummy.rotation.set(rp.rot * 0.2, rp.rot, 0);
      dummy.scale.set(rp.scale * 1.2, rp.scale * 0.85, rp.scale);
      dummy.updateMatrix();
      rInst.setMatrixAt(idx, dummy.matrix);
    });
    rInst.instanceMatrix.needsUpdate = true;
    rInst.computeBoundingSphere();
    rInst.frustumCulled = false;
    root.add(rInst);
  }

  // Distant Mountain Ring + Lush Terrain Ground Plane
  const floorGeo = trackGeo(new THREE.PlaneGeometry(2200, 2200));
  floorGeo.rotateX(-Math.PI / 2);
  const floorMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x263c25, roughness: 1, metalness: 0 })
  );
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.position.set(160, -52, -180);
  root.add(floor);

  const mtGeo = trackGeo(new THREE.ConeGeometry(48, 82, 6));
  const mtMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1f5c4a, roughness: 0.92 })
  );
  const mtInst = new THREE.InstancedMesh(mtGeo, mtMat, 18);
  const mtDummy = new THREE.Object3D();
  for (let m = 0; m < 18; m++) {
    const ang = (m / 18) * Math.PI * 2;
    const rad = 430 + (m % 3) * 45;
    mtDummy.position.set(180 + Math.cos(ang) * rad, 18, -180 + Math.sin(ang) * rad);
    mtDummy.rotation.y = m * 0.7;
    mtDummy.scale.set(1.2, 0.8 + (m % 4) * 0.25, 1.2);
    mtDummy.updateMatrix();
    mtInst.setMatrixAt(m, mtDummy.matrix);
  }
  mtInst.instanceMatrix.needsUpdate = true;
  mtInst.computeBoundingSphere();
  mtInst.frustumCulled = false;
  root.add(mtInst);

  // --- 3. Obstacles, Collectibles, Power-Ups & Checkpoints ---
  const obstacles: ActiveObstacleMesh[] = [];
  const collectibles: ActiveCollectibleMesh[] = [];
  const powerUps: ActivePowerUpMesh[] = [];
  const checkpoints: ActiveCheckpointMarker[] = [];

  // Shared collectible geometries
  const coinGeo = trackGeo(new THREE.CylinderGeometry(0.42, 0.42, 0.12, 16));
  coinGeo.rotateX(Math.PI / 2);
  const bananaCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.34, 0.28, 0),
    new THREE.Vector3(0.04, 0.04, 0),
    new THREE.Vector3(0.28, -0.32, 0),
  ]);
  const bananaGeo = trackGeo(new THREE.TubeGeometry(bananaCurve, 10, 0.11, 8, false));

  for (const cs of map.segments) {
    // Checkpoint Archways
    if (cs.segment.isCheckpoint) {
      const p = map.sampleAt(cs.startDist + 5);
      const cpArch = buildCheckpointArch(goldMat, foliageGoldMat, trackGeo);
      cpArch.position.copy(p.position);
      cpArch.rotation.y = p.yaw;
      root.add(cpArch);
      checkpoints.push({
        sWorld: cs.startDist + 5,
        region: cs.segment.region,
        label: cs.segment.checkpointLabel ?? cs.segment.region,
        mesh: cpArch,
      });
    }

    // Obstacles
    for (const obs of cs.segment.obstacles) {
      const sWorld = cs.startDist + obs.sLocal;
      const p = map.sampleAt(sWorld);
      const xLane = obs.lane === 'ALL' ? 0 : obs.lane * LANE_OFFSET;
      const worldPos = p.position.clone().addScaledVector(p.right, xLane);

      const obsObj = buildObstacleMesh(
        obs.kind,
        barkMat,
        stoneMat,
        crystalMat,
        sandstoneMat,
        foliageDarkMat,
        trackGeo
      );
      obsObj.position.copy(worldPos);
      obsObj.rotation.y = p.yaw;
      root.add(obsObj);

      obstacles.push({
        id: obs.id,
        worldPos,
        sWorld,
        lane: obs.lane,
        kind: obs.kind,
        mesh: obsObj,
      });
    }

    // Collectibles
    for (const col of cs.segment.collectibles) {
      const sWorld = cs.startDist + col.sLocal;
      const p = map.sampleAt(sWorld);
      const worldPos = p.position
        .clone()
        .addScaledVector(p.right, col.lane * LANE_OFFSET)
        .add(new THREE.Vector3(0, col.yOffset, 0));

      const mesh =
        col.kind === 'coin'
          ? new THREE.Mesh(coinGeo, goldMat)
          : new THREE.Mesh(bananaGeo, col.kind === 'golden_banana' ? goldMat : bananaMat);
      mesh.position.copy(worldPos);
      mesh.castShadow = true;
      root.add(mesh);

      collectibles.push({
        id: col.id,
        basePos: worldPos,
        sWorld,
        lane: col.lane,
        kind: col.kind,
        mesh,
        collected: false,
      });
    }

    // Power-Ups
    for (const pu of cs.segment.powerUps) {
      const sWorld = cs.startDist + pu.sLocal;
      const p = map.sampleAt(sWorld);
      const worldPos = p.position
        .clone()
        .addScaledVector(p.right, pu.lane * LANE_OFFSET)
        .add(new THREE.Vector3(0, 1.15, 0));

      const puMesh = buildPowerUpOrb(pu.kind, trackGeo, trackMat);
      puMesh.position.copy(worldPos);
      root.add(puMesh);

      powerUps.push({
        id: pu.id,
        basePos: worldPos,
        sWorld,
        lane: pu.lane,
        kind: pu.kind,
        mesh: puMesh,
        collected: false,
      });
    }
  }

  return {
    root,
    obstacles,
    collectibles,
    powerUps,
    checkpoints,
    animatedWaterfalls,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      texturesToDispose.forEach((t) => t.dispose());
    },
  };
}

function terrainDropAtOffset(distanceFromPathEdge: number): number {
  const offsets = [0, 0.7, 4, 12, 28, 55, 92];
  const drops = [0.03, 0.12, 0.42, 1.05, 2.15, 4.15, 7.2];
  const d = Math.max(0, distanceFromPathEdge);
  for (let i = 0; i < offsets.length - 1; i++) {
    if (d <= offsets[i + 1]) {
      const t = (d - offsets[i]) / (offsets[i + 1] - offsets[i]);
      return THREE.MathUtils.lerp(drops[i], drops[i + 1], t);
    }
  }
  return drops[drops.length - 1];
}

function buildSegmentRibbon(
  cs: CompiledSegment,
  mat: THREE.Material,
  root: THREE.Group,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T
): void {
  const samples = cs.samples;
  const halfW = PATH_WIDTH / 2;
  const isBroken = cs.segment.kind === 'broken_bridge';
  const gapCenter = cs.segment.length * 0.52;

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i < samples.length; i++) {
    const sm = samples[i];
    const rx = Math.cos(sm.yaw);
    const rz = -Math.sin(sm.yaw);

    // Top-left, Top-right vertices
    positions.push(
      sm.x - rx * halfW,
      sm.y,
      sm.z - rz * halfW,
      sm.x + rx * halfW,
      sm.y,
      sm.z + rz * halfW
    );
    const vCoord = sm.sLocal * 0.25;
    uvs.push(0, vCoord, 1, vCoord);

    if (i < samples.length - 1) {
      // Leave a genuine visual gap in broken bridges!
      const midS = (sm.sLocal + samples[i + 1].sLocal) * 0.5;
      if (isBroken && Math.abs(midS - gapCenter) < 2.2) {
        continue;
      }
      const row = i * 2;
      indices.push(row, row + 1, row + 2, row + 1, row + 3, row + 2);
    }
  }

  const geo = trackGeo(new THREE.BufferGeometry());
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  root.add(mesh);

  // Add side embankment skirts so ground never looks paper-thin
  if (cs.segment.kind !== 'bridge' && cs.segment.kind !== 'broken_bridge') {
    const skirtPos: number[] = [];
    const skirtIdx: number[] = [];
    for (let i = 0; i < samples.length; i++) {
      const sm = samples[i];
      const rx = Math.cos(sm.yaw);
      const rz = -Math.sin(sm.yaw);
      skirtPos.push(
        sm.x - rx * halfW,
        sm.y,
        sm.z - rz * halfW,
        sm.x - rx * (halfW + 0.7),
        sm.y - 0.12,
        sm.z - rz * (halfW + 0.7),
        sm.x + rx * halfW,
        sm.y,
        sm.z + rz * halfW,
        sm.x + rx * (halfW + 0.7),
        sm.y - 0.12,
        sm.z + rz * (halfW + 0.7)
      );
      if (i < samples.length - 1) {
        const b = i * 4;
        const n = (i + 1) * 4;
        skirtIdx.push(b, b + 1, n, b + 1, n + 1, n);
        skirtIdx.push(b + 2, n + 2, b + 3, b + 3, n + 2, n + 3);
      }
    }
    const sGeo = trackGeo(new THREE.BufferGeometry());
    sGeo.setAttribute('position', new THREE.Float32BufferAttribute(skirtPos, 3));
    sGeo.setIndex(skirtIdx);
    sGeo.computeVertexNormals();
    const sMat = mat;
    const sMesh = new THREE.Mesh(sGeo, sMat);
    root.add(sMesh);
  }
}

function buildBridgeRailings(
  cs: CompiledSegment,
  woodMat: THREE.Material,
  root: THREE.Group,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T
): void {
  const postGeo = trackGeo(new THREE.CylinderGeometry(0.14, 0.16, 1.5, 6));
  const halfW = PATH_WIDTH / 2 - 0.15;
  for (let i = 0; i < cs.samples.length; i += 3) {
    const sm = cs.samples[i];
    const rx = Math.cos(sm.yaw);
    const rz = -Math.sin(sm.yaw);
    [-1, 1].forEach((side) => {
      const post = new THREE.Mesh(postGeo, woodMat);
      post.position.set(sm.x + rx * halfW * side, sm.y + 0.75, sm.z + rz * halfW * side);
      root.add(post);
    });
  }
}

function buildCaveTunnel(
  cs: CompiledSegment,
  caveMat: THREE.Material,
  crystalMat: THREE.Material,
  root: THREE.Group,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T
): void {
  const archGeo = trackGeo(new THREE.TorusGeometry(4.6, 0.95, 7, 14, Math.PI));
  const crystalGeo = trackGeo(new THREE.ConeGeometry(0.32, 1.5, 5));

  for (let i = 0; i < cs.samples.length; i += 4) {
    const sm = cs.samples[i];
    const arch = new THREE.Mesh(archGeo, caveMat);
    arch.position.set(sm.x, sm.y + 0.2, sm.z);
    arch.rotation.y = sm.yaw;
    root.add(arch);

    if (i % 8 === 0) {
      const rx = Math.cos(sm.yaw);
      const rz = -Math.sin(sm.yaw);
      [-1, 1].forEach((side) => {
        const cr = new THREE.Mesh(crystalGeo, crystalMat);
        cr.position.set(sm.x + rx * 3.8 * side, sm.y + 2.2, sm.z + rz * 3.8 * side);
        cr.rotation.z = side * 0.45;
        root.add(cr);
      });
    }
  }
}

function buildTemplePillars(
  cs: CompiledSegment,
  mat: THREE.Material,
  root: THREE.Group,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T
): void {
  const pillarGeo = trackGeo(new THREE.BoxGeometry(0.95, 5.2, 0.95));
  const capGeo = trackGeo(new THREE.BoxGeometry(1.4, 0.5, 1.4));
  const halfW = PATH_WIDTH / 2 + 0.8;

  for (let i = 3; i < cs.samples.length - 3; i += 6) {
    const sm = cs.samples[i];
    const rx = Math.cos(sm.yaw);
    const rz = -Math.sin(sm.yaw);
    [-1, 1].forEach((side) => {
      const p = new THREE.Mesh(pillarGeo, mat);
      p.position.set(sm.x + rx * halfW * side, sm.y + 2.6, sm.z + rz * halfW * side);
      p.rotation.y = sm.yaw;
      p.castShadow = true;
      const cap = new THREE.Mesh(capGeo, mat);
      cap.position.y = 2.6;
      p.add(cap);
      root.add(p);
    });
  }
}

function buildCheckpointArch(
  goldMat: THREE.Material,
  accentMat: THREE.Material,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T
): THREE.Group {
  const g = new THREE.Group();
  const colGeo = trackGeo(new THREE.CylinderGeometry(0.35, 0.45, 5.2, 10));
  const beamGeo = trackGeo(new THREE.BoxGeometry(8.6, 0.85, 0.9));

  [-1, 1].forEach((side) => {
    const c = new THREE.Mesh(colGeo, goldMat);
    c.position.set(side * 3.9, 2.6, 0);
    c.castShadow = true;
    g.add(c);
  });

  const beam = new THREE.Mesh(beamGeo, accentMat);
  beam.position.set(0, 5.1, 0);
  beam.castShadow = true;
  g.add(beam);

  return g;
}

function buildTurnChevron(
  dir: 'LEFT' | 'RIGHT',
  mat: THREE.Material,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T
): THREE.Group {
  const g = new THREE.Group();
  const barGeo = trackGeo(new THREE.BoxGeometry(0.9, 0.24, 0.24));
  const top = new THREE.Mesh(barGeo, mat);
  top.position.y = 0.24;
  top.rotation.z = dir === 'RIGHT' ? -0.6 : 0.6;
  const bot = new THREE.Mesh(barGeo, mat);
  bot.position.y = -0.24;
  bot.rotation.z = dir === 'RIGHT' ? 0.6 : -0.6;
  g.add(top, bot);
  return g;
}

function buildObstacleMesh(
  kind: ObstacleKind,
  barkMat: THREE.Material,
  stoneMat: THREE.Material,
  crystalMat: THREE.Material,
  sandstoneMat: THREE.Material,
  foliageMat: THREE.Material,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T
): THREE.Group {
  const g = new THREE.Group();

  if (kind === 'broken_gap') {
    // Visual danger warning planks on gap edges (collision handles falling)
    return g;
  }

  if (kind === 'rock') {
    const r = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.95, 0)), stoneMat);
    r.position.y = 0.72;
    r.scale.set(1.15, 0.85, 1.0);
    r.castShadow = true;
    g.add(r);
  } else if (kind === 'crystal_cluster') {
    [-0.35, 0, 0.35].forEach((ox, idx) => {
      const c = new THREE.Mesh(
        trackGeo(new THREE.ConeGeometry(0.32, 1.55 + (idx === 1 ? 0.45 : 0), 6)),
        crystalMat
      );
      c.position.set(ox, 0.75, 0);
      c.rotation.z = ox * 0.4;
      c.castShadow = true;
      g.add(c);
    });
  } else if (kind === 'totem_pillar') {
    const p = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.65, 0.75, 2.7, 10)), sandstoneMat);
    p.position.y = 1.35;
    p.castShadow = true;
    g.add(p);
  } else if (kind === 'log_jump') {
    const log = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.55, 0.55, PATH_WIDTH - 0.6, 12)),
      barkMat
    );
    log.rotation.z = Math.PI / 2;
    log.position.y = 0.55;
    log.castShadow = true;
    g.add(log);
  } else {
    // Overhead Slide Obstacle (low_branch_slide | temple_lintel_slide | cave_stalactite_slide)
    const isTemple = kind === 'temple_lintel_slide';
    const isCave = kind === 'cave_stalactite_slide';
    const postMat = isTemple ? sandstoneMat : isCave ? crystalMat : barkMat;
    const beamMat = isTemple ? sandstoneMat : isCave ? stoneMat : foliageMat;

    const postGeo = trackGeo(new THREE.CylinderGeometry(0.32, 0.38, 3.3, 8));
    [-1, 1].forEach((side) => {
      const post = new THREE.Mesh(postGeo, postMat);
      post.position.set(side * (PATH_WIDTH / 2 - 0.35), 1.65, 0);
      post.castShadow = true;
      g.add(post);
    });

    const beam = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(PATH_WIDTH - 0.4, 1.45, 0.9)),
      beamMat
    );
    beam.position.y = 2.05; // Bottom is at y = 1.32 -> Standing monkey (1.65m) hits, Sliding monkey (0.75m) clears cleanly!
    beam.castShadow = true;
    g.add(beam);
  }

  return g;
}

function buildPowerUpOrb(
  kind: PowerUpType,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T
): THREE.Group {
  const g = new THREE.Group();
  const color = kind === 'MAGNET' ? 0xec4899 : kind === 'SHIELD' ? 0x10b981 : 0xf59e0b;

  const core = new THREE.Mesh(
    trackGeo(new THREE.OctahedronGeometry(0.45, 0)),
    trackMat(
      new THREE.MeshStandardMaterial({
        color,
        emissive: color,
        emissiveIntensity: 0.65,
        roughness: 0.2,
        metalness: 0.6,
      })
    )
  );
  const ring = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.68, 0.06, 8, 24)),
    trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: color,
        emissiveIntensity: 0.4,
        roughness: 0.2,
      })
    )
  );
  g.add(core, ring);
  return g;
}
