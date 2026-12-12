export type GameScreenState =
  | 'TITLE_MENU'
  | 'PLAYING'
  | 'PAUSED'
  | 'STAGE_CLEAR'
  | 'GAME_OVER'
  | 'VICTORY';

export type AllyId = 'none' | 'don_boss' | 'mario';

export type BossKind = 'don_boss' | 'mario' | 'faranbos_king';

export interface RoadTheme {
  id: number;
  name: string;
  skyTop: string;
  skyBottom: string;
  horizonGlow: string;
  farHillColor: string;
  nearHillColor: string;
  roadTop: string;
  roadBottom: string;
  curbPrimary: string;
  curbSecondary: string;
  laneStripe: string;
  accentColor: string;
  isNight?: boolean;
  hasEmbers?: boolean;
}

export interface LavaCube {
  id: number;
  x: number;
  y: number;
  w: number;
  h: number;
  phase: number;
  /** Optional oscillating vertical/horizontal movement in advanced stages */
  moveAxis?: 'y' | 'x';
  moveRange?: number;
  moveSpeed?: number;
  originX: number;
  originY: number;
  temporary?: boolean;
  ttl?: number;
}

export interface RoadPlatform {
  id: number;
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface DarnboEnemy {
  id: number;
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  minX: number;
  maxX: number;
  variant: 'walker' | 'sprinter' | 'hopper';
  alive: boolean;
  squashedTimer: number;
  hopTimer: number;
  animPhase: number;
}

export interface Collectible {
  id: number;
  x: number;
  y: number;
  kind: 'coin' | 'heart' | 'shield';
  collected: boolean;
  bobPhase: number;
}

export interface BossProjectile {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  kind: 'lava_cube' | 'shockwave' | 'fireball' | 'ally_fireball' | 'ally_wave';
  gravity: number;
  life: number;
  maxLife: number;
  fromAlly?: boolean;
}

export type BossAIState =
  | 'IDLE'
  | 'PATROL'
  | 'TELEGRAPH_CHARGE'
  | 'CHARGING'
  | 'TELEGRAPH_SLAM'
  | 'SLAMMING'
  | 'JUMP_ATTACK'
  | 'VULNERABLE'
  | 'HURT'
  | 'DEFEATED';

export interface BossEntity {
  kind: BossKind;
  name: string;
  subtitle: string;
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  facing: -1 | 1;
  hp: number;
  maxHp: number;
  state: BossAIState;
  stateTimer: number;
  attackCooldown: number;
  hurtTimer: number;
  invulnTimer: number;
  attackIndex: number;
  phase: 1 | 2 | 3;
  animPhase: number;
  arenaLeft: number;
  arenaRight: number;
}

export interface ActiveAlly {
  kind: 'don_boss' | 'mario';
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: -1 | 1;
  timer: number;
  maxTimer: number;
  actionCooldown: number;
  animPhase: number;
}

export interface PlayerEntity {
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  facing: -1 | 1;
  onGround: boolean;
  jumpsLeft: number;
  coyoteTimer: number;
  jumpBufferTimer: number;
  invulnTimer: number;
  shieldActive: boolean;
  runCycle: number;
  squashX: number;
  squashY: number;
  comboCount: number;
  comboTimer: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  gravity: number;
  trail?: boolean;
}

export interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  scale: number;
  life: number;
  maxLife: number;
}

export interface StageConfig {
  stageNumber: number;
  theme: RoadTheme;
  isBossStage: boolean;
  bossKind?: BossKind;
  bossName?: string;
  bossSubtitle?: string;
  bossHp?: number;
  length: number;
  playerSpeedBonus: number;
  lavaCubes: LavaCube[];
  platforms: RoadPlatform[];
  darnbos: DarnboEnemy[];
  collectibles: Collectible[];
}

export interface HudSnapshot {
  screen: GameScreenState;
  stage: number;
  zoneName: string;
  lives: number;
  maxLives: number;
  score: number;
  highScore: number;
  combo: number;
  progress: number; // 0..1 along road
  shieldActive: boolean;
  allyCharge: number; // 0..100
  selectedAlly: AllyId;
  activeAllyKind: AllyId;
  activeAllyTimeLeft: number;
  unlockedAllies: {
    don_boss: boolean;
    mario: boolean;
  };
  boss: {
    name: string;
    subtitle: string;
    kind: BossKind;
    hp: number;
    maxHp: number;
    phase: 1 | 2 | 3;
    vulnerable: boolean;
  } | null;
  stageClearReward: {
    stageCleared: number;
    stageBonus: number;
    newlyUnlockedAlly: AllyId | null;
    defeatedBossName: string | null;
  } | null;
}

export interface SavedProgress {
  highestStage: number;
  highScore: number;
  unlockedDonBoss: boolean;
  unlockedMario: boolean;
  selectedAlly: AllyId;
  soundEnabled: boolean;
  defeatedFaranbos: boolean;
}

export interface InputState {
  left: boolean;
  right: boolean;
  jumpHeld: boolean;
  jumpPressed: boolean;
  allyPressed: boolean;
}
