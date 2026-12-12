import React from 'react';
import { ArrowRight, Crown, Home, Play, RotateCcw, Shield, Sparkles } from 'lucide-react';
import { HudSnapshot } from '../game/types';

interface GameOverlaysProps {
  hud: HudSnapshot;
  onResume: () => void;
  onNextStage: () => void;
  onRestartStage: () => void;
  onReturnTitle: () => void;
  onOpenStageSelector: () => void;
}

export const GameOverlays: React.FC<GameOverlaysProps> = ({
  hud,
  onResume,
  onNextStage,
  onRestartStage,
  onReturnTitle,
  onOpenStageSelector,
}) => {
  if (hud.screen === 'PLAYING' || hud.screen === 'TITLE_MENU') {
    return null;
  }

  if (hud.screen === 'PAUSED') {
    return (
      <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm">
        <div className="w-full max-w-sm rounded-2xl border border-white/15 bg-slate-900 p-6 shadow-2xl space-y-5">
          <div>
            <p className="text-xs font-medium text-slate-400 font-mono-num">
              Fase {hud.stage}/100 · {hud.zoneName}
            </p>
            <h2 className="mt-1 font-display text-2xl font-extrabold text-white">
              Juego en pausa
            </h2>
          </div>

          <div className="flex flex-col gap-2.5">
            <button
              type="button"
              onClick={onResume}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 font-display text-sm font-bold text-white hover:bg-blue-500 transition-colors"
            >
              <Play className="h-4 w-4 fill-current" />
              <span>Reanudar</span>
            </button>
            <button
              type="button"
              onClick={onRestartStage}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-800 px-4 py-3 text-sm font-semibold text-slate-100 hover:bg-slate-700 transition-colors"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Reiniciar fase</span>
            </button>
            <button
              type="button"
              onClick={onOpenStageSelector}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-800 px-4 py-3 text-sm font-semibold text-slate-100 hover:bg-slate-700 transition-colors"
            >
              <span>Elegir otra fase</span>
            </button>
            <button
              type="button"
              onClick={onReturnTitle}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 px-4 py-3 text-sm font-medium text-slate-300 hover:bg-slate-800 transition-colors"
            >
              <Home className="h-4 w-4" />
              <span>Menú principal</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (hud.screen === 'STAGE_CLEAR') {
    const reward = hud.stageClearReward;
    const nextIsBoss = (hud.stage + 1) % 10 === 0;

    return (
      <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm">
        <div className="w-full max-w-md rounded-2xl border border-white/15 bg-slate-900 p-6 shadow-2xl space-y-5">
          <div>
            <p className="text-xs font-semibold text-emerald-400 font-mono-num">
              ¡BIEN, ESTEBAN! · Fase {hud.stage}/100 completada
            </p>
            <h2 className="mt-1 font-display text-3xl font-black text-white">
              {reward?.defeatedBossName
                ? `¡Bien, Esteban! ${reward.defeatedBossName} derrotado`
                : '¡Bien, Esteban! Fase superada'}
            </h2>
          </div>

          <div className="grid grid-cols-2 gap-3 border-y border-white/10 py-4">
            <div>
              <div className="text-xs text-slate-400">Bonificación de fase</div>
              <div className="font-mono-num text-xl font-bold text-amber-400">
                +{(reward?.stageBonus ?? 300).toLocaleString('es-ES')}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-400">Puntuación total</div>
              <div className="font-mono-num text-xl font-bold text-white">
                {hud.score.toLocaleString('es-ES')}
              </div>
            </div>
          </div>

          {reward?.newlyUnlockedAlly && (
            <div className="flex items-start gap-3 rounded-xl bg-amber-500/15 border border-amber-400/40 p-3.5">
              {reward.newlyUnlockedAlly === 'don_boss' ? (
                <Shield className="h-5 w-5 text-amber-400 shrink-0 mt-0.5" />
              ) : (
                <Sparkles className="h-5 w-5 text-red-400 shrink-0 mt-0.5" />
              )}
              <div className="text-xs leading-relaxed text-amber-100">
                <div className="font-display text-sm font-bold text-white">
                  {reward.newlyUnlockedAlly === 'don_boss'
                    ? '¡Nuevo aliado desbloqueado: Don Boss!'
                    : '¡Nuevo aliado desbloqueado: Mario!'}
                </div>
                <p className="mt-0.5 text-amber-200/90">
                  {reward.newlyUnlockedAlly === 'don_boss'
                    ? 'Ahora está equipado. Pulsa E o el botón de aliado para activar su escudo y onda dorada.'
                    : 'Ahora está equipado. Pulsa E o el botón de aliado para lanzar bolas de fuego contigo.'}
                </p>
              </div>
            </div>
          )}

          {nextIsBoss && (
            <p className="text-xs font-medium text-orange-300">
              ¡Atención! En la Fase {hud.stage + 1} te espera un combate contra jefe.
            </p>
          )}

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onNextStage}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3.5 font-display text-sm font-bold text-white hover:bg-blue-500 transition-colors"
            >
              <span>Siguiente: Fase {hud.stage + 1}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onReturnTitle}
              aria-label="Volver al menú principal"
              className="flex h-12 w-12 items-center justify-center rounded-xl bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white transition-colors"
            >
              <Home className="h-5 w-5" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (hud.screen === 'GAME_OVER') {
    return (
      <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
        <div className="w-full max-w-md rounded-2xl border border-red-500/30 bg-slate-900 p-6 shadow-2xl space-y-5">
          <div>
            <p className="text-xs font-semibold text-red-400 font-mono-num">
              Sin vidas en Fase {hud.stage}/100
            </p>
            <h2 className="mt-1 font-display text-3xl font-black text-white">
              ¡Inténtalo de nuevo, Esteban!
            </h2>
            <p className="mt-1.5 text-sm text-slate-300">
              Recuerda usar el doble salto para esquivar cubos de lava y saltar sobre los Darnbos.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 border-y border-white/10 py-4">
            <div>
              <div className="text-xs text-slate-400">Puntuación</div>
              <div className="font-mono-num text-xl font-bold text-white">
                {hud.score.toLocaleString('es-ES')}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-400">Mejor récord</div>
              <div className="font-mono-num text-xl font-bold text-amber-400">
                {hud.highScore.toLocaleString('es-ES')}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onRestartStage}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3.5 font-display text-sm font-bold text-white hover:bg-blue-500 transition-colors"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Reintentar Fase {hud.stage}</span>
            </button>
            <button
              type="button"
              onClick={onReturnTitle}
              className="flex items-center justify-center gap-2 rounded-xl bg-slate-800 px-4 py-3.5 text-sm font-semibold text-slate-200 hover:bg-slate-700 transition-colors"
            >
              <Home className="h-4 w-4" />
              <span>Menú</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // VICTORY (Stage 100 — Faranbos King Defeated!)
  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-md">
      <div className="w-full max-w-lg rounded-2xl border border-amber-400/40 bg-slate-900 p-7 shadow-2xl space-y-5 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-amber-500/20 border border-amber-400/40 text-amber-400">
          <Crown className="h-9 w-9" />
        </div>

        <div>
          <p className="text-xs font-bold text-amber-400 font-mono-num">
            FASE 100/100 COMPLETADA
          </p>
          <h2 className="mt-1 font-display text-3xl sm:text-4xl font-black text-white">
            ¡Esteban derrotó a Faranbos King!
          </h2>
          <p className="mt-2 text-sm text-slate-300">
            Has conquistado las 100 fases de carreteras, vencido a los Darnbos, superado a Don Boss
            y Mario, y derrotado al rey de la lava.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 border-y border-white/10 py-4">
          <div>
            <div className="text-xs text-slate-400">Puntuación final</div>
            <div className="font-mono-num text-2xl font-bold text-white">
              {hud.score.toLocaleString('es-ES')}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Récord histórico</div>
            <div className="font-mono-num text-2xl font-bold text-amber-400">
              {hud.highScore.toLocaleString('es-ES')}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={onRestartStage}
            className="flex items-center gap-2 rounded-xl bg-amber-500 px-5 py-3.5 font-display text-sm font-bold text-slate-950 hover:bg-amber-400 transition-colors"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Repetir Fase 100</span>
          </button>
          <button
            type="button"
            onClick={onReturnTitle}
            className="flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3.5 font-display text-sm font-bold text-white hover:bg-blue-500 transition-colors"
          >
            <Home className="h-4 w-4" />
            <span>Menú principal</span>
          </button>
        </div>
      </div>
    </div>
  );
};
