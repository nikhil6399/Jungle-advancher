import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export interface MonkeyRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  headGroup: THREE.Group;
  armL: THREE.Group;
  armR: THREE.Group;
  legL: THREE.Group;
  legR: THREE.Group;
  tailBase: THREE.Group;
  tailMid: THREE.Group;
  tailTip: THREE.Group;
  bandanaTail: THREE.Mesh;
  shieldOrb: THREE.Mesh;
  contactShadow: THREE.Mesh;
  animationMixer: THREE.AnimationMixer | null;
  animationActions: Record<string, THREE.AnimationAction>;
  activeAnimation: string | null;
  dispose: () => void;
}

export type MonkeyPoseMode = 'IDLE' | 'RUN' | 'JUMP' | 'SLIDE' | 'CELEBRATE';

export function createMonkeyRig(): MonkeyRig {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  bodyPivot.position.y = 0.85;
  root.add(bodyPivot);

  const furMat = new THREE.MeshStandardMaterial({
    color: 0x8b5225,
    roughness: 0.78,
    metalness: 0.04,
  });
  const darkFurMat = new THREE.MeshStandardMaterial({
    color: 0x5c3314,
    roughness: 0.85,
    metalness: 0.02,
  });
  const creamMat = new THREE.MeshStandardMaterial({
    color: 0xfad3aa,
    roughness: 0.65,
    metalness: 0.02,
  });
  const bandanaMat = new THREE.MeshStandardMaterial({
    color: 0x22c55e,
    roughness: 0.55,
    metalness: 0.05,
  });
  const eyeWhiteMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.2,
    metalness: 0.05,
  });
  const eyePupilMat = new THREE.MeshStandardMaterial({
    color: 0x1b0f07,
    roughness: 0.12,
    metalness: 0.1,
  });
  const noseMat = new THREE.MeshStandardMaterial({
    color: 0x45220c,
    roughness: 0.4,
  });

  const geometries: THREE.BufferGeometry[] = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };

  // --- Torso ---
  const torsoGeo = trackGeo(new THREE.SphereGeometry(0.42, 20, 16));
  torsoGeo.scale(0.95, 1.15, 0.85);
  const torso = new THREE.Mesh(torsoGeo, furMat);
  torso.position.y = 0.08;
  torso.castShadow = true;
  bodyPivot.add(torso);

  // Cream Belly Patch
  const bellyGeo = trackGeo(new THREE.SphereGeometry(0.32, 16, 14));
  bellyGeo.scale(0.85, 1.05, 0.52);
  const belly = new THREE.Mesh(bellyGeo, creamMat);
  belly.position.set(0, 0.06, -0.22); // -Z is forward direction!
  bodyPivot.add(belly);

  // Explorer Leaf-Green Bandana Collar + Back Knot Tails (super visible from chase cam!)
  const collarGeo = trackGeo(new THREE.TorusGeometry(0.32, 0.075, 10, 24));
  collarGeo.rotateX(Math.PI / 2);
  const collar = new THREE.Mesh(collarGeo, bandanaMat);
  collar.position.y = 0.48;
  collar.castShadow = true;
  bodyPivot.add(collar);

  const bandanaTailGeo = trackGeo(new THREE.ConeGeometry(0.11, 0.44, 6));
  bandanaTailGeo.rotateX(Math.PI * 0.65);
  const bandanaTail = new THREE.Mesh(bandanaTailGeo, bandanaMat);
  bandanaTail.position.set(0.06, 0.44, 0.36);
  bandanaTail.castShadow = true;
  bodyPivot.add(bandanaTail);

  // --- Head Group ---
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.72, -0.04);
  bodyPivot.add(headGroup);

  const headGeo = trackGeo(new THREE.SphereGeometry(0.44, 22, 18));
  const head = new THREE.Mesh(headGeo, furMat);
  head.castShadow = true;
  headGroup.add(head);

  // Face Mask & Muzzle (facing -Z)
  const faceUpperGeo = trackGeo(new THREE.SphereGeometry(0.31, 16, 14));
  faceUpperGeo.scale(1.05, 0.82, 0.6);
  const faceUpper = new THREE.Mesh(faceUpperGeo, creamMat);
  faceUpper.position.set(0, 0.03, -0.27);
  headGroup.add(faceUpper);

  const muzzleGeo = trackGeo(new THREE.SphereGeometry(0.28, 16, 12));
  muzzleGeo.scale(1.02, 0.72, 0.68);
  const muzzle = new THREE.Mesh(muzzleGeo, creamMat);
  muzzle.position.set(0, -0.14, -0.3);
  headGroup.add(muzzle);

  // Big Rounded Ears (clearly visible from behind!)
  const earOuterGeo = trackGeo(new THREE.CylinderGeometry(0.18, 0.18, 0.07, 16));
  earOuterGeo.rotateX(Math.PI / 2);
  const earInnerGeo = trackGeo(new THREE.CylinderGeometry(0.11, 0.11, 0.08, 14));
  earInnerGeo.rotateX(Math.PI / 2);

  [-1, 1].forEach((side) => {
    const ear = new THREE.Group();
    ear.position.set(side * 0.43, 0.04, 0.02);
    ear.rotation.y = side * -0.28;
    const outer = new THREE.Mesh(earOuterGeo, furMat);
    outer.castShadow = true;
    const inner = new THREE.Mesh(earInnerGeo, creamMat);
    inner.position.z = -0.01;
    ear.add(outer, inner);
    headGroup.add(ear);
  });

  // Cute Top Hair Tuft
  const tuftGeo = trackGeo(new THREE.ConeGeometry(0.11, 0.26, 8));
  const tuft1 = new THREE.Mesh(tuftGeo, darkFurMat);
  tuft1.position.set(0, 0.46, 0.02);
  tuft1.rotation.x = 0.25;
  const tuft2 = new THREE.Mesh(tuftGeo, darkFurMat);
  tuft2.scale.setScalar(0.75);
  tuft2.position.set(-0.08, 0.42, 0.06);
  tuft2.rotation.z = 0.45;
  headGroup.add(tuft1, tuft2);

  // Eyes & Nose
  const eyeGeo = trackGeo(new THREE.SphereGeometry(0.085, 12, 10));
  const pupilGeo = trackGeo(new THREE.SphereGeometry(0.056, 10, 10));
  [-1, 1].forEach((side) => {
    const ew = new THREE.Mesh(eyeGeo, eyeWhiteMat);
    ew.position.set(side * 0.14, 0.08, -0.39);
    const ep = new THREE.Mesh(pupilGeo, eyePupilMat);
    ep.position.set(side * 0.14, 0.08, -0.44);
    headGroup.add(ew, ep);
  });

  const noseGeo = trackGeo(new THREE.SphereGeometry(0.06, 10, 8));
  noseGeo.scale(1.2, 0.8, 0.8);
  const nose = new THREE.Mesh(noseGeo, noseMat);
  nose.position.set(0, -0.05, -0.47);
  headGroup.add(nose);

  // --- Articulated Arms ---
  const armGeo = trackGeo(new THREE.CapsuleGeometry(0.105, 0.34, 6, 10));
  const pawGeo = trackGeo(new THREE.SphereGeometry(0.115, 10, 10));

  const buildArm = (side: number) => {
    const g = new THREE.Group();
    g.position.set(side * 0.41, 0.32, 0);
    const limb = new THREE.Mesh(armGeo, furMat);
    limb.position.y = -0.22;
    limb.castShadow = true;
    const paw = new THREE.Mesh(pawGeo, creamMat);
    paw.position.y = -0.45;
    paw.castShadow = true;
    g.add(limb, paw);
    bodyPivot.add(g);
    return g;
  };
  const armL = buildArm(-1);
  const armR = buildArm(1);

  // --- Articulated Legs ---
  const legGeo = trackGeo(new THREE.CapsuleGeometry(0.125, 0.32, 6, 10));
  const footGeo = trackGeo(new THREE.SphereGeometry(0.14, 12, 10));
  footGeo.scale(0.95, 0.65, 1.35);

  const buildLeg = (side: number) => {
    const g = new THREE.Group();
    g.position.set(side * 0.21, -0.28, 0);
    const limb = new THREE.Mesh(legGeo, darkFurMat);
    limb.position.y = -0.22;
    limb.castShadow = true;
    const foot = new THREE.Mesh(footGeo, creamMat);
    foot.position.set(0, -0.47, -0.07);
    foot.castShadow = true;
    g.add(limb, foot);
    bodyPivot.add(g);
    return g;
  };
  const legL = buildLeg(-1);
  const legR = buildLeg(1);

  // --- 3-Segment Expressive Curling Tail (+Z points behind monkey!) ---
  const tailSegGeo = trackGeo(new THREE.CapsuleGeometry(0.065, 0.34, 6, 8));
  const tailBase = new THREE.Group();
  tailBase.position.set(0, -0.18, 0.32);
  bodyPivot.add(tailBase);

  const t1 = new THREE.Mesh(tailSegGeo, furMat);
  t1.rotation.x = Math.PI * 0.35;
  t1.position.set(0, 0.1, 0.16);
  t1.castShadow = true;
  tailBase.add(t1);

  const tailMid = new THREE.Group();
  tailMid.position.set(0, 0.22, 0.34);
  tailBase.add(tailMid);

  const t2 = new THREE.Mesh(tailSegGeo, furMat);
  t2.rotation.x = Math.PI * 0.12;
  t2.position.set(0, 0.18, 0.08);
  t2.castShadow = true;
  tailMid.add(t2);

  const tailTip = new THREE.Group();
  tailTip.position.set(0, 0.38, 0.12);
  tailMid.add(tailTip);

  const t3 = new THREE.Mesh(tailSegGeo, darkFurMat);
  t3.rotation.x = -Math.PI * 0.35;
  t3.position.set(0, 0.12, -0.12);
  tailTip.add(t3);

  // --- Translucent Shield Bubble ---
  const shieldGeo = trackGeo(new THREE.SphereGeometry(1.12, 20, 16));
  const shieldMat = new THREE.MeshStandardMaterial({
    color: 0x34d399,
    emissive: 0x10b981,
    emissiveIntensity: 0.45,
    transparent: true,
    opacity: 0.3,
    roughness: 0.15,
    depthWrite: false,
  });
  const shieldOrb = new THREE.Mesh(shieldGeo, shieldMat);
  shieldOrb.position.y = 0.95;
  shieldOrb.visible = false;
  root.add(shieldOrb);

  // --- Soft Ground Contact Shadow ---
  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = 64;
  shadowCanvas.height = 64;
  const sctx = shadowCanvas.getContext('2d')!;
  const sgrad = sctx.createRadialGradient(32, 32, 4, 32, 32, 30);
  sgrad.addColorStop(0, 'rgba(10, 20, 12, 0.55)');
  sgrad.addColorStop(1, 'rgba(10, 20, 12, 0)');
  sctx.fillStyle = sgrad;
  sctx.fillRect(0, 0, 64, 64);
  const shadowTex = new THREE.CanvasTexture(shadowCanvas);

  const shadowGeo = trackGeo(new THREE.PlaneGeometry(1.45, 1.45));
  shadowGeo.rotateX(-Math.PI / 2);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    depthWrite: false,
  });
  const contactShadow = new THREE.Mesh(shadowGeo, shadowMat);
  contactShadow.position.y = 0.03;
  root.add(contactShadow);

  const rig: MonkeyRig = {
    root,
    bodyPivot,
    headGroup,
    armL,
    armR,
    legL,
    legR,
    tailBase,
    tailMid,
    tailTip,
    bandanaTail,
    shieldOrb,
    contactShadow,
    animationMixer: null,
    animationActions: {},
    activeAnimation: null,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      furMat.dispose();
      darkFurMat.dispose();
      creamMat.dispose();
      bandanaMat.dispose();
      eyeWhiteMat.dispose();
      eyePupilMat.dispose();
      noseMat.dispose();
      shieldMat.dispose();
      shadowMat.dispose();
      shadowTex.dispose();
      rig.animationMixer?.stopAllAction();
    },
  };

  // Prefer the animated, node-rigged Capuchin. If it is unavailable, the
  // previous detailed static model and then the procedural model remain fallbacks.
  void attachRealisticMonkey(rig, bodyPivot, [armL, armR, legL, legR, tailBase, tailMid, tailTip]);
  return rig;
}

