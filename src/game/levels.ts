import {
  BossKind,
  Collectible,
  DarnboEnemy,
  LavaCube,
  RoadPlatform,
  RoadTheme,
  StageConfig,
} from './types';

export const GROUND_Y = 516;
export const LOGICAL_HEIGHT = 640;
export const TOTAL_STAGES = 100;

export const ROAD_THEMES: RoadTheme[] = [
  {
    id: 1,
    name: 'Carretera Costera',
    skyTop: '#2563EB',
    skyBottom: '#93C5FD',
    horizonGlow: '#DBEAFE',
    farHillColor: '#3B82F6',
    nearHillColor: '#15803D',
    roadTop: '#334155',
    roadBottom: '#1E293B',
    curbPrimary: '#F8FAFC',
    curbSecondary: '#DC2626',
    laneStripe: '#FACC15',
    accentColor: '#2563EB',
  },
  {
    id: 2,
    name: 'Autopista del Valle',
    skyTop: '#0284C7',
    skyBottom: '#BAE6FD',
    horizonGlow: '#E0F2FE',
    farHillColor: '#0D9488',
    nearHillColor: '#166534',
    roadTop: '#374151',
    roadBottom: '#1F2937',
    curbPrimary: '#F1F5F9',
    curbSecondary: '#0284C7',
    laneStripe: '#FDE047',
    accentColor: '#0284C7',
  },
  {
    id: 3,
    name: 'Ruta Dorada',
    skyTop: '#D97706',
    skyBottom: '#FDE68A',
    horizonGlow: '#FEF3C7',
    farHillColor: '#B45309',
    nearHillColor: '#78350F',
    roadTop: '#334155',
    roadBottom: '#1E293B',
    curbPrimary: '#FFFBEB',
    curbSecondary: '#EA580C',
    laneStripe: '#FBBF24',
    accentColor: '#D97706',
  },
  {
    id: 4,
    name: 'Viaducto del Atardecer',
    skyTop: '#7C2D12',
    skyBottom: '#FB923C',
    horizonGlow: '#FED7AA',
    farHillColor: '#9A3412',
    nearHillColor: '#431407',
    roadTop: '#292524',
    roadBottom: '#1C1917',
    curbPrimary: '#F5F5F4',
    curbSecondary: '#F97316',
    laneStripe: '#FACC15',
    accentColor: '#EA580C',
  },
  {
    id: 5,
    name: 'Carretera Volcánica',
    skyTop: '#450A0A',
    skyBottom: '#B91C1C',
    horizonGlow: '#FCA5A5',
    farHillColor: '#7F1D1D',
    nearHillColor: '#291515',
    roadTop: '#27272A',
    roadBottom: '#18181B',
    curbPrimary: '#E4E4E7',
    curbSecondary: '#EF4444',
    laneStripe: '#F59E0B',
    accentColor: '#DC2626',
    hasEmbers: true,
  },
  {
    id: 6,
    name: 'Puente Nocturno',
    skyTop: '#0F172A',
    skyBottom: '#1E3A8A',
    horizonGlow: '#3B82F6',
    farHillColor: '#1E293B',
    nearHillColor: '#0F172A',
    roadTop: '#334155',
    roadBottom: '#0F172A',
    curbPrimary: '#E2E8F0',
    curbSecondary: '#38BDF8',
    laneStripe: '#FDE047',
    accentColor: '#38BDF8',
    isNight: true,
  },
  {
    id: 7,
    name: 'Autopista de Obsidiana',
    skyTop: '#1E1B4B',
    skyBottom: '#4338CA',
    horizonGlow: '#818CF8',
    farHillColor: '#312E81',
    nearHillColor: '#1E1B4B',
    roadTop: '#27272A',
    roadBottom: '#09090B',
    curbPrimary: '#E2E8F0',
    curbSecondary: '#6366F1',
    laneStripe: '#FACC15',
    accentColor: '#6366F1',
    isNight: true,
  },
  {
    id: 8,
    name: 'Ruta Magmática',
    skyTop: '#2B0707',
    skyBottom: '#991B1B',
    horizonGlow: '#F97316',
    farHillColor: '#581212',
    nearHillColor: '#220909',
    roadTop: '#292524',
    roadBottom: '#0C0A09',
    curbPrimary: '#FDE68A',
    curbSecondary: '#DC2626',
    laneStripe: '#FB923C',
    accentColor: '#F97316',
    hasEmbers: true,
  },
  {
    id: 9,
    name: 'Calzada del Cráter',
    skyTop: '#18181B',
    skyBottom: '#7C2D12',
    horizonGlow: '#EA580C',
    farHillColor: '#3F1D14',
    nearHillColor: '#1C1917',
    roadTop: '#27272A',
    roadBottom: '#09090B',
    curbPrimary: '#FEF08A',
    curbSecondary: '#B91C1C',
    laneStripe: '#FACC15',
    accentColor: '#EA580C',
    isNight: true,
    hasEmbers: true,
  },
  {
    id: 10,
    name: 'Fortaleza de Faranbos',
    skyTop: '#140404',
    skyBottom: '#7F1D1D',
    horizonGlow: '#F97316',
    farHillColor: '#450A0A',
    nearHillColor: '#1A0505',
    roadTop: '#1F2937',
    roadBottom: '#09090B',
    curbPrimary: '#FDE047',
    curbSecondary: '#DC2626',
    laneStripe: '#F59E0B',
    accentColor: '#EF4444',
    isNight: true,
    hasEmbers: true,
  },
];

