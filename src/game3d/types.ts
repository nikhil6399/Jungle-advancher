export type GameScreen =
  | 'SPLASH'
  | 'MAIN_MENU'
  | 'REGION_SELECT'
  | 'SHOP'
  | 'PLAYING'
  | 'PAUSED'
  | 'GAME_OVER'
  | 'SETTINGS';

export type RegionId =
  | 'DEEP_GREEN_JUNGLE'
  | 'WATERFALL_VALLEY'
  | 'ANCIENT_BRIDGE'
  | 'MYSTERY_CAVE'
  | 'ANCIENT_TEMPLE'
  | 'GOLDEN_VALLEY';

export type PowerUpType = 'MAGNET' | 'SHIELD' | 'BOOST';

export type SegmentKind =
  | 'straight'
  | 'curve_left'
  | 'curve_right'
  | 'slope_up'
  | 'slope_down'
  | 'turn_left'
  | 'turn_right'
  | 'bridge'
  | 'broken_bridge'
  | 'tunnel'
  | 'branch_left_secret'
  | 'temple_courtyard';

export interface RegionTheme {
  id: RegionId;
  index: number;
  name: string;
  subtitle: string;
  skyHex: number;
  fogHex: number;
  fogDensity: number;
  sunHex: number;
  sunIntensity: number;
  hemiSkyHex: number;
  hemiGroundHex: number;
  accentCss: string;
  startDistance: number;
}

export type ObstacleKind =
  | 'rock'
  | 'log_jump'
  | 'low_branch_slide'
  | 'temple_lintel_slide'
  | 'cave_stalactite_slide'
  | 'crystal_cluster'
  | 'broken_gap'
  | 'totem_pillar';

export interface TrackObstacle {
  id: string;
  sLocal: number; // distance along segment [0..length]
  lane: -1 | 0 | 1 | 'ALL'; // 'ALL' for full-width jump/slide/gap obstacles
  kind: ObstacleKind;
}

export interface TrackCollectible {
  id: string;
  sLocal: number;
  lane: -1 | 0 | 1;
  yOffset: number;
  kind: 'coin' | 'banana' | 'golden_banana';
}

export interface TrackPowerUp {
  id: string;
  sLocal: number;
  lane: -1 | 0 | 1;
  kind: PowerUpType;
}

export interface TrackSegment {
  id: string;
  region: RegionId;
  kind: SegmentKind;
  length: number;
  curveAngle: number; // radians (+left, -right)
  elevationDelta: number;
  turnDirection?: 'LEFT' | 'RIGHT'; // For sharp 90-degree corners or branch junctions
  isBranchOptional?: boolean; // True when player can choose Main (Right) or Secret Passage (Left)
  hasWaterfallSide?: 'LEFT' | 'RIGHT' | 'BOTH';
  hasRiverBelow?: boolean;
  obstacles: TrackObstacle[];
  collectibles: TrackCollectible[];
  powerUps: TrackPowerUp[];
  isCheckpoint?: boolean;
  checkpointLabel?: string;
}

export interface SaveData3D {
  highScore: number;
  bestDistance: number;
  totalCoins: number;
  totalBananas: number;
  unlockedRegions: RegionId[];
  upgrades: {
    magnetLevel: number; // 1..5
    shieldLevel: number; // 1..5
    boostLevel: number; // 1..5
  };
  soundEnabled: boolean;
  musicEnabled: boolean;
  cameraTiltEnabled: boolean;
}

export interface HudSnapshot3D {
  score: number;
  distance: number;
  coins: number;
  bananas: number;
  hearts: number;
  maxHearts: number;
  regionId: RegionId;
  regionName: string;
  speedKmh: number;
  activePowerUps: {
    magnetRemaining: number;
    shieldActive: boolean;
    boostRemaining: number;
  };
  turnPrompt: 'LEFT' | 'RIGHT' | 'BRANCH' | null;
  bannerText: string | null;
  lap: number;
}

export interface RunSummary3D {
  score: number;
  distance: number;
  coins: number;
  bananas: number;
  regionReached: string;
  isNewHighScore: boolean;
  newlyUnlockedRegion: string | null;
}

export type SwipeDirection = 'LEFT' | 'RIGHT' | 'UP' | 'DOWN';
