import { soundEngine } from './audio';
import { GROUND_Y, LOGICAL_HEIGHT, TOTAL_STAGES, generateStage } from './levels';
import { ESTEBAN_PHOTO_URL, renderGameFrame } from './renderer';
import {
  ActiveAlly,
  AllyId,
  BossEntity,
  BossProjectile,
  FloatingText,
  GameScreenState,
  HudSnapshot,
  InputState,
  Particle,
  PlayerEntity,
  SavedProgress,
  StageConfig,
} from './types';

const STORAGE_KEY = 'esteban_faranbos_progress_v1';

const GRAVITY = 1950;
const BASE_RUN_SPEED = 335;
const JUMP_VELOCITY = -735;
const DOUBLE_JUMP_VELOCITY = -660;
const MAX_LIVES = 5;

export function loadSavedProgress(): SavedProgress {
  const defaults: SavedProgress = {
    highestStage: 1,
    highScore: 0,
    unlockedDonBoss: false,
    unlockedMario: false,
    selectedAlly: 'none',
    soundEnabled: true,
    defeatedFaranbos: false,
  };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<SavedProgress>;
    return {
      highestStage: Math.max(1, Math.min(TOTAL_STAGES, Number(parsed.highestStage) || 1)),
      highScore: Math.max(0, Number(parsed.highScore) || 0),
      unlockedDonBoss: Boolean(parsed.unlockedDonBoss),
      unlockedMario: Boolean(parsed.unlockedMario),
      selectedAlly:
        parsed.selectedAlly === 'don_boss' || parsed.selectedAlly === 'mario'
          ? parsed.selectedAlly
          : 'none',
      soundEnabled: parsed.soundEnabled !== false,
      defeatedFaranbos: Boolean(parsed.defeatedFaranbos),
    };
  } catch {
    return defaults;
  }
}

export function saveProgress(progress: SavedProgress) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors
  }
}

