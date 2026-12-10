import React, { useState } from 'react';
import { ArrowRight, Sparkles } from 'lucide-react';
import { AnimatePresence } from 'motion/react';
import { DEFAULT_BIRTHDAY_PHOTOS, GameConfig } from '../types/game';
import { ConfettiBurst } from './ConfettiBurst';
import { GalleryPhotoFrame } from './GalleryPhotoFrame';
import { soundEngine } from '../utils/soundEngine';

interface VictoryFinaleProps {
  config: GameConfig;
  onBackToMenu: () => void;
  onBackToLevels?: () => void;
}

export const VictoryFinale: React.FC<VictoryFinaleProps> = ({
  config,
  onBackToMenu,
  onBackToLevels,
}) => {
  const photos =
    config.birthdayPhotos.length > 0 ? config.birthdayPhotos : DEFAULT_BIRTHDAY_PHOTOS;
  const [phase, setPhase] = useState<'PHOTOS' | 'MEME_CAT'>('PHOTOS');
  const [photoIdx, setPhotoIdx] = useState(0);

  const currentPhoto = photos[photoIdx] || photos[0];
  const isLastPhoto = photoIdx >= photos.length - 1;

  if (phase === 'MEME_CAT') {
    const finalGifSrc =
      config.memeCatMedia?.dataUrl || '/assets/aistudio/ai-dog-dancing-dog-dancing_bf41b201.gif';

    return (
      <div className="relative mx-auto flex min-h-[calc(100dvh-64px)] w-full max-w-2xl flex-col items-center justify-center overflow-hidden px-3 py-4 sm:min-h-0 sm:px-4 sm:py-12">
        <ConfettiBurst active={true} continuous={true} />

        {/* Colourful Birthday Celebration Glow Orbs */}
        <div
          aria-hidden="true"
          className="animate-start-aurora pointer-events-none -top-12 -left-16 absolute h-64 w-64 rounded-full bg-pink-500/35 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="animate-start-aurora pointer-events-none -right-16 bottom-6 absolute h-64 w-64 rounded-full bg-sky-400/30 blur-3xl"
          style={{ animationDelay: '-2.5s' }}
        />

        <div className="relative flex w-full flex-col items-center overflow-hidden rounded-3xl border-2 border-amber-300/80 bg-gradient-to-b from-[#3B1770] via-[#27104E] to-[#160830] p-4 text-center shadow-[0_24px_80px_rgba(236,72,153,0.45),0_0_40px_rgba(250,204,21,0.3)] sm:p-10">
          {/* Top festive party celebration lights */}
          <div
            aria-hidden="true"
            className="mb-3 flex items-center justify-center gap-3 text-2xl sm:mb-4 sm:text-3xl"
          >
            <span className="animate-float-slow">🎈</span>
            <span className="animate-bounce">🎉</span>
            <span className="animate-float-slow">🎂</span>
            <span className="animate-bounce">🥳</span>
            <span className="animate-float-slow">🎈</span>
          </div>

          {/* Prominent Final Animated GIF Frame (original animation & looping preserved) */}
          <div className="relative flex w-full justify-center">
            <div
              aria-hidden="true"
              className="animate-neon-glow-pulse pointer-events-none absolute -inset-2 mx-auto max-w-xs rounded-3xl bg-gradient-to-r from-amber-300 via-pink-500 to-cyan-400 opacity-70 blur-xl"
            />
            <div className="relative inline-flex max-w-full items-center justify-center overflow-hidden rounded-3xl border-4 border-amber-300 bg-[#120624] p-1.5 shadow-[0_16px_50px_rgba(250,204,21,0.4)]">
              {config.memeCatMedia?.kind === 'video' ? (
                <video
                  src={config.memeCatMedia.dataUrl}
                  autoPlay
                  loop
                  muted
                  playsInline
                  className="max-h-[46dvh] w-auto max-w-full rounded-2xl object-contain sm:max-h-88"
                />
              ) : (
                <img
                  src={finalGifSrc}
                  alt="पार्टी दे आधी! 😼🎂"
                  referrerPolicy="no-referrer"
                  className="max-h-[46dvh] w-auto max-w-full rounded-2xl object-contain sm:max-h-88"
                />
              )}
            </div>
          </div>

          <h2 className="mt-5 font-display text-3xl font-extrabold text-amber-300 drop-shadow-[0_4px_18px_rgba(250,204,21,0.5)] sm:mt-7 sm:text-5xl">
            पार्टी दे आधी! 😼🎂
          </h2>
        </div>

        <div className="relative z-10 mt-5 flex w-full flex-wrap items-center justify-center gap-3 sm:mt-6">
          {onBackToLevels && (
            <button
              type="button"
              onClick={onBackToLevels}
              className="min-h-[48px] flex-1 rounded-xl border border-amber-300/45 bg-amber-400/15 px-5 py-2.5 text-sm font-bold text-amber-200 hover:bg-amber-400/25 cursor-pointer sm:flex-initial"
            >
              टप्पे निवडा
            </button>
          )}
          <button
            type="button"
            onClick={onBackToMenu}
            className="min-h-[48px] flex-1 rounded-xl border border-purple-400/35 bg-purple-900/60 px-5 py-2.5 text-sm font-bold text-purple-100 hover:bg-purple-800 cursor-pointer sm:flex-initial"
          >
            मुख्य मेनूवर जा
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto flex min-h-[calc(100dvh-64px)] w-full max-w-2xl flex-col items-center justify-center px-2.5 py-4 sm:min-h-0 sm:px-4 sm:py-8">
      <ConfettiBurst active={true} />

      <div className="w-full rounded-3xl border-2 border-amber-300/50 bg-gradient-to-b from-[#2E135F] to-[#1A0B38] p-4 text-center shadow-2xl sm:p-8">
        <div className="flex items-center justify-between text-xs font-bold text-sky-300 tabular-nums sm:text-sm">
          <span>अंतिम गिफ्ट उघडला! 🎁</span>
          <span className="text-amber-300">
            फोटो {photoIdx + 1} / {photos.length}
          </span>
        </div>

        <h2 className="mt-2.5 font-display text-2xl font-extrabold text-amber-300 sm:mt-3 sm:text-3xl">
          {config.birthdayBoyName} च्या वाढदिवसाच्या गोड आठवणी! 📸
        </h2>

        <div className="mt-4 flex justify-center sm:mt-5">
          <AnimatePresence mode="wait">
            <GalleryPhotoFrame
              key={currentPhoto.id}
              src={currentPhoto.dataUrl}
              alt={currentPhoto.caption || currentPhoto.name}
              caption={currentPhoto.caption}
              maxHeightClass="max-h-[44dvh] sm:max-h-80"
            />
          </AnimatePresence>
        </div>

        <div className="mt-5 flex justify-center sm:mt-6">
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              if (!isLastPhoto) {
                setPhotoIdx((i) => i + 1);
              } else {
                soundEngine.playWin(config.winSfx?.dataUrl);
                setPhase('MEME_CAT');
              }
            }}
            className="flex min-h-[56px] w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-400 via-pink-500 to-purple-500 px-8 py-3 font-display text-lg font-extrabold text-white shadow-lg hover:brightness-110 active:scale-95 cursor-pointer sm:w-auto"
          >
            {isLastPhoto ? (
              <>
                <Sparkles className="h-5 w-5" />
                <span>शेवटचा सरप्राईज बघा! 😹</span>
              </>
            ) : (
              <>
                <span>पुढचा फोटो</span>
                <ArrowRight className="h-5 w-5" />
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
