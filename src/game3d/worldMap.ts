import * as THREE from 'three';
import {
  ObstacleKind,
  PowerUpType,
  RegionId,
  RegionTheme,
  SegmentKind,
  TrackCollectible,
  TrackObstacle,
  TrackPowerUp,
  TrackSegment,
} from './types';

export const LANE_OFFSET = 2.15;
export const PATH_WIDTH = 7.4;

export const REGION_THEMES: Record<RegionId, RegionTheme> = {
  DEEP_GREEN_JUNGLE: {
    id: 'DEEP_GREEN_JUNGLE',
    index: 1,
    name: 'Deep Green Jungle',
    subtitle: 'Sunlit rainforest canopy, mossy trails & giant ferns',
    skyHex: 0x6fd3f7,
    fogHex: 0x9ce3cf,
    fogDensity: 0.009,
    sunHex: 0xfff5d6,
    sunIntensity: 2.1,
    hemiSkyHex: 0x8be4ff,
    hemiGroundHex: 0x265c2b,
    accentCss: '#22c55e',
    startDistance: 0,
  },
  WATERFALL_VALLEY: {
    id: 'WATERFALL_VALLEY',
    index: 2,
    name: 'Waterfall Valley',
    subtitle: 'Cascading cliffs, turquoise river rapids & rainbow mist',
    skyHex: 0x4cc9f0,
    fogHex: 0x90e0ef,
    fogDensity: 0.01,
    sunHex: 0xf0fcff,
    sunIntensity: 2.2,
    hemiSkyHex: 0xa0f0ff,
    hemiGroundHex: 0x1d5f66,
    accentCss: '#06b6d4',
    startDistance: 360,
  },
  ANCIENT_BRIDGE: {
    id: 'ANCIENT_BRIDGE',
    index: 3,
    name: 'Ancient Wooden Bridge',
    subtitle: 'High canyon rope bridges & broken plank leaps',
    skyHex: 0x5ab7e8,
    fogHex: 0xbfe3d8,
    fogDensity: 0.0085,
    sunHex: 0xfff1c9,
    sunIntensity: 2.15,
    hemiSkyHex: 0x9ae0ff,
    hemiGroundHex: 0x4a3b20,
    accentCss: '#f59e0b',
    startDistance: 720,
  },
  MYSTERY_CAVE: {
    id: 'MYSTERY_CAVE',
    index: 4,
    name: 'Mystery Cave',
    subtitle: 'Bioluminescent crystal tunnels & glowing stone arches',
    skyHex: 0x131736,
    fogHex: 0x1c234f,
    fogDensity: 0.018,
    sunHex: 0x9cb4ff,
    sunIntensity: 1.35,
    hemiSkyHex: 0x5869b5,
    hemiGroundHex: 0x13162b,
    accentCss: '#818cf8',
    startDistance: 1080,
  },
  ANCIENT_TEMPLE: {
    id: 'ANCIENT_TEMPLE',
    index: 5,
    name: 'Ancient Temple',
    subtitle: 'Carved sandstone ruins, pillars & low stone archways',
    skyHex: 0x67bde0,
    fogHex: 0xc9d9b4,
    fogDensity: 0.0095,
    sunHex: 0xffebc2,
    sunIntensity: 2.1,
    hemiSkyHex: 0xaadfff,
    hemiGroundHex: 0x5c4c2e,
    accentCss: '#d97706',
    startDistance: 1480,
  },
  GOLDEN_VALLEY: {
    id: 'GOLDEN_VALLEY',
    index: 6,
    name: 'Golden Jungle Valley',
    subtitle: 'Golden hour skyways, royal arches & treasure trails',
    skyHex: 0xf59e0b,
    fogHex: 0xfde68a,
    fogDensity: 0.0085,
    sunHex: 0xfff0b3,
    sunIntensity: 2.35,
    hemiSkyHex: 0xfcd34d,
    hemiGroundHex: 0x634115,
    accentCss: '#eab308',
    startDistance: 1860,
  },
};

export const REGION_ORDER: RegionId[] = [
  'DEEP_GREEN_JUNGLE',
  'WATERFALL_VALLEY',
  'ANCIENT_BRIDGE',
  'MYSTERY_CAVE',
  'ANCIENT_TEMPLE',
  'GOLDEN_VALLEY',
];