export function updateMonkeyAnimation(
  rig: MonkeyRig,
  mode: MonkeyPoseMode,
  elapsed: number,
  speedRatio: number,
  laneRoll: number,
  jumpHeightAbovePath: number,
  dt: number
): void {
  const k = Math.min(1, dt * 16);

  // A real quadruped model owns its own node animation clips. Keep the
  // original procedural animation only when no animated asset was loaded.
  if (rig.animationMixer && Object.keys(rig.animationActions).length) {
    const wanted = mode === 'IDLE' || mode === 'CELEBRATE' ? 'idle' : 'run';
    const selected = rig.animationActions[wanted]
      ? wanted
      : rig.animationActions.run ? 'run'
      : rig.animationActions.walk ? 'walk'
      : rig.animationActions.idle ? 'idle' : null;
    const next = selected ? rig.animationActions[selected] : undefined;
    if (next && selected && rig.activeAnimation !== selected) {
      const current = rig.activeAnimation ? rig.animationActions[rig.activeAnimation] : undefined;
      next.reset().fadeIn(0.18).play();
      current?.fadeOut(0.18);
      rig.activeAnimation = selected;
    }
    rig.animationMixer.update(dt);
    const shadowScale = Math.max(0.38, 1 - jumpHeightAbovePath * 0.25);
    rig.contactShadow.scale.setScalar(shadowScale);
    rig.contactShadow.position.y = -jumpHeightAbovePath + 0.03;
    rig.bodyPivot.rotation.z = THREE.MathUtils.lerp(rig.bodyPivot.rotation.z, laneRoll, k);
    if (rig.shieldOrb.visible) {
      rig.shieldOrb.rotation.y += dt * 1.6;
      const pulse = 1 + Math.sin(elapsed * 5) * 0.04;
      rig.shieldOrb.scale.setScalar(pulse);
    }
    return;
  }

  // Contact shadow shrinks smoothly as monkey leaps upward
  const shadowScale = Math.max(0.38, 1 - jumpHeightAbovePath * 0.25);
  rig.contactShadow.scale.setScalar(shadowScale);
  rig.contactShadow.position.y = -jumpHeightAbovePath + 0.03;

  let targetBodyY = 0.85;
  let targetPitch = 0;
  let armLX = 0;
  let armRX = 0;
  let legLX = 0;
  let legRX = 0;
  let tailWag = Math.sin(elapsed * 4) * 0.3;

  if (mode === 'RUN') {
    const freq = 10 + speedRatio * 5;
    const phase = elapsed * freq;
    targetBodyY = 0.85 + Math.abs(Math.sin(phase)) * 0.14;
    targetPitch = 0.22; // Athletic forward sprint lean
    legLX = Math.sin(phase) * 0.88;
    legRX = -Math.sin(phase) * 0.88;
    armLX = -Math.sin(phase) * 0.85;
    armRX = Math.sin(phase) * 0.85;
    tailWag = Math.sin(phase * 0.5) * 0.45;
    rig.bandanaTail.rotation.x = Math.sin(phase * 1.4) * 0.22;
  } else if (mode === 'JUMP') {
    targetBodyY = 0.92;
    targetPitch = -0.08;
    armLX = -2.35;
    armRX = -2.15;
    legLX = 0.65;
    legRX = -0.35;
    tailWag = Math.sin(elapsed * 10) * 0.35;
  } else if (mode === 'SLIDE') {
    targetBodyY = 0.38;
    targetPitch = 1.08; // Low forward dive/slide under overhead branches & beams
    armLX = 0.9;
    armRX = 0.9;
    legLX = -0.7;
    legRX = -0.5;
    tailWag = 0.15;
  } else if (mode === 'CELEBRATE') {
    targetBodyY = 0.85 + Math.abs(Math.sin(elapsed * 6)) * 0.35;
    armLX = -2.5;
    armRX = -2.5 + Math.sin(elapsed * 12) * 0.4;
    tailWag = Math.sin(elapsed * 8) * 0.6;
  } else {
    // IDLE
    targetBodyY = 0.85 + Math.sin(elapsed * 3) * 0.05;
    armLX = Math.sin(elapsed * 3) * 0.1;
    armRX = -Math.sin(elapsed * 3) * 0.1;
  }

  rig.bodyPivot.position.y = THREE.MathUtils.lerp(rig.bodyPivot.position.y, targetBodyY, k);
  rig.bodyPivot.rotation.x = THREE.MathUtils.lerp(rig.bodyPivot.rotation.x, targetPitch, k);
  rig.bodyPivot.rotation.z = THREE.MathUtils.lerp(rig.bodyPivot.rotation.z, laneRoll, k);

  rig.armL.rotation.x = THREE.MathUtils.lerp(rig.armL.rotation.x, armLX, k);
  rig.armR.rotation.x = THREE.MathUtils.lerp(rig.armR.rotation.x, armRX, k);
  rig.legL.rotation.x = THREE.MathUtils.lerp(rig.legL.rotation.x, legLX, k);
  rig.legR.rotation.x = THREE.MathUtils.lerp(rig.legR.rotation.x, legRX, k);

  rig.tailBase.rotation.y = tailWag;
  rig.tailMid.rotation.z = tailWag * 0.5;
  rig.tailTip.rotation.x = Math.sin(elapsed * 6) * 0.25;

  if (rig.shieldOrb.visible) {
    rig.shieldOrb.rotation.y += dt * 1.6;
    const pulse = 1 + Math.sin(elapsed * 5) * 0.04;
    rig.shieldOrb.scale.setScalar(pulse);
  }
}