export function getThemeForStage(stageNumber: number): RoadTheme {
  const index = Math.min(9, Math.max(0, Math.floor((stageNumber - 1) / 10)));
  return ROAD_THEMES[index];
}

export function getBossMetaForStage(stageNumber: number): {
  kind: BossKind;
  name: string;
  subtitle: string;
  hp: number;
} | null {
  if (stageNumber % 10 !== 0) return null;
  if (stageNumber === 100) {
    return {
      kind: 'faranbos_king',
      name: 'Faranbos King',
      subtitle: 'Rey Supremo de la Lava · Batalla Final',
      hp: 18,
    };
  }
  const tier = stageNumber / 10; // 1..9
  if (tier % 2 === 1) {
    const names = [
      'Don Boss',
      'Don Boss Blindado',
      'Don Boss Volcánico',
      'Don Boss Supremo',
      'Don Boss Emperador',
    ];
    const idx = Math.floor(tier / 2);
    return {
      kind: 'don_boss',
      name: names[idx] || 'Don Boss',
      subtitle:
        stageNumber === 10
          ? 'Jefe de Carretera · Desbloquea a Don Boss como aliado'
          : `Jefe Intermedio · Fase ${stageNumber}`,
      hp: 5 + idx * 2,
    };
  } else {
    const names = ['Mario', 'Mario Turbo', 'Mario Estelar', 'Mario Supernova'];
    const idx = tier / 2 - 1;
    return {
      kind: 'mario',
      name: names[idx] || 'Mario',
      subtitle:
        stageNumber === 20
          ? 'Rival Especial · Desbloquea a Mario como aliado'
          : `Desafío Especial · Fase ${stageNumber}`,
      hp: 6 + idx * 2,
    };
  }
}

