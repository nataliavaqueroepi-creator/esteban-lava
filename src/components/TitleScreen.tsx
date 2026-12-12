import React from 'react';
import { Crown, Flame, Map, Play, Shield, Sparkles, Volume2, VolumeX } from 'lucide-react';
import { ESTEBAN_PHOTO_URL } from '../game/renderer';
import { AllyId, SavedProgress } from '../game/types';

interface TitleScreenProps {
  progress: SavedProgress;
  onStartStage: (stageNumber: number) => void;
  onOpenStageSelector: () => void;
  onSelectAlly: (ally: AllyId) => void;
  onToggleSound: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  progress,
  onStartStage,
  onOpenStageSelector,
  onSelectAlly,
  onToggleSound,
}) => {
  const [imgError, setImgError] = React.useState(false);

  return (
    <div className="absolute inset-0 z-20 flex flex-col justify-between bg-gradient-to-b from-slate-950/80 via-slate-950/65 to-slate-950/90 p-5 sm:p-8 overflow-y-auto">
      {/* Clean Top Bar */}
      <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-4">
        <div className="flex items-center gap-3 text-sm text-slate-300">
          <span className="font-display font-bold text-white whitespace-nowrap">
            Esteban vs Faranbos King
          </span>
          <span aria-hidden="true" className="text-slate-600">
            ·
          </span>
          <span className="font-mono-num text-slate-300 whitespace-nowrap">
            Fase máxima {progress.highestStage}/100
          </span>
          {progress.highScore > 0 && (
            <>
              <span aria-hidden="true" className="hidden sm:inline text-slate-600">
                ·
              </span>
              <span className="hidden sm:inline font-mono-num text-amber-400 whitespace-nowrap">
                Récord {progress.highScore.toLocaleString('es-ES')}
              </span>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={onToggleSound}
          aria-label={progress.soundEnabled ? 'Silenciar audio' : 'Activar audio'}
          className="flex h-10 items-center gap-2 rounded-lg bg-slate-900/90 px-3.5 text-xs font-medium text-slate-200 border border-white/10 hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
        >
          {progress.soundEnabled ? (
            <>
              <Volume2 className="h-4 w-4" />
              <span>Sonido activo</span>
            </>
          ) : (
            <>
              <VolumeX className="h-4 w-4" />
              <span>En silencio</span>
            </>
          )}
        </button>
      </div>

      {/* Main Hero Centerpiece */}
      <div className="mx-auto my-auto grid w-full max-w-5xl grid-cols-1 items-center gap-8 py-6 lg:grid-cols-12">
        {/* Left: Title, Mission & Primary Actions */}
        <div className="lg:col-span-7 flex flex-col items-start gap-5">
          <div className="space-y-3">
            <p className="text-sm font-medium text-blue-300">
              100 fases sobre carreteras · Jefes cada 10 niveles · Batalla final en fase 100
            </p>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight text-white leading-[1.06] [text-wrap:balance]">
              Esteban contra Faranbos King
            </h1>
            <p className="max-w-xl text-sm sm:text-base leading-relaxed text-slate-300">
              Salta con precisión los cubos de lava incandescente, derrota a los Darnbos saltando
              sobre ellos, enfréntate a Don Boss y a Mario para desbloquearlos como aliados y vence
              al gigante Faranbos King en la fase 100.
            </p>
          </div>

          {/* Primary & Secondary Action Buttons */}
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => onStartStage(progress.highestStage)}
              className="flex items-center gap-2.5 rounded-xl bg-blue-600 px-6 py-3.5 font-display text-base font-bold text-white shadow-lg shadow-blue-900/40 hover:bg-blue-500 active:scale-[0.98] transition-all whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-white"
            >
              <Play className="h-5 w-5 fill-current" />
              <span>
                {progress.highestStage > 1
                  ? `Continuar Fase ${progress.highestStage}`
                  : 'Empezar Fase 1'}
              </span>
            </button>

            {progress.highestStage > 1 && (
              <button
                type="button"
                onClick={() => onStartStage(1)}
                className="flex items-center gap-2 rounded-xl bg-slate-900/90 px-4 py-3.5 text-sm font-semibold text-slate-100 border border-white/15 hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
              >
                <span>Desde Fase 1</span>
              </button>
            )}

            <button
              type="button"
              onClick={onOpenStageSelector}
              className="flex items-center gap-2 rounded-xl bg-slate-900/90 px-4 py-3.5 text-sm font-semibold text-slate-100 border border-white/15 hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              <Map className="h-4 w-4 text-amber-400" />
              <span>Elegir Fase (1–100)</span>
            </button>
          </div>

          {/* Unlockable Allies Selector */}
          <div className="w-full max-w-xl border-t border-white/10 pt-5">
            <div className="mb-2.5 flex items-center justify-between text-xs text-slate-400">
              <span className="font-semibold text-slate-200">Aliado acompañante (tecla E)</span>
              <span>Desbloquea venciendo a Don Boss (Fase 10) y Mario (Fase 20)</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => onSelectAlly('none')}
                className={`rounded-lg px-3 py-2.5 text-left text-xs font-semibold border transition-colors ${
                  progress.selectedAlly === 'none'
                    ? 'bg-blue-600/25 border-blue-400 text-white'
                    : 'bg-slate-900/70 border-white/10 text-slate-300 hover:bg-slate-800/80'
                }`}
              >
                <div>Solo Esteban</div>
                <div className="mt-0.5 font-normal text-slate-400">Modo clásico</div>
              </button>

              <button
                type="button"
                disabled={!progress.unlockedDonBoss}
                onClick={() => onSelectAlly('don_boss')}
                className={`rounded-lg px-3 py-2.5 text-left text-xs font-semibold border transition-colors ${
                  !progress.unlockedDonBoss
                    ? 'bg-slate-950/60 border-white/5 text-slate-500 cursor-not-allowed'
                    : progress.selectedAlly === 'don_boss'
                      ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                      : 'bg-slate-900/70 border-white/10 text-slate-200 hover:bg-slate-800/80'
                }`}
              >
                <div className="flex items-center gap-1.5">
                  <Shield className="h-3.5 w-3.5 text-amber-400 shrink-0" />
                  <span>Don Boss</span>
                </div>
                <div className="mt-0.5 font-normal text-slate-400">
                  {progress.unlockedDonBoss ? 'Escudo y onda' : 'Vence Fase 10'}
                </div>
              </button>

              <button
                type="button"
                disabled={!progress.unlockedMario}
                onClick={() => onSelectAlly('mario')}
                className={`rounded-lg px-3 py-2.5 text-left text-xs font-semibold border transition-colors ${
                  !progress.unlockedMario
                    ? 'bg-slate-950/60 border-white/5 text-slate-500 cursor-not-allowed'
                    : progress.selectedAlly === 'mario'
                      ? 'bg-red-500/20 border-red-400 text-red-200'
                      : 'bg-slate-900/70 border-white/10 text-slate-200 hover:bg-slate-800/80'
                }`}
              >
                <div className="flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5 text-red-400 shrink-0" />
                  <span>Mario</span>
                </div>
                <div className="mt-0.5 font-normal text-slate-400">
                  {progress.unlockedMario ? 'Bolas de fuego' : 'Vence Fase 20'}
                </div>
              </button>
            </div>
          </div>
        </div>

        {/* Right: Featured Esteban Portrait Card + Direct Boss Battles */}
        <div className="lg:col-span-5 flex flex-col gap-4">
          <div className="relative overflow-hidden rounded-2xl border border-white/15 bg-slate-900/90 shadow-2xl">
            <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-800">
              {!imgError ? (
                <img
                  src={ESTEBAN_PHOTO_URL}
                  alt="Esteban con camiseta deportiva azul y franjas blancas en los hombros"
                  referrerPolicy="no-referrer"
                  onError={() => setImgError(true)}
                  className="h-full w-full object-cover object-[50%_26%]"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-blue-700 to-slate-900 font-display text-3xl font-black text-white">
                  Esteban
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/20 to-transparent" />
              <div className="absolute bottom-3.5 left-4 right-4 flex items-end justify-between gap-2">
                <div>
                  <div className="font-display text-xl font-extrabold text-white">Esteban</div>
                  <div className="text-xs text-slate-300">
                    Protagonista · Doble salto y rebote sobre Darnbos
                  </div>
                </div>
                {progress.defeatedFaranbos && (
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-400">
                    <Crown className="h-4 w-4" />
                    Campeón
                  </span>
                )}
              </div>
            </div>

            {/* Direct Boss Challenge Row */}
            <div className="border-t border-white/10 p-4">
              <div className="mb-2.5 flex items-center justify-between text-xs text-slate-400">
                <span className="font-semibold text-slate-200">Reto directo de jefes</span>
                <span>Entrenamiento instantáneo</span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => onStartStage(10)}
                  className="rounded-lg bg-slate-800/90 px-2.5 py-2 text-xs font-semibold text-amber-300 hover:bg-slate-700 transition-colors whitespace-nowrap"
                >
                  Fase 10 · Don Boss
                </button>
                <button
                  type="button"
                  onClick={() => onStartStage(20)}
                  className="rounded-lg bg-slate-800/90 px-2.5 py-2 text-xs font-semibold text-red-300 hover:bg-slate-700 transition-colors whitespace-nowrap"
                >
                  Fase 20 · Mario
                </button>
                <button
                  type="button"
                  onClick={() => onStartStage(100)}
                  className="flex items-center justify-center gap-1 rounded-lg bg-orange-600/25 border border-orange-500/40 px-2.5 py-2 text-xs font-bold text-orange-300 hover:bg-orange-600/35 transition-colors whitespace-nowrap"
                >
                  <Flame className="h-3.5 w-3.5 shrink-0" />
                  <span>Fase 100</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Quiet Controls Footer */}
      <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3 text-xs text-slate-400">
        <span>Controles teclado: Flechas o A/D para moverte · Espacio o W para saltar · E para aliado</span>
        <span>Pantalla táctil integrada para móvil y tablet</span>
      </div>
    </div>
  );
};
