import React, { useState } from 'react';
import { Crown, Lock, Unlock, X } from 'lucide-react';
import { ROAD_THEMES, getBossMetaForStage } from '../game/levels';
import { SavedProgress } from '../game/types';

interface StageSelectorModalProps {
  progress: SavedProgress;
  onSelectStage: (stageNumber: number) => void;
  onClose: () => void;
}

export const StageSelectorModal: React.FC<StageSelectorModalProps> = ({
  progress,
  onSelectStage,
  onClose,
}) => {
  const [freeExplore, setFreeExplore] = useState(false);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-sm">
      <div className="flex max-h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-white/15 bg-slate-900 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 border-b border-white/10 px-5 py-4">
          <div>
            <h2 className="font-display text-xl font-extrabold text-white">
              Mapa de las 100 Fases
            </h2>
            <p className="text-xs text-slate-400">
              Progreso guardado: Fase {progress.highestStage} de 100 · Combate de jefe cada 10 fases
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setFreeExplore((prev) => !prev)}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold border transition-colors whitespace-nowrap ${
                freeExplore
                  ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                  : 'bg-slate-800 border-white/10 text-slate-300 hover:bg-slate-700'
              }`}
            >
              {freeExplore ? <Unlock className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}
              <span>{freeExplore ? 'Todas abiertas' : 'Desbloquear vista'}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar selector de fases"
              className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white transition-colors"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* 10 Chapters × 10 Stages */}
        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          {ROAD_THEMES.map((theme, chapterIdx) => {
            const start = chapterIdx * 10 + 1;
            const bossStage = start + 9;
            const bossMeta = getBossMetaForStage(bossStage);

            return (
              <section key={theme.id} className="space-y-2.5">
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="font-display text-sm font-bold text-slate-100">
                    {String(chapterIdx + 1).padStart(2, '0')}. {theme.name}
                  </h3>
                  <span className="text-xs text-slate-400 font-mono-num">
                    Fases {start}–{bossStage} · Jefe: {bossMeta?.name}
                  </span>
                </div>

                <div className="grid grid-cols-5 sm:grid-cols-10 gap-2">
                  {Array.from({ length: 10 }).map((_, offset) => {
                    const num = start + offset;
                    const isBoss = num % 10 === 0;
                    const isFinal = num === 100;
                    const unlocked = freeExplore || num <= progress.highestStage || isBoss;

                    return (
                      <button
                        key={num}
                        type="button"
                        disabled={!unlocked}
                        onClick={() => onSelectStage(num)}
                        className={`relative flex h-11 flex-col items-center justify-center rounded-lg border font-mono-num text-sm font-bold transition-all ${
                          !unlocked
                            ? 'bg-slate-950/60 border-white/5 text-slate-600 cursor-not-allowed'
                            : isFinal
                              ? 'bg-orange-600/30 border-orange-400 text-orange-200 hover:bg-orange-600/45'
                              : isBoss
                                ? 'bg-amber-500/20 border-amber-400/60 text-amber-200 hover:bg-amber-500/35'
                                : num < progress.highestStage
                                  ? 'bg-blue-600/20 border-blue-500/40 text-blue-100 hover:bg-blue-600/35'
                                  : 'bg-slate-800 border-white/15 text-white hover:bg-blue-600 hover:border-blue-400'
                        }`}
                      >
                        <span>{num}</span>
                        {isBoss && (
                          <Crown className="h-3 w-3 text-amber-400 -mt-0.5" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      </div>
    </div>
  );
};