/** Deterministic PRNG (Mulberry32) so every stage 1..100 is consistent and replayable */
function createRng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function generateStage(stageNumber: number): StageConfig {
  const clamped = Math.max(1, Math.min(TOTAL_STAGES, Math.floor(stageNumber)));
  const theme = getThemeForStage(clamped);
  const bossMeta = getBossMetaForStage(clamped);

  // Speed scales gently from Stage 1 (+0) to Stage 100 (+115 px/s)
  const difficulty = (clamped - 1) / 99; // 0..1
  const playerSpeedBonus = Math.round(difficulty * 115);

  if (bossMeta) {
    const arenaLength = 1120;
    const platforms: RoadPlatform[] = [
      { id: 1, x: 165, y: GROUND_Y - 118, w: 165, h: 20 },
      { id: 2, x: 475, y: GROUND_Y - 172, w: 170, h: 20 },
      { id: 3, x: 790, y: GROUND_Y - 118, w: 165, h: 20 },
    ];
    const collectibles: Collectible[] = [
      { id: 1, x: 247, y: GROUND_Y - 156, kind: 'coin', collected: false, bobPhase: 0 },
      { id: 2, x: 560, y: GROUND_Y - 210, kind: 'heart', collected: false, bobPhase: 1.2 },
      { id: 3, x: 872, y: GROUND_Y - 156, kind: 'coin', collected: false, bobPhase: 2.4 },
    ];

    return {
      stageNumber: clamped,
      theme,
      isBossStage: true,
      bossKind: bossMeta.kind,
      bossName: bossMeta.name,
      bossSubtitle: bossMeta.subtitle,
      bossHp: bossMeta.hp,
      length: arenaLength,
      playerSpeedBonus: Math.min(95, playerSpeedBonus),
      lavaCubes: [],
      platforms,
      darnbos: [],
      collectibles,
    };
  }

  // Regular Road Platforming Stage (1..99 non-multiples of 10)
  const rng = createRng(clamped * 7919 + 1337);
  // Crisp, punchy length (~18–32 seconds per stage)
  const length = Math.round(2850 + clamped * 32);

  const lavaCubes: LavaCube[] = [];
  const platforms: RoadPlatform[] = [];
  const darnbos: DarnboEnemy[] = [];
  const collectibles: Collectible[] = [];

  let nextLavaId = 1;
  let nextPlatId = 1;
  let nextDarnboId = 1;
  let nextCoinId = 1;

  // Keep spawn area (0..430) completely clean so Esteban can start smoothly
  let cursorX = 460;
  const endSafeZone = length - 380;

  // Progressive density parameters
  const minGap = Math.max(185, Math.round(295 - difficulty * 105));
  const maxGap = Math.max(255, Math.round(410 - difficulty * 130));
  const darnboSpeedBase = 85 + difficulty * 120;

  while (cursorX < endSafeZone) {
    const roll = rng();

    if (roll < 0.36) {
      // Single or Double Incandescent Lava Cube on clean road
      const isDouble = clamped >= 6 && rng() < 0.25 + difficulty * 0.45;
      const isTall = clamped >= 18 && !isDouble && rng() < 0.2 + difficulty * 0.35;
      const cubeW = isDouble ? 96 : 48;
      const cubeH = isTall ? 72 : 48;

      const cube: LavaCube = {
        id: nextLavaId++,
        x: cursorX,
        y: GROUND_Y - cubeH,
        w: cubeW,
        h: cubeH,
        phase: rng() * Math.PI * 2,
        originX: cursorX,
        originY: GROUND_Y - cubeH,
      };

      // In later stages (35+), occasional gently hovering vertical lava cube
      if (clamped >= 35 && !isDouble && rng() < 0.22) {
        cube.moveAxis = 'y';
        cube.moveRange = 28;
        cube.moveSpeed = 2.1 + difficulty * 1.4;
        cube.originY = GROUND_Y - cubeH - 28;
        cube.y = cube.originY;
      }

      lavaCubes.push(cube);

      // Arc of coins guiding the player's jump over the lava cube
      collectibles.push({
        id: nextCoinId++,
        x: cursorX + cubeW * 0.5,
        y: GROUND_Y - cubeH - 64,
        kind: 'coin',
        collected: false,
        bobPhase: rng() * Math.PI * 2,
      });

      cursorX += cubeW + minGap + rng() * (maxGap - minGap);
    } else if (roll < 0.68) {
      // Road patrol stretch with 1 or 2 Darnbos
      const patrolSpan = 260 + rng() * 140;
      const count = clamped >= 24 && rng() < 0.25 + difficulty * 0.45 ? 2 : 1;

      for (let i = 0; i < count; i++) {
        const variantRoll = rng();
        let variant: DarnboEnemy['variant'] = 'walker';
        if (clamped >= 32 && variantRoll < 0.22 + difficulty * 0.25) {
          variant = 'hopper';
        } else if (clamped >= 12 && variantRoll < 0.52 + difficulty * 0.2) {
          variant = 'sprinter';
        }

        const speedMult = variant === 'sprinter' ? 1.42 : variant === 'hopper' ? 1.12 : 1.0;
        const startX = cursorX + 40 + i * 115;

        darnbos.push({
          id: nextDarnboId++,
          x: startX,
          y: GROUND_Y - 42,
          w: 44,
          h: 42,
          vx: (rng() < 0.5 ? -1 : 1) * darnboSpeedBase * speedMult,
          vy: 0,
          minX: cursorX,
          maxX: cursorX + patrolSpan,
          variant,
          alive: true,
          squashedTimer: 0,
          hopTimer: 0.7 + rng() * 1.1,
          animPhase: rng() * Math.PI * 2,
        });
      }

      // Coins rewarding stomps or high leaps
      collectibles.push({
        id: nextCoinId++,
        x: cursorX + patrolSpan * 0.5,
        y: GROUND_Y - 102,
        kind: 'coin',
        collected: false,
        bobPhase: rng() * Math.PI * 2,
      });

      cursorX += patrolSpan + minGap * 0.85;
    } else if (roll < 0.88) {
      // Elevated highway viaduct platform over lava hazard + bonus pickups
      const platW = 150 + Math.round(rng() * 70);
      const platY = GROUND_Y - (108 + Math.round(rng() * 34));
      platforms.push({
        id: nextPlatId++,
        x: cursorX,
        y: platY,
        w: platW,
        h: 20,
      });

      // Lava cube safely underneath the elevated platform
      const hazardW = clamped >= 15 ? 96 : 48;
      lavaCubes.push({
        id: nextLavaId++,
        x: cursorX + (platW - hazardW) * 0.5,
        y: GROUND_Y - 48,
        w: hazardW,
        h: 48,
        phase: rng() * Math.PI * 2,
        originX: cursorX + (platW - hazardW) * 0.5,
        originY: GROUND_Y - 48,
      });

      // Row of 3 coins on the platform
      for (let c = 0; c < 3; c++) {
        collectibles.push({
          id: nextCoinId++,
          x: cursorX + 35 + c * ((platW - 70) / 2),
          y: platY - 34,
          kind: 'coin',
          collected: false,
          bobPhase: c * 0.7,
        });
      }

      // On higher stages, occasionally place a Darnbo patrolling on top of wider platforms
      if (clamped >= 28 && platW >= 185 && rng() < 0.45) {
        darnbos.push({
          id: nextDarnboId++,
          x: cursorX + platW * 0.5,
          y: platY - 42,
          w: 44,
          h: 42,
          vx: darnboSpeedBase * 0.85,
          vy: 0,
          minX: cursorX + 6,
          maxX: cursorX + platW - 50,
          variant: 'walker',
          alive: true,
          squashedTimer: 0,
          hopTimer: 1,
          animPhase: rng() * Math.PI * 2,
        });
      }

      cursorX += platW + minGap;
    } else {
      // Rhythmic double-hop sequence: lava cube -> safe landing -> lava cube + Darnbo
      const gapBetween = 195 + Math.round(rng() * 45);
      lavaCubes.push({
        id: nextLavaId++,
        x: cursorX,
        y: GROUND_Y - 48,
        w: 48,
        h: 48,
        phase: rng() * Math.PI * 2,
        originX: cursorX,
        originY: GROUND_Y - 48,
      });

      lavaCubes.push({
        id: nextLavaId++,
        x: cursorX + 48 + gapBetween,
        y: GROUND_Y - 52,
        w: 52,
        h: 52,
        phase: rng() * Math.PI * 2,
        originX: cursorX + 48 + gapBetween,
        originY: GROUND_Y - 52,
      });

      // Darnbo patrolling safely in the middle lane if space permits
      if (clamped >= 14 && gapBetween >= 210) {
        darnbos.push({
          id: nextDarnboId++,
          x: cursorX + 85,
          y: GROUND_Y - 42,
          w: 44,
          h: 42,
          vx: darnboSpeedBase * 0.9,
          vy: 0,
          minX: cursorX + 58,
          maxX: cursorX + 48 + gapBetween - 54,
          variant: 'walker',
          alive: true,
          squashedTimer: 0,
          hopTimer: 1,
          animPhase: rng() * Math.PI * 2,
        });
      }

      collectibles.push({
        id: nextCoinId++,
        x: cursorX + 24,
        y: GROUND_Y - 115,
        kind: 'coin',
        collected: false,
        bobPhase: 0,
      });
      collectibles.push({
        id: nextCoinId++,
        x: cursorX + 48 + gapBetween + 26,
        y: GROUND_Y - 120,
        kind: 'coin',
        collected: false,
        bobPhase: 1.5,
      });

      cursorX += 48 + gapBetween + 52 + minGap;
    }
  }

  // Place a helpful Heart or Shield pickup midway through tougher stages
  if (clamped % 4 === 0) {
    collectibles.push({
      id: nextCoinId++,
      x: Math.round(length * 0.55),
      y: GROUND_Y - 135,
      kind: 'heart',
      collected: false,
      bobPhase: 0.4,
    });
  } else if (clamped % 3 === 0) {
    collectibles.push({
      id: nextCoinId++,
      x: Math.round(length * 0.5),
      y: GROUND_Y - 135,
      kind: 'shield',
      collected: false,
      bobPhase: 0.8,
    });
  }

  return {
    stageNumber: clamped,
    theme,
    isBossStage: false,
    length,
    playerSpeedBonus,
    lavaCubes,
    platforms,
    darnbos,
    collectibles,
  };
}
