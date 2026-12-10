import React, { useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Sparkles, Play, Camera } from 'lucide-react';
import { HiddenPhotoEntry } from '../types/game';
import { PHOTO_CATEGORY_LABELS } from '../utils/hiddenPhotos';

interface PhotoDiscoveryModalProps {
  entry: HiddenPhotoEntry | null;
  collectedCount: number;
  totalCount: number;
  onResume: () => void;
}

const AUTO_RESUME_MS = 3400;

export const PhotoDiscoveryModal: React.FC<PhotoDiscoveryModalProps> = ({
  entry,
  collectedCount,
  totalCount,
  onResume,
}) => {
  const resumedRef = useRef(false);

  useEffect(() => {
    if (!entry) return;
    resumedRef.current = false;

    const timer = window.setTimeout(() => {
      if (!resumedRef.current) {
        resumedRef.current = true;
        onResume();
      }
    }, AUTO_RESUME_MS);

    return () => window.clearTimeout(timer);
  }, [entry, onResume]);

  const handleManualResume = () => {
    if (resumedRef.current) return;
    resumedRef.current = true;
    onResume();
  };

  return (
    <AnimatePresence>
      {entry && (
        <motion.div
          key={entry.uniqueId}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 backdrop-blur-sm sm:p-4"
        >
          <motion.div
            initial={{ scale: 0.72, y: 28, rotate: -3 }}
            animate={{ scale: 1, y: 0, rotate: 0 }}
            exit={{ scale: 0.85, y: -20, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 320, damping: 22 }}
            className="relative max-h-[94dvh] w-full max-w-md overflow-y-auto rounded-3xl border-2 border-amber-300 bg-gradient-to-b from-[#2E135F] via-[#231048] to-[#170933] p-4 text-center shadow-[0_24px_80px_rgba(250,204,21,0.45)] sm:p-5"
          >
            {/* Top celebration header */}
            <div className="flex items-center justify-between text-xs font-extrabold text-amber-300 sm:text-sm">
              <span className="inline-flex items-center gap-1.5 text-sky-300">
                <Camera className="h-4 w-4" />
                {entry.isFinalMemoryBonus ? 'खास अंतिम बर्थडे आठवण!' : 'गुप्त आठवण सापडली!'}
              </span>
              <span className="tabular-nums text-amber-300">
                +{entry.isFinalMemoryBonus ? 450 : 250} गुण ✨
              </span>
            </div>

            {/* Category + Level */}
            <p className="mt-2 text-xs font-bold text-pink-300 sm:text-sm">
              {PHOTO_CATEGORY_LABELS[entry.photo.category || 'birthday_boy']} · टप्पा {entry.level}
            </p>

            {/* Floating Photo Frame */}
            <motion.div
              initial={{ scale: 0.88, opacity: 0.6 }}
              animate={{ scale: [0.94, 1.03, 1], opacity: 1 }}
              transition={{ duration: 0.55 }}
              className="mt-3 flex items-center justify-center overflow-hidden rounded-2xl border-4 border-amber-300 bg-[#12062B] p-1 shadow-[0_0_32px_rgba(250,204,21,0.3)]"
            >
              <img
                src={entry.photo.dataUrl}
                alt={entry.photo.caption || entry.photo.name}
                referrerPolicy="no-referrer"
                className="max-h-[44dvh] w-auto max-w-full rounded-xl object-contain sm:max-h-68"
              />
            </motion.div>

            {/* Marathi Caption */}
            <div className="mt-3 rounded-2xl border border-purple-400/30 bg-[#170933]/90 px-4 py-3">
              <p className="font-display text-base font-extrabold text-amber-200 sm:text-lg">
                {entry.photo.caption || entry.photo.name}
              </p>
              <p className="mt-1 text-xs font-bold text-sky-300 tabular-nums sm:text-sm">
                तू {totalCount} पैकी {collectedCount} आठवणी शोधल्या आहेत! 📸
              </p>
            </div>

            {/* Auto-resume progress indicator */}
            <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-purple-950">
              <motion.div
                initial={{ width: '100%' }}
                animate={{ width: '0%' }}
                transition={{ duration: AUTO_RESUME_MS / 1000, ease: 'linear' }}
                className="h-full bg-gradient-to-r from-amber-300 via-pink-400 to-sky-400"
              />
            </div>

            <button
              type="button"
              onClick={handleManualResume}
              className="mt-4 flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-400 via-pink-500 to-purple-500 px-5 py-2.5 font-display text-base font-extrabold text-white shadow-lg hover:brightness-110 active:scale-95 cursor-pointer sm:text-lg"
            >
              <Play className="h-4 w-4 fill-current" />
              <span>खेळ सुरू ठेवा</span>
              <Sparkles className="h-4 w-4" />
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
