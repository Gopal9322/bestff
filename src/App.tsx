import { useEffect, useRef, useState } from 'react';
import {
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
  Maximize2,
  Minimize2,
  Gamepad2,
  Grid,
  Sparkles,
  Palette,
  BookOpen,
  ArrowLeft,
} from 'lucide-react';
import {
  AppView,
  DEFAULT_CONFIG,
  GameConfig,
  HiddenPhotoEntry,
  LEVELS,
  SaveProgress,
} from './types/game';
import {
  loadCollectedIdsFromDB,
  loadGameConfig,
  resetGameConfig,
  saveCollectedIdsToDB,
  saveGameConfig,
} from './utils/mediaStorage';
import {
  getActiveHiddenPhotos,
  getHiddenPhotosForLevel,
  getLevelCompletionPhoto,
} from './utils/hiddenPhotos';
import {
  computeSequentialUnlockedLevel,
  loadProgress,
  resetProgress,
  saveProgress,
} from './utils/progressStorage';
import { soundEngine } from './utils/soundEngine';
import { gameBridge, HudState, PuzzlePrompt } from './game/gameBridge';
import { PhaserGameCanvas } from './components/PhaserGameCanvas';
import { MobileTouchControls } from './components/MobileTouchControls';
import { PuzzleModal } from './components/PuzzleModal';
import { MainMenu } from './components/MainMenu';
import { LevelSelect } from './components/LevelSelect';
import { VictoryFinale } from './components/VictoryFinale';
import { MediaCustomizerModal } from './components/MediaCustomizerModal';
import { PhotoDiscoveryModal } from './components/PhotoDiscoveryModal';
import { MemoryBookModal } from './components/MemoryBookModal';
import { SecretBonusModal } from './components/SecretBonusModal';
import { ConfettiBurst } from './components/ConfettiBurst';
import { GalleryPhotoFrame } from './components/GalleryPhotoFrame';
import { TreasureLockScreen } from './components/TreasureLockScreen';