export class GameEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private onHudChange: (snapshot: HudSnapshot) => void;
  private onProgressChange: (progress: SavedProgress) => void;

  private rafId: number | null = null;
  private lastTimestamp = 0;
  private elapsedTime = 0;
  private hitstopTimer = 0;
  private shakeTimer = 0;
  private shakeIntensity = 0;
  private redFlashTimer = 0;
  private goodBannerTimer = 0;
  private goodBannerText = '';
  private celebrationFireworkTimer = 0;
  private clearedCubeIds = new Set<number>();

  private logicalWidth = 1140;
  private cameraX = 0;

  private screen: GameScreenState = 'TITLE_MENU';
  private progress: SavedProgress;
  private stage: StageConfig;
  private player: PlayerEntity;
  private boss: BossEntity | null = null;
  private ally: ActiveAlly | null = null;
  private projectiles: BossProjectile[] = [];
  private particles: Particle[] = [];
  private floatingTexts: FloatingText[] = [];
  private nextProjectileId = 1;

  private lives = 3;
  private score = 0;
  private allyCharge = 100;
  private stageClearReward: HudSnapshot['stageClearReward'] = null;

  private estebanImage: HTMLImageElement | null = null;
  private input: InputState = {
    left: false,
    right: false,
    jumpHeld: false,
    jumpPressed: false,
    allyPressed: false,
  };
  private prevJumpHeld = false;
  private hudSyncAccumulator = 0;

  constructor(
    canvas: HTMLCanvasElement,
    onHudChange: (snapshot: HudSnapshot) => void,
    onProgressChange: (progress: SavedProgress) => void
  ) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Could not initialize 2D canvas context');
    }
    this.ctx = context;
    this.onHudChange = onHudChange;
    this.onProgressChange = onProgressChange;

    this.progress = loadSavedProgress();
    soundEngine.setEnabled(this.progress.soundEnabled);

    this.stage = generateStage(1);
    this.player = this.createPlayer();

    // Load Esteban's real photograph directly
    const img = new Image();
    img.src = ESTEBAN_PHOTO_URL;
    this.estebanImage = img;

    this.handleResize();
    this.emitHud();
  }

  private createPlayer(): PlayerEntity {
    return {
      x: 110,
      y: GROUND_Y - 72,
      w: 44,
      h: 72,
      vx: 0,
      vy: 0,
      facing: 1,
      onGround: true,
      jumpsLeft: 2,
      coyoteTimer: 0,
      jumpBufferTimer: 0,
      invulnTimer: 0,
      shieldActive: false,
      runCycle: 0,
      squashX: 1,
      squashY: 1,
      comboCount: 0,
      comboTimer: 0,
    };
  }

  public startLoop() {
    if (this.rafId !== null) return;
    this.lastTimestamp = performance.now();
    const tick = (now: number) => {
      const rawDt = (now - this.lastTimestamp) / 1000;
      this.lastTimestamp = now;
      const dt = Math.min(0.05, Math.max(0.001, rawDt));
      this.update(dt);
      this.render();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  public destroy() {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    soundEngine.stopMusic();
  }

  public handleResize() {
    const parent = this.canvas.parentElement;
    if (!parent) return;
    const rect = parent.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.max(320, rect.width);
    const height = Math.max(320, rect.height);
    this.canvas.width = Math.round(width * dpr);
    this.canvas.height = Math.round(height * dpr);
    this.logicalWidth = Math.max(680, Math.min(1380, Math.round(LOGICAL_HEIGHT * (width / height))));
  }

  public setInputKey(key: 'left' | 'right' | 'jump', pressed: boolean) {
    if (key === 'left') this.input.left = pressed;
    if (key === 'right') this.input.right = pressed;
    if (key === 'jump') {
      if (pressed && !this.input.jumpHeld) {
        this.input.jumpPressed = true;
      }
      this.input.jumpHeld = pressed;
    }
  }

  public triggerAllyPower() {
    this.input.allyPressed = true;
  }

  public setSoundEnabled(enabled: boolean) {
    this.progress = { ...this.progress, soundEnabled: enabled };
    soundEngine.setEnabled(enabled);
    if (enabled && this.screen === 'PLAYING') {
      soundEngine.unlock();
      soundEngine.startMusic(this.stage.isBossStage);
    }
    saveProgress(this.progress);
    this.onProgressChange(this.progress);
  }

  public selectAlly(ally: AllyId) {
    if (ally === 'don_boss' && !this.progress.unlockedDonBoss) return;
    if (ally === 'mario' && !this.progress.unlockedMario) return;
    this.progress = { ...this.progress, selectedAlly: ally };
    saveProgress(this.progress);
    this.onProgressChange(this.progress);
    this.emitHud();
  }

  public startNewGame(startStage = 1, resetScore = true) {
    soundEngine.unlock();
    if (resetScore) {
      this.score = 0;
      this.lives = 3;
    } else if (this.lives <= 0) {
      this.lives = 3;
    }
    this.loadStage(startStage);
    this.screen = 'PLAYING';
    soundEngine.startMusic(this.stage.isBossStage);
    this.emitHud();
  }

  public loadStage(stageNumber: number) {
    this.stage = generateStage(stageNumber);
    this.player = this.createPlayer();
    this.projectiles = [];
    this.particles = [];
    this.floatingTexts = [];
    this.ally = null;
    this.allyCharge = 100;
    this.stageClearReward = null;
    this.cameraX = 0;
    this.hitstopTimer = 0;
    this.shakeTimer = 0;
    this.redFlashTimer = 0;
    this.goodBannerTimer = 0;
    this.clearedCubeIds.clear();

    if (this.stage.isBossStage && this.stage.bossKind && this.stage.bossHp) {
      const kind = this.stage.bossKind;
      const isKing = kind === 'faranbos_king';
      const w = isKing ? 126 : kind === 'don_boss' ? 84 : 66;
      const h = isKing ? 148 : kind === 'don_boss' ? 98 : 82;
      this.boss = {
        kind,
        name: this.stage.bossName || 'Jefe',
        subtitle: this.stage.bossSubtitle || '',
        x: this.stage.length - 230,
        y: GROUND_Y - h,
        w,
        h,
        vx: 0,
        vy: 0,
        facing: -1,
        hp: this.stage.bossHp,
        maxHp: this.stage.bossHp,
        state: 'PATROL',
        stateTimer: 1.4,
        attackCooldown: 1.5,
        hurtTimer: 0,
        invulnTimer: 0,
        attackIndex: 0,
        phase: 1,
        animPhase: 0,
        arenaLeft: 44,
        arenaRight: this.stage.length - 44,
      };
      soundEngine.playBossWarning();
      this.addFloatingText(
        this.stage.length * 0.5,
        GROUND_Y - 220,
        `¡${this.boss.name.toUpperCase()}!`,
        '#FACC15',
        1.5
      );
    } else {
      this.boss = null;
      this.addFloatingText(240, GROUND_Y - 145, `FASE ${this.stage.stageNumber}`, '#FFFFFF', 1.25);
    }

    this.emitHud();
  }

  public nextStage() {
    const next = Math.min(TOTAL_STAGES, this.stage.stageNumber + 1);
    this.loadStage(next);
    this.screen = 'PLAYING';
    soundEngine.startMusic(this.stage.isBossStage);
    this.emitHud();
  }

  public restartCurrentStage() {
    if (this.lives <= 0) {
      this.lives = 3;
      this.score = Math.max(0, Math.floor(this.score * 0.8));
    }
    this.loadStage(this.stage.stageNumber);
    this.screen = 'PLAYING';
    soundEngine.startMusic(this.stage.isBossStage);
    this.emitHud();
  }

  public togglePause() {
    if (this.screen === 'PLAYING') {
      this.screen = 'PAUSED';
      soundEngine.stopMusic();
      this.emitHud();
    } else if (this.screen === 'PAUSED') {
      this.screen = 'PLAYING';
      soundEngine.startMusic(this.stage.isBossStage);
      this.emitHud();
    }
  }

  public returnToTitle() {
    this.screen = 'TITLE_MENU';
    soundEngine.stopMusic();
    this.stage = generateStage(1);
    this.player = this.createPlayer();
    this.boss = null;
    this.ally = null;
    this.cameraX = 0;
    this.emitHud();
  }

  public getScreen(): GameScreenState {
    return this.screen;
  }

  public getProgress(): SavedProgress {
    return this.progress;
  }

  private update(dt: number) {
    this.elapsedTime += dt;

    if (this.screen === 'TITLE_MENU') {
      // Gentle scenic road scroll preview on title screen
      this.cameraX = (this.cameraX + dt * 65) % 1400;
      this.player.x = this.cameraX + 160;
      this.player.y = GROUND_Y - this.player.h;
      this.player.vx = 140;
      this.player.runCycle += dt * 11;
      return;
    }

    if (this.redFlashTimer > 0) {
      this.redFlashTimer = Math.max(0, this.redFlashTimer - dt);
    }
    if (this.goodBannerTimer > 0) {
      this.goodBannerTimer = Math.max(0, this.goodBannerTimer - dt);
    }

    if (this.screen !== 'PLAYING') {
      if (this.screen === 'STAGE_CLEAR' || this.screen === 'VICTORY') {
        this.celebrationFireworkTimer -= dt;
        if (this.celebrationFireworkTimer <= 0) {
          this.celebrationFireworkTimer = this.screen === 'VICTORY' ? 0.42 : 0.65;
          this.spawnSkyFireworks(1);
        }
      }
      if (this.shakeTimer > 0) {
        this.shakeTimer = Math.max(0, this.shakeTimer - dt);
      }
      this.updateParticlesAndText(dt);
      return;
    }

    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= dt;
      return;
    }

    if (this.shakeTimer > 0) {
      this.shakeTimer -= dt;
    }

    this.updatePlayer(dt);
    this.updateLavaCubes(dt);
    this.updateDarnbos(dt);
    this.updateCollectibles();
    this.updateAlly(dt);
    this.updateBoss(dt);
    this.updateProjectiles(dt);
    this.updateParticlesAndText(dt);
    this.updateCamera(dt);

    // Check stage completion on regular road stages
    if (!this.stage.isBossStage && this.player.x + this.player.w >= this.stage.length - 108) {
      this.completeCurrentStage(null);
    }

    // Reset single-frame button presses
    this.input.jumpPressed = false;
    this.input.allyPressed = false;
    this.prevJumpHeld = this.input.jumpHeld;

    this.hudSyncAccumulator += dt;
    if (this.hudSyncAccumulator >= 0.08) {
      this.hudSyncAccumulator = 0;
      this.emitHud();
    }
  }

  private updatePlayer(dt: number) {
    const p = this.player;
    const speedBoost = this.ally?.kind === 'mario' ? 55 : 0;
    const maxSpeed = BASE_RUN_SPEED + this.stage.playerSpeedBonus + speedBoost;

    let moveDir = 0;
    if (this.input.left) moveDir -= 1;
    if (this.input.right) moveDir += 1;

    if (moveDir !== 0) {
      p.facing = moveDir > 0 ? 1 : -1;
      const accel = p.onGround ? 2600 : 1850;
      p.vx += moveDir * accel * dt;
      if (Math.abs(p.vx) > maxSpeed) {
        p.vx = Math.sign(p.vx) * maxSpeed;
      }
    } else {
      const friction = p.onGround ? 2400 : 900;
      if (Math.abs(p.vx) <= friction * dt) {
        p.vx = 0;
      } else {
        p.vx -= Math.sign(p.vx) * friction * dt;
      }
    }

    // Coyote time & jump buffer
    if (p.onGround) {
      p.coyoteTimer = 0.11;
      p.jumpsLeft = 2;
    } else {
      p.coyoteTimer = Math.max(0, p.coyoteTimer - dt);
    }

    if (this.input.jumpPressed) {
      p.jumpBufferTimer = 0.12;
    } else {
      p.jumpBufferTimer = Math.max(0, p.jumpBufferTimer - dt);
    }

    // Execute Jump or Double Jump
    if (p.jumpBufferTimer > 0) {
      if (p.coyoteTimer > 0) {
        p.vy = JUMP_VELOCITY * (this.ally?.kind === 'mario' ? 1.06 : 1);
        p.onGround = false;
        p.coyoteTimer = 0;
        p.jumpBufferTimer = 0;
        p.jumpsLeft = 1;
        p.squashX = 0.84;
        p.squashY = 1.2;
        soundEngine.playJump(false);
        this.spawnBurst(p.x + p.w * 0.5, p.y + p.h, '#E2E8F0', 7, 130);
      } else if (p.jumpsLeft > 0) {
        p.vy = DOUBLE_JUMP_VELOCITY * (this.ally?.kind === 'mario' ? 1.05 : 1);
        p.jumpBufferTimer = 0;
        p.jumpsLeft -= 1;
        p.squashX = 0.85;
        p.squashY = 1.18;
        soundEngine.playJump(true);
        this.spawnBurst(p.x + p.w * 0.5, p.y + p.h, '#60A5FA', 10, 175);
      }
    }

    // Variable jump height cut when releasing button early
    if (!this.input.jumpHeld && this.prevJumpHeld && p.vy < -240) {
      p.vy *= 0.58;
    }

    // Trigger Ally Special Power
    if (this.input.allyPressed) {
      this.trySummonAlly();
    }

    // Integrate physics
    const prevBottom = p.y + p.h;
    p.vy = Math.min(1100, p.vy + GRAVITY * dt);
    p.x += p.vx * dt;
    p.y += p.vy * dt;

    // Horizontal stage boundaries
    const minX = this.stage.isBossStage ? 32 : 12;
    const maxX = this.stage.length - p.w - (this.stage.isBossStage ? 32 : 12);
    if (p.x < minX) {
      p.x = minX;
      p.vx = 0;
    }
    if (p.x > maxX) {
      p.x = maxX;
      p.vx = 0;
    }

    // Platform & Road Ground Collision
    const wasOnGround = p.onGround;
    p.onGround = false;

    if (p.vy >= 0) {
      for (const plat of this.stage.platforms) {
        const withinX = p.x + p.w - 8 > plat.x && p.x + 8 < plat.x + plat.w;
        if (withinX && prevBottom <= plat.y + 10 && p.y + p.h >= plat.y) {
          p.y = plat.y - p.h;
          p.vy = 0;
          p.onGround = true;
          break;
        }
      }
    }

    if (p.y + p.h >= GROUND_Y) {
      p.y = GROUND_Y - p.h;
      p.vy = 0;
      p.onGround = true;
    }

    if (!wasOnGround && p.onGround) {
      p.squashX = 1.18;
      p.squashY = 0.84;
      this.spawnBurst(p.x + p.w * 0.5, p.y + p.h, '#CBD5E1', 5, 95);
    }

    // Smoothly relax squash & stretch
    p.squashX += (1 - p.squashX) * Math.min(1, dt * 14);
    p.squashY += (1 - p.squashY) * Math.min(1, dt * 14);

    if (p.onGround && Math.abs(p.vx) > 20) {
      p.runCycle += dt * (Math.abs(p.vx) * 0.044);
    }

    if (p.invulnTimer > 0) p.invulnTimer = Math.max(0, p.invulnTimer - dt);
    if (p.comboTimer > 0) {
      p.comboTimer -= dt;
      if (p.comboTimer <= 0) p.comboCount = 0;
    }
  }

  private trySummonAlly() {
    const chosen = this.progress.selectedAlly;
    if (chosen === 'none' || this.ally || this.allyCharge < 100) return;

    this.allyCharge = 0;
    this.ally = {
      kind: chosen,
      x: Math.max(40, this.player.x - 56),
      y: GROUND_Y - 68,
      vx: 0,
      vy: 0,
      facing: this.player.facing,
      timer: 7.5,
      maxTimer: 7.5,
      actionCooldown: 0.35,
      animPhase: 0,
    };

    soundEngine.playAllySummon();
    if (chosen === 'don_boss') {
      this.player.shieldActive = true;
      this.addFloatingText(
        this.player.x + 22,
        this.player.y - 24,
        '¡DON BOSS AL RESCATE!',
        '#FACC15',
        1.15
      );
      this.spawnBurst(this.ally.x + 28, this.ally.y + 34, '#FACC15', 18, 260);
    } else {
      this.addFloatingText(
        this.player.x + 22,
        this.player.y - 24,
        '¡MARIO SE UNE!',
        '#38BDF8',
        1.15
      );
      this.spawnBurst(this.ally.x + 28, this.ally.y + 34, '#EF4444', 18, 260);
    }
    this.emitHud();
  }

  private updateAlly(dt: number) {
    if (!this.ally) {
      // Gentle passive recharge
      if (this.progress.selectedAlly !== 'none' && this.allyCharge < 100) {
        this.allyCharge = Math.min(100, this.allyCharge + dt * 5.5);
      }
      return;
    }

    const a = this.ally;
    a.timer -= dt;
    a.animPhase += dt * 8;
    a.actionCooldown -= dt;

    // Follow Esteban smoothly
    const targetX = this.player.x - this.player.facing * 64;
    const dx = targetX - a.x;
    a.vx = dx * 5.5;
    a.x += a.vx * dt;
    a.y = GROUND_Y - 68 - Math.abs(Math.sin(a.animPhase)) * 14;
    a.facing = this.boss
      ? this.boss.x > a.x
        ? 1
        : -1
      : this.player.facing;

    if (a.actionCooldown <= 0) {
      if (a.kind === 'mario') {
        a.actionCooldown = 0.85;
        this.projectiles.push({
          id: this.nextProjectileId++,
          x: a.x + 28 + a.facing * 20,
          y: a.y + 32,
          vx: a.facing * 520,
          vy: -140,
          radius: 11,
          kind: 'ally_fireball',
          gravity: 560,
          life: 1.8,
          maxLife: 1.8,
          fromAlly: true,
        });
        soundEngine.playJump(true);
      } else {
        a.actionCooldown = 1.45;
        this.projectiles.push({
          id: this.nextProjectileId++,
          x: a.x + 28 + a.facing * 24,
          y: GROUND_Y - 4,
          vx: a.facing * 430,
          vy: 0,
          radius: 22,
          kind: 'ally_wave',
          gravity: 0,
          life: 1.4,
          maxLife: 1.4,
          fromAlly: true,
        });
        soundEngine.playBossSlam();
      }
    }

    if (a.timer <= 0) {
      this.spawnBurst(a.x + 28, a.y + 34, '#F8FAFC', 12, 180);
      this.ally = null;
      this.emitHud();
    }
  }

  private updateLavaCubes(dt: number) {
    const p = this.player;
    for (let i = this.stage.lavaCubes.length - 1; i >= 0; i--) {
      const cube = this.stage.lavaCubes[i];
      if (cube.moveAxis === 'y' && cube.moveRange && cube.moveSpeed) {
        cube.y = cube.originY + Math.sin(this.elapsedTime * cube.moveSpeed + cube.phase) * cube.moveRange;
      }
      if (cube.temporary && cube.ttl !== undefined) {
        cube.ttl -= dt;
        if (cube.ttl <= 0) {
          this.spawnBurst(cube.x + cube.w * 0.5, cube.y + cube.h * 0.5, '#F97316', 10, 160);
          this.stage.lavaCubes.splice(i, 1);
          continue;
        }
      }

      // Emit subtle rising lava spark occasionally
      if (Math.random() < dt * 2.5 && Math.abs(cube.x - this.cameraX) < this.logicalWidth + 100) {
        this.particles.push({
          x: cube.x + Math.random() * cube.w,
          y: cube.y + 4,
          vx: (Math.random() - 0.5) * 35,
          vy: -45 - Math.random() * 55,
          size: 2.5,
          color: Math.random() < 0.5 ? '#FDE047' : '#F97316',
          alpha: 0.9,
          life: 0.45,
          maxLife: 0.45,
          gravity: -20,
        });
      }

      // Forgiving hitbox check against Esteban
      if (
        this.overlaps(
          p.x + 8,
          p.y + 8,
          p.w - 16,
          p.h - 10,
          cube.x + 5,
          cube.y + 5,
          cube.w - 10,
          cube.h - 8
        )
      ) {
        this.clearedCubeIds.add(cube.id);
        this.damagePlayer(cube.x + cube.w * 0.5);
      } else if (
        !cube.temporary &&
        !this.clearedCubeIds.has(cube.id) &&
        p.x > cube.x + cube.w + 4 &&
        p.invulnTimer <= 0
      ) {
        this.clearedCubeIds.add(cube.id);
        this.addScore(25);
        this.addFloatingText(p.x + p.w * 0.5, p.y - 14, '¡BIEN ESTEBAN! +25', '#FDE047', 1.0);
        this.triggerBienEsteban(false);
      }
    }
  }

  private updateDarnbos(dt: number) {
    const p = this.player;
    for (const d of this.stage.darnbos) {
      if (!d.alive) {
        if (d.squashedTimer > 0) d.squashedTimer -= dt;
        continue;
      }

      d.x += d.vx * dt;
      if (d.x <= d.minX) {
        d.x = d.minX;
        d.vx = Math.abs(d.vx);
      } else if (d.x >= d.maxX) {
        d.x = d.maxX;
        d.vx = -Math.abs(d.vx);
      }

      // Hopper Darnbo jumps periodically
      if (d.variant === 'hopper') {
        d.hopTimer -= dt;
        if (d.hopTimer <= 0 && d.y >= GROUND_Y - d.h - 1) {
          d.vy = -460;
          d.hopTimer = 1.45;
        }
        d.vy += GRAVITY * 0.85 * dt;
        d.y += d.vy * dt;
        if (d.y >= GROUND_Y - d.h) {
          d.y = GROUND_Y - d.h;
          d.vy = 0;
        }
      }

      // Collision with Esteban
      if (
        this.overlaps(
          p.x + 6,
          p.y + 6,
          p.w - 12,
          p.h - 6,
          d.x + 4,
          d.y + 4,
          d.w - 8,
          d.h - 4
        )
      ) {
        const isStomp = p.vy > 0 && p.y + p.h - p.vy * dt <= d.y + d.h * 0.58;
        if (isStomp) {
          this.defeatDarnbo(d, true);
          p.vy = -510;
          p.jumpsLeft = 1;
          p.squashX = 1.2;
          p.squashY = 0.82;
        } else {
          this.damagePlayer(d.x + d.w * 0.5);
        }
      }
    }
  }

  private defeatDarnbo(d: { alive: boolean; squashedTimer: number; x: number; y: number; w: number; h: number }, byPlayer: boolean) {
    if (!d.alive) return;
    d.alive = false;
    d.squashedTimer = 0.35;
    if (byPlayer) {
      this.player.comboCount += 1;
      this.player.comboTimer = 2.6;
    }
    const mult = Math.max(1, this.player.comboCount);
    const pts = 100 * mult;
    this.addScore(pts);
    this.allyCharge = Math.min(100, this.allyCharge + 18);
    soundEngine.playStomp(mult);
    this.spawnBurst(d.x + d.w * 0.5, d.y + d.h * 0.5, '#C084FC', 12, 200);
    this.addFloatingText(
      d.x + d.w * 0.5,
      d.y - 10,
      mult > 1 ? `¡BIEN ESTEBAN! +${pts} x${mult}` : `¡BIEN ESTEBAN! +${pts}`,
      '#FACC15',
      mult > 1 ? 1.15 : 1.05
    );
    if (byPlayer) {
      this.triggerBienEsteban(false);
    }
  }

  private updateCollectibles() {
    const p = this.player;
    for (const item of this.stage.collectibles) {
      if (item.collected) continue;
      if (
        this.overlaps(
          p.x,
          p.y,
          p.w,
          p.h,
          item.x - 16,
          item.y - 16,
          32,
          32
        )
      ) {
        item.collected = true;
        if (item.kind === 'coin') {
          this.addScore(50);
          this.allyCharge = Math.min(100, this.allyCharge + 8);
          soundEngine.playCoin();
          this.spawnBurst(item.x, item.y, '#FDE047', 8, 140);
          this.addFloatingText(item.x, item.y - 14, '+50', '#FDE047', 0.9);
        } else if (item.kind === 'heart') {
          if (this.lives < MAX_LIVES) {
            this.lives += 1;
            this.addFloatingText(item.x, item.y - 16, '+1 VIDA', '#4ADE80', 1.15);
          } else {
            this.addScore(300);
            this.addFloatingText(item.x, item.y - 16, '+300', '#4ADE80', 1.1);
          }
          soundEngine.playPowerup();
          this.spawnBurst(item.x, item.y, '#EF4444', 14, 190);
          this.triggerBienEsteban(false);
          this.emitHud();
        } else if (item.kind === 'shield') {
          p.shieldActive = true;
          soundEngine.playPowerup();
          this.spawnBurst(item.x, item.y, '#38BDF8', 14, 190);
          this.addFloatingText(item.x, item.y - 16, 'ESCUDO', '#38BDF8', 1.15);
          this.triggerBienEsteban(false);
          this.emitHud();
        }
      }
    }
  }

  private updateBoss(dt: number) {
    const b = this.boss;
    if (!b || b.state === 'DEFEATED') return;

    const p = this.player;
    b.animPhase += dt * 4;
    if (b.hurtTimer > 0) b.hurtTimer = Math.max(0, b.hurtTimer - dt);
    if (b.invulnTimer > 0) b.invulnTimer = Math.max(0, b.invulnTimer - dt);

    // Phase escalation for Faranbos King (and late bosses)
    const hpRatio = b.hp / b.maxHp;
    const newPhase: 1 | 2 | 3 = hpRatio <= 0.34 ? 3 : hpRatio <= 0.67 ? 2 : 1;
    if (newPhase > b.phase) {
      b.phase = newPhase;
      this.triggerShake(0.35, 10);
      soundEngine.playBossWarning();
      this.addFloatingText(
        b.x + b.w * 0.5,
        b.y - 36,
        newPhase === 3 ? '¡FURIA MAGMÁTICA!' : '¡FASE 2!',
        '#F97316',
        1.3
      );
    }

    const phaseMult = 1 + (b.phase - 1) * 0.18;
    const bossCenterX = b.x + b.w * 0.5;
    const playerCenterX = p.x + p.w * 0.5;

    b.stateTimer -= dt;

    switch (b.state) {
      case 'PATROL': {
        b.facing = playerCenterX >= bossCenterX ? 1 : -1;
        const speed = (b.kind === 'mario' ? 195 : b.kind === 'faranbos_king' ? 135 : 155) * phaseMult;
        b.vx = b.facing * speed;
        if (Math.abs(playerCenterX - bossCenterX) < 170) {
          b.vx *= -0.5;
        }
        b.x += b.vx * dt;

        if (b.stateTimer <= 0) {
          b.attackIndex = (b.attackIndex + 1) % 3;
          if (b.attackIndex === 0) {
            b.state = 'TELEGRAPH_CHARGE';
            b.stateTimer = Math.max(0.55, 0.85 / phaseMult);
            b.vx = 0;
            soundEngine.playBossWarning();
          } else if (b.attackIndex === 1) {
            b.state = 'TELEGRAPH_SLAM';
            b.stateTimer = Math.max(0.5, 0.78 / phaseMult);
            b.vx = 0;
            soundEngine.playBossWarning();
          } else {
            b.state = 'JUMP_ATTACK';
            b.stateTimer = 1.5;
            b.facing = playerCenterX >= bossCenterX ? 1 : -1;
            b.vx = b.facing * (b.kind === 'mario' ? 350 : 255) * phaseMult;
            b.vy = b.kind === 'mario' ? -790 : -680;
            soundEngine.playJump(false);
          }
        }
        break;
      }

      case 'TELEGRAPH_CHARGE': {
        b.facing = playerCenterX >= bossCenterX ? 1 : -1;
        if (b.stateTimer <= 0) {
          b.state = 'CHARGING';
          b.stateTimer = 1.05;
          const chargeSpeed = (b.kind === 'faranbos_king' ? 500 : b.kind === 'mario' ? 520 : 450) * phaseMult;
          b.vx = b.facing * chargeSpeed;
          this.triggerShake(0.18, 6);
        }
        break;
      }

      case 'CHARGING': {
        b.x += b.vx * dt;
        // Fire / dust trail during charge
        if (Math.random() < dt * 28) {
          this.particles.push({
            x: b.x + b.w * 0.5,
            y: GROUND_Y - 12,
            vx: -b.facing * 90,
            vy: -40 - Math.random() * 60,
            size: 5,
            color: b.kind === 'faranbos_king' ? '#F97316' : '#FACC15',
            alpha: 0.9,
            life: 0.35,
            maxLife: 0.35,
            gravity: 140,
          });
        }
        const hitWall = b.x <= b.arenaLeft + 8 || b.x + b.w >= b.arenaRight - 8;
        if (hitWall || b.stateTimer <= 0) {
          b.vx = 0;
          b.state = 'VULNERABLE';
          b.stateTimer = b.kind === 'faranbos_king' ? 2.1 : 1.95;
          if (hitWall) {
            this.triggerShake(0.25, 8);
            soundEngine.playBossSlam();
          }
        }
        break;
      }

      case 'TELEGRAPH_SLAM': {
        b.facing = playerCenterX >= bossCenterX ? 1 : -1;
        if (b.stateTimer <= 0) {
          b.state = 'SLAMMING';
          b.vy = -620;
          b.vx = b.facing * 95;
          b.stateTimer = 1.6;
        }
        break;
      }

      case 'SLAMMING':
      case 'JUMP_ATTACK': {
        b.vy += GRAVITY * 0.92 * dt;
        b.x += b.vx * dt;
        b.y += b.vy * dt;

        if (b.y + b.h >= GROUND_Y) {
          b.y = GROUND_Y - b.h;
          b.vy = 0;
          b.vx = 0;
          soundEngine.playBossSlam();
          this.triggerShake(0.28, 9);
          this.spawnBossSlamProjectiles(b);
          b.state = 'VULNERABLE';
          b.stateTimer = b.kind === 'faranbos_king' ? 2.15 : 1.85;
        }
        break;
      }

      case 'VULNERABLE': {
        b.vx *= 0.85;
        if (b.stateTimer <= 0) {
          b.state = 'PATROL';
          b.stateTimer = Math.max(0.85, 1.35 / phaseMult);
        }
        break;
      }

      case 'HURT': {
        b.x += b.vx * dt;
        b.vx *= 0.88;
        if (b.stateTimer <= 0) {
          b.state = 'PATROL';
          b.stateTimer = Math.max(0.75, 1.15 / phaseMult);
        }
        break;
      }
    }

    // Keep boss inside road arena bounds
    if (b.x < b.arenaLeft) b.x = b.arenaLeft;
    if (b.x + b.w > b.arenaRight) b.x = b.arenaRight - b.w;

    // Esteban vs Boss Collision
    if (
      this.overlaps(
        p.x + 6,
        p.y + 6,
        p.w - 12,
        p.h - 6,
        b.x + 10,
        b.y + 8,
        b.w - 20,
        b.h - 10
      )
    ) {
      const stompingTop = p.vy > 0 && p.y + p.h - p.vy * dt <= b.y + b.h * 0.44;
      if (stompingTop && b.invulnTimer <= 0) {
        // Big satisfying stomp on Boss head/crown!
        p.vy = -620;
        p.jumpsLeft = 1;
        p.vx = (playerCenterX < bossCenterX ? -1 : 1) * 260;
        const damage = b.state === 'VULNERABLE' ? 2 : 1;
        this.damageBoss(damage, b.state === 'VULNERABLE' ? '¡GOLPE CRÍTICO!' : '¡IMPACTO!');
      } else if (b.hurtTimer <= 0) {
        this.damagePlayer(bossCenterX);
      }
    }
  }

  private spawnBossSlamProjectiles(b: BossEntity) {
    const cx = b.x + b.w * 0.5;
    if (b.kind === 'faranbos_king') {
      // Twin Magma Shockwaves along the road
      for (const dir of [-1, 1] as const) {
        this.projectiles.push({
          id: this.nextProjectileId++,
          x: cx + dir * 48,
          y: GROUND_Y - 4,
          vx: dir * (310 + b.phase * 45),
          vy: 0,
          radius: 22,
          kind: 'shockwave',
          gravity: 0,
          life: 2.6,
          maxLife: 2.6,
        });
      }
      // Arcing Incandescent Lava Cubes that briefly land on the road!
      const cubeCount = b.phase === 3 ? 3 : 2;
      for (let i = 0; i < cubeCount; i++) {
        const spread = (i - (cubeCount - 1) / 2) * 210 + (Math.random() - 0.5) * 80;
        this.projectiles.push({
          id: this.nextProjectileId++,
          x: cx,
          y: b.y + 24,
          vx: spread,
          vy: -560 - i * 45,
          radius: 17,
          kind: 'lava_cube',
          gravity: 1200,
          life: 2.5,
          maxLife: 2.5,
        });
      }
      // Phase 3: summon a Darnbo minion if fewer than 2 are alive
      const aliveDarnbos = this.stage.darnbos.filter((d) => d.alive).length;
      if (b.phase >= 2 && aliveDarnbos < 1) {
        this.stage.darnbos.push({
          id: Date.now() + Math.random(),
          x: cx > this.stage.length * 0.5 ? cx - 140 : cx + 100,
          y: GROUND_Y - 42,
          w: 44,
          h: 42,
          vx: -140,
          vy: 0,
          minX: b.arenaLeft + 10,
          maxX: b.arenaRight - 56,
          variant: 'walker',
          alive: true,
          squashedTimer: 0,
          hopTimer: 1,
          animPhase: 0,
        });
      }
    } else if (b.kind === 'don_boss') {
      // Shockwave + tossed lava cube
      for (const dir of [-1, 1] as const) {
        this.projectiles.push({
          id: this.nextProjectileId++,
          x: cx + dir * 34,
          y: GROUND_Y - 4,
          vx: dir * (285 + b.phase * 35),
          vy: 0,
          radius: 19,
          kind: 'shockwave',
          gravity: 0,
          life: 2.3,
          maxLife: 2.3,
        });
      }
      this.projectiles.push({
        id: this.nextProjectileId++,
        x: cx,
        y: b.y + 18,
        vx: b.facing * 240,
        vy: -520,
        radius: 15,
        kind: 'lava_cube',
        gravity: 1180,
        life: 2.2,
        maxLife: 2.2,
      });
    } else {
      // Mario: bouncing fireballs in both directions
      for (const dir of [-1, 1] as const) {
        this.projectiles.push({
          id: this.nextProjectileId++,
          x: cx + dir * 24,
          y: b.y + b.h * 0.5,
          vx: dir * (310 + b.phase * 40),
          vy: -240,
          radius: 12,
          kind: 'fireball',
          gravity: 880,
          life: 2.6,
          maxLife: 2.6,
        });
      }
    }
  }

  private damageBoss(amount: number, label: string) {
    const b = this.boss;
    if (!b || b.state === 'DEFEATED') return;

    b.hp = Math.max(0, b.hp - amount);
    b.hurtTimer = 0.42;
    b.invulnTimer = 0.55;
    this.hitstopTimer = 0.045;
    this.triggerShake(0.24, 9);
    soundEngine.playBossHit();
    this.addScore(250 * amount);
    this.allyCharge = Math.min(100, this.allyCharge + 22);
    this.spawnBurst(b.x + b.w * 0.5, b.y + 24, '#FACC15', 20, 290);
    this.addFloatingText(b.x + b.w * 0.5, b.y - 16, `${label} -${amount}`, '#FACC15', 1.25);

    if (b.hp <= 0) {
      b.state = 'DEFEATED';
      this.spawnBurst(b.x + b.w * 0.5, b.y + b.h * 0.5, '#F97316', 40, 380);
      this.spawnBurst(b.x + b.w * 0.5, b.y + b.h * 0.5, '#FDE047', 28, 300);
      this.projectiles = [];
      this.stage.lavaCubes = [];
      this.completeCurrentStage(b.name);
    } else {
      b.state = 'HURT';
      b.stateTimer = 0.48;
      b.vx = -b.facing * 180;
      this.triggerBienEsteban(false);
    }

    this.emitHud();
  }

  private updateProjectiles(dt: number) {
    const p = this.player;
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const proj = this.projectiles[i];
      proj.life -= dt;
      proj.vy += proj.gravity * dt;
      proj.x += proj.vx * dt;
      proj.y += proj.vy * dt;

      // Ground bounce / landing behavior
      if (proj.y + proj.radius >= GROUND_Y) {
        if (proj.kind === 'fireball' || proj.kind === 'ally_fireball') {
          proj.y = GROUND_Y - proj.radius;
          proj.vy = -380;
        } else if (proj.kind === 'lava_cube') {
          // Turn into a brief incandescent lava cube on the road!
          if (this.stage.lavaCubes.length < 4) {
            const w = 44;
            const h = 44;
            this.stage.lavaCubes.push({
              id: Date.now() + Math.random(),
              x: Math.max(48, Math.min(this.stage.length - 92, proj.x - w * 0.5)),
              y: GROUND_Y - h,
              w,
              h,
              phase: Math.random() * 6,
              originX: proj.x - w * 0.5,
              originY: GROUND_Y - h,
              temporary: true,
              ttl: 3.4,
            });
          }
          this.spawnBurst(proj.x, GROUND_Y - 8, '#F97316', 10, 180);
          this.projectiles.splice(i, 1);
          continue;
        }
      }

      if (proj.life <= 0 || proj.x < -80 || proj.x > this.stage.length + 80) {
        this.projectiles.splice(i, 1);
        continue;
      }

      if (proj.fromAlly) {
        // Ally projectiles hit Darnbos & Bosses!
        let consumed = false;
        for (const d of this.stage.darnbos) {
          if (!d.alive) continue;
          if (
            this.overlaps(
              proj.x - proj.radius,
              proj.y - proj.radius,
              proj.radius * 2,
              proj.radius * 2,
              d.x,
              d.y,
              d.w,
              d.h
            )
          ) {
            this.defeatDarnbo(d, false);
            consumed = true;
            break;
          }
        }
        if (!consumed && this.boss && this.boss.state !== 'DEFEATED' && this.boss.invulnTimer <= 0) {
          if (
            this.overlaps(
              proj.x - proj.radius,
              proj.y - proj.radius,
              proj.radius * 2,
              proj.radius * 2,
              this.boss.x,
              this.boss.y,
              this.boss.w,
              this.boss.h
            )
          ) {
            this.damageBoss(1, '¡ALIADO!');
            consumed = true;
          }
        }
        if (consumed) {
          this.projectiles.splice(i, 1);
        }
      } else {
        // Enemy projectile vs Esteban
        const hitY = proj.kind === 'shockwave' ? proj.y - proj.radius : proj.y - proj.radius * 0.8;
        const hitH = proj.kind === 'shockwave' ? proj.radius : proj.radius * 1.6;
        if (
          this.overlaps(
            p.x + 8,
            p.y + 8,
            p.w - 16,
            p.h - 10,
            proj.x - proj.radius * 0.8,
            hitY,
            proj.radius * 1.6,
            hitH
          )
        ) {
          this.damagePlayer(proj.x);
          this.projectiles.splice(i, 1);
        }
      }
    }
  }

  private damagePlayer(hazardX: number) {
    const p = this.player;
    if (p.invulnTimer > 0) return;

    if (p.shieldActive) {
      p.shieldActive = false;
      p.invulnTimer = 1.4;
      p.vy = -340;
      p.vx = (p.x + p.w * 0.5 < hazardX ? -1 : 1) * 230;
      this.redFlashTimer = 0.7;
      soundEngine.playShieldBreak();
      this.triggerShake(0.35, 13);
      this.spawnBurst(p.x + p.w * 0.5, p.y + p.h * 0.5, '#EF4444', 18, 250);
      this.addFloatingText(p.x + p.w * 0.5, p.y - 16, '¡ESCUDO ROTO!', '#FCA5A5', 1.1);
      this.emitHud();
      return;
    }

    this.lives -= 1;
    p.invulnTimer = 1.75;
    p.comboCount = 0;
    p.vy = -420;
    p.vx = (p.x + p.w * 0.5 < hazardX ? -1 : 1) * 260;
    this.redFlashTimer = this.lives <= 0 ? 1.25 : 0.85;
    this.triggerShake(0.45, 16);
    soundEngine.playEstruendo();
    this.spawnBurst(p.x + p.w * 0.5, p.y + p.h * 0.5, '#EF4444', 24, 280);
    this.addFloatingText(p.x + p.w * 0.5, p.y - 16, '-1 VIDA', '#FCA5A5', 1.2);

    if (this.lives <= 0) {
      this.screen = 'GAME_OVER';
      soundEngine.stopMusic();
      soundEngine.playGameOver();
    }
    this.emitHud();
  }

  private completeCurrentStage(defeatedBossName: string | null) {
    const stageCleared = this.stage.stageNumber;
    const stageBonus = this.stage.isBossStage ? 1500 + stageCleared * 25 : 300 + stageCleared * 15;
    this.addScore(stageBonus);

    let newlyUnlockedAlly: AllyId | null = null;
    const updated = { ...this.progress };

    if (stageCleared >= updated.highestStage && stageCleared < TOTAL_STAGES) {
      updated.highestStage = stageCleared + 1;
    }
    if (this.score > updated.highScore) {
      updated.highScore = this.score;
    }

    // Unlock Don Boss after Stage 10, Mario after Stage 20!
    if (stageCleared === 10 && !updated.unlockedDonBoss) {
      updated.unlockedDonBoss = true;
      updated.selectedAlly = 'don_boss';
      newlyUnlockedAlly = 'don_boss';
    } else if (stageCleared === 20 && !updated.unlockedMario) {
      updated.unlockedMario = true;
      updated.selectedAlly = 'mario';
      newlyUnlockedAlly = 'mario';
    }

    if (stageCleared === TOTAL_STAGES) {
      updated.defeatedFaranbos = true;
      updated.highestStage = TOTAL_STAGES;
    }

    this.progress = updated;
    saveProgress(updated);
    this.onProgressChange(updated);

    this.stageClearReward = {
      stageCleared,
      stageBonus,
      newlyUnlockedAlly,
      defeatedBossName,
    };

    soundEngine.stopMusic();
    this.celebrationFireworkTimer = 0.25;
    this.triggerBienEsteban(true);
    if (stageCleared === TOTAL_STAGES) {
      this.screen = 'VICTORY';
      soundEngine.playVictoryFanfare();
    } else {
      this.screen = 'STAGE_CLEAR';
      soundEngine.playStageClear();
    }
    this.emitHud();
  }

  private addScore(points: number) {
    this.score += points;
    if (this.score > this.progress.highScore) {
      this.progress = { ...this.progress, highScore: this.score };
      saveProgress(this.progress);
      this.onProgressChange(this.progress);
    }
  }

  private updateCamera(dt: number) {
    const maxCam = Math.max(0, this.stage.length - this.logicalWidth);
    const desired = this.stage.isBossStage
      ? Math.max(0, Math.min(maxCam, this.player.x - this.logicalWidth * 0.42))
      : Math.max(0, Math.min(maxCam, this.player.x - this.logicalWidth * 0.3));
    this.cameraX += (desired - this.cameraX) * Math.min(1, dt * 8.5);
  }

  private updateParticlesAndText(dt: number) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }

    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.life -= dt;
      if (ft.life <= 0) {
        this.floatingTexts.splice(i, 1);
        continue;
      }
      ft.y += ft.vy * dt;
    }
  }

  private spawnBurst(x: number, y: number, color: string, count: number, speed: number) {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const spd = speed * (0.4 + Math.random() * 0.8);
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd - 60,
        size: 3 + Math.random() * 3.5,
        color,
        alpha: 1,
        life: 0.38 + Math.random() * 0.25,
        maxLife: 0.6,
        gravity: 480,
      });
    }
  }

  private addFloatingText(x: number, y: number, text: string, color: string, scale = 1) {
    this.floatingTexts.push({
      x,
      y,
      vy: -58,
      text,
      color,
      scale,
      life: 0.95,
      maxLife: 0.95,
    });
  }

  private triggerBienEsteban(bigCelebration: boolean) {
    this.goodBannerText = '¡BIEN ESTEBAN!';
    this.goodBannerTimer = bigCelebration ? 2.6 : 1.35;
    soundEngine.playWhistle();
    soundEngine.playFireworks(bigCelebration ? 4 : 2);
    soundEngine.speakBienEsteban(bigCelebration);
    this.spawnSkyFireworks(bigCelebration ? 5 : 2);
  }

  private spawnSkyFireworks(burstCount: number) {
    const palettes = [
      ['#FACC15', '#FEF08A', '#F97316'],
      ['#38BDF8', '#60A5FA', '#E0F2FE'],
      ['#F472B6', '#FB7185', '#FDE047'],
      ['#4ADE80', '#2DD4BF', '#FEF08A'],
      ['#C084FC', '#F472B6', '#FFFFFF'],
    ];

    for (let b = 0; b < burstCount; b++) {
      const fx = this.cameraX + this.logicalWidth * (0.16 + Math.random() * 0.68);
      const fy = 85 + Math.random() * 175;
      const colors = palettes[Math.floor(Math.random() * palettes.length)];
      const sparkCount = 26;

      for (let i = 0; i < sparkCount; i++) {
        const angle = (Math.PI * 2 * i) / sparkCount + (Math.random() - 0.5) * 0.16;
        const speed = 120 + Math.random() * 210;
        this.particles.push({
          x: fx,
          y: fy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size: 3 + Math.random() * 2.5,
          color: colors[i % colors.length],
          alpha: 1,
          life: 0.75 + Math.random() * 0.45,
          maxLife: 1.15,
          gravity: 220,
          trail: true,
        });
      }
    }
  }

  private triggerShake(duration: number, intensity: number) {
    this.shakeTimer = Math.max(this.shakeTimer, duration);
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
  }

  private overlaps(
    ax: number,
    ay: number,
    aw: number,
    ah: number,
    bx: number,
    by: number,
    bw: number,
    bh: number
  ) {
    return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
  }

  private render() {
    const scaleX = this.canvas.width / this.logicalWidth;
    const scaleY = this.canvas.height / LOGICAL_HEIGHT;
    this.ctx.setTransform(scaleX, 0, 0, scaleY, 0, 0);

    const shakeMag = this.shakeTimer > 0 ? this.shakeIntensity * (this.shakeTimer / 0.35) : 0;
    const shakeX = shakeMag > 0 ? (Math.random() - 0.5) * shakeMag * 2 : 0;
    const shakeY = shakeMag > 0 ? (Math.random() - 0.5) * shakeMag * 2 : 0;

    renderGameFrame(this.ctx, {
      stage: this.stage,
      player: this.player,
      boss: this.boss,
      ally: this.ally,
      projectiles: this.projectiles,
      particles: this.particles,
      floatingTexts: this.floatingTexts,
      cameraX: this.cameraX,
      logicalWidth: this.logicalWidth,
      time: this.elapsedTime,
      shakeX,
      shakeY,
      estebanImage: this.estebanImage,
      redFlashTimer: this.redFlashTimer,
      goodBannerTimer: this.goodBannerTimer,
      goodBannerText: this.goodBannerText,
    });
  }

  private emitHud() {
    const progressRatio = this.stage.isBossStage
      ? this.boss
        ? 1 - this.boss.hp / this.boss.maxHp
        : 1
      : Math.max(0, Math.min(1, this.player.x / Math.max(1, this.stage.length - 120)));

    this.onHudChange({
      screen: this.screen,
      stage: this.stage.stageNumber,
      zoneName: this.stage.theme.name,
      lives: this.lives,
      maxLives: MAX_LIVES,
      score: this.score,
      highScore: this.progress.highScore,
      combo: this.player.comboCount,
      progress: progressRatio,
      shieldActive: this.player.shieldActive,
      allyCharge: Math.round(this.allyCharge),
      selectedAlly: this.progress.selectedAlly,
      activeAllyKind: this.ally ? this.ally.kind : 'none',
      activeAllyTimeLeft: this.ally ? Math.ceil(this.ally.timer) : 0,
      unlockedAllies: {
        don_boss: this.progress.unlockedDonBoss,
        mario: this.progress.unlockedMario,
      },
      boss: this.boss
        ? {
            name: this.boss.name,
            subtitle: this.boss.subtitle,
            kind: this.boss.kind,
            hp: this.boss.hp,
            maxHp: this.boss.maxHp,
            phase: this.boss.phase,
            vulnerable: this.boss.state === 'VULNERABLE',
          }
        : null,
      stageClearReward: this.stageClearReward,
    });
  }
}