const ANIMATED_MONKEY_GLB = '/models/capuchin-animated.glb';
const STATIC_MONKEY_GLB = '/models/capuchin.glb';

async function attachRealisticMonkey(
  rig: MonkeyRig,
  bodyPivot: THREE.Group,
  animatedParts: THREE.Object3D[]
): Promise<void> {
  const loader = new GLTFLoader();
  try {
    let gltf: Awaited<ReturnType<GLTFLoader['loadAsync']>>;
    try {
      gltf = await loader.loadAsync(ANIMATED_MONKEY_GLB);
      if (!gltf.animations?.length) throw new Error('Animated Capuchin has no animation clips');
    } catch (animatedError) {
      console.warn('Animated Capuchin unavailable; trying the bundled static model.', animatedError);
      gltf = await loader.loadAsync(STATIC_MONKEY_GLB);
    }

    const model = gltf.scene;
    model.traverse((object) => {
      if (object instanceof THREE.Mesh) {
        object.castShadow = true;
        object.receiveShadow = true;
      }
    });

    // Source GLBs are +Z forward and Y-up. Keep proportions and size the
    // quadruped by its real model height for a clear chase-camera silhouette.
    model.rotation.y = Math.PI;
    const originalBounds = new THREE.Box3().setFromObject(model);
    const size = originalBounds.getSize(new THREE.Vector3());
    const hasNodeAnimations = Boolean(gltf.animations?.length);
    if (!Number.isFinite(size.y) || size.y <= 0 || size.x <= 0 || size.z <= 0) {
      throw new Error('Invalid monkey model bounds');
    }
    // A quadruped is naturally lower than the old upright placeholder. Give
    // it a clear 1.05 m body height; preserve the old static fallback sizing.
    model.scale.setScalar((hasNodeAnimations ? 1.05 : 1.5) / size.y);
    const scaledBounds = new THREE.Box3().setFromObject(model);
    model.position.y = -0.85 - scaledBounds.min.y;

    const animatedSet = new Set(animatedParts);
    for (const child of bodyPivot.children) {
      // The rigged Capuchin already contains its own animated limbs and tail.
      // The static fallback needs the old procedural limbs to keep moving.
      if (hasNodeAnimations || !animatedSet.has(child)) child.visible = false;
    }
    bodyPivot.add(model);

    if (hasNodeAnimations) {
      rig.animationMixer = new THREE.AnimationMixer(model);
      for (const clip of gltf.animations) {
        const name = clip.name.toLowerCase();
        if (name.includes('idle')) rig.animationActions.idle = rig.animationMixer.clipAction(clip);
        else if (name.includes('run')) rig.animationActions.run = rig.animationMixer.clipAction(clip);
        else if (name.includes('walk')) rig.animationActions.walk = rig.animationMixer.clipAction(clip);
      }
      const first = rig.animationActions.run ?? rig.animationActions.walk ?? rig.animationActions.idle;
      if (first) {
        first.play();
        rig.activeAnimation = first === rig.animationActions.run ? 'run' : first === rig.animationActions.walk ? 'walk' : 'idle';
      }
      if (!Object.keys(rig.animationActions).length) {
        console.warn('Capuchin GLB loaded but its clip names were not recognized; model will remain static.');
      }
    }
  } catch (error) {
    console.warn('Detailed monkey model unavailable; using built-in monkey.', error);
  }
}
