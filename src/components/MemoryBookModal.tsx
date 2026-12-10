import React, { useState } from 'react';
import { BookOpen, Lock, Sparkles, X, CheckCircle2 } from 'lucide-react';
import { GameConfig, HiddenPhotoEntry } from '../types/game';
import { getActiveHiddenPhotos, PHOTO_CATEGORY_LABELS } from '../utils/hiddenPhotos';

interface MemoryBookModalProps {
  open: boolean;
  config: GameConfig;
  collectedPhotoIds: string[];
  onClose: () => void;
  onOpenSecretBonus?: () => void;
}

export const MemoryBookModal: React.FC<MemoryBookModalProps> = ({
  open,
  config,
  collectedPhotoIds,
  onClose,
  onOpenSecretBonus,
}) => {
  const [levelFilter, setLevelFilter] = useState<number | 'ALL'>('ALL');

  if (!open) return null;

  const allEntries: HiddenPhotoEntry[] = getActiveHiddenPhotos(config);
  const total = allEntries.length;
  const collectedSet = new Set(collectedPhotoIds);
  const collected = allEntries.filter((e) => collectedSet.has(e.uniqueId)).length;
  const remaining = Math.max(0, total - collected);
  const percentage = total > 0 ? Math.round((collected / total) * 100) : 0;
  const allFound = total > 0 && collected === total;

  const visibleEntries =
    levelFilter === 'ALL'
      ? allEntries
      : allEntries.filter((e) => e.level === levelFilter);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-2 backdrop-blur-md sm:p-5">
      <div className="flex max-h-[94dvh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border-2 border-amber-300/60 bg-gradient-to-b from-[#291154] to-[#160830] shadow-2xl sm:max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-purple-400/25 px-3.5 py-3 sm:px-5 sm:py-4">
          <div className="flex items-center gap-2.5">
            <BookOpen className="h-6 w-6 shrink-0 text-amber-300" />
            <div>
              <h2 className="font-display text-base font-extrabold text-amber-300 sm:text-xl">
                आठवणींचे पुस्तक (Memory Book) 📸
              </h2>
              <p className="text-xs font-bold text-sky-300 tabular-nums sm:text-sm">
                तू {total} पैकी {collected} आठवणी शोधल्या आहेत! 📸
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="बंद करा"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-purple-400/35 bg-purple-900/60 text-white hover:bg-purple-800 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Summary Stats & Progress Bar */}
        <div className="border-b border-purple-400/20 bg-[#1D0B3F]/80 px-3.5 py-3 sm:px-5 sm:py-3.5">
          <div className="grid grid-cols-2 gap-2 text-center sm:grid-cols-4">
            <div className="rounded-xl border border-purple-400/25 bg-[#2A1156] p-2">
              <p className="text-[11px] font-bold text-purple-200">एकूण लपलेले फोटो</p>
              <p className="font-display text-lg font-extrabold text-white tabular-nums">{total}</p>
            </div>
            <div className="rounded-xl border border-emerald-400/30 bg-emerald-950/40 p-2">
              <p className="text-[11px] font-bold text-emerald-200">सापडलेले</p>
              <p className="font-display text-lg font-extrabold text-emerald-300 tabular-nums">
                {collected}
              </p>
            </div>
            <div className="rounded-xl border border-pink-400/30 bg-pink-950/35 p-2">
              <p className="text-[11px] font-bold text-pink-200">बाकी राहिलेले</p>
              <p className="font-display text-lg font-extrabold text-pink-300 tabular-nums">
                {remaining}
              </p>
            </div>
            <div className="rounded-xl border border-amber-300/35 bg-amber-950/30 p-2">
              <p className="text-[11px] font-bold text-amber-200">प्रगती</p>
              <p className="font-display text-lg font-extrabold text-amber-300 tabular-nums">
                {percentage}%
              </p>
            </div>
          </div>

          <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-purple-950">
            <div
              style={{ width: `${percentage}%` }}
              className="h-full bg-gradient-to-r from-amber-400 via-pink-500 to-sky-400 transition-all duration-500"
            />
          </div>

          {/* Level Filter + Secret Bonus Action */}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setLevelFilter('ALL')}
                className={`min-h-[40px] rounded-xl px-3 py-1.5 text-xs font-bold cursor-pointer ${
                  levelFilter === 'ALL'
                    ? 'bg-amber-400 text-slate-950'
                    : 'border border-purple-400/30 bg-purple-900/50 text-purple-100'
                }`}
              >
                सर्व टप्पे
              </button>
              {[1, 2, 3, 4, 5].map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setLevelFilter(lvl)}
                  className={`min-h-[40px] rounded-xl px-3 py-1.5 text-xs font-bold cursor-pointer ${
                    levelFilter === lvl
                      ? 'bg-amber-400 text-slate-950'
                      : 'border border-purple-400/30 bg-purple-900/50 text-purple-100'
                  }`}
                >
                  टप्पा {lvl}
                </button>
              ))}
            </div>

            {allFound && onOpenSecretBonus && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenSecretBonus();
                }}
                className="flex min-h-[42px] items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-400 to-pink-500 px-3.5 py-1.5 text-xs font-extrabold text-slate-950 shadow-lg hover:brightness-110 cursor-pointer"
              >
                <Sparkles className="h-4 w-4" />
                <span>गुप्त बोनस दृश्य उघडा!</span>
              </button>
            )}
          </div>
        </div>

        {/* Gallery Grid */}
        <div className="flex-1 overflow-y-auto p-3.5 sm:p-5">
          {visibleEntries.length === 0 ? (
            <div className="rounded-2xl border border-purple-400/25 bg-[#1B0C38] p-8 text-center">
              <p className="text-sm font-bold text-purple-200">
                या टप्प्यात सध्या कोणताही लपलेला फोटो ठेवलेला नाही.
              </p>
              <p className="mt-1 text-xs text-purple-300/80">
                कस्टमाइझ स्टुडिओमधून टप्प्यांनुसार फोटो संख्या वाढवू शकता.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {visibleEntries.map((entry) => {
                const isDiscovered = collectedSet.has(entry.uniqueId);

                return (
                  <div
                    key={entry.uniqueId}
                    className={`overflow-hidden rounded-2xl border-2 transition ${
                      isDiscovered
                        ? 'border-amber-300/80 bg-[#1F0E42] shadow-lg'
                        : 'border-purple-500/30 bg-[#14082C]'
                    }`}
                  >
                    {isDiscovered ? (
                      <>
                        <div className="relative flex h-56 w-full items-center justify-center overflow-hidden bg-[#120624] p-1 sm:h-48">
                          <img
                            src={entry.photo.dataUrl}
                            alt={entry.photo.caption || entry.photo.name}
                            referrerPolicy="no-referrer"
                            className="h-full w-full rounded-xl object-contain transition-transform duration-300 hover:scale-[1.03]"
                          />
                          <div className="absolute top-2 right-2 flex items-center gap-1 rounded-lg bg-emerald-500/90 px-2 py-0.5 text-[11px] font-extrabold text-slate-950">
                            <CheckCircle2 className="h-3 w-3" />
                            <span>सापडला</span>
                          </div>
                        </div>
                        <div className="p-3">
                          <div className="flex items-center justify-between text-[11px] font-bold">
                            <span className="text-pink-300">
                              {PHOTO_CATEGORY_LABELS[entry.photo.category || 'birthday_boy']}
                            </span>
                            <span className="text-sky-300">टप्पा {entry.level}</span>
                          </div>
                          <p className="mt-1 font-display text-sm font-extrabold text-amber-200">
                            {entry.photo.caption || entry.photo.name}
                          </p>
                        </div>
                      </>
                    ) : (
                      <>
                        {/* Mysterious Locked Silhouette */}
                        <div className="relative flex h-44 w-full flex-col items-center justify-center overflow-hidden bg-[radial-gradient(circle_at_center,_#2B1258_0%,_#110624_80%)] p-4 text-center">
                          <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-purple-400/30 bg-purple-950/80 text-purple-300 shadow-inner">
                            <Lock className="h-8 w-8 text-amber-300/70" />
                          </div>
                          <p className="mt-2 font-display text-sm font-extrabold text-purple-200/80">
                            रहस्यमय लपलेली आठवण 🔒
                          </p>
                        </div>
                        <div className="p-3">
                          <div className="flex items-center justify-between text-[11px] font-bold">
                            <span className="text-purple-300/70">अज्ञात आठवण</span>
                            <span className="text-sky-300/80">टप्पा {entry.level}</span>
                          </div>
                          <p className="mt-1 text-xs font-semibold text-purple-200/80">
                            सुगावा: {entry.locationHint}
                          </p>
                        </div>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
