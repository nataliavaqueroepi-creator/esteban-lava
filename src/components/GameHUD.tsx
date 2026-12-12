import React from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Heart,
  Pause,
  Shield,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { ESTEBAN_PHOTO_URL } from '../game/renderer';
import { HudSnapshot } from '../game/types';

interface GameHUDProps {
  hud: HudSnapshot;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onTogglePause: () => void;
  onInputChange: (key: 'left' | 'right' | 'jump', pressed: boolean) => void;
  onTriggerAlly: () => void;
}

export const GameHUD: React.FC<GameHUDProps> = ({
  hud,
  soundEnabled,
  onToggleSound,
  onTogglePause,
  onInputChange,
  onTriggerAlly,
}) => {
  const [imgError, setImgError] = React.useState(false);

  const canUseAlly =
    hud.selectedAlly !== 'none' && hud.allyCharge >= 100 && hud.activeAllyKind === 'none';

  const allyLabel = hud.selectedAlly === 'don_boss' ? 'Don Boss' : 'Mario';

  return (
    <div className="pointer-events-none absolute inset-0 flex flex-col justify-between p-3 sm:p-4">
      {/* Top HUD Bar + Optional Boss Bar */}
      <div className="flex flex-col gap-2">
        <header className="pointer-events-auto flex items-center justify-between gap-4 rounded-xl bg-slate-950/80 px-3.5 py-2 backdrop-blur-md border border-white/10">
          {/* Left: Esteban Portrait + Lives & Shield */}
          <div className="flex items-center gap-3 min-w-0">
            <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-full border-2 border-blue-500 bg-blue-700">
              {!imgError ? (
                <img
                  src={ESTEBAN_PHOTO_URL}
                  alt="Esteban"
                  referrerPolicy="no-referrer"
                  onError={() => setImgError(true)}
                  className="h-full w-full object-cover object-[52%_24%] scale-125"
                />
              ) : (
                <span className="flex h-full w-full items-center justify-center font-display text-sm font-bold text-white">
                  E
                </span>
              )}
            </div>

            <div className="flex flex-col">
              <div className="flex items-center gap-1.5">
                {Array.from({ length: hud.maxLives }).map((_, i) => (
                  <Heart
                    key={i}
                    className={`h-4 w-4 transition-transform ${
                      i < hud.lives
                        ? 'fill-red-500 text-red-500'
                        : 'fill-slate-800 text-slate-700'
                    }`}
                  />
                ))}
                <span className="ml-1 font-mono-num text-xs font-semibold text-slate-200">
                  {hud.lives}/{hud.maxLives}
                </span>
                {hud.shieldActive && (
                  <span className="ml-1.5 inline-flex items-center gap-1 text-xs font-semibold text-sky-400">
                    <Shield className="h-3.5 w-3.5 fill-sky-400/30" />
                    Escudo
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1.5 text-xs text-slate-400 truncate">
                <span className="font-semibold text-slate-100 font-mono-num">
                  Fase {hud.stage}/100
                </span>
                <span aria-hidden="true">·</span>
                <span className="truncate">{hud.zoneName}</span>
              </div>
            </div>
          </div>

          {/* Center: Stage Road Progress Bar (Desktop & Tablet) */}
          <div className="hidden md:flex flex-col items-center gap-1 w-48 lg:w-64">
            <div className="flex w-full items-center justify-between text-[11px] font-medium text-slate-300">
              <span>{hud.boss ? 'Combate contra jefe' : 'Avance en carretera'}</span>
              <span className="font-mono-num">{Math.round(hud.progress * 100)}%</span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className={`h-full transition-all duration-150 ${
                  hud.boss ? 'bg-amber-500' : 'bg-blue-500'
                }`}
                style={{ width: `${Math.round(hud.progress * 100)}%` }}
              />
            </div>
          </div>

          {/* Right: Score, Combo & Utility Controls */}
          <div className="flex items-center gap-3 sm:gap-4 shrink-0">
            <div className="text-right">
              <div className="font-mono-num text-base sm:text-lg font-bold leading-tight text-white">
                {hud.score.toLocaleString('es-ES')}
              </div>
              <div className="flex items-center justify-end gap-1.5 text-[11px] text-slate-400">
                {hud.combo > 1 ? (
                  <span className="font-semibold text-amber-400 font-mono-num">
                    Combo x{hud.combo}
                  </span>
                ) : (
                  <span className="font-mono-num">
                    Récord {hud.highScore.toLocaleString('es-ES')}
                  </span>
                )}
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onToggleSound}
                aria-label={soundEnabled ? 'Silenciar sonido' : 'Activar sonido'}
                className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-800/90 text-slate-200 hover:bg-slate-700 hover:text-white transition-colors focus-visible:outline-2 focus-visible:outline-blue-500"
              >
                {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
              </button>
              <button
                type="button"
                onClick={onTogglePause}
                aria-label="Pausar juego"
                className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-800/90 text-slate-200 hover:bg-slate-700 hover:text-white transition-colors focus-visible:outline-2 focus-visible:outline-blue-500"
              >
                <Pause className="h-4 w-4" />
              </button>
            </div>
          </div>
        </header>

        {/* Boss Health Bar (Stages 10, 20, ..., 100) */}
        {hud.boss && (
          <div className="mx-auto w-full max-w-xl rounded-xl bg-slate-950/85 px-4 py-2.5 backdrop-blur-md border border-amber-500/30">
            <div className="mb-1.5 flex items-baseline justify-between gap-3">
              <div className="flex items-baseline gap-2 min-w-0">
                <span className="font-display text-sm sm:text-base font-extrabold tracking-tight text-amber-400 truncate">
                  {hud.boss.name}
                </span>
                <span className="hidden sm:inline text-xs text-slate-400 truncate">
                  {hud.boss.vulnerable ? '¡Vulnerable! Salta sobre su cabeza' : hud.boss.subtitle}
                </span>
              </div>
              <span className="font-mono-num text-xs font-bold text-slate-100 shrink-0">
                HP {hud.boss.hp}/{hud.boss.maxHp}
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className={`h-full transition-all duration-150 ${
                  hud.boss.kind === 'faranbos_king'
                    ? 'bg-gradient-to-r from-red-600 via-orange-500 to-amber-400'
                    : hud.boss.kind === 'mario'
                      ? 'bg-red-500'
                      : 'bg-amber-500'
                }`}
                style={{ width: `${Math.max(0, (hud.boss.hp / hud.boss.maxHp) * 100)}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Bottom Controls: Touch & Ally Power */}
      <div className="flex items-end justify-between gap-4 pb-1">
        {/* Left & Right Touch Movement Controls */}
        <div className="pointer-events-auto flex items-center gap-3">
          <button
            type="button"
            aria-label="Mover a la izquierda"
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              onInputChange('left', true);
            }}
            onPointerUp={() => onInputChange('left', false)}
            onPointerCancel={() => onInputChange('left', false)}
            onPointerLeave={() => onInputChange('left', false)}
            className="touch-control flex h-14 w-14 sm:h-16 sm:w-16 items-center justify-center rounded-2xl bg-slate-950/65 text-white border border-white/15 backdrop-blur-sm active:scale-95 active:bg-blue-600/80 transition-transform"
          >
            <ArrowLeft className="h-7 w-7" />
          </button>

          <button
            type="button"
            aria-label="Mover a la derecha"
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              onInputChange('right', true);
            }}
            onPointerUp={() => onInputChange('right', false)}
            onPointerCancel={() => onInputChange('right', false)}
            onPointerLeave={() => onInputChange('right', false)}
            className="touch-control flex h-14 w-14 sm:h-16 sm:w-16 items-center justify-center rounded-2xl bg-slate-950/65 text-white border border-white/15 backdrop-blur-sm active:scale-95 active:bg-blue-600/80 transition-transform"
          >
            <ArrowRight className="h-7 w-7" />
          </button>
        </div>

        {/* Center subtle keyboard hint on large screens */}
        <div className="hidden lg:flex items-center gap-2 text-xs text-slate-200/80 bg-slate-950/50 px-3 py-1.5 rounded-lg backdrop-blur-xs">
          <span>Mover: A / D o Flechas</span>
          <span aria-hidden="true">·</span>
          <span>Doble salto: Espacio / W</span>
          {hud.selectedAlly !== 'none' && (
            <>
              <span aria-hidden="true">·</span>
              <span>Aliado ({allyLabel}): E</span>
            </>
          )}
        </div>

        {/* Right: Ally Summon + Jump */}
        <div className="pointer-events-auto flex items-center gap-3">
          {hud.selectedAlly !== 'none' && (
            <button
              type="button"
              disabled={!canUseAlly}
              onClick={onTriggerAlly}
              aria-label={`Invocar aliado ${allyLabel}`}
              className={`touch-control flex h-14 px-4 sm:h-16 items-center gap-2 rounded-2xl border font-display text-sm font-bold whitespace-nowrap shrink-0 transition-all ${
                hud.activeAllyKind !== 'none'
                  ? 'bg-amber-500/90 border-amber-300 text-slate-950'
                  : canUseAlly
                    ? 'bg-amber-500 hover:bg-amber-400 border-amber-300 text-slate-950 active:scale-95 shadow-lg shadow-amber-500/25'
                    : 'bg-slate-950/65 border-white/15 text-slate-400'
              }`}
            >
              <Sparkles className="h-4 w-4 shrink-0" />
              <span>
                {hud.activeAllyKind !== 'none'
                  ? `${allyLabel} (${hud.activeAllyTimeLeft}s)`
                  : canUseAlly
                    ? allyLabel
                    : `${hud.allyCharge}%`}
              </span>
            </button>
          )}

          <button
            type="button"
            aria-label="Saltar"
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              onInputChange('jump', true);
            }}
            onPointerUp={() => onInputChange('jump', false)}
            onPointerCancel={() => onInputChange('jump', false)}
            onPointerLeave={() => onInputChange('jump', false)}
            className="touch-control flex h-16 w-16 sm:h-18 sm:w-18 items-center justify-center rounded-2xl bg-blue-600/85 text-white border border-blue-300/40 backdrop-blur-sm active:scale-95 active:bg-blue-500 transition-transform shadow-lg shadow-blue-950/40"
          >
            <ArrowUp className="h-8 w-8" />
          </button>
        </div>
      </div>
    </div>
  );
};