export interface PathSample {
  position: THREE.Vector3;
  yaw: number;
  pitch: number;
  forward: THREE.Vector3;
  right: THREE.Vector3;
  segmentIndex: number;
  sLocal: number;
  region: RegionId;
}

export interface CompiledSegment {
  segment: TrackSegment;
  startDist: number;
  endDist: number;
  samples: {
    sLocal: number;
    x: number;
    y: number;
    z: number;
    yaw: number;
    pitch: number;
  }[];
}

export interface CompiledWorldMap {
  segments: CompiledSegment[];
  totalLength: number;
  regionStartDistances: Record<RegionId, number>;
  sampleAt: (distance: number, target?: PathSample) => PathSample;
}

function makeRng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function populateSegmentGameplay(
  seg: TrackSegment,
  segIdx: number,
  rng: () => number
): void {
  const { length, region, kind, isCheckpoint } = seg;

  // Keep checkpoints and sharp turns clear at entry/exit so turns & landings are crisp and fair
  const safeStart = 12;
  const safeEnd = kind === 'turn_left' || kind === 'turn_right' ? length - 20 : length - 10;
  if (safeEnd <= safeStart) return;

  // Broken bridge gaps
  if (kind === 'broken_bridge') {
    const gapPos = Math.round(length * 0.52);
    seg.obstacles.push({
      id: `${seg.id}_gap`,
      sLocal: gapPos,
      lane: 'ALL',
      kind: 'broken_gap',
    });
    // Arc of coins over the broken bridge leap!
    const arcLane = ([-1, 0, 1] as const)[segIdx % 3];
    for (let k = -2; k <= 2; k++) {
      seg.collectibles.push({
        id: `${seg.id}_arc_${k}`,
        sLocal: gapPos + k * 2.2,
        lane: arcLane,
        yOffset: 1.9 - Math.abs(k) * 0.35,
        kind: k === 0 ? 'golden_banana' : 'coin',
      });
    }
    return;
  }

  // Coin & banana trails along curves & straightaways
  const trailLane = ([-1, 0, 1] as const)[Math.floor(rng() * 3)];
  const coinStart = safeStart + 2;
  const coinCount = Math.min(6, Math.floor((safeEnd - coinStart) / 3.5));
  for (let c = 0; c < coinCount; c++) {
    seg.collectibles.push({
      id: `${seg.id}_c_${c}`,
      sLocal: coinStart + c * 3.2,
      lane: trailLane,
      yOffset: 0.95,
      kind: c === coinCount - 1 ? 'banana' : 'coin',
    });
  }

  // Secret branch left bonus golden bananas
  if (seg.isBranchOptional) {
    for (let b = 0; b < 4; b++) {
      seg.collectibles.push({
        id: `${seg.id}_sec_${b}`,
        sLocal: 14 + b * 4,
        lane: -1,
        yOffset: 1.1,
        kind: 'golden_banana',
      });
    }
  }

  if (isCheckpoint || segIdx === 0) return;

  // Obstacle cadence scales smoothly per region
  const spacing =
    region === 'DEEP_GREEN_JUNGLE'
      ? 24
      : region === 'WATERFALL_VALLEY'
        ? 21
        : region === 'ANCIENT_BRIDGE'
          ? 19
          : 17;

  let cursor = safeStart + 6;
  let obsCount = 0;
  while (cursor < safeEnd - 6) {
    const roll = rng();
    let obsKind: ObstacleKind = 'rock';
    let lane: -1 | 0 | 1 | 'ALL' = ([-1, 0, 1] as const)[Math.floor(rng() * 3)];

    if (region === 'DEEP_GREEN_JUNGLE') {
      if (roll < 0.35) {
        obsKind = 'log_jump';
        lane = 'ALL';
      } else if (roll < 0.62) {
        obsKind = 'low_branch_slide';
        lane = 'ALL';
      } else {
        obsKind = 'rock';
      }
    } else if (region === 'WATERFALL_VALLEY') {
      if (roll < 0.35) {
        obsKind = 'log_jump';
        lane = 'ALL';
      } else if (roll < 0.65) {
        obsKind = 'low_branch_slide';
        lane = 'ALL';
      } else {
        obsKind = 'rock';
      }
    } else if (region === 'ANCIENT_BRIDGE') {
      if (roll < 0.4) {
        obsKind = 'log_jump';
        lane = 'ALL';
      } else if (roll < 0.7) {
        obsKind = 'low_branch_slide';
        lane = 'ALL';
      } else {
        obsKind = 'totem_pillar';
      }
    } else if (region === 'MYSTERY_CAVE') {
      if (roll < 0.42) {
        obsKind = 'cave_stalactite_slide';
        lane = 'ALL';
      } else if (roll < 0.72) {
        obsKind = 'crystal_cluster';
      } else {
        obsKind = 'log_jump';
        lane = 'ALL';
      }
    } else if (region === 'ANCIENT_TEMPLE' || region === 'GOLDEN_VALLEY') {
      if (roll < 0.38) {
        obsKind = 'temple_lintel_slide';
        lane = 'ALL';
      } else if (roll < 0.68) {
        obsKind = 'totem_pillar';
      } else {
        obsKind = 'log_jump';
        lane = 'ALL';
      }
    }

    seg.obstacles.push({
      id: `${seg.id}_obs_${obsCount}`,
      sLocal: cursor,
      lane,
      kind: obsKind,
    });

    // Place jump arc coins over jumpable obstacles or bonus coins below slide beams
    if (obsKind === 'log_jump') {
      seg.collectibles.push({
        id: `${seg.id}_jc_${obsCount}`,
        sLocal: cursor,
        lane: 0,
        yOffset: 2.35,
        kind: 'banana',
      });
    } else if (
      obsKind === 'low_branch_slide' ||
      obsKind === 'temple_lintel_slide' ||
      obsKind === 'cave_stalactite_slide'
    ) {
      seg.collectibles.push({
        id: `${seg.id}_sc_${obsCount}`,
        sLocal: cursor,
        lane: 0,
        yOffset: 0.55,
        kind: 'coin',
      });
    }

    obsCount++;
    cursor += spacing + Math.floor(rng() * 5);
  }

  // Occasional Power-up
  if (segIdx % 5 === 2) {
    const pKinds: PowerUpType[] = ['MAGNET', 'SHIELD', 'BOOST'];
    seg.powerUps.push({
      id: `${seg.id}_pu`,
      sLocal: Math.round(length * 0.65),
      lane: ([-1, 0, 1] as const)[segIdx % 3],
      kind: pKinds[(segIdx / 5) | 0 % pKinds.length],
    });
  }
}

