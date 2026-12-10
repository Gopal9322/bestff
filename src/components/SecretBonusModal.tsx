import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Heart, Sparkles, Trophy, X } from 'lucide-react';
import { DEFAULT_BIRTHDAY_PHOTOS, GameConfig } from '../types/game';
import { ConfettiBurst } from './ConfettiBurst';
import { GalleryPhotoFrame } from './GalleryPhotoFrame';

interface SecretBonusModalProps {
  open: boolean;
  config: GameConfig;
  totalPhotos: number;
  onClose: () => void;
}

export const SecretBonusModal: React.FC<SecretBonusModalProps> = ({
  open,
  config,
  totalPhotos,
  onClose,
}) => {
  const displayName = config.birthdayBoyName.trim() || 'पेंटर';
  const bonusPhoto =
    config.birthdayPhotos.find((p) => p.category === 'friendship') ||
    config.birthdayPhotos[0] ||
    DEFAULT_BIRTHDAY_PHOTOS[4];

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-3 backdrop-blur-md sm:p-4"
        >
          <ConfettiBurst active={true} continuous={true} />

          <motion.div
            initial={{ scale: 0.8, y: 24 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.9, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 280, damping: 20 }}
            className="relative max-h-[94dvh] w-full max-w-lg overflow-y-auto rounded-3xl border-2 border-amber-300 bg-gradient-to-b from-[#3B1770] via-[#27104E] to-[#170932] p-4 text-center shadow-[0_24px_90px_rgba(250,204,21,0.45)] sm:p-8"
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="बंद करा"
              className="absolute top-3 right-3 flex h-10 w-10 items-center justify-center rounded-xl border border-purple-400/35 bg-purple-900/60 text-white hover:bg-purple-800 cursor-pointer sm:top-4 sm:right-4"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="mx-auto flex w-fit items-center gap-2 text-xs font-extrabold tracking-wide text-amber-300 sm:text-sm">
              <Trophy className="h-4 w-4" />
              <span>गुप्त बोनस दृश्य अनलॉक झाले!</span>
              <Sparkles className="h-4 w-4" />
            </div>

            <h2 className="mt-2 font-display text-2xl font-extrabold text-amber-300 sm:text-3xl">
              सगळ्या {totalPhotos} आठवणी सापडल्या! 🎉📸
            </h2>

            <div className="mt-4 flex justify-center">
              <GalleryPhotoFrame
                src={bonusPhoto.dataUrl}
                alt={bonusPhoto.caption || bonusPhoto.name}
                maxHeightClass="max-h-[38dvh] sm:max-h-52"
              />
            </div>

            <div className="mt-4 rounded-2xl border border-pink-400/35 bg-[#1B0C38]/90 p-4 text-left">
              <p className="flex items-center gap-1.5 text-xs font-extrabold text-pink-300 sm:text-sm">
                <Heart className="h-4 w-4 fill-pink-400 text-pink-400" />
                <span>खास मैत्री संदेश:</span>
              </p>
              <p className="mt-2 font-display text-sm leading-relaxed font-bold text-purple-100 sm:text-base">
                &ldquo;प्रिय {displayName}, तू खेळातील प्रत्येक कोपऱ्यात लपवलेली आठवण शोधून काढलीस! आपल्या या वेड्या मैत्रीच्या, धम्माल मस्तीच्या आणि गोड क्षणांच्या आठवणी कायम अशाच ताज्या राहोत. वाढदिवसाच्या खूप खूप शुभेच्छा मित्रा — आता खरी ग्रँड पार्टी बाकी आहे!&rdquo; 🥳🎂✨
              </p>
            </div>

            <div className="mt-4 inline-flex items-center gap-2 rounded-xl border border-amber-300/50 bg-amber-400/20 px-4 py-2 text-sm font-extrabold text-amber-200 tabular-nums">
              <Sparkles className="h-4 w-4 text-amber-300" />
              <span>गुप्त बोनस: +1000 गुण जमा झाले!</span>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="mt-5 flex min-h-[54px] w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-400 via-pink-500 to-purple-500 font-display text-base font-extrabold text-white shadow-lg hover:brightness-110 cursor-pointer sm:text-lg"
            >
              <span>छान! पुढे सुरू ठेवा 🚀</span>
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
