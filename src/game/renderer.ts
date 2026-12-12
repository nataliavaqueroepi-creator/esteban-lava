import { GROUND_Y, LOGICAL_HEIGHT } from './levels';
import {
  ActiveAlly,
  BossEntity,
  BossProjectile,
  Collectible,
  DarnboEnemy,
  FloatingText,
  LavaCube,
  Particle,
  PlayerEntity,
  RoadPlatform,
  StageConfig,
} from './types';

export const ESTEBAN_PHOTO_URL =
  '/assets/aistudio/WhatsApp_Image_2026-12-09_at_19.14.51__1__2a8a8a0f.jpeg';

export interface RenderContextState {
  stage: StageConfig;
  player: PlayerEntity;
  boss: BossEntity | null;
  ally: ActiveAlly | null;
  projectiles: BossProjectile[];
  particles: Particle[];
  floatingTexts: FloatingText[];
  cameraX: number;
  logicalWidth: number;
  time: number;
  shakeX: number;
  shakeY: number;
  estebanImage: HTMLImageElement | null;
  redFlashTimer: number;
  goodBannerTimer: number;
  goodBannerText: string;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

export function renderGameFrame(ctx: CanvasRenderingContext2D, state: RenderContextState) {
  const { stage, cameraX, logicalWidth, time, shakeX, shakeY } = state;
  const theme = stage.theme;

  ctx.save();
  ctx.translate(shakeX, shakeY);

  // 1. Clean Sky Gradient
  const skyGrad = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  skyGrad.addColorStop(0, theme.skyTop);
  skyGrad.addColorStop(0.78, theme.skyBottom);
  skyGrad.addColorStop(1, theme.horizonGlow);
  ctx.fillStyle = skyGrad;
  ctx.fillRect(-20, -20, logicalWidth + 40, GROUND_Y + 25);

  // 2. Subtle Celestial Body & Clean Clouds / Stars
  if (theme.isNight) {
    // Clean twinkling stars
    ctx.fillStyle = 'rgba(248, 250, 252, 0.72)';
    for (let i = 0; i < 36; i++) {
      const sx = ((i * 197 + 43 - cameraX * 0.04) % (logicalWidth + 80) + (logicalWidth + 80)) % (logicalWidth + 80) - 40;
      const sy = 28 + ((i * 89) % 210);
      const twinkle = 0.5 + 0.5 * Math.sin(time * 2.4 + i);
      ctx.globalAlpha = 0.35 + twinkle * 0.55;
      ctx.beginPath();
      ctx.arc(sx, sy, i % 5 === 0 ? 2.1 : 1.3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    // Moon or Volcanic Red Eclipse for Stage 91-100
    const moonX = logicalWidth * 0.82;
    const moonY = 92;
    ctx.fillStyle = theme.hasEmbers ? '#F97316' : '#F8FAFC';
    ctx.beginPath();
    ctx.arc(moonX, moonY, 32, 0, Math.PI * 2);
    ctx.fill();
    if (theme.hasEmbers) {
      ctx.fillStyle = 'rgba(249, 115, 22, 0.22)';
      ctx.beginPath();
      ctx.arc(moonX, moonY, 54, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Crisp Sun + Soft Layered Clouds
    const sunX = logicalWidth * 0.82;
    const sunY = 96;
    ctx.fillStyle = 'rgba(255, 251, 235, 0.28)';
    ctx.beginPath();
    ctx.arc(sunX, sunY, 58, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FEF9C3';
    ctx.beginPath();
    ctx.arc(sunX, sunY, 34, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    for (let i = 0; i < 5; i++) {
      const cx =
        (((i * 340 + 120 - cameraX * 0.08 + time * 8) % (logicalWidth + 260)) +
          (logicalWidth + 260)) %
          (logicalWidth + 260) -
        130;
      const cy = 66 + (i % 3) * 44;
      ctx.beginPath();
      ctx.arc(cx, cy, 24, 0, Math.PI * 2);
      ctx.arc(cx + 22, cy - 8, 28, 0, Math.PI * 2);
      ctx.arc(cx + 48, cy, 22, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 3. Clean Parallax Hills / Volcanic Peaks (uncluttered silhouette)
  drawParallaxRidge(ctx, cameraX * 0.14, logicalWidth, GROUND_Y - 12, 128, 360, theme.farHillColor, 0.55);
  drawParallaxRidge(ctx, cameraX * 0.28, logicalWidth, GROUND_Y - 4, 72, 240, theme.nearHillColor, 0.82);

  // Subtle ambient volcanic embers in volcanic zones
  if (theme.hasEmbers) {
    for (let i = 0; i < 18; i++) {
      const ex = ((i * 131 + time * 24 - cameraX * 0.2) % logicalWidth + logicalWidth) % logicalWidth;
      const ey = ((GROUND_Y - ((time * 42 + i * 73) % (GROUND_Y - 40))) + GROUND_Y) % GROUND_Y;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(251, 146, 60, 0.5)' : 'rgba(250, 204, 21, 0.45)';
      ctx.beginPath();
      ctx.arc(ex, ey, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 4. Clean Highway Guardrails & Distance Posts (behind foreground road)
  drawHighwayBackFurniture(ctx, cameraX, logicalWidth, stage);

  // 5. Crisp, Uncluttered, Well-Defined Road Surface
  drawCleanRoad(ctx, cameraX, logicalWidth, theme);

  // World-space entities
  ctx.save();
  ctx.translate(-cameraX, 0);

  // 6. Finish Arch (regular stages) or Arena Barriers (boss stages)
  if (stage.isBossStage) {
    drawBossArenaMarkers(ctx, stage.length);
  } else {
    drawFinishArch(ctx, stage.length - 120, time, stage.stageNumber);
  }

  // 7. Elevated Road Viaduct Platforms
  for (const plat of stage.platforms) {
    if (plat.x + plat.w < cameraX - 80 || plat.x > cameraX + logicalWidth + 80) continue;
    drawRoadPlatform(ctx, plat, theme.accentColor);
  }

  // 8. Collectibles (Coins, Hearts, Shields)
  for (const item of stage.collectibles) {
    if (item.collected) continue;
    if (item.x < cameraX - 60 || item.x > cameraX + logicalWidth + 60) continue;
    drawCollectible(ctx, item, time);
  }

  // 9. Incandescent Lava Cubes
  for (const cube of stage.lavaCubes) {
    if (cube.x + cube.w < cameraX - 80 || cube.x > cameraX + logicalWidth + 80) continue;
    drawLavaCube(ctx, cube, time);
  }

  // 10. Darnbo Enemies
  for (const darnbo of stage.darnbos) {
    if (!darnbo.alive && darnbo.squashedTimer <= 0) continue;
    if (darnbo.x + darnbo.w < cameraX - 80 || darnbo.x > cameraX + logicalWidth + 80) continue;
    drawDarnbo(ctx, darnbo, time);
  }

  // 11. Boss (Don Boss, Mario, or Faranbos King)
  if (state.boss) {
    drawBoss(ctx, state.boss, time);
  }

  // 12. Active Summoned Ally (Don Boss or Mario)
  if (state.ally) {
    drawActiveAlly(ctx, state.ally, time);
  }

  // 13. Boss & Ally Projectiles
  for (const proj of state.projectiles) {
    drawProjectile(ctx, proj, time);
  }

  // 14. Protagonist: Esteban!
  drawEsteban(ctx, state.player, state.estebanImage, time);

  // 15. Dynamic Particles & Fireworks
  for (const p of state.particles) {
    const lifeRatio = Math.max(0, p.life / p.maxLife);
    ctx.globalAlpha = Math.max(0, p.alpha * lifeRatio);
    if (p.trail) {
      // Glowing firework streak trail + bright sparkling star tip
      ctx.strokeStyle = p.color;
      ctx.lineWidth = Math.max(1.5, p.size * 0.85);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - p.vx * 0.045, p.y - p.vy * 0.045);
      ctx.stroke();

      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(p.x, p.y, Math.max(1.4, p.size * 0.55), 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;

  // 16. Floating Score & Combat Callouts
  for (const ft of state.floatingTexts) {
    const progress = 1 - ft.life / ft.maxLife;
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - progress * progress);
    ctx.font = `800 ${Math.round(18 * ft.scale)}px "Outfit", system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.strokeText(ft.text, ft.x, ft.y);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, ft.x, ft.y);
    ctx.restore();
  }

  ctx.restore();

  // 17. Screen-Space Celebratory "¡BIEN ESTEBAN!" Banner (with spring pop)
  if (state.goodBannerTimer > 0 && state.goodBannerText) {
    const alpha = Math.min(1, state.goodBannerTimer * 2.4);
    const pop = 1 + Math.sin(Math.min(1, state.goodBannerTimer * 6) * Math.PI) * 0.08;
    ctx.save();
    ctx.translate(logicalWidth * 0.5, 134);
    ctx.scale(pop, pop);
    ctx.globalAlpha = alpha;
    ctx.font = '900 42px "Outfit", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 8;
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.9)';
    ctx.strokeText(state.goodBannerText, 0, 0);

    const textGrad = ctx.createLinearGradient(0, -34, 0, 8);
    textGrad.addColorStop(0, '#FEF08A');
    textGrad.addColorStop(0.55, '#FACC15');
    textGrad.addColorStop(1, '#38BDF8');
    ctx.fillStyle = textGrad;
    ctx.fillText(state.goodBannerText, 0, 0);
    ctx.restore();
  }

  // 18. Screen-Space Red Warning Light ("Luz Roja") Strobe on Mistake / Damage
  if (state.redFlashTimer > 0) {
    const intensity = Math.min(1, state.redFlashTimer / 0.75);
    const strobe = 0.65 + 0.35 * Math.sin(time * 36);
    const alpha = intensity * strobe;

    ctx.save();
    // Full-screen crimson flash wash
    ctx.fillStyle = `rgba(220, 38, 38, ${(alpha * 0.42).toFixed(3)})`;
    ctx.fillRect(-20, -20, logicalWidth + 40, LOGICAL_HEIGHT + 40);

    // Intense red emergency spotlight vignette around edges
    const vignette = ctx.createRadialGradient(
      logicalWidth * 0.5,
      LOGICAL_HEIGHT * 0.5,
      logicalWidth * 0.16,
      logicalWidth * 0.5,
      LOGICAL_HEIGHT * 0.5,
      logicalWidth * 0.62
    );
    vignette.addColorStop(0, 'rgba(239, 68, 68, 0)');
    vignette.addColorStop(0.68, `rgba(220, 38, 38, ${(alpha * 0.45).toFixed(3)})`);
    vignette.addColorStop(1, `rgba(153, 27, 27, ${(alpha * 0.85).toFixed(3)})`);
    ctx.fillStyle = vignette;
    ctx.fillRect(-20, -20, logicalWidth + 40, LOGICAL_HEIGHT + 40);

    // Top-center pulsing red emergency beacon glow
    const beacon = ctx.createRadialGradient(
      logicalWidth * 0.5,
      30,
      8,
      logicalWidth * 0.5,
      30,
      210
    );
    beacon.addColorStop(0, `rgba(255, 100, 100, ${(alpha * 0.9).toFixed(3)})`);
    beacon.addColorStop(0.4, `rgba(239, 68, 68, ${(alpha * 0.45).toFixed(3)})`);
    beacon.addColorStop(1, 'rgba(239, 68, 68, 0)');
    ctx.fillStyle = beacon;
    ctx.fillRect(0, 0, logicalWidth, 260);
    ctx.restore();
  }

  ctx.restore();
}

function drawParallaxRidge(
  ctx: CanvasRenderingContext2D,
  scrollX: number,
  width: number,
  baseY: number,
  amplitude: number,
  wavelength: number,
  color: string,
  alpha: number
) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-20, baseY + 10);
  for (let x = -20; x <= width + 40; x += 28) {
    const worldX = x + scrollX;
    const h =
      Math.sin(worldX / wavelength) * amplitude * 0.55 +
      Math.cos(worldX / (wavelength * 0.53)) * amplitude * 0.3 +
      amplitude * 0.55;
    ctx.lineTo(x, baseY - h);
  }
  ctx.lineTo(width + 40, baseY + 10);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawHighwayBackFurniture(
  ctx: CanvasRenderingContext2D,
  cameraX: number,
  logicalWidth: number,
  stage: StageConfig
) {
  // Subtle metallic highway guardrail above curb
  ctx.fillStyle = 'rgba(203, 213, 225, 0.35)';
  ctx.fillRect(0, GROUND_Y - 26, logicalWidth, 5);

  const postSpacing = 140;
  const startPost = Math.floor(cameraX / postSpacing) * postSpacing;
  for (let wx = startPost; wx < cameraX + logicalWidth + postSpacing; wx += postSpacing) {
    const sx = wx - cameraX;
    ctx.fillStyle = 'rgba(148, 163, 184, 0.5)';
    ctx.fillRect(sx, GROUND_Y - 28, 5, 28);

    // Night streetlights for nighttime highways
    if (stage.theme.isNight && wx % (postSpacing * 3) === 0) {
      ctx.fillStyle = '#475569';
      ctx.fillRect(sx, GROUND_Y - 140, 5, 140);
      ctx.fillRect(sx, GROUND_Y - 140, 26, 4);
      const glow = ctx.createRadialGradient(sx + 24, GROUND_Y - 134, 2, sx + 24, GROUND_Y - 105, 58);
      glow.addColorStop(0, 'rgba(254, 240, 138, 0.48)');
      glow.addColorStop(1, 'rgba(254, 240, 138, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(sx + 24, GROUND_Y - 115, 58, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FEF08A';
      ctx.fillRect(sx + 18, GROUND_Y - 136, 12, 4);
    }
  }
}

function drawCleanRoad(
  ctx: CanvasRenderingContext2D,
  cameraX: number,
  logicalWidth: number,
  theme: StageConfig['theme']
) {
  const roadH = LOGICAL_HEIGHT - GROUND_Y + 20;

  // Main clean asphalt surface
  const roadGrad = ctx.createLinearGradient(0, GROUND_Y, 0, LOGICAL_HEIGHT);
  roadGrad.addColorStop(0, theme.roadTop);
  roadGrad.addColorStop(1, theme.roadBottom);
  ctx.fillStyle = roadGrad;
  ctx.fillRect(-20, GROUND_Y, logicalWidth + 40, roadH);

  // Crisp top road curb (alternating clean high-contrast blocks)
  const curbW = 48;
  const curbH = 10;
  const startCurb = Math.floor(cameraX / curbW) * curbW;
  for (let wx = startCurb; wx < cameraX + logicalWidth + curbW; wx += curbW) {
    const idx = Math.floor(wx / curbW);
    ctx.fillStyle = idx % 2 === 0 ? theme.curbPrimary : theme.curbSecondary;
    ctx.fillRect(wx - cameraX, GROUND_Y, curbW + 1, curbH);
  }

  // Crisp white shoulder edge line
  ctx.fillStyle = 'rgba(248, 250, 252, 0.82)';
  ctx.fillRect(0, GROUND_Y + 14, logicalWidth, 3);

  // Bold, clean dashed center highway markings
  const dashPeriod = 110;
  const dashLen = 58;
  const startDash = Math.floor(cameraX / dashPeriod) * dashPeriod;
  ctx.fillStyle = theme.laneStripe;
  for (let wx = startDash; wx < cameraX + logicalWidth + dashPeriod; wx += dashPeriod) {
    drawRoundedRect(ctx, wx - cameraX, GROUND_Y + 54, dashLen, 8, 3);
    ctx.fill();
  }

  // Bottom shoulder white line
  ctx.fillStyle = 'rgba(248, 250, 252, 0.45)';
  ctx.fillRect(0, GROUND_Y + 102, logicalWidth, 3);
}

function drawRoadPlatform(ctx: CanvasRenderingContext2D, plat: RoadPlatform, accent: string) {
  // Subtle drop shadow
  ctx.fillStyle = 'rgba(15, 23, 42, 0.32)';
  drawRoundedRect(ctx, plat.x + 4, plat.y + 6, plat.w, plat.h, 6);
  ctx.fill();

  // Metallic highway overpass deck
  ctx.fillStyle = '#334155';
  drawRoundedRect(ctx, plat.x, plat.y, plat.w, plat.h, 6);
  ctx.fill();

  // Clean top tarmac strip
  ctx.fillStyle = '#94A3B8';
  drawRoundedRect(ctx, plat.x + 2, plat.y + 2, plat.w - 4, 5, 3);
  ctx.fill();

  // Accent safety stripe
  ctx.fillStyle = accent;
  ctx.fillRect(plat.x + 12, plat.y + plat.h - 5, plat.w - 24, 3);
}

function drawLavaCube(ctx: CanvasRenderingContext2D, cube: LavaCube, time: number) {
  const pulse = 0.5 + 0.5 * Math.sin(time * 5.2 + cube.phase);

  // Radiant incandescent heat aura on the asphalt
  const glow = ctx.createRadialGradient(
    cube.x + cube.w * 0.5,
    cube.y + cube.h * 0.5,
    cube.w * 0.15,
    cube.x + cube.w * 0.5,
    cube.y + cube.h * 0.5,
    Math.max(cube.w, cube.h) * 0.95
  );
  glow.addColorStop(0, `rgba(251, 146, 60, ${0.34 + pulse * 0.18})`);
  glow.addColorStop(1, 'rgba(239, 68, 68, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(cube.x - 28, cube.y - 28, cube.w + 56, cube.h + 56);

  // Dark obsidian cube casing
  ctx.fillStyle = '#450A0A';
  drawRoundedRect(ctx, cube.x, cube.y, cube.w, cube.h, 7);
  ctx.fill();

  // Molten lava inner core gradient
  const grad = ctx.createLinearGradient(cube.x, cube.y, cube.x, cube.y + cube.h);
  grad.addColorStop(0, '#FEF08A');
  grad.addColorStop(0.35, '#F97316');
  grad.addColorStop(1, '#DC2626');
  ctx.fillStyle = grad;
  drawRoundedRect(ctx, cube.x + 4, cube.y + 4, cube.w - 8, cube.h - 8, 5);
  ctx.fill();

  // Animated magma crust & glowing cracks
  ctx.fillStyle = 'rgba(69, 10, 10, 0.72)';
  const cols = Math.max(1, Math.round(cube.w / 48));
  for (let c = 0; c < cols; c++) {
    const bx = cube.x + c * (cube.w / cols);
    const bw = cube.w / cols;
    drawRoundedRect(ctx, bx + 8, cube.y + 8, bw - 22, 11, 3);
    ctx.fill();
    drawRoundedRect(ctx, bx + 18, cube.y + cube.h - 21, bw - 26, 12, 3);
    ctx.fill();
  }

  // Hot white-yellow magma core pulse line
  ctx.strokeStyle = `rgba(254, 249, 195, ${0.65 + pulse * 0.35})`;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(cube.x + 8, cube.y + cube.h * 0.52);
  ctx.lineTo(cube.x + cube.w * 0.45, cube.y + cube.h * 0.4);
  ctx.lineTo(cube.x + cube.w - 8, cube.y + cube.h * 0.56);
  ctx.stroke();

  // Crisp glowing top edge
  ctx.strokeStyle = '#FDE047';
  ctx.lineWidth = 2;
  drawRoundedRect(ctx, cube.x + 1, cube.y + 1, cube.w - 2, cube.h - 2, 7);
  ctx.stroke();
}

function drawCollectible(ctx: CanvasRenderingContext2D, item: Collectible, time: number) {
  const bob = Math.sin(time * 4.5 + item.bobPhase) * 5;
  const cx = item.x;
  const cy = item.y + bob;

  if (item.kind === 'coin') {
    const spinW = Math.max(5, Math.abs(Math.cos(time * 4 + item.bobPhase)) * 13);
    ctx.fillStyle = '#F59E0B';
    ctx.beginPath();
    ctx.ellipse(cx, cy, spinW + 2, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FDE047';
    ctx.beginPath();
    ctx.ellipse(cx, cy, spinW, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    if (spinW > 7) {
      ctx.fillStyle = '#D97706';
      ctx.fillRect(cx - 2, cy - 6, 4, 12);
    }
  } else if (item.kind === 'heart') {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.fillStyle = '#EF4444';
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, 12);
    ctx.bezierCurveTo(-16, 2, -16, -12, -7, -12);
    ctx.bezierCurveTo(-2, -12, 0, -7, 0, -5);
    ctx.bezierCurveTo(0, -7, 2, -12, 7, -12);
    ctx.bezierCurveTo(16, -12, 16, 2, 0, 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  } else if (item.kind === 'shield') {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.fillStyle = 'rgba(56, 189, 248, 0.25)';
    ctx.beginPath();
    ctx.arc(0, 0, 19, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0EA5E9';
    ctx.strokeStyle = '#E0F2FE';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, -13);
    ctx.lineTo(11, -8);
    ctx.lineTo(9, 5);
    ctx.lineTo(0, 13);
    ctx.lineTo(-9, 5);
    ctx.lineTo(-11, -8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

function drawDarnbo(ctx: CanvasRenderingContext2D, d: DarnboEnemy, time: number) {
  ctx.save();
  const cx = d.x + d.w / 2;
  const bottomY = d.y + d.h;
  ctx.translate(cx, bottomY);

  if (!d.alive) {
    // Squashed pancake!
    ctx.scale(1.35, 0.28);
  } else {
    const bounce = Math.abs(Math.sin(time * 9 + d.animPhase)) * 2.5;
    ctx.translate(0, -bounce);
  }

  const facing = d.vx >= 0 ? 1 : -1;

  // Color by Darnbo variant
  const bodyColor =
    d.variant === 'sprinter' ? '#991B1B' : d.variant === 'hopper' ? '#4338CA' : '#581C87';
  const rimColor =
    d.variant === 'sprinter' ? '#F87171' : d.variant === 'hopper' ? '#818CF8' : '#C084FC';

  // Little stomping feet
  const stride = d.alive ? Math.sin(time * 14 + d.animPhase) * 6 : 0;
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.ellipse(-9 + stride, -5, 8, 5, 0, 0, Math.PI * 2);
  ctx.ellipse(9 - stride, -5, 8, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Horns
  ctx.fillStyle = '#F59E0B';
  ctx.beginPath();
  ctx.moveTo(-14, -32);
  ctx.lineTo(-21, -46);
  ctx.lineTo(-6, -37);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(14, -32);
  ctx.lineTo(21, -46);
  ctx.lineTo(6, -37);
  ctx.closePath();
  ctx.fill();

  // Main Darnbo body
  ctx.fillStyle = bodyColor;
  ctx.strokeStyle = rimColor;
  ctx.lineWidth = 2.5;
  drawRoundedRect(ctx, -20, -39, 40, 32, 13);
  ctx.fill();
  ctx.stroke();

  // Fierce eyes
  const eyeOffset = facing * 3;
  ctx.fillStyle = '#FEF08A';
  ctx.beginPath();
  ctx.arc(-7 + eyeOffset, -25, 5.2, 0, Math.PI * 2);
  ctx.arc(8 + eyeOffset, -25, 5.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#DC2626';
  ctx.beginPath();
  ctx.arc(-6 + eyeOffset, -25, 2.3, 0, Math.PI * 2);
  ctx.arc(9 + eyeOffset, -25, 2.3, 0, Math.PI * 2);
  ctx.fill();

  // Angry V-eyebrows
  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(-14 + eyeOffset, -31);
  ctx.lineTo(-2 + eyeOffset, -28);
  ctx.moveTo(15 + eyeOffset, -31);
  ctx.lineTo(3 + eyeOffset, -28);
  ctx.stroke();

  // Little jagged mouth
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.moveTo(-8 + eyeOffset, -15);
  ctx.lineTo(-4 + eyeOffset, -11);
  ctx.lineTo(0 + eyeOffset, -15);
  ctx.lineTo(4 + eyeOffset, -11);
  ctx.lineTo(8 + eyeOffset, -15);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

function drawEsteban(
  ctx: CanvasRenderingContext2D,
  p: PlayerEntity,
  estebanImage: HTMLImageElement | null,
  time: number
) {
  // Invulnerability flicker
  if (p.invulnTimer > 0 && Math.floor(p.invulnTimer * 18) % 2 === 0) {
    return;
  }

  ctx.save();
  const cx = p.x + p.w * 0.5;
  const bottomY = p.y + p.h;

  // Ground shadow
  const shadowScale = Math.max(0.4, 1 - (GROUND_Y - bottomY) / 280);
  if (bottomY <= GROUND_Y + 4) {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.34)';
    ctx.beginPath();
    ctx.ellipse(cx, GROUND_Y + 3, 21 * shadowScale, 5.5 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.translate(cx, bottomY);
  ctx.scale(p.squashX, p.squashY);

  // Protective Shield Aura
  if (p.shieldActive) {
    ctx.save();
    const shieldPulse = 0.5 + 0.5 * Math.sin(time * 6);
    ctx.strokeStyle = `rgba(56, 189, 248, ${0.7 + shieldPulse * 0.3})`;
    ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, -37, 32, 43, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  const moving = Math.abs(p.vx) > 20;
  const swing = p.onGround
    ? moving
      ? Math.sin(p.runCycle) * 10
      : 0
    : p.vy < 0
      ? 9
      : -6;

  // Flip horizontal body orientation smoothly
  ctx.save();
  ctx.scale(p.facing, 1);

  // Back arm
  ctx.save();
  ctx.translate(-7, -37);
  ctx.rotate((-swing * 0.065) - 0.1);
  // Blue sleeve + white stripes
  ctx.fillStyle = '#1D4ED8';
  drawRoundedRect(ctx, -5, -2, 10, 11, 4);
  ctx.fill();
  // Forearm
  ctx.fillStyle = '#F3C5A3';
  drawRoundedRect(ctx, -4, 7, 8, 12, 4);
  ctx.fill();
  ctx.restore();

  // Legs & Sneakers
  // Back leg
  ctx.save();
  ctx.translate(-5, -18);
  ctx.rotate(-swing * 0.06);
  ctx.fillStyle = '#1E293B'; // sporty shorts
  drawRoundedRect(ctx, -5, -2, 10, 10, 3);
  ctx.fill();
  ctx.fillStyle = '#F3C5A3'; // leg
  ctx.fillRect(-3.5, 6, 7, 7);
  ctx.fillStyle = '#2563EB'; // sneaker
  drawRoundedRect(ctx, -4, 11, 13, 7, 3);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF'; // sole
  ctx.fillRect(-4, 16, 13, 2.5);
  ctx.restore();

  // Front leg
  ctx.save();
  ctx.translate(5, -18);
  ctx.rotate(swing * 0.06);
  ctx.fillStyle = '#0F172A';
  drawRoundedRect(ctx, -5, -2, 10, 10, 3);
  ctx.fill();
  ctx.fillStyle = '#F3C5A3';
  ctx.fillRect(-3.5, 6, 7, 7);
  ctx.fillStyle = '#1D4ED8';
  drawRoundedRect(ctx, -4, 11, 14, 7, 3);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(-4, 16, 14, 2.5);
  ctx.restore();

  // Torso: Esteban's iconic Royal Blue Sports Jersey with White Shoulder Stripes!
  const torsoGrad = ctx.createLinearGradient(-13, -43, 13, -17);
  torsoGrad.addColorStop(0, '#2563EB');
  torsoGrad.addColorStop(1, '#1D4ED8');
  ctx.fillStyle = torsoGrad;
  drawRoundedRect(ctx, -13, -42, 26, 26, 7);
  ctx.fill();

  // Crisp White V-Collar trim (matching photo)
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-7, -41);
  ctx.lineTo(0, -36);
  ctx.lineTo(7, -41);
  ctx.stroke();

  // Subtle white sports lettering accent across chest
  ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
  ctx.fillRect(-7, -29, 14, 3);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.fillRect(-4, -24, 8, 2);

  // Front arm with the 3 iconic WHITE SHOULDER STRIPES
  ctx.save();
  ctx.translate(6, -38);
  ctx.rotate(swing * 0.065);
  // Blue sleeve
  ctx.fillStyle = '#2563EB';
  drawRoundedRect(ctx, -6, -3, 13, 13, 4);
  ctx.fill();
  // 3 White stripes along shoulder/sleeve
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(-4, -2.5, 2.1, 10);
  ctx.fillRect(-0.5, -2.5, 2.1, 10);
  ctx.fillRect(3, -2.5, 2.1, 10);
  // Small red-white league badge detail on sleeve
  ctx.fillStyle = '#EF4444';
  ctx.fillRect(1, 7, 4, 3);
  // Forearm & hand
  ctx.fillStyle = '#F3C5A3';
  drawRoundedRect(ctx, -4, 9, 8, 10, 4);
  ctx.fill();
  ctx.restore();

  // Head: Real Photo of Esteban clipped crisply into a joyful hero head!
  const headY = -58;
  const headR = 20.5;

  // Clean outer white + royal blue rim so Esteban stands out sharply against every road/sky
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(0, headY, headR + 2.4, 0, Math.PI * 2);
  ctx.fill();

  if (estebanImage && estebanImage.complete && estebanImage.naturalWidth > 0) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, headY, headR, 0, Math.PI * 2);
    ctx.clip();

    // Crop tightly around Esteban's smiling face and light brown hair with bangs
    const iw = estebanImage.naturalWidth;
    const ih = estebanImage.naturalHeight;
    const cropSize = iw * 0.54;
    const sx = iw * 0.25;
    const sy = ih * 0.145;
    ctx.drawImage(
      estebanImage,
      sx,
      sy,
      cropSize,
      cropSize,
      -headR - 2,
      headY - headR - 2,
      (headR + 2) * 2,
      (headR + 2) * 2
    );
    ctx.restore();
  } else {
    // High-craft illustrated fallback matching Esteban's light brown hair with bangs & smile
    ctx.fillStyle = '#F5CBA7';
    ctx.beginPath();
    ctx.arc(0, headY, headR, 0, Math.PI * 2);
    ctx.fill();
    // Light brown hair + bangs
    ctx.fillStyle = '#8B6B4A';
    ctx.beginPath();
    ctx.arc(0, headY - 4, headR, Math.PI * 1.02, Math.PI * 2.02);
    ctx.fill();
    // Eyes & smile
    ctx.fillStyle = '#1E293B';
    ctx.beginPath();
    ctx.arc(-5, headY + 1, 2.3, 0, Math.PI * 2);
    ctx.arc(6, headY + 1, 2.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#9A3412';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(1, headY + 5, 6, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  }

  // Subtle royal-blue rim ring around head portrait
  ctx.strokeStyle = '#1D4ED8';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(0, headY, headR + 1, 0, Math.PI * 2);
  ctx.stroke();

  ctx.restore();
  ctx.restore();
}

function drawBoss(ctx: CanvasRenderingContext2D, b: BossEntity, time: number) {
  ctx.save();
  const cx = b.x + b.w * 0.5;
  const bottomY = b.y + b.h;

  // Telegraph attack warning banner above boss
  if (b.state === 'TELEGRAPH_CHARGE' || b.state === 'TELEGRAPH_SLAM') {
    const warnText =
      b.state === 'TELEGRAPH_CHARGE' ? '¡EMBESTIDA!' : '¡ATAQUE DE LAVA!';
    const pulse = 0.75 + 0.25 * Math.sin(time * 22);
    ctx.save();
    ctx.globalAlpha = pulse;
    ctx.font = '900 18px "Outfit", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#0F172A';
    ctx.strokeText(warnText, cx, b.y - 22);
    ctx.fillStyle = '#FACC15';
    ctx.fillText(warnText, cx, b.y - 22);
    ctx.restore();
  } else if (b.state === 'VULNERABLE') {
    const bounce = Math.sin(time * 12) * 5;
    ctx.save();
    ctx.font = '800 15px "Outfit", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#0F172A';
    ctx.strokeText('¡SALTA ENCIMA!', cx, b.y - 18 + bounce);
    ctx.fillStyle = '#4ADE80';
    ctx.fillText('¡SALTA ENCIMA!', cx, b.y - 18 + bounce);
    ctx.restore();
  }

  // Shadow
  ctx.fillStyle = 'rgba(15, 23, 42, 0.42)';
  ctx.beginPath();
  ctx.ellipse(cx, GROUND_Y + 4, b.w * 0.46, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(cx, bottomY);
  if (b.hurtTimer > 0 && Math.floor(b.hurtTimer * 24) % 2 === 0) {
    ctx.filter = 'brightness(1.85)';
  }
  ctx.scale(b.facing, 1);

  if (b.kind === 'don_boss') {
    drawDonBossSprite(ctx, b, time);
  } else if (b.kind === 'mario') {
    drawMarioSprite(ctx, b.w, b.h, time, b.state === 'CHARGING');
  } else {
    drawFaranbosKingSprite(ctx, b, time);
  }

  ctx.restore();
}

function drawDonBossSprite(ctx: CanvasRenderingContext2D, b: BossEntity, time: number) {
  const walk = Math.sin(time * 8 + b.animPhase) * 6;
  const h = b.h;
  const w = b.w;

  // Boots
  ctx.fillStyle = '#09090B';
  drawRoundedRect(ctx, -w * 0.28 + walk * 0.4, -14, 22, 14, 5);
  ctx.fill();
  drawRoundedRect(ctx, w * 0.05 - walk * 0.4, -14, 22, 14, 5);
  ctx.fill();

  // Imposing Dark Suit Coat with Gold Trim
  ctx.fillStyle = '#18181B';
  ctx.strokeStyle = '#F59E0B';
  ctx.lineWidth = 3;
  drawRoundedRect(ctx, -w * 0.42, -h * 0.72, w * 0.84, h * 0.6, 14);
  ctx.fill();
  ctx.stroke();

  // Crimson tie & crisp shirt V
  ctx.fillStyle = '#F8FAFC';
  ctx.beginPath();
  ctx.moveTo(-12, -h * 0.72);
  ctx.lineTo(0, -h * 0.42);
  ctx.lineTo(12, -h * 0.72);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#DC2626';
  ctx.beginPath();
  ctx.moveTo(-4, -h * 0.7);
  ctx.lineTo(4, -h * 0.7);
  ctx.lineTo(6, -h * 0.48);
  ctx.lineTo(0, -h * 0.4);
  ctx.lineTo(-6, -h * 0.48);
  ctx.closePath();
  ctx.fill();

  // Golden gauntlets / fists
  const punch = b.state === 'CHARGING' ? 12 : Math.sin(time * 6) * 4;
  ctx.fillStyle = '#F59E0B';
  ctx.beginPath();
  ctx.arc(-w * 0.44, -h * 0.42 - punch * 0.4, 13, 0, Math.PI * 2);
  ctx.arc(w * 0.46 + punch, -h * 0.42, 14, 0, Math.PI * 2);
  ctx.fill();

  // Head
  ctx.fillStyle = '#E5B48E';
  ctx.beginPath();
  ctx.arc(0, -h * 0.82, 23, 0, Math.PI * 2);
  ctx.fill();

  // Signature Cool Sunglasses
  ctx.fillStyle = '#09090B';
  ctx.strokeStyle = '#FACC15';
  ctx.lineWidth = 2;
  drawRoundedRect(ctx, -17, -h * 0.88, 15, 10, 3);
  ctx.fill();
  ctx.stroke();
  drawRoundedRect(ctx, 2, -h * 0.88, 16, 10, 3);
  ctx.fill();
  ctx.stroke();

  // Mustache & confident grin
  ctx.fillStyle = '#27272A';
  drawRoundedRect(ctx, -11, -h * 0.75, 24, 5, 2);
  ctx.fill();

  // Don Boss Fedora Hat with Gold Band
  ctx.fillStyle = '#18181B';
  ctx.beginPath();
  ctx.ellipse(0, -h * 0.96, 33, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  drawRoundedRect(ctx, -20, -h * 1.13, 40, 20, 6);
  ctx.fill();
  ctx.fillStyle = '#FACC15';
  ctx.fillRect(-20, -h * 0.99, 40, 5);
}

function drawMarioSprite(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  time: number,
  dashing: boolean
) {
  const step = Math.sin(time * 12) * 7;

  // Brown boots
  ctx.fillStyle = '#78350F';
  drawRoundedRect(ctx, -18 + step * 0.5, -12, 16, 12, 5);
  ctx.fill();
  drawRoundedRect(ctx, 2 - step * 0.5, -12, 16, 12, 5);
  ctx.fill();

  // Red shirt sleeves + Blue Overalls
  ctx.fillStyle = '#DC2626';
  drawRoundedRect(ctx, -w * 0.38, -h * 0.66, w * 0.76, h * 0.36, 10);
  ctx.fill();

  ctx.fillStyle = '#1D4ED8';
  drawRoundedRect(ctx, -w * 0.32, -h * 0.52, w * 0.64, h * 0.42, 8);
  ctx.fill();
  // Overall straps & gold buttons
  ctx.fillRect(-13, -h * 0.66, 7, 16);
  ctx.fillRect(6, -h * 0.66, 7, 16);
  ctx.fillStyle = '#FACC15';
  ctx.beginPath();
  ctx.arc(-9.5, -h * 0.48, 3.5, 0, Math.PI * 2);
  ctx.arc(9.5, -h * 0.48, 3.5, 0, Math.PI * 2);
  ctx.fill();

  // White gloves
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(-w * 0.4, -h * 0.45, 9, 0, Math.PI * 2);
  ctx.arc(w * 0.42 + (dashing ? 8 : 0), -h * 0.45, 9, 0, Math.PI * 2);
  ctx.fill();

  // Head
  ctx.fillStyle = '#F5CBA7';
  ctx.beginPath();
  ctx.arc(0, -h * 0.78, 19, 0, Math.PI * 2);
  ctx.fill();

  // Eyes
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.arc(4, -h * 0.81, 2.7, 0, Math.PI * 2);
  ctx.arc(11, -h * 0.81, 2.7, 0, Math.PI * 2);
  ctx.fill();

  // Classic mustache
  ctx.fillStyle = '#451A03';
  ctx.beginPath();
  ctx.ellipse(7, -h * 0.71, 11, 4.2, 0, 0, Math.PI * 2);
  ctx.fill();

  // Iconic Red Cap with White Emblem & "M"
  ctx.fillStyle = '#DC2626';
  ctx.beginPath();
  ctx.arc(0, -h * 0.85, 20, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(-18, -h * 0.88, 42, 7); // cap brim
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(4, -h * 0.94, 7.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#DC2626';
  ctx.font = '900 10px "Outfit", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('M', 4, -h * 0.9);
}

function drawFaranbosKingSprite(ctx: CanvasRenderingContext2D, b: BossEntity, time: number) {
  const pulse = 0.5 + 0.5 * Math.sin(time * 6.5);
  const w = b.w;
  const h = b.h;
  const stompOffset = Math.sin(time * 7 + b.animPhase) * 5;

  // Molten aura behind Faranbos King
  const aura = ctx.createRadialGradient(0, -h * 0.5, 16, 0, -h * 0.5, w * 0.92);
  aura.addColorStop(0, `rgba(249, 115, 22, ${0.32 + pulse * 0.22})`);
  aura.addColorStop(1, 'rgba(220, 38, 38, 0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(0, -h * 0.5, w * 0.92, 0, Math.PI * 2);
  ctx.fill();

  // Giant Obsidian Legs
  ctx.fillStyle = '#1C1917';
  ctx.strokeStyle = '#EA580C';
  ctx.lineWidth = 2.5;
  drawRoundedRect(ctx, -38, -28 + stompOffset * 0.3, 28, 28, 8);
  ctx.fill();
  ctx.stroke();
  drawRoundedRect(ctx, 10, -28 - stompOffset * 0.3, 28, 28, 8);
  ctx.fill();
  ctx.stroke();

  // Massive Volcanic Armored Torso
  const armorGrad = ctx.createLinearGradient(0, -h * 0.8, 0, -18);
  armorGrad.addColorStop(0, '#292524');
  armorGrad.addColorStop(0.55, '#450A0A');
  armorGrad.addColorStop(1, '#1C1917');
  ctx.fillStyle = armorGrad;
  ctx.strokeStyle = '#F97316';
  ctx.lineWidth = 3.5;
  drawRoundedRect(ctx, -w * 0.44, -h * 0.78, w * 0.88, h * 0.58, 22);
  ctx.fill();
  ctx.stroke();

  // Glowing Lava Furnace Core in Chest
  const coreGrad = ctx.createRadialGradient(0, -h * 0.5, 4, 0, -h * 0.5, 26);
  coreGrad.addColorStop(0, '#FEF9C3');
  coreGrad.addColorStop(0.45, '#F97316');
  coreGrad.addColorStop(1, '#991B1B');
  ctx.fillStyle = coreGrad;
  ctx.beginPath();
  ctx.ellipse(0, -h * 0.5, 22 + pulse * 3, 18 + pulse * 2, 0, 0, Math.PI * 2);
  ctx.fill();

  // Shoulder Spikes
  ctx.fillStyle = '#F59E0B';
  ctx.beginPath();
  ctx.moveTo(-w * 0.42, -h * 0.74);
  ctx.lineTo(-w * 0.58, -h * 0.89);
  ctx.lineTo(-w * 0.28, -h * 0.78);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(w * 0.42, -h * 0.74);
  ctx.lineTo(w * 0.58, -h * 0.89);
  ctx.lineTo(w * 0.28, -h * 0.78);
  ctx.closePath();
  ctx.fill();

  // Colossal Magma Fists
  const fistSwing = b.state === 'CHARGING' ? 16 : Math.sin(time * 5.5) * 6;
  ctx.fillStyle = '#DC2626';
  ctx.strokeStyle = '#FDE047';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(-w * 0.5, -h * 0.46 - fistSwing * 0.4, 19, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(w * 0.52 + fistSwing, -h * 0.46, 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Fierce Volcanic Head
  ctx.fillStyle = '#292524';
  ctx.strokeStyle = '#F97316';
  ctx.lineWidth = 3;
  drawRoundedRect(ctx, -31, -h * 0.96, 62, 42, 16);
  ctx.fill();
  ctx.stroke();

  // Glowing Burning Eyes
  ctx.fillStyle = '#FEF08A';
  ctx.beginPath();
  ctx.moveTo(-18, -h * 0.84);
  ctx.lineTo(-4, -h * 0.79);
  ctx.lineTo(-16, -h * 0.75);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(22, -h * 0.84);
  ctx.lineTo(8, -h * 0.79);
  ctx.lineTo(20, -h * 0.75);
  ctx.closePath();
  ctx.fill();

  // Molten Jaw / Grin
  ctx.fillStyle = '#F97316';
  drawRoundedRect(ctx, -15, -h * 0.72, 32, 8, 3);
  ctx.fill();

  // Blazing Golden Crown of Faranbos King (glows extra bright when vulnerable!)
  ctx.fillStyle = b.state === 'VULNERABLE' ? '#4ADE80' : '#FACC15';
  ctx.strokeStyle = '#B45309';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-26, -h * 0.96);
  ctx.lineTo(-30, -h * 1.15);
  ctx.lineTo(-12, -h * 1.03);
  ctx.lineTo(0, -h * 1.2);
  ctx.lineTo(12, -h * 1.03);
  ctx.lineTo(30, -h * 1.15);
  ctx.lineTo(26, -h * 0.96);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Ruby jewel in crown
  ctx.fillStyle = '#EF4444';
  ctx.beginPath();
  ctx.arc(0, -h * 1.03, 5, 0, Math.PI * 2);
  ctx.fill();
}

function drawActiveAlly(ctx: CanvasRenderingContext2D, ally: ActiveAlly, time: number) {
  ctx.save();
  ctx.translate(ally.x + 28, ally.y + 68);
  // Subtle hero golden-blue ally aura
  ctx.strokeStyle = ally.kind === 'don_boss' ? 'rgba(250, 204, 21, 0.75)' : 'rgba(248, 113, 113, 0.8)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.ellipse(0, -34, 34, 40, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.scale(ally.facing * 0.75, 0.75);
  if (ally.kind === 'don_boss') {
    drawDonBossSprite(
      ctx,
      {
        kind: 'don_boss',
        name: 'Don Boss',
        subtitle: '',
        x: 0,
        y: 0,
        w: 72,
        h: 88,
        vx: ally.vx,
        vy: ally.vy,
        facing: ally.facing,
        hp: 1,
        maxHp: 1,
        state: 'PATROL',
        stateTimer: 0,
        attackCooldown: 0,
        hurtTimer: 0,
        invulnTimer: 0,
        attackIndex: 0,
        phase: 1,
        animPhase: ally.animPhase,
        arenaLeft: 0,
        arenaRight: 0,
      },
      time
    );
  } else {
    drawMarioSprite(ctx, 64, 82, time, true);
  }
  ctx.restore();
}

function drawProjectile(ctx: CanvasRenderingContext2D, proj: BossProjectile, time: number) {
  ctx.save();
  if (proj.kind === 'lava_cube') {
    const r = proj.radius;
    ctx.translate(proj.x, proj.y);
    ctx.rotate(time * 7);
    ctx.fillStyle = '#7F1D1D';
    drawRoundedRect(ctx, -r, -r, r * 2, r * 2, 5);
    ctx.fill();
    ctx.fillStyle = '#F97316';
    drawRoundedRect(ctx, -r + 3, -r + 3, r * 2 - 6, r * 2 - 6, 4);
    ctx.fill();
    ctx.fillStyle = '#FEF08A';
    ctx.fillRect(-r * 0.4, -r * 0.4, r * 0.8, r * 0.8);
  } else if (proj.kind === 'shockwave' || proj.kind === 'ally_wave') {
    const isAlly = proj.kind === 'ally_wave';
    ctx.fillStyle = isAlly ? '#FACC15' : '#F97316';
    ctx.beginPath();
    ctx.arc(proj.x, proj.y, proj.radius, Math.PI, Math.PI * 2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#FEF9C3';
    ctx.beginPath();
    ctx.arc(proj.x, proj.y, proj.radius * 0.55, Math.PI, Math.PI * 2);
    ctx.closePath();
    ctx.fill();
  } else {
    // Fireball / Ally Star Fireball
    const isAlly = proj.kind === 'ally_fireball';
    const grad = ctx.createRadialGradient(proj.x, proj.y, 2, proj.x, proj.y, proj.radius * 1.4);
    grad.addColorStop(0, '#FFFFFF');
    grad.addColorStop(0.45, isAlly ? '#38BDF8' : '#FACC15');
    grad.addColorStop(1, isAlly ? 'rgba(37, 99, 235, 0)' : 'rgba(239, 68, 68, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(proj.x, proj.y, proj.radius * 1.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawFinishArch(
  ctx: CanvasRenderingContext2D,
  x: number,
  time: number,
  stageNumber: number
) {
  // Twin clean metal arch pillars
  ctx.fillStyle = '#E2E8F0';
  ctx.fillRect(x, GROUND_Y - 190, 12, 190);
  ctx.fillRect(x + 96, GROUND_Y - 190, 12, 190);

  // Checkered Finish Banner
  const bannerY = GROUND_Y - 195;
  ctx.fillStyle = '#0F172A';
  drawRoundedRect(ctx, x - 8, bannerY, 124, 38, 6);
  ctx.fill();

  const sq = 10;
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 11; col++) {
      ctx.fillStyle = (row + col) % 2 === 0 ? '#FFFFFF' : '#0F172A';
      ctx.fillRect(x - 1 + col * sq, bannerY + 4 + row * sq, sq, sq);
    }
  }

  // Stage label on arch
  ctx.fillStyle = '#FACC15';
  ctx.font = '800 13px "Outfit", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`META · FASE ${stageNumber}`, x + 54, bannerY + 34);

  // Waving flag on top
  const wave = Math.sin(time * 6) * 4;
  ctx.fillStyle = '#2563EB';
  ctx.beginPath();
  ctx.moveTo(x + 6, bannerY);
  ctx.lineTo(x + 42, bannerY - 16 + wave);
  ctx.lineTo(x + 6, bannerY - 30);
  ctx.closePath();
  ctx.fill();
}

function drawBossArenaMarkers(ctx: CanvasRenderingContext2D, arenaLength: number) {
  // Clean illuminated laser/hazard pylons at arena edges
  const drawPylon = (px: number) => {
    ctx.fillStyle = '#334155';
    ctx.fillRect(px, GROUND_Y - 96, 14, 96);
    ctx.fillStyle = '#EF4444';
    ctx.fillRect(px + 2, GROUND_Y - 90, 10, 18);
  };
  drawPylon(14);
  drawPylon(arenaLength - 28);
}
