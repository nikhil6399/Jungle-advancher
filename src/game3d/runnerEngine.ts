import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { audio } from './audio';
import { createMonkeyRig, MonkeyPoseMode, MonkeyRig, updateMonkeyAnimation } from './monkeyModel';
import { BuiltWorldScene, buildWorldGeometry } from './sceneryBuilder';
import { createJungleTextures, JungleTextureSet } from './textures';
import {
  HudSnapshot3D,
  RegionId,
  RunSummary3D,
  SaveData3D,
  SwipeDirection,
} from './types';
import {
  buildConnectedWorldMap,
  CompiledWorldMap,
  LANE_OFFSET,
  PathSample,
  REGION_THEMES,
} from './worldMap';

// Reusable math objects (zero allocations inside per-frame loop)
const _camTargetPos = new THREE.Vector3();
const _camLookPos = new THREE.Vector3();
const _monkeyPos = new THREE.Vector3();
const _aheadSample: PathSample = {
  position: new THREE.Vector3(),
  yaw: 0,
  pitch: 0,
  forward: new THREE.Vector3(),
  right: new THREE.Vector3(),
  segmentIndex: 0,
  sLocal: 0,
  region: 'DEEP_GREEN_JUNGLE',
};
const _curSample: PathSample = {
  position: new THREE.Vector3(),
  yaw: 0,
  pitch: 0,
  forward: new THREE.Vector3(),
  right: new THREE.Vector3(),
  segmentIndex: 0,
  sLocal: 0,
  region: 'DEEP_GREEN_JUNGLE',
};
const _skyTarget = new THREE.Color();
const _fogTarget = new THREE.Color();
const _sunTarget = new THREE.Color();
const _hemiSkyTarget = new THREE.Color();
const _hemiGroundTarget = new THREE.Color();

interface ParticleBurst {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
}

export interface RunnerEngineCallbacks {
  onHudUpdate: (hud: HudSnapshot3D) => void;
  onGameOver: (summary: RunSummary3D) => void;
  onSaveChange: (updater: (prev: SaveData3D) => SaveData3D) => void;
}

export class JungleRunnerEngine3D {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private isSoftwareGl: boolean;
  private dirLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private fog: THREE.FogExp2;

  private textures: JungleTextureSet;
  private worldMap: CompiledWorldMap;
  private worldScene: BuiltWorldScene;
  private monkey: MonkeyRig;

  private callbacks: RunnerEngineCallbacks;
  private saveSnapshot: SaveData3D;

  private isMenuPreview = false;
  private paused = false;
  private disposed = false;
  private frameId = 0;
  private lastNow = 0;
  private elapsed = 0;
  // Brief front-facing close-up when a new run begins.
  private introFaceTimer = 0;

  // Player run state
  private totalDistance = 0; // Unbounded total meters run
  private trackCursor = 0; // Distance along current lap
  private startRegion: RegionId = 'DEEP_GREEN_JUNGLE';
  private currentRegion: RegionId = 'DEEP_GREEN_JUNGLE';
  private lap = 1;

  private targetLane: -1 | 0 | 1 = 0;
  private laneX = 0;
  private laneVel = 0;
  private yAbovePath = 0;
  private vy = 0;
  private grounded = true;
  private slideTimer = 0;
  private jumpBufferTimer = 0;
  private pendingSlide = false;
  private coyoteTimer = 0;

  private hearts = 3;
  private maxHearts = 3;
  private invulnTimer = 0;
  private shakeTimer = 0;
  private coins = 0;
  private bananas = 0;
  private bonusScore = 0;
  private gameOverTriggered = false;

  // Power-ups
  private magnetTimer = 0;
  private shieldActive = false;
  private boostTimer = 0;

  // Camera smoothing
  private camSmoothedPos = new THREE.Vector3(0, 3.6, 5.8);
  private camSmoothedLook = new THREE.Vector3(0, 1.4, -8);
  private camRoll = 0;