export default function App() {
  const [treasureUnlocked, setTreasureUnlocked] = useState(false);
  const [view, setView] = useState<AppView>('MAIN_MENU');
  const [activeLevel, setActiveLevel] = useState(1);
  const [runKey, setRunKey] = useState(0);

  const [config, setConfig] = useState<GameConfig>(DEFAULT_CONFIG);
  const [progress, setProgress] = useState<SaveProgress>(() => loadProgress());
  const [muted, setMuted] = useState(false);
  const [paused, setPaused] = useState(false);
  const [customizerOpen, setCustomizerOpen] = useState(false);
  const [memoryBookOpen, setMemoryBookOpen] = useState(false);
  const [secretBonusOpen, setSecretBonusOpen] = useState(false);
  const [discoveredPhoto, setDiscoveredPhoto] = useState<HiddenPhotoEntry | null>(null);
  const [showTouchPad, setShowTouchPad] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const gameShellRef = useRef<HTMLDivElement | null>(null);
  const pendingSecretBonusRef = useRef(false);
  const wasPausedBeforeModalRef = useRef(false);

  const [hud, setHud] = useState<HudState>({
    level: 1,
    title: 'टप्पा १',
    objective: '',
    score: 0,
    health: 3,
    maxHealth: 3,
    timeLeft: 60,
  });

  const [dialogue, setDialogue] = useState<{ speaker: string; text: string } | null>(null);
  const [activePuzzle, setActivePuzzle] = useState<PuzzlePrompt | null>(null);
  const [roundOutcome, setRoundOutcome] = useState<
    | { type: 'WON'; level: number; score: number; timeBonus: number }
    | { type: 'LOST'; level: number; reason: string }
    | null
  >(null);

  const dialogueTimerRef = useRef<number | null>(null);

  const activeHiddenPhotos = getActiveHiddenPhotos(config);
  const totalHiddenCount = activeHiddenPhotos.length;
  const collectedSet = new Set(progress.collectedPhotoIds);
  const collectedHiddenCount = activeHiddenPhotos.filter((e) =>
    collectedSet.has(e.uniqueId)
  ).length;

  // Load persisted media, config & collected photo IDs from IndexedDB
  useEffect(() => {
    Promise.all([loadGameConfig(), loadCollectedIdsFromDB()]).then(([loaded, dbIds]) => {
      setConfig(loaded);
      if (dbIds && dbIds.length > 0) {
        setProgress((prev) => {
          const merged = Array.from(new Set([...prev.collectedPhotoIds, ...dbIds]));
          if (merged.length === prev.collectedPhotoIds.length) return prev;
          const updated = { ...prev, collectedPhotoIds: merged };
          saveProgress(updated);
          return updated;
        });
      }
    });
  }, []);

  // Sync bridge metadata and active hidden photos per level
  useEffect(() => {
    gameBridge.birthdayBoyName = config.birthdayBoyName.trim() || 'पेंटर';
    gameBridge.popSfxUrl = config.popSfx?.dataUrl || null;
    gameBridge.winSfxUrl = config.winSfx?.dataUrl || null;
    gameBridge.collectedPhotoIds = progress.collectedPhotoIds;

    const map: Record<number, HiddenPhotoEntry[]> = {};
    for (let lvl = 1; lvl <= 5; lvl++) {
      map[lvl] = getHiddenPhotosForLevel(config, lvl);
    }
    gameBridge.levelHiddenPhotos = map;
  }, [config, progress.collectedPhotoIds]);

  // Background music per view
  useEffect(() => {
    if (!treasureUnlocked || view === 'MAIN_MENU' || view === 'LEVEL_SELECT') {
      soundEngine.stopBgMusic();
    } else if (view === 'VICTORY_FINALE') {
      soundEngine.startBgMusic(config.bgMusic?.dataUrl, 'birthday');
    } else if (view === 'PLAYING') {
      soundEngine.startBgMusic(
        config.bgMusic?.dataUrl,
        activeLevel === 5 ? 'birthday' : 'playful'
      );
    }
  }, [treasureUnlocked, view, activeLevel, config.bgMusic]);

  // Subscribe to Phaser Game Bridge events
  useEffect(() => {
    const allActive = getActiveHiddenPhotos(config);

    gameBridge.subscribe({
      onHudUpdate: (nextHud) => setHud(nextHud),
      onDialogue: (speaker, text) => {
        setDialogue({ speaker, text });
        if (dialogueTimerRef.current) window.clearTimeout(dialogueTimerRef.current);
        dialogueTimerRef.current = window.setTimeout(() => {
          setDialogue(null);
        }, 4200);
      },
      onCollectMemory: (entry) => {
        gameBridge.isPaused = true;
        setDiscoveredPhoto(entry);
        soundEngine.playDiscovery();

        setProgress((prev) => {
          const nextIds = prev.collectedPhotoIds.includes(entry.uniqueId)
            ? prev.collectedPhotoIds
            : [...prev.collectedPhotoIds, entry.uniqueId];

          const allNowFound =
            allActive.length > 0 && allActive.every((e) => nextIds.includes(e.uniqueId));

          if (allNowFound && !prev.secretBonusClaimed) {
            pendingSecretBonusRef.current = true;
          }

          const updated: SaveProgress = {
            ...prev,
            collectedPhotoIds: nextIds,
            secretBonusClaimed: allNowFound ? true : prev.secretBonusClaimed,
            bestScores:
              allNowFound && !prev.secretBonusClaimed
                ? {
                    ...prev.bestScores,
                    [entry.level]: (prev.bestScores[entry.level] || 0) + 1000,
                  }
                : prev.bestScores,
          };
          saveProgress(updated);
          saveCollectedIdsToDB(nextIds);
          return updated;
        });
      },
      onOpenPuzzle: (puzzle) => {
        setActivePuzzle(puzzle);
      },
      onLevelComplete: (level, score, timeBonus) => {
        setRoundOutcome({ type: 'WON', level, score, timeBonus });
        setProgress((prev) => {
          const completed = prev.completedLevels.includes(level)
            ? prev.completedLevels
            : [...prev.completedLevels, level];
          const nextUnlocked = computeSequentialUnlockedLevel(completed);
          const prevBest = prev.bestScores[level] || 0;
          const updated: SaveProgress = {
            ...prev,
            unlockedLevel: nextUnlocked,
            completedLevels: completed,
            bestScores: {
              ...prev.bestScores,
              [level]: Math.max(prevBest, score),
            },
          };
          saveProgress(updated);
          return updated;
        });
      },
      onLevelFailed: (level, reason) => {
        setRoundOutcome({ type: 'LOST', level, reason });
      },
    });
  }, [config]);

  const startLevel = (levelId: number) => {
    soundEngine.unlock();
    soundEngine.playClick();
    setActiveLevel(levelId);
    setRunKey((k) => k + 1);
    setPaused(false);
    gameBridge.isPaused = false;
    setRoundOutcome(null);
    setActivePuzzle(null);
    setDialogue(null);
    setDiscoveredPhoto(null);
    setView('PLAYING');
  };

  const handleOpenMemoryBook = () => {
    soundEngine.playClick();
    wasPausedBeforeModalRef.current = gameBridge.isPaused;
    if (view === 'PLAYING') {
      gameBridge.isPaused = true;
    }
    setMemoryBookOpen(true);
  };

  const handleCloseMemoryBook = () => {
    setMemoryBookOpen(false);
    if (view === 'PLAYING' && !paused && !activePuzzle && !discoveredPhoto && !secretBonusOpen) {
      gameBridge.isPaused = wasPausedBeforeModalRef.current;
    }
  };

  const handleResumeAfterDiscovery = () => {
    setDiscoveredPhoto(null);
    if (pendingSecretBonusRef.current) {
      pendingSecretBonusRef.current = false;
      soundEngine.playWin(config.winSfx?.dataUrl);
      setSecretBonusOpen(true);
      return;
    }
    if (!paused && !memoryBookOpen && !activePuzzle) {
      gameBridge.isPaused = false;
    }
  };

  const togglePause = () => {
    const next = !paused;
    setPaused(next);
    gameBridge.isPaused = next;
  };

  const handleToggleMute = () => {
    soundEngine.unlock();
    const next = !muted;
    setMuted(next);
    soundEngine.setMuted(next);
  };

  const handleToggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement && gameShellRef.current) {
        await gameShellRef.current.requestFullscreen();
        setIsFullscreen(true);
      } else if (document.fullscreenElement) {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    } catch {
      // Ignore fullscreen denial in restricted iframes
    }
  };

  const currentLevelMeta = LEVELS.find((l) => l.id === activeLevel) || LEVELS[0];

  if (!treasureUnlocked) {
    return <TreasureLockScreen onUnlocked={() => setTreasureUnlocked(true)} />;
  }

  return (
    <div
      ref={gameShellRef}
      className="flex min-h-dvh w-full flex-col overflow-x-hidden bg-[radial-gradient(ellipse_at_top,_#3B1770_0%,_#1F0D42_55%,_#12062B_100%)] text-white"
    >
      {/* Top Bar in Sub-Menus (hidden on ultra-clean Start Screen) */}
      {view !== 'PLAYING' && view !== 'MAIN_MENU' && (
        <header className="sticky top-0 z-40 border-b border-purple-400/20 bg-[#1B0C38]/90 backdrop-blur-md">
          <div className="mx-auto flex max-w-5xl items-center justify-between gap-2 px-3 py-2 sm:gap-3 sm:px-4 sm:py-2.5">
            <button
              type="button"
              onClick={() => setView('MAIN_MENU')}
              className="flex min-w-0 items-center gap-2 text-left cursor-pointer"
            >
              <span className="shrink-0 text-xl" aria-hidden="true">🎂</span>
              <span className="truncate font-display text-sm font-extrabold text-amber-300 sm:text-base">
                PENTER – THE ULTIMATE BIRTHDAY ESCAPE
              </span>
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleOpenMemoryBook}
                title="आठवणींचे पुस्तक"
                className="flex min-h-[42px] items-center gap-1.5 rounded-xl border border-amber-300/45 bg-amber-400/15 px-3 py-1.5 text-xs font-bold text-amber-200 hover:bg-amber-400/25 cursor-pointer tabular-nums"
              >
                <BookOpen className="h-4 w-4 text-amber-300" />
                <span>
                  {collectedHiddenCount}/{totalHiddenCount}
                </span>
              </button>
              <button
                type="button"
                onClick={handleToggleMute}
                aria-label={muted ? 'आवाज सुरू करा' : 'आवाज बंद करा'}
                className="flex min-h-[42px] min-w-[42px] items-center justify-center rounded-xl border border-purple-400/30 bg-purple-900/60 text-amber-200 hover:bg-purple-800 cursor-pointer"
              >
                {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
              </button>
              <button
                type="button"
                onClick={() => setCustomizerOpen(true)}
                className="flex min-h-[42px] items-center gap-1.5 rounded-xl border border-pink-400/40 bg-pink-600/25 px-3 py-1.5 text-xs font-bold text-pink-100 hover:bg-pink-600/40 cursor-pointer"
              >
                <Palette className="h-4 w-4 text-pink-300" />
                <span className="hidden sm:inline">कस्टमाइझ</span>
              </button>
            </div>
          </div>
        </header>
      )}

      {/* Main Content Area */}
      <main className="flex flex-1 flex-col">
        {view === 'MAIN_MENU' && (
          <MainMenu
            onOpenGift={() => {
              soundEngine.unlock();
              soundEngine.playClick();
              setView('LEVEL_SELECT');
            }}
          />
        )}

        {view === 'LEVEL_SELECT' && (
          <LevelSelect
            progress={progress}
            onSelectLevel={(lvl) => startLevel(lvl)}
            onBack={() => setView('MAIN_MENU')}
            onResetProgress={() => {
              const fresh = resetProgress();
              saveCollectedIdsToDB([]);
              setProgress(fresh);
            }}
          />
        )}

        {view === 'VICTORY_FINALE' && (
          <VictoryFinale
            config={config}
            onBackToMenu={() => setView('MAIN_MENU')}
            onBackToLevels={() => setView('LEVEL_SELECT')}
          />
        )}

        {view === 'PLAYING' && (
          <div className="relative flex h-dvh w-full flex-col items-center justify-between overflow-hidden p-0 md:h-auto md:flex-1 md:overflow-visible md:p-4">
            {/* Console Marathi Game HUD */}
            <div className="z-20 flex w-full shrink-0 flex-wrap items-center justify-between gap-1.5 border-b border-purple-400/30 bg-[#1B0C38]/95 px-2.5 py-1.5 backdrop-blur-md shadow-lg md:max-w-5xl md:gap-2 md:rounded-2xl md:border md:px-4 md:py-2">
              <div className="min-w-0 flex-1 basis-full sm:basis-auto">
                <div className="flex items-center gap-1.5 text-xs font-bold text-amber-300 sm:gap-2 sm:text-sm">
                  <span className="shrink-0">{hud.title}</span>
                  <span className="text-purple-400">·</span>
                  <span className="truncate text-sky-300">{hud.objective}</span>
                </div>
                {hud.checkpointText && (
                  <p className="text-xs font-semibold text-emerald-300">
                    चेकपॉइंट: {hud.checkpointText}
                  </p>
                )}
              </div>

              {/* Metrics: Health, Score, Timer */}
              <div className="flex items-center gap-2.5 text-xs font-bold tabular-nums sm:gap-3 sm:text-sm">
                <span aria-label="आरोग्य">
                  {'❤️'.repeat(hud.health)}{'🖤'.repeat(Math.max(0, hud.maxHealth - hud.health))}
                </span>
                <span className="text-amber-300">गुण: {hud.score}</span>
                {hud.timeLeft !== null && (
                  <span className={hud.timeLeft <= 12 ? 'text-rose-400 animate-pulse' : 'text-sky-300'}>
                    ⏱️ {hud.timeLeft}s
                  </span>
                )}
              </div>

              {/* Action Controls */}
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    gameBridge.isPaused = false;
                    setPaused(false);
                    setRoundOutcome(null);
                    setActivePuzzle(null);
                    setView('LEVEL_SELECT');
                  }}
                  aria-label="टप्पे निवडा"
                  title="मागे जा (टप्पे निवडा)"
                  className="flex min-h-[40px] items-center gap-1 rounded-xl border border-purple-400/35 bg-purple-900/60 px-2.5 text-xs font-bold text-purple-100 hover:bg-purple-800 cursor-pointer"
                >
                  <ArrowLeft className="h-4 w-4" />
                  <span className="hidden sm:inline">टप्पे</span>
                </button>
                <button
                  type="button"
                  onClick={handleOpenMemoryBook}
                  title={`आठवणींचे पुस्तक: तू ${totalHiddenCount} पैकी ${collectedHiddenCount} आठवणी शोधल्या आहेत!`}
                  className="flex min-h-[40px] items-center gap-1.5 rounded-xl border border-amber-300/50 bg-amber-400/15 px-2.5 text-xs font-extrabold text-amber-200 hover:bg-amber-400/25 cursor-pointer tabular-nums"
                >
                  <BookOpen className="h-4 w-4 text-amber-300" />
                  <span>
                    {collectedHiddenCount}/{totalHiddenCount}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowTouchPad((s) => !s)}
                  title="मोबाईल जॉयस्टिक दाखवा/लपवा"
                  className={`flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border px-2 text-xs font-bold cursor-pointer ${
                    showTouchPad
                      ? 'border-sky-400/50 bg-sky-500/25 text-sky-200'
                      : 'border-purple-400/30 bg-purple-900/50 text-purple-300'
                  }`}
                >
                  <Gamepad2 className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={handleToggleMute}
                  aria-label="आवाज"
                  className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-purple-400/30 bg-purple-900/50 text-amber-200 cursor-pointer"
                >
                  {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                </button>
                <button
                  type="button"
                  onClick={handleToggleFullscreen}
                  aria-label="फुलस्क्रीन"
                  className="hidden sm:flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-purple-400/30 bg-purple-900/50 text-purple-200 cursor-pointer"
                >
                  {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
                </button>
                <button
                  type="button"
                  onClick={() => startLevel(activeLevel)}
                  aria-label="टप्पा पुन्हा खेळा"
                  title="टप्पा पुन्हा खेळा"
                  className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-purple-400/30 bg-purple-900/50 text-sky-200 cursor-pointer"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={togglePause}
                  aria-label="थांबा"
                  className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-amber-300/40 bg-amber-400/20 text-amber-200 cursor-pointer"
                >
                  {paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {/* Phaser Game Stage */}
            <div className="relative flex min-h-0 w-full flex-1 items-center justify-center md:my-2 md:max-w-5xl">
              <div className="h-full w-full md:aspect-[16/10] md:h-auto md:max-h-[72vh]">
                <PhaserGameCanvas level={activeLevel} runKey={runKey} />
              </div>

              {/* Cat Dialogue Overlay Toast */}
              {dialogue && (
                <div className="pointer-events-none absolute top-2 left-1/2 z-20 w-[95%] max-w-lg -translate-x-1/2 rounded-2xl border-2 border-amber-300/80 bg-[#1B0C38]/94 px-3 py-2 text-center shadow-2xl backdrop-blur-md sm:top-3 sm:w-[92%] sm:px-4 sm:py-2.5">
                  <p className="text-xs font-extrabold text-pink-300">{dialogue.speaker}</p>
                  <p className="font-display text-base font-bold text-white">
                    {dialogue.text}
                  </p>
                </div>
              )}
            </div>

            {/* Desktop Controls Legend */}
            <div className="hidden text-xs font-semibold text-purple-200/75 lg:block">
              नियंत्रण: WASD / Arrow Keys चालण्यासाठी · Space उडी · E वापरण्यासाठी
            </div>

            {/* Mobile Virtual Joystick & Action Buttons */}
            {showTouchPad && !paused && !activePuzzle && !roundOutcome && !discoveredPhoto && !memoryBookOpen && !secretBonusOpen && (
              <MobileTouchControls
                mode={currentLevelMeta.mode}
                canInteract={hud.canInteract}
                interactLabel={hud.interactLabel}
              />
            )}

            {/* Pause Overlay */}
            {paused && !activePuzzle && !roundOutcome && (
              <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-3 backdrop-blur-sm sm:p-4">
                <div className="w-full max-w-sm rounded-3xl border-2 border-purple-300/40 bg-[#231048] p-5 text-center shadow-2xl sm:p-6">
                  <h3 className="font-display text-2xl font-extrabold text-amber-300">
                    खेळ थांबवला आहे ⏸️
                  </h3>
                  <p className="mt-1 text-sm text-purple-200">{currentLevelMeta.title}</p>

                  <div className="mt-5 flex flex-col gap-3">
                    <button
                      type="button"
                      onClick={togglePause}
                      className="flex min-h-[52px] items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-400 to-pink-500 font-display text-base font-extrabold text-slate-950 cursor-pointer"
                    >
                      <Play className="h-5 w-5 fill-current" />
                      <span>पुन्हा सुरू करा</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => startLevel(activeLevel)}
                      className="flex min-h-[48px] items-center justify-center gap-2 rounded-2xl border border-sky-300/40 bg-sky-500/20 text-sm font-bold text-sky-100 cursor-pointer"
                    >
                      <RotateCcw className="h-4 w-4" />
                      <span>टप्पा पुन्हा खेळा</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        gameBridge.isPaused = false;
                        setPaused(false);
                        setView('LEVEL_SELECT');
                      }}
                      className="flex min-h-[48px] items-center justify-center gap-2 rounded-2xl border border-purple-400/35 bg-purple-900/60 text-sm font-bold text-white cursor-pointer"
                    >
                      <Grid className="h-4 w-4" />
                      <span>टप्पे निवडा</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Level Win / Lose Modal */}
            {roundOutcome && (
              <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 backdrop-blur-sm sm:p-4">
                <ConfettiBurst active={roundOutcome.type === 'WON'} />
                <div className="max-h-[94dvh] w-full max-w-md overflow-y-auto rounded-3xl border-2 border-amber-300/60 bg-gradient-to-b from-[#2E135F] to-[#1A0B38] p-4 text-center shadow-2xl sm:p-6">
                  {roundOutcome.type === 'WON' ? (
                    (() => {
                      const winPhoto = getLevelCompletionPhoto(config, roundOutcome.level);
                      return (
                        <>
                          <div className="text-4xl animate-bounce">🏆🎉</div>
                          <h3 className="mt-2 font-display text-2xl font-extrabold text-amber-300 sm:text-3xl">
                            टप्पा {roundOutcome.level} पूर्ण!
                          </h3>
                          <p className="mt-1.5 text-sm font-semibold text-purple-100 tabular-nums sm:text-base">
                            एकूण गुण: {roundOutcome.score} (वेळेचा बोनस: +{roundOutcome.timeBonus})
                          </p>

                          <div className="mt-4 flex justify-center">
                            <GalleryPhotoFrame
                              src={winPhoto.dataUrl}
                              alt={winPhoto.caption || winPhoto.name}
                              caption={winPhoto.caption}
                              maxHeightClass="max-h-[38dvh] sm:max-h-56"
                            />
                          </div>

                          <div className="mt-5 flex flex-col gap-3">
                            {roundOutcome.level < 5 ? (
                              <button
                                type="button"
                                onClick={() => startLevel(roundOutcome.level + 1)}
                                className="flex min-h-[54px] items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-400 via-pink-500 to-purple-500 font-display text-lg font-extrabold text-white shadow-lg cursor-pointer"
                              >
                                <Sparkles className="h-5 w-5" />
                                <span>पुढचा टप्पा {roundOutcome.level + 1} खेळा!</span>
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => {
                                  soundEngine.playWin(config.winSfx?.dataUrl);
                                  setRoundOutcome(null);
                                  setView('VICTORY_FINALE');
                                }}
                                className="flex min-h-[54px] items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-400 via-pink-500 to-purple-500 font-display text-lg font-extrabold text-white shadow-lg cursor-pointer"
                              >
                                <Sparkles className="h-5 w-5" />
                                <span>अंतिम बर्थडे गिफ्ट उघडा! 🎁</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => startLevel(roundOutcome.level)}
                              className="min-h-[48px] rounded-2xl border border-purple-400/35 bg-purple-900/50 text-sm font-bold text-purple-100 cursor-pointer"
                            >
                              हाच टप्पा पुन्हा खेळा
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setRoundOutcome(null);
                                setView('LEVEL_SELECT');
                              }}
                              className="min-h-[48px] rounded-2xl border border-purple-400/25 bg-purple-950/60 text-sm font-bold text-purple-200 hover:bg-purple-900/60 cursor-pointer"
                            >
                              टप्पे मेनूवर जा
                            </button>
                          </div>
                        </>
                      );
                    })()
                  ) : (
                    <>
                      <div className="text-5xl">😹</div>
                      <h3 className="mt-3 font-display text-2xl font-extrabold text-pink-300">
                        अरेरे! टप्पा {roundOutcome.level} अपूर्ण!
                      </h3>
                      <p className="mt-2 text-sm text-purple-200 sm:text-base">{roundOutcome.reason}</p>
                      <div className="mt-6 flex flex-col gap-3">
                        <button
                          type="button"
                          onClick={() => startLevel(roundOutcome.level)}
                          className="flex min-h-[54px] items-center justify-center gap-2 rounded-2xl bg-sky-400 font-display text-lg font-extrabold text-slate-950 cursor-pointer"
                        >
                          <RotateCcw className="h-5 w-5" />
                          <span>पुन्हा प्रयत्न करा</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setRoundOutcome(null);
                            setView('LEVEL_SELECT');
                          }}
                          className="min-h-[48px] rounded-2xl border border-purple-400/35 bg-purple-900/50 text-sm font-bold text-purple-100 cursor-pointer"
                        >
                          टप्पे मेनूवर जा
                        </button>
                      </div>
                    </>
                  )}
                </div>
              </div>
            )}

            {/* Maze / Escape Room Code Puzzle Modal */}
            <PuzzleModal
              puzzle={activePuzzle}
              onClose={() => {
                setActivePuzzle(null);
                gameBridge.isPaused = false;
              }}
            />
          </div>
        )}
      </main>

      {/* Photo Discovery Floating Card Modal */}
      <PhotoDiscoveryModal
        entry={discoveredPhoto}
        collectedCount={collectedHiddenCount}
        totalCount={totalHiddenCount}
        onResume={handleResumeAfterDiscovery}
      />

      {/* Memory Book Gallery Modal */}
      <MemoryBookModal
        open={memoryBookOpen}
        config={config}
        collectedPhotoIds={progress.collectedPhotoIds}
        onClose={handleCloseMemoryBook}
        onOpenSecretBonus={() => setSecretBonusOpen(true)}
      />

      {/* Secret Bonus Celebration Modal */}
      <SecretBonusModal
        open={secretBonusOpen}
        config={config}
        totalPhotos={totalHiddenCount}
        onClose={() => {
          setSecretBonusOpen(false);
          if (view === 'PLAYING' && !paused && !activePuzzle && !memoryBookOpen) {
            gameBridge.isPaused = false;
          }
        }}
      />

      {/* Preserved Media Customizer Studio */}
      <MediaCustomizerModal
        open={customizerOpen}
        config={config}
        onClose={() => setCustomizerOpen(false)}
        onUpdateConfig={(next) => {
          setConfig(next);
          saveGameConfig(next);
        }}
        onResetAll={async () => {
          const fresh = await resetGameConfig();
          setConfig(fresh);
        }}
      />
    </div>
  );
}