export function buildConnectedWorldMap(): CompiledWorldMap {
  const rng = makeRng(20261209);

  // Define a grand 4-leg closed 3D circuit passing through all 6 distinct connected regions:
  // Leg 1 (North -Z): Deep Green Jungle -> Waterfall Valley -> 90° Right Turn East (+X)
  // Leg 2 (East +X): Ancient Wooden Bridge -> 90° Right Turn South (+Z)
  // Leg 3 (South +Z): Mystery Cave -> 90° Right Turn West (-X)
  // Leg 4 (West -X): Ancient Temple -> Golden Jungle Valley -> 90° Right Turn North (-Z) back to (0,0,0)
  const rawSegments: TrackSegment[] = [
    // --- LEG 1: DEEP GREEN JUNGLE (North -Z) ---
    {
      id: 'seg_01_jungle_start',
      region: 'DEEP_GREEN_JUNGLE',
      kind: 'straight',
      length: 75,
      curveAngle: 0,
      elevationDelta: 0,
      obstacles: [],
      collectibles: [],
      powerUps: [],
      isCheckpoint: true,
      checkpointLabel: 'Deep Green Jungle',
    },
    {
      id: 'seg_02_jungle_curve_l',
      region: 'DEEP_GREEN_JUNGLE',
      kind: 'curve_left',
      length: 75,
      curveAngle: Math.PI / 7,
      elevationDelta: 2,
      obstacles: [],
      collectibles: [],
      powerUps: [],
    },
    {
      id: 'seg_03_jungle_curve_r',
      region: 'DEEP_GREEN_JUNGLE',
      kind: 'curve_right',
      length: 80,
      curveAngle: -Math.PI / 7,
      elevationDelta: 3,
      obstacles: [],
      collectibles: [],
      powerUps: [],
    },
    {
      id: 'seg_04_jungle_branch',
      region: 'DEEP_GREEN_JUNGLE',
      kind: 'branch_left_secret',
      length: 65,
      curveAngle: 0,
      elevationDelta: 0,
      isBranchOptional: true,
      obstacles: [],
      collectibles: [],
      powerUps: [],
    },
    {
      id: 'seg_05_jungle_turn_r',
      region: 'DEEP_GREEN_JUNGLE',
      kind: 'turn_right',
      length: 65,
      curveAngle: -Math.PI / 4,
      elevationDelta: 2,
      turnDirection: 'RIGHT',
      obstacles: [],
      collectibles: [],
      powerUps: [],
    },

    // --- WATERFALL VALLEY (Curves back North then turns East) ---
    {
      id: 'seg_06_wf_entry',
      region: 'WATERFALL_VALLEY',
      kind: 'straight',
      length: 75,
      curveAngle: Math.PI / 4,
      elevationDelta: 4,
      hasWaterfallSide: 'BOTH',
      hasRiverBelow: true,
      obstacles: [],
      collectibles: [],
      powerUps: [],
      isCheckpoint: true,
      checkpointLabel: 'Waterfall Valley',
    },
    {
      id: 'seg_07_wf_cascade',
      region: 'WATERFALL_VALLEY',
      kind: 'curve_left',
      length: 80,
      curveAngle: Math.PI / 8,
      elevationDelta: 4,
      hasWaterfallSide: 'LEFT',
      hasRiverBelow: true,
      obstacles: [],
      collectibles: [],
      powerUps: [],
    },
    {
      id: 'seg_08_wf_secret',
      region: 'WATERFALL_VALLEY',
      kind: 'branch_left_secret',
      length: 75,
      curveAngle: -Math.PI / 8,
      elevationDelta: 0,
      hasWaterfallSide: 'RIGHT',
      isBranchOptional: true,
      obstacles: [],
      collectibles: [],
      powerUps: [],
    },
    {
      id: 'seg_09_wf_slope',
      region: 'WATERFALL_VALLEY',
      kind: 'slope_up',
      length: 70,
      curveAngle: 0,
      elevationDelta: 6,
      hasWaterfallSide: 'BOTH',
      obstacles: [],
      collectibles: [],
      powerUps: [],
    },
    {
      id: 'seg_10_wf_turn_east',
      region: 'WATERFALL_VALLEY',
      kind: 'turn_right',
      length: 60,
      curveAngle: -Math.PI / 2,
      elevationDelta: 0,
      turnDirection: 'RIGHT',
      obstacles: [],
      collectibles: [],
      powerUps: [],
    },

    // --- LEG 2: ANCIENT WOODEN BRIDGE (Heading East +X) ---
    {
      id: 'seg_11_br_entry',
      region: 'ANCIENT_BRIDGE',
      kind: 'bridge',
      length: 80,
      curveAngle: 0,
      elevationDelta: 0,
      hasRiverBelow: true,
      obstacles: [],
      collectibles: [],
      powerUps: [],
      isCheckpoint: true,
      checkpointLabel: 'Ancient Wooden Bridge',
    },
    {
      id: 'seg_12_br_gap1',
      region: 'ANCIENT_BRIDGE',
      kind: 'broken_bridge',
      length: 70,
      curveAngle: 0,
      elevationDelta: 0,
      hasRiverBelow: true,
      obstacles: [],
      collectibles: [],
      powerUps: [],
    },
    {
      id: 'seg_13_br_curve',
      region: 'ANCIENT_BRIDGE',
      kind: 'bridge',
      length: 80,
      curveAngle: Math.PI / 10,
      elevationDelta: -3,
      hasRiverBelow: true,
      obstacles: [],
      collectibles: [],
      powerUps: [],
    },
    {
      id: 'seg_14_br_gap2',
      region: 'ANCIENT_BRIDGE',
      kind: 'broken_bridge',
      length: 70,
      curveAngle: -Math.PI / 10,
      elevationDelta: -2,
      hasRiverBelow: true,
      obstacles: [],
      collectibles: [],
      powerUps: [],
    },
    {
      id: 'seg_15_br_turn_south',
      region: 'ANCIENT_BRIDGE',
      kind: 'turn_right',
      length: 60,
      curveAngle: -Math.PI / 2,
      elevationDelta: -4,
      turnDirection: 'RIGHT',
      obstacles: [],
      collectibles: [],
      powerUps: [],
    },

    // --- LEG 3: MYSTERY CAVE (Heading South +Z) ---
    {
      id: 'seg_16_cave_mouth',
      region: 'MYSTERY_CAVE',
      kind: 'tunnel',
      length: 85,
      curveAngle: 0,
      elevationDelta: -4,
      obstacles: [],
      collectibles: [],
      powerUps: [],
      isCheckpoint: true,
      checkpointLabel: 'Mystery Cave',
    },
    {
      id: 'seg_17_cave_curve_l',
      region: 'MYSTERY_CAVE',
      kind: 'tunnel',
      length: 85,
      curveAngle: Math.PI / 9,
      elevationDelta: -2,
      obstacles: [],
      collectibles: [],
      powerUps: [],
    },
    {
      id: 'seg_18_cave_secret',
      region: 'MYSTERY_CAVE',
      kind: 'tunnel',
      length: 85,
      curveAngle: -Math.PI / 9,
      elevationDelta: 0,
      isBranchOptional: true,
      obstacles: [],
      collectibles: [],
      powerUps: [],
    },
    {
      id: 'seg_19_cave_exit_climb',
      region: 'MYSTERY_CAVE',
      kind: 'tunnel',
      length: 85,
      curveAngle: 0,
      elevationDelta: 5,
      obstacles: [],
      collectibles: [],
      powerUps: [],
    },
    {
      id: 'seg_20_cave_turn_west',
      region: 'MYSTERY_CAVE',
      kind: 'turn_right',
      length: 60,
      curveAngle: -Math.PI / 2,
      elevationDelta: 2,
      turnDirection: 'RIGHT',
      obstacles: [],
      collectibles: [],
      powerUps: [],
    },

    // --- LEG 4: ANCIENT TEMPLE & GOLDEN VALLEY (Heading West -X -> North -Z) ---
    {
      id: 'seg_21_temple_gate',
      region: 'ANCIENT_TEMPLE',
      kind: 'temple_courtyard',
      length: 85,
      curveAngle: 0,
      elevationDelta: 3,
      obstacles: [],
      collectibles: [],
      powerUps: [],
      isCheckpoint: true,
      checkpointLabel: 'Ancient Temple',
    },
    {
      id: 'seg_22_temple_pillars',
      region: 'ANCIENT_TEMPLE',
      kind: 'curve_left',
      length: 80,
      curveAngle: Math.PI / 10,
      elevationDelta: 2,
      obstacles: [],
      collectibles: [],
      powerUps: [],
    },
    {
      id: 'seg_23_temple_ruins',
      region: 'ANCIENT_TEMPLE',
      kind: 'curve_right',
      length: 80,
      curveAngle: -Math.PI / 10,
      elevationDelta: 0,
      obstacles: [],
      collectibles: [],
      powerUps: [],
    },
    {
      id: 'seg_24_temple_bridge',
      region: 'ANCIENT_TEMPLE',
      kind: 'bridge',
      length: 75,
      curveAngle: 0,
      elevationDelta: 2,
      hasRiverBelow: true,
      obstacles: [],
      collectibles: [],
      powerUps: [],
    },
    // Golden Jungle Valley
    {
      id: 'seg_25_golden_entry',
      region: 'GOLDEN_VALLEY',
      kind: 'straight',
      length: 90, // Adjusted dynamically below so X aligns cleanly to 0!
      curveAngle: 0,
      elevationDelta: 2,
      obstacles: [],
      collectibles: [],
      powerUps: [],
      isCheckpoint: true,
      checkpointLabel: 'Golden Jungle Valley',
    },
    {
      id: 'seg_26_golden_turn_north',
      region: 'GOLDEN_VALLEY',
      kind: 'turn_right',
      length: 60,
      curveAngle: -Math.PI / 2,
      elevationDelta: 0,
      turnDirection: 'RIGHT',
      obstacles: [],
      collectibles: [],
      powerUps: [],
    },
    {
      id: 'seg_27_golden_closure',
      region: 'GOLDEN_VALLEY',
      kind: 'straight',
      length: 90, // Adjusted dynamically below so Z and Y close cleanly back to (0,0,0)!
      curveAngle: 0,
      elevationDelta: 0,
      obstacles: [],
      collectibles: [],
      powerUps: [],
    },
  ];

  // Step 1: Integrate segments 0..23 to measure exact cursor before Golden Valley closure
  const integrate = (segs: TrackSegment[]) => {
    let x = 0;
    let y = 0;
    let z = 0;
    let yaw = 0;
    let totalDist = 0;
    const compiled: CompiledSegment[] = [];

    for (const seg of segs) {
      const stepCount = Math.max(12, Math.round(seg.length / 2));
      const ds = seg.length / stepCount;
      const dYaw = seg.curveAngle / stepCount;
      const dy = seg.elevationDelta / stepCount;

      const samples: CompiledSegment['samples'] = [];
      for (let i = 0; i <= stepCount; i++) {
        const pitch = Math.atan2(dy, ds);
        samples.push({
          sLocal: i * ds,
          x,
          y,
          z,
          yaw,
          pitch,
        });
        if (i < stepCount) {
          const midYaw = yaw + dYaw * 0.5;
          x += -Math.sin(midYaw) * ds;
          z += -Math.cos(midYaw) * ds;
          y += dy;
          yaw += dYaw;
        }
      }

      compiled.push({
        segment: seg,
        startDist: totalDist,
        endDist: totalDist + seg.length,
        samples,
      });
      totalDist += seg.length;
    }

    return { compiled, endX: x, endY: y, endZ: z, endYaw: yaw, totalDist };
  };

  // Pre-compute first 24 segments (up to start of seg_25_golden_entry, heading -2*PI/2? Wait:
  // Sum of curves so far: -PI/4 + PI/4 + PI/8 - PI/8 - PI/2 (East) + PI/10 - PI/10 - PI/2 (South) + PI/9 - PI/9 - PI/2 (West) + PI/10 - PI/10 = -1.5 * PI!
  // At yaw = -1.5 * PI, forward = (-sin(-1.5*PI), 0, -cos(-1.5*PI)) = (-1, 0, 0) (West -X!).
  // Then seg_26 turns -PI/2 -> yaw = -2*PI (North -Z!).
  // Let's measure the turn displacement of seg_26:
  const turnTurnTest = integrate([rawSegments[25]]);
  // Rotate turn delta to -1.5*PI (West -X):
  // In local coords of seg_26 starting at (0,0,0) heading North, it went (endX, endZ).
  // Actually let's just integrate 0..23, then solve seg_25 length (along -X) and seg_27 length (along -Z)!
  const preGold = integrate(rawSegments.slice(0, 24));
  // Turn segment 26 starts heading -X (yaw = -1.5*PI):
  // Traveling ds along yaw from -1.5*PI to -2*PI moves in -X by radius R and in -Z by radius R where R = L / (PI/2)
  const turnRadius = rawSegments[25].length / (Math.PI / 2);
  // So after seg_25 (moves -X by L25) and seg_26 (moves -X by turnRadius and -Z by turnRadius),
  // we want X = 0 -> L25 = preGold.endX - turnRadius!
  // And after seg_27 (moves -Z by L27), we want Z = 0 -> L27 = preGold.endZ - turnRadius!
  // Check signs: preGold went East (+X) ~360m, South (+Z) ~300m, so preGold.endX > 150 and preGold.endZ > 150!
  // Wait: let's verify! Leg 1 went North (-Z ~ 500m), Leg 2 went East (+X ~ 360m), Leg 3 went South (+Z ~ 400m), Leg 4 went West (-X ~ 260m).
  // Wait: if Leg 1 went North (-500m) and Leg 3 only went South (+400m), then preGold.endZ is NEGATIVE (-100m), meaning traveling -Z would go further negative!
  // Good thing we checked! Let's make Leg 3 longer than Leg 1 so preGold.endZ is POSITIVE (e.g. +140m), and Leg 2 longer than Leg 4 (excluding seg_25) so preGold.endX is POSITIVE (e.g. +140m)!
  // Let's measure preGold right now and adjust Leg 2 & Leg 3 lengths so preGold.endX >= 120 and preGold.endZ >= 120!
  // Let's make seg_11/13 slightly longer and seg_16..19 slightly longer:
  rawSegments[10].length = 110; // seg_11_br_entry
  rawSegments[12].length = 115; // seg_13_br_curve
  rawSegments[15].length = 125; // seg_16_cave_mouth
  rawSegments[16].length = 125; // seg_17_cave_curve_l
  rawSegments[17].length = 125; // seg_18_cave_secret
  rawSegments[18].length = 135; // seg_19_cave_exit_climb

  const checkPre = integrate(rawSegments.slice(0, 24));
  // Ensure preGold.endX - turnRadius >= 60 and preGold.endZ - turnRadius >= 60
  if (checkPre.endX - turnRadius < 70) {
    rawSegments[10].length += Math.ceil(70 - (checkPre.endX - turnRadius));
  }
  if (checkPre.endZ - turnRadius < 70) {
    rawSegments[18].length += Math.ceil(70 - (checkPre.endZ - turnRadius));
  }

  const finalPre = integrate(rawSegments.slice(0, 24));
  rawSegments[24].length = Math.max(40, finalPre.endX - turnRadius);
  rawSegments[26].length = Math.max(40, finalPre.endZ - turnRadius);
  rawSegments[26].elevationDelta = -finalPre.endY - rawSegments[24].elevationDelta;
  void turnTurnTest;

  // Populate obstacles, coins, bananas, and power-ups onto every segment
  rawSegments.forEach((seg, idx) => populateSegmentGameplay(seg, idx, rng));

  const full = integrate(rawSegments);
  const regionStartDistances = {
    DEEP_GREEN_JUNGLE: 0,
    WATERFALL_VALLEY: 0,
    ANCIENT_BRIDGE: 0,
    MYSTERY_CAVE: 0,
    ANCIENT_TEMPLE: 0,
    GOLDEN_VALLEY: 0,
  } as Record<RegionId, number>;

  for (const r of REGION_ORDER) {
    const first = full.compiled.find((c) => c.segment.region === r);
    if (first) {
      regionStartDistances[r] = first.startDist;
      REGION_THEMES[r].startDistance = Math.round(first.startDist);
    }
  }

  const sampleAt = (rawDist: number, target?: PathSample): PathSample => {
    const out: PathSample = target ?? {
      position: new THREE.Vector3(),
      yaw: 0,
      pitch: 0,
      forward: new THREE.Vector3(),
      right: new THREE.Vector3(),
      segmentIndex: 0,
      sLocal: 0,
      region: 'DEEP_GREEN_JUNGLE',
    };

    const total = full.totalDist;
    const d = ((rawDist % total) + total) % total;

    // Binary search for segment
    let lo = 0;
    let hi = full.compiled.length - 1;
    let segIdx = 0;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      const c = full.compiled[mid];
      if (d < c.startDist) hi = mid - 1;
      else if (d >= c.endDist) lo = mid + 1;
      else {
        segIdx = mid;
        break;
      }
    }

    const cs = full.compiled[segIdx];
    const sLocal = d - cs.startDist;
    const samples = cs.samples;
    const stepLen = cs.segment.length / (samples.length - 1);
    const fIdx = Math.min(samples.length - 2, Math.max(0, Math.floor(sLocal / stepLen)));
    const a = samples[fIdx];
    const b = samples[fIdx + 1];
    const t = Math.min(1, Math.max(0, (sLocal - a.sLocal) / (b.sLocal - a.sLocal || 1)));

    const x = THREE.MathUtils.lerp(a.x, b.x, t);
    const y = THREE.MathUtils.lerp(a.y, b.y, t);
    const z = THREE.MathUtils.lerp(a.z, b.z, t);
    const yaw = THREE.MathUtils.lerp(a.yaw, b.yaw, t);
    const pitch = THREE.MathUtils.lerp(a.pitch, b.pitch, t);

    out.position.set(x, y, z);
    out.yaw = yaw;
    out.pitch = pitch;
    out.forward.set(-Math.sin(yaw), Math.sin(pitch), -Math.cos(yaw)).normalize();
    out.right.set(Math.cos(yaw), 0, -Math.sin(yaw)).normalize();
    out.segmentIndex = segIdx;
    out.sLocal = sLocal;
    out.region = cs.segment.region;
    return out;
  };

  return {
    segments: full.compiled,
    totalLength: full.totalDist,
    regionStartDistances,
    sampleAt,
  };
}