  // Banners / Checkpoints / Particles
  private passedCheckpoints = new Set<number>();
  private hitObstacleCooldown = new Set<string>();
  private bannerText: string | null = null;
  private bannerTimer = 0;
  private particles: ParticleBurst[] = [];
  private particleGeo: THREE.SphereGeometry;
  private particleMats: Record<string, THREE.MeshBasicMaterial>;
  private lastHudSig = '';

  constructor(
    container: HTMLElement,
    saveData: SaveData3D,
    callbacks: RunnerEngineCallbacks
  ) {
    this.container = container;
    this.saveSnapshot = saveData;
    this.callbacks = callbacks;

    this.isSoftwareGl = (() => {
      try {
        const gl = document.createElement('canvas').getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2)
    );
    this.renderer.setSize(w, h);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    const initTheme = REGION_THEMES.DEEP_GREEN_JUNGLE;
    this.scene.background = new THREE.Color(initTheme.skyHex);
    this.fog = new THREE.FogExp2(initTheme.fogHex, initTheme.fogDensity);
    this.scene.fog = this.fog;

    // Procedural Studio Environment reflections
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    // Third-person perspective chase camera
    this.camera = new THREE.PerspectiveCamera(64, w / h, 0.2, 260);

    // Warm Sun Key Light + Cool Sky/Ground Hemisphere Fill
    this.hemiLight = new THREE.HemisphereLight(
      initTheme.hemiSkyHex,
      initTheme.hemiGroundHex,
      0.85
    );
    this.scene.add(this.hemiLight);

    this.dirLight = new THREE.DirectionalLight(
      initTheme.sunHex,
      initTheme.sunIntensity
    );
    this.dirLight.position.set(16, 28, 12);
    this.dirLight.castShadow = !this.isSoftwareGl;
    this.dirLight.shadow.mapSize.set(1024, 1024);
    this.dirLight.shadow.camera.near = 2;
    this.dirLight.shadow.camera.far = 90;
    const d = 22;
    this.dirLight.shadow.camera.left = -d;
    this.dirLight.shadow.camera.right = d;
    this.dirLight.shadow.camera.top = d;
    this.dirLight.shadow.camera.bottom = -d;
    this.dirLight.shadow.bias = -0.0005;
    this.dirLight.shadow.normalBias = 0.02;
    this.scene.add(this.dirLight);
    this.scene.add(this.dirLight.target);

    // World Assets
    this.textures = createJungleTextures(this.renderer);
    this.worldMap = buildConnectedWorldMap();
    this.worldScene = buildWorldGeometry(this.worldMap, this.textures);
    this.scene.add(this.worldScene.root);

    // Hero Baby Monkey
    this.monkey = createMonkeyRig();
    this.scene.add(this.monkey.root);

    // Particle burst pool assets
    this.particleGeo = new THREE.SphereGeometry(0.14, 6, 6);
    this.particleMats = {
      gold: new THREE.MeshBasicMaterial({ color: 0xfde047 }),
      emerald: new THREE.MeshBasicMaterial({ color: 0x34d399 }),
      rose: new THREE.MeshBasicMaterial({ color: 0xfb7185 }),
      dust: new THREE.MeshBasicMaterial({ color: 0xd9f99d }),
    };

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.resetRun('DEEP_GREEN_JUNGLE', true);
    this.lastNow = performance.now();
    this.startLoop();
  }

  public syncSave(saveData: SaveData3D): void {
    this.saveSnapshot = saveData;
  }

  public setPaused(paused: boolean): void {
    this.paused = paused;
  }

  public resetRun(region: RegionId, menuPreview = false): void {
    this.isMenuPreview = menuPreview;
    this.introFaceTimer = menuPreview ? 0 : 2.8;
    this.startRegion = region;
    this.currentRegion = region;
    this.gameOverTriggered = false;
    this.paused = false;

    const startDist = this.worldMap.regionStartDistances[region] ?? 0;
    this.trackCursor = startDist;
    this.totalDistance = 0;
    this.lap = 1;

    this.targetLane = 0;
    this.laneX = 0;
    this.laneVel = 0;
    this.yAbovePath = 0;
    this.vy = 0;
    this.grounded = true;
    this.slideTimer = 0;
    this.jumpBufferTimer = 0;
    this.pendingSlide = false;
    this.coyoteTimer = 0;

    this.hearts = 3;
    this.invulnTimer = 0;
    this.shakeTimer = 0;
    this.coins = 0;
    this.bananas = 0;
    this.bonusScore = 0;
    this.magnetTimer = 0;
    this.shieldActive = false;
    this.boostTimer = 0;
    this.monkey.shieldOrb.visible = false;

    this.passedCheckpoints.clear();
    this.hitObstacleCooldown.clear();
    this.bannerText = menuPreview ? null : REGION_THEMES[region].name;
    this.bannerTimer = menuPreview ? 0 : 2.6;

    // Reset collectibles & power-ups
    this.respawnAllPickups();

    // Snap camera immediately behind monkey at spawn
    const s = this.worldMap.sampleAt(this.trackCursor, _curSample);
    this.monkey.root.position.copy(s.position);
    this.monkey.root.rotation.y = s.yaw;
    this.camSmoothedPos
      .copy(s.position)
      .addScaledVector(s.forward, -5.6)
      .add(new THREE.Vector3(0, 3.6, 0));
    this.camSmoothedLook.copy(s.position).addScaledVector(s.forward, 8.5);
    this.camera.position.copy(this.camSmoothedPos);
    this.camera.lookAt(this.camSmoothedLook);

    // Apply region atmosphere immediately
    const th = REGION_THEMES[region];
    (this.scene.background as THREE.Color).setHex(th.skyHex);
    this.fog.color.setHex(th.fogHex);
    this.fog.density = th.fogDensity;

    this.emitHud(true);
  }

  private respawnAllPickups(): void {
    for (const c of this.worldScene.collectibles) {
      c.collected = false;
      c.mesh.visible = true;
      c.mesh.position.copy(c.basePos);
    }
    for (const p of this.worldScene.powerUps) {
      p.collected = false;
      p.mesh.visible = true;
    }
  }

  public handleSwipe(dir: SwipeDirection): void {
    if (this.isMenuPreview || this.paused || this.gameOverTriggered) return;

    if (dir === 'LEFT') {
      if (this.targetLane > -1) {
        this.targetLane = (this.targetLane - 1) as -1 | 0 | 1;
        audio.playSwipe();
      }
      // Check if entering optional secret branch
      const seg = this.worldMap.segments[
        this.worldMap.sampleAt(this.trackCursor, _curSample).segmentIndex
      ];
      if (seg?.segment.isBranchOptional && this.targetLane === -1) {
        this.showBanner('Secret Trail · Golden Bananas Ahead!');
      }
    } else if (dir === 'RIGHT') {
      if (this.targetLane < 1) {
        this.targetLane = (this.targetLane + 1) as -1 | 0 | 1;
        audio.playSwipe();
      }
    } else if (dir === 'UP') {
      this.jumpBufferTimer = 0.14;
      this.pendingSlide = false;
      this.slideTimer = 0;
    } else if (dir === 'DOWN') {
      if (this.grounded) {
        this.slideTimer = 0.68;
        audio.playSlide();
      } else {
        // Fast-fall mid-air into immediate slide on touchdown
        this.vy = Math.min(this.vy, -17);
        this.pendingSlide = true;
      }
    }
  }

  public resize(w: number, h: number): void {
    if (this.disposed) return;
    this.camera.aspect = Math.max(0.4, w / Math.max(1, h));
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2)
    );
  }

  private showBanner(text: string): void {
    this.bannerText = text;
    this.bannerTimer = 2.8;
  }

  private startLoop(): void {
    const tick = () => {
      if (this.disposed) return;
      const now = performance.now();
      const rawDt = (now - this.lastNow) / 1000;
      this.lastNow = now;
      const dt = Math.min(rawDt, 0.05);

      if (!this.paused) {
        this.stepSimulation(dt);
      }

      this.renderer.render(this.scene, this.camera);

      if (this.isSoftwareGl) {
        this.afterDraw(tick);
      } else {
        this.frameId = window.requestAnimationFrame(tick);
      }
    };

    if (this.isSoftwareGl) {
      this.frameId = window.requestAnimationFrame(tick);
    } else {
      this.frameId = window.requestAnimationFrame(tick);
    }
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || !gl.fenceSync) {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private stepSimulation(dt: number): void {
    this.elapsed += dt;

    // Scroll waterfall flow texture
    this.textures.waterfallFlow.offset.y -= dt * 1.4;

    if (this.bannerTimer > 0) {
      this.bannerTimer -= dt;
      if (this.bannerTimer <= 0) this.bannerText = null;
    }
    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    if (this.shakeTimer > 0) this.shakeTimer = Math.max(0, this.shakeTimer - dt);
    if (this.magnetTimer > 0) this.magnetTimer = Math.max(0, this.magnetTimer - dt);
    if (this.boostTimer > 0) this.boostTimer = Math.max(0, this.boostTimer - dt);

    // Progressive speed ramp (starts friendly, speeds up smoothly)
    const baseSpeed = this.isMenuPreview
      ? 10
      : Math.min(27, 14.5 + this.totalDistance * 0.0045 + (this.lap - 1) * 2.5);
    const speed = this.boostTimer > 0 ? baseSpeed + 10 : baseSpeed;

    const prevCursor = this.trackCursor;
    this.trackCursor += speed * dt;
    this.totalDistance += speed * dt;

    if (this.trackCursor >= this.worldMap.totalLength) {
      this.trackCursor -= this.worldMap.totalLength;
      this.lap += 1;
      this.passedCheckpoints.clear();
      this.hitObstacleCooldown.clear();
      this.respawnAllPickups();
      if (!this.isMenuPreview) {
        this.showBanner(`Lap ${this.lap} · Speed Up!`);
      }
    }

    // Sample current & ahead points on connected 3D spline
    const cur = this.worldMap.sampleAt(this.trackCursor, _curSample);
    const ahead = this.worldMap.sampleAt(this.trackCursor + 10, _aheadSample);

    // Region transition check
    if (cur.region !== this.currentRegion) {
      this.currentRegion = cur.region;
      if (!this.isMenuPreview) {
        this.showBanner(REGION_THEMES[cur.region].name);
      }
    }

    // Smooth atmospheric sky, fog & lighting transitions per region
    const theme = REGION_THEMES[this.currentRegion];
    const atmoLerp = Math.min(1, dt * 2.4);
    _skyTarget.setHex(theme.skyHex);
    _fogTarget.setHex(theme.fogHex);
    _sunTarget.setHex(theme.sunHex);
    _hemiSkyTarget.setHex(theme.hemiSkyHex);
    _hemiGroundTarget.setHex(theme.hemiGroundHex);

    (this.scene.background as THREE.Color).lerp(_skyTarget, atmoLerp);
    this.fog.color.lerp(_fogTarget, atmoLerp);
    this.fog.density = THREE.MathUtils.lerp(this.fog.density, theme.fogDensity, atmoLerp);
    this.dirLight.color.lerp(_sunTarget, atmoLerp);
    this.dirLight.intensity = THREE.MathUtils.lerp(
      this.dirLight.intensity,
      theme.sunIntensity,
      atmoLerp
    );
    this.hemiLight.color.lerp(_hemiSkyTarget, atmoLerp);
    this.hemiLight.groundColor.lerp(_hemiGroundTarget, atmoLerp);

    // Lateral lane spring damping
    const targetX = this.targetLane * LANE_OFFSET;
    const prevLaneX = this.laneX;
    this.laneX = THREE.MathUtils.damp(this.laneX, targetX, 15, dt);
    this.laneVel = (this.laneX - prevLaneX) / Math.max(0.001, dt);

    // Vertical Jump & Slide physics
    if (this.grounded) this.coyoteTimer = 0.08;
    else this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);

    if (this.jumpBufferTimer > 0) {
      this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
      if (this.coyoteTimer > 0) {
        this.vy = 11.6;
        this.grounded = false;
        this.coyoteTimer = 0;
        this.jumpBufferTimer = 0;
        this.slideTimer = 0;
        audio.playJump();
        this.spawnBurst(this.monkey.root.position, 'dust', 6);
      }
    }

    if (!this.grounded) {
      this.vy -= 30.5 * dt;
      this.yAbovePath += this.vy * dt;
      if (this.yAbovePath <= 0) {
        this.yAbovePath = 0;
        this.vy = 0;
        this.grounded = true;
        if (this.pendingSlide) {
          this.slideTimer = 0.68;
          this.pendingSlide = false;
          audio.playSlide();
        }
      }
    }

    if (this.slideTimer > 0) {
      this.slideTimer = Math.max(0, this.slideTimer - dt);
    }

    // Place 3D Monkey onto track
    _monkeyPos
      .copy(cur.position)
      .addScaledVector(cur.right, this.laneX)
      .add(new THREE.Vector3(0, this.yAbovePath, 0));

    this.monkey.root.position.copy(_monkeyPos);
    this.monkey.root.rotation.y = cur.yaw;

    // Invulnerability blink
    if (this.invulnTimer > 0 && Math.floor(this.invulnTimer * 18) % 2 === 0) {
      this.monkey.bodyPivot.visible = false;
    } else {
      this.monkey.bodyPivot.visible = true;
    }

    // Monkey Pose Animation
    const pose: MonkeyPoseMode = !this.grounded
      ? 'JUMP'
      : this.slideTimer > 0
        ? 'SLIDE'
        : 'RUN';
    const laneRoll = THREE.MathUtils.clamp(-this.laneVel * 0.045, -0.32, 0.32);
    updateMonkeyAnimation(
      this.monkey,
      pose,
      this.elapsed,
      (speed - 14) / 14,
      laneRoll,
      this.yAbovePath,
      dt
    );

    // Move sun shadow frustum with monkey
    this.dirLight.position.set(
      cur.position.x + 16,
      cur.position.y + 28,
      cur.position.z + 12
    );
    this.dirLight.target.position.copy(cur.position);

    // Gameplay Collisions, Pickups, Checkpoints (skip in menu preview)
    if (!this.isMenuPreview && !this.gameOverTriggered) {
      this.stepInteractions(cur, prevCursor, dt);
    }

    // Animate visible coins, bananas & power-up orbs
    for (const c of this.worldScene.collectibles) {
      if (c.collected) continue;
      c.mesh.rotation.y += dt * 3.2;
    }
    for (const p of this.worldScene.powerUps) {
      if (p.collected) continue;
      p.mesh.rotation.y += dt * 2.6;
      p.mesh.position.y = p.basePos.y + Math.sin(this.elapsed * 4 + p.sWorld) * 0.18;
    }

    // Update particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life += dt;
      if (pt.life >= pt.maxLife) {
        this.scene.remove(pt.mesh);
        this.particles.splice(i, 1);
        continue;
      }
      pt.mesh.position.x += pt.vx * dt;
      pt.mesh.position.y += pt.vy * dt;
      pt.mesh.position.z += pt.vz * dt;
      pt.vy -= 14 * dt;
      const s = 1 - pt.life / pt.maxLife;
      pt.mesh.scale.setScalar(Math.max(0.05, s));
    }

    // Third-Person Behind-the-Monkey Chase Camera
    this.updateChaseCamera(cur, ahead, speed, dt);
    if (!this.isMenuPreview) {
      this.emitHud(false, speed);
    }
  }

  private stepInteractions(cur: PathSample, prevCursor: number, dt: number): void {
    const magnetRange = this.magnetTimer > 0 ? 11.5 : 0;

    // 1. Collectibles
    for (const c of this.worldScene.collectibles) {
      if (c.collected) continue;

      const dAlong = Math.abs(c.sWorld - this.trackCursor);
      if (magnetRange > 0 && dAlong < magnetRange) {
        c.mesh.position.lerp(
          this.monkey.root.position.clone().add(new THREE.Vector3(0, 1.0, 0)),
          Math.min(1, dt * 12)
        );
      }

      const dist = c.mesh.position.distanceTo(
        _monkeyPos.clone().add(new THREE.Vector3(0, 0.9, 0))
      );
      if (dist < 1.38) {
        c.collected = true;
        c.mesh.visible = false;
        if (c.kind === 'coin') {
          this.coins += 1;
          this.bonusScore += 15;
          audio.playCoin();
          this.spawnBurst(c.mesh.position, 'gold', 5);
        } else if (c.kind === 'banana') {
          this.bananas += 1;
          this.bonusScore += 35;
          audio.playBanana();
          this.spawnBurst(c.mesh.position, 'gold', 7);
        } else {
          this.bananas += 3;
          this.coins += 3;
          this.bonusScore += 100;
          audio.playBanana();
          this.spawnBurst(c.mesh.position, 'gold', 12);
        }
      }
    }

    // 2. Power-Ups
    for (const pu of this.worldScene.powerUps) {
      if (pu.collected) continue;
      if (
        Math.abs(pu.sWorld - this.trackCursor) < 1.5 &&
        Math.abs(pu.lane * LANE_OFFSET - this.laneX) < 1.3
      ) {
        pu.collected = true;
        pu.mesh.visible = false;
        audio.playPowerUp();
        this.spawnBurst(pu.mesh.position, 'emerald', 12);

        if (pu.kind === 'MAGNET') {
          this.magnetTimer = 7 + (this.saveSnapshot.upgrades.magnetLevel - 1) * 2;
          this.showBanner('Banana Magnet Active!');
        } else if (pu.kind === 'SHIELD') {
          this.shieldActive = true;
          this.monkey.shieldOrb.visible = true;
          this.showBanner('Jungle Shield Ready!');
        } else {
          this.boostTimer = 3.5 + (this.saveSnapshot.upgrades.boostLevel - 1) * 0.8;
          this.showBanner('Turbo Jungle Dash!');
        }
      }
    }

    // 3. Checkpoints
    for (let i = 0; i < this.worldScene.checkpoints.length; i++) {
      const cp = this.worldScene.checkpoints[i];
      if (this.passedCheckpoints.has(i)) continue;
      if (prevCursor <= cp.sWorld && this.trackCursor >= cp.sWorld) {
        this.passedCheckpoints.add(i);
        if (this.totalDistance > 25) {
          audio.playCheckpoint();
          this.hearts = Math.min(this.maxHearts, this.hearts + 1);
          this.bonusScore += 120;
          this.showBanner(`Checkpoint: ${cp.label} (+1 Heart!)`);
          this.spawnBurst(this.monkey.root.position, 'gold', 14);
          this.unlockRegion(cp.region);
        }
      }
    }

    // 4. Obstacles
    if (this.invulnTimer <= 0 && this.boostTimer <= 0) {
      const isSliding = this.slideTimer > 0;
      for (const obs of this.worldScene.obstacles) {
        const dAlong = Math.abs(obs.sWorld - this.trackCursor);
        if (dAlong > 1.05) continue;
        if (this.hitObstacleCooldown.has(obs.id)) continue;

        if (obs.lane !== 'ALL') {
          const laneDiff = Math.abs(obs.lane * LANE_OFFSET - this.laneX);
          if (laneDiff > 1.15) continue;
        }

        let hit = false;
        if (obs.kind === 'broken_gap') {
          hit = this.yAbovePath < 0.45;
        } else if (obs.kind === 'log_jump') {
          hit = this.yAbovePath < 0.68;
        } else if (
          obs.kind === 'low_branch_slide' ||
          obs.kind === 'temple_lintel_slide' ||
          obs.kind === 'cave_stalactite_slide'
        ) {
          hit = !isSliding && this.yAbovePath < 1.3;
        } else {
          // rock, crystal_cluster, totem_pillar
          hit = this.yAbovePath < 1.25;
        }

        if (hit) {
          this.hitObstacleCooldown.add(obs.id);
          this.handleObstacleHit();
          break;
        }
      }
    }
  }

  private handleObstacleHit(): void {
    if (this.shieldActive) {
      this.shieldActive = false;
      this.monkey.shieldOrb.visible = false;
      this.invulnTimer = 1.2;
      this.shakeTimer = 0.22;
      audio.playShieldBreak();
      this.spawnBurst(this.monkey.root.position, 'emerald', 16);
      this.showBanner('Shield Saved You!');
      return;
    }

    this.hearts -= 1;
    this.invulnTimer = 1.5;
    this.shakeTimer = 0.32;
    audio.playHurt();
    this.spawnBurst(this.monkey.root.position, 'rose', 14);

    if (this.hearts <= 0) {
      this.triggerGameOver();
    }
  }

  private unlockRegion(region: RegionId): void {
    if (this.saveSnapshot.unlockedRegions.includes(region)) return;
    this.callbacks.onSaveChange((prev) => ({
      ...prev,
      unlockedRegions: Array.from(new Set([...prev.unlockedRegions, region])),
    }));
  }

  private triggerGameOver(): void {
    if (this.gameOverTriggered) return;
    this.gameOverTriggered = true;
    audio.playGameOver();

    const finalDist = Math.round(this.totalDistance);
    const finalScore = finalDist * 2 + this.bonusScore;
    const isNewHigh = finalScore > this.saveSnapshot.highScore;

    const unlockedNow = REGION_THEMES[this.currentRegion].name;
    const wasNewRegion = !this.saveSnapshot.unlockedRegions.includes(this.currentRegion);

    this.callbacks.onSaveChange((prev) => ({
      ...prev,
      highScore: Math.max(prev.highScore, finalScore),
      bestDistance: Math.max(prev.bestDistance, finalDist),
      totalCoins: prev.totalCoins + this.coins,
      totalBananas: prev.totalBananas + this.bananas,
      unlockedRegions: Array.from(new Set([...prev.unlockedRegions, this.currentRegion])),
    }));

    this.callbacks.onGameOver({
      score: finalScore,
      distance: finalDist,
      coins: this.coins,
      bananas: this.bananas,
      regionReached: REGION_THEMES[this.currentRegion].name,
      isNewHighScore: isNewHigh,
      newlyUnlockedRegion: wasNewRegion ? unlockedNow : null,
    });
  }

  private updateChaseCamera(
    cur: PathSample,
    ahead: PathSample,
    speed: number,
    dt: number
  ): void {
    // Show the monkey's face in a short cinematic intro, then return to chase view.
    if (this.introFaceTimer > 0 && !this.isMenuPreview) {
      this.introFaceTimer = Math.max(0, this.introFaceTimer - dt);
      _camTargetPos
        .copy(cur.position)
        .addScaledVector(cur.forward, 1.75)
        .add(new THREE.Vector3(0, 1.55 + this.yAbovePath * 0.25, 0));
      _camLookPos
        .copy(cur.position)
        .add(new THREE.Vector3(0, 1.28 + this.yAbovePath * 0.2, 0));
    } else {
      // Normal third-person camera behind the monkey.
      const camDistBack = this.isMenuPreview ? 5.2 : 5.7;
      const camHeight = this.isMenuPreview ? 2.9 : 3.55;
      const laneTrackX = this.laneX * 0.45;
      _camTargetPos
        .copy(cur.position)
        .addScaledVector(cur.right, laneTrackX)
        .addScaledVector(cur.forward, -camDistBack)
        .add(new THREE.Vector3(0, camHeight + this.yAbovePath * 0.35, 0));
      _camLookPos
        .copy(ahead.position)
        .addScaledVector(ahead.right, laneTrackX * 0.5)
        .add(new THREE.Vector3(0, 1.35, 0));
    }

    const posAlpha = 1 - Math.exp(-9.5 * dt);
    const lookAlpha = 1 - Math.exp(-11 * dt);
    this.camSmoothedPos.lerp(_camTargetPos, posAlpha);
    this.camSmoothedLook.lerp(_camLookPos, lookAlpha);

    this.camera.position.copy(this.camSmoothedPos);

    if (this.shakeTimer > 0) {
      this.camera.position.x += (Math.random() - 0.5) * 0.36;
      this.camera.position.y += (Math.random() - 0.5) * 0.36;
    }

    this.camera.lookAt(this.camSmoothedLook);

    // Dynamic FOV boost + subtle turn banking
    const targetFov = this.introFaceTimer > 0 ? 48 : this.boostTimer > 0 ? 74 : 63 + Math.max(0, speed - 14.5) * 0.45;
    if (Math.abs(this.camera.fov - targetFov) > 0.05) {
      this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, targetFov, Math.min(1, dt * 6));
      this.camera.updateProjectionMatrix();
    }

    if (this.saveSnapshot.cameraTiltEnabled && !this.isMenuPreview) {
      const targetRoll = THREE.MathUtils.clamp(-this.laneVel * 0.012, -0.09, 0.09);
      this.camRoll = THREE.MathUtils.damp(this.camRoll, targetRoll, 10, dt);
      this.camera.rotateZ(this.camRoll);
    }
  }

  private spawnBurst(
    origin: THREE.Vector3,
    kind: 'gold' | 'emerald' | 'rose' | 'dust',
    count: number
  ): void {
    const mat = this.particleMats[kind];
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(this.particleGeo, mat);
      m.position.copy(origin).add(new THREE.Vector3(0, 0.6, 0));
      this.scene.add(m);
      this.particles.push({
        mesh: m,
        vx: (Math.random() - 0.5) * 6,
        vy: 2.5 + Math.random() * 4.5,
        vz: (Math.random() - 0.5) * 6,
        life: 0,
        maxLife: 0.45 + Math.random() * 0.25,
      });
    }
  }

  private emitHud(force: boolean, speed = 14.5): void {
    const dist = Math.round(this.totalDistance);
    const score = dist * 2 + this.bonusScore;
    const curSeg =
      this.worldMap.segments[
        this.worldMap.sampleAt(this.trackCursor, _curSample).segmentIndex
      ]?.segment;
    let turnPrompt: HudSnapshot3D['turnPrompt'] = null;
    if (curSeg && this.worldMap.sampleAt(this.trackCursor, _curSample).sLocal > curSeg.length - 22) {
      if (curSeg.turnDirection === 'RIGHT') turnPrompt = 'RIGHT';
      else if (curSeg.turnDirection === 'LEFT') turnPrompt = 'LEFT';
    } else if (curSeg?.isBranchOptional) {
      turnPrompt = 'BRANCH';
    }

    const magRem = Math.ceil(this.magnetTimer);
    const boostRem = Math.ceil(this.boostTimer);
    const sig = [
      score,
      dist,
      this.coins,
      this.bananas,
      this.hearts,
      this.currentRegion,
      magRem,
      this.shieldActive ? 1 : 0,
      boostRem,
      turnPrompt ?? '',
      this.bannerText ?? '',
      this.lap,
    ].join('|');

    if (!force && sig === this.lastHudSig) return;
    this.lastHudSig = sig;

    this.callbacks.onHudUpdate({
      score,
      distance: dist,
      coins: this.coins,
      bananas: this.bananas,
      hearts: this.hearts,
      maxHearts: this.maxHearts,
      regionId: this.currentRegion,
      regionName: REGION_THEMES[this.currentRegion].name,
      speedKmh: Math.round(speed * 2.4),
      activePowerUps: {
        magnetRemaining: magRem,
        shieldActive: this.shieldActive,
        boostRemaining: boostRem,
      },
      turnPrompt,
      bannerText: this.bannerText,
      lap: this.lap,
    });
  }

  public dispose(): void {
    this.disposed = true;
    window.cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);

    this.monkey.dispose();
    this.worldScene.dispose();
    this.textures.dispose();
    this.particleGeo.dispose();
    Object.values(this.particleMats).forEach((m) => m.dispose());
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
