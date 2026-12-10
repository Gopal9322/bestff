import React from 'react';
import { ArrowLeft, CheckCircle2, Lock, Play, RotateCcw } from 'lucide-react';
import { LEVELS, SaveProgress } from '../types/game';
import { computeSequentialUnlockedLevel } from '../utils/progressStorage';

interface LevelSelectProps {
  progress: SaveProgress;
  onSelectLevel: (levelId: number) => void;
  onBack: () => void;
  onResetProgress: () => void;
}

export const LevelSelect: React.FC<LevelSelectProps> = ({
  progress,
  onSelectLevel,
  onBack,
  onResetProgress,
}) => {
  const sequentialUnlocked = computeSequentialUnlockedLevel(progress.completedLevels);
  const completedCount = LEVELS.filter((l) => progress.completedLevels.includes(l.id)).length;
  const allCompleted = completedCount === LEVELS.length;

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col px-3 py-4 sm:px-4 sm:py-8">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <button
          type="button"
          onClick={onBack}
          className="flex min-h-[48px] items-center gap-2 rounded-xl border border-purple-400/35 bg-purple-900/60 px-4 py-2 text-sm font-bold text-white hover:bg-purple-800 cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>मुख्य मेनू</span>
        </button>

        <h2 className="order-last w-full text-center font-display text-xl font-extrabold text-amber-300 sm:order-none sm:w-auto sm:text-3xl">
          टप्पे निवडा (Levels 1 – 5)
        </h2>

        <button
          type="button"
          onClick={onResetProgress}
          className="flex min-h-[48px] items-center gap-1.5 rounded-xl border border-rose-400/35 bg-rose-500/15 px-3.5 py-2 text-xs font-bold text-rose-200 hover:bg-rose-500/30 cursor-pointer sm:text-sm"
        >
          <RotateCcw className="h-4 w-4" />
          <span>प्रगती रिसेट</span>
        </button>
      </div>

      {/* Sequential Challenge Banner with Direct Start / Continue Button */}
      <div className="mt-4 flex flex-col items-stretch justify-between gap-3 rounded-2xl border border-amber-300/35 bg-[#24104C]/90 px-4 py-3.5 shadow-lg sm:mt-5 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-bold text-sky-300 tabular-nums sm:text-sm">
            पूर्ण टप्पे: {completedCount} / {LEVELS.length}
          </p>
          <p className="font-display text-base font-extrabold text-amber-200 sm:text-base">
            {allCompleted
              ? 'सर्व ५ टप्पे पूर्ण झाले! कोणताही टप्पा पुन्हा खेळू शकता.'
              : `पुढील आव्हान: टप्पा ${sequentialUnlocked} (क्रमाने सर्व ५ टप्पे पूर्ण करा!)`}
          </p>
        </div>

        <button
          type="button"
          onClick={() => onSelectLevel(allCompleted ? 1 : sequentialUnlocked)}
          className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 via-pink-500 to-purple-500 px-5 py-2.5 font-display text-base font-extrabold text-white shadow-lg hover:brightness-110 active:scale-95 cursor-pointer sm:w-auto"
        >
          <Play className="h-5 w-5 fill-current" />
          <span>
            {allCompleted ? 'टप्पा १ पासून पुन्हा सुरू करा' : `टप्पा ${sequentialUnlocked} सुरू करा`}
          </span>
        </button>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-3.5 sm:mt-5 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
        {LEVELS.map((lvl) => {
          const unlocked =
            lvl.id === 1 ||
            (lvl.id <= sequentialUnlocked && progress.completedLevels.includes(lvl.id - 1));
          const completed = progress.completedLevels.includes(lvl.id);
          const bestScore = progress.bestScores[lvl.id];

          return (
            <button
              key={lvl.id}
              type="button"
              disabled={!unlocked}
              onClick={() => unlocked && onSelectLevel(lvl.id)}
              className={`group flex flex-col justify-between rounded-3xl border-2 p-4 text-left transition-all sm:p-5 ${
                unlocked
                  ? 'border-purple-300/40 bg-gradient-to-b from-[#2E135F] to-[#1D0C3F] hover:-translate-y-1 hover:border-amber-300 cursor-pointer shadow-lg'
                  : 'border-purple-900/60 bg-[#170930]/75 opacity-65 cursor-not-allowed'
              }`}
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold tracking-wider text-sky-300">
                    {lvl.code} · {lvl.difficulty}
                  </span>
                  {completed ? (
                    <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                  ) : !unlocked ? (
                    <Lock className="h-5 w-5 text-purple-400" />
                  ) : null}
                </div>

                <h3 className="mt-2 font-display text-xl font-extrabold text-amber-300">
                  {lvl.title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-purple-200">
                  {lvl.description}
                </p>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-purple-400/20 pt-3 sm:mt-5">
                <span className="text-xs font-bold text-purple-200 tabular-nums sm:text-sm">
                  {bestScore
                    ? `उच्चांक: ${bestScore}`
                    : unlocked
                    ? 'खेळण्यासाठी तयार'
                    : `आधी टप्पा ${lvl.id - 1} पूर्ण कर`}
                </span>
                {unlocked && (
                  <span className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-400 to-pink-500 px-4 py-1.5 text-sm font-extrabold text-slate-950">
                    <Play className="h-4 w-4 fill-current" />
                    {completed ? 'पुन्हा खेळा' : 'खेळा'}
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
