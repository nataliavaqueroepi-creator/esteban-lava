import { useCallback, useEffect, useRef, useState } from 'react';
import { GameHUD } from './components/GameHUD';
import { GameOverlays } from './components/GameOverlays';
import { StageSelectorModal } from './components/StageSelectorModal';
import { TitleScreen } from './components/TitleScreen';
import { GameEngine, loadSavedProgress } from './game/engine';
import { AllyId, HudSnapshot, SavedProgress } from './game/types';

const INITIAL_HUD: HudSnapshot = {
  screen: 'TITLE_MENU',
  stage: 1,
  zoneName: 'Carretera Costera',
  lives: 3,
  maxLives: 5,
  score: 0,
  highScore: 0,
  combo: 0,
  progress: 0,
  shieldActive: false,
  allyCharge: 100,
  selectedAlly: 'none',
  activeAllyKind: 'none',
  activeAllyTimeLeft: 0,
  unlockedAllies: {
    don_boss: false,
    mario: false,
  },
  boss: null,
  stageClearReward: null,
};

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);

  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [progress, setProgress] = useState<SavedProgress>(() => loadSavedProgress());
  const [stageModalOpen, setStageModalOpen] = useState(false);

  // Initialize Canvas GameEngine once
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const engine = new GameEngine(
      canvas,
      (snapshot) => setHud(snapshot),
      (updatedProgress) => setProgress(updatedProgress)
    );
    engineRef.current = engine;
    engine.startLoop();

    const onResize = () => engine.handleResize();
    window.addEventListener('resize', onResize);

    return () => {
      window.removeEventListener('resize', onResize);
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  // Keyboard Controls
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const engine = engineRef.current;
      if (!engine) return;

      const code = e.code;
      if (
        code === 'ArrowLeft' ||
        code === 'ArrowRight' ||
        code === 'ArrowUp' ||
        code === 'Space'
      ) {
        e.preventDefault();
      }

      if (code === 'ArrowLeft' || code === 'KeyA') {
        engine.setInputKey('left', true);
      } else if (code === 'ArrowRight' || code === 'KeyD') {
        engine.setInputKey('right', true);
      } else if (code === 'ArrowUp' || code === 'KeyW' || code === 'Space') {
        if (engine.getScreen() === 'STAGE_CLEAR') {
          engine.nextStage();
        } else {
          engine.setInputKey('jump', true);
        }
      } else if (code === 'KeyE' || code === 'ShiftLeft' || code === 'ShiftRight') {
        engine.triggerAllyPower();
      } else if (code === 'KeyP' || code === 'Escape') {
        if (stageModalOpen) {
          setStageModalOpen(false);
        } else {
          engine.togglePause();
        }
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const engine = engineRef.current;
      if (!engine) return;
      const code = e.code;
      if (code === 'ArrowLeft' || code === 'KeyA') {
        engine.setInputKey('left', false);
      } else if (code === 'ArrowRight' || code === 'KeyD') {
        engine.setInputKey('right', false);
      } else if (code === 'ArrowUp' || code === 'KeyW' || code === 'Space') {
        engine.setInputKey('jump', false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [stageModalOpen]);

  const handleStartStage = useCallback((stageNumber: number) => {
    setStageModalOpen(false);
    engineRef.current?.startNewGame(stageNumber, stageNumber === 1);
  }, []);

  const handleToggleSound = useCallback(() => {
    const next = !progress.soundEnabled;
    engineRef.current?.setSoundEnabled(next);
  }, [progress.soundEnabled]);

  const handleSelectAlly = useCallback((ally: AllyId) => {
    engineRef.current?.selectAlly(ally);
  }, []);

  const handleInputChange = useCallback(
    (key: 'left' | 'right' | 'jump', pressed: boolean) => {
      engineRef.current?.setInputKey(key, pressed);
    },
    []
  );

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-slate-950 select-none">
      {/* Live 60fps HTML5 Game Canvas */}
      <canvas
        ref={canvasRef}
        className="block h-full w-full"
        aria-label="Esteban vs Faranbos King — Escenario de juego"
      />

      {/* Title Screen */}
      {hud.screen === 'TITLE_MENU' && (
        <TitleScreen
          progress={progress}
          onStartStage={handleStartStage}
          onOpenStageSelector={() => setStageModalOpen(true)}
          onSelectAlly={handleSelectAlly}
          onToggleSound={handleToggleSound}
        />
      )}

      {/* Active Gameplay HUD & Touch Controls */}
      {hud.screen !== 'TITLE_MENU' && (
        <GameHUD
          hud={hud}
          soundEnabled={progress.soundEnabled}
          onToggleSound={handleToggleSound}
          onTogglePause={() => engineRef.current?.togglePause()}
          onInputChange={handleInputChange}
          onTriggerAlly={() => engineRef.current?.triggerAllyPower()}
        />
      )}

      {/* Pause, Stage Clear, Game Over & Victory Overlays */}
      <GameOverlays
        hud={hud}
        onResume={() => engineRef.current?.togglePause()}
        onNextStage={() => engineRef.current?.nextStage()}
        onRestartStage={() => engineRef.current?.restartCurrentStage()}
        onReturnTitle={() => engineRef.current?.returnToTitle()}
        onOpenStageSelector={() => setStageModalOpen(true)}
      />

      {/* 100-Stage Selector Modal */}
      {stageModalOpen && (
        <StageSelectorModal
          progress={progress}
          onSelectStage={handleStartStage}
          onClose={() => setStageModalOpen(false)}
        />
      )}
    </main>
  );
}
