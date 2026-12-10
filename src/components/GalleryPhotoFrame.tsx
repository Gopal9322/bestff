import React, { useState } from 'react';
import { motion } from 'motion/react';
import { MediaItem } from '../types/game';

interface GalleryPhotoFrameProps {
  src: string;
  alt: string;
  caption?: string;
  customMedia?: MediaItem | null;
  maxHeightClass?: string;
  className?: string;
}

export const GalleryPhotoFrame: React.FC<GalleryPhotoFrameProps> = ({
  src,
  alt,
  caption,
  customMedia,
  maxHeightClass = 'max-h-[46dvh] sm:max-h-76',
  className = '',
}) => {
  const [imgError, setImgError] = useState(false);

  const activeSrc = customMedia?.dataUrl || src;
  const isVideo = customMedia?.kind === 'video';

  return (
    <motion.div
      key={activeSrc}
      initial={{ opacity: 0, scale: 0.9, y: 14 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ type: 'spring', stiffness: 260, damping: 22 }}
      className={`group relative mx-auto inline-flex max-w-full flex-col overflow-hidden rounded-3xl border-[3px] border-amber-300/90 bg-gradient-to-b from-[#2A1154] via-[#1B0B38] to-[#120626] p-1.5 shadow-[0_16px_50px_rgba(236,72,153,0.35),0_0_25px_rgba(250,204,21,0.28)] ${className}`}
    >
      {/* Subtle animated neon inner glow rim */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-3xl bg-gradient-to-tr from-amber-300/15 via-transparent to-pink-500/15 opacity-80 transition-opacity duration-500 group-hover:opacity-100"
      />

      <div className="relative flex items-center justify-center overflow-hidden rounded-2xl bg-[#110624]">
        {isVideo && customMedia ? (
          <video
            src={customMedia.dataUrl}
            autoPlay
            loop
            muted
            playsInline
            className={`${maxHeightClass} w-auto max-w-full object-contain`}
          />
        ) : !imgError ? (
          <img
            src={activeSrc}
            alt={alt}
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className={`${maxHeightClass} w-auto max-w-full object-contain transition-transform duration-500 group-hover:scale-[1.02]`}
          />
        ) : (
          <div className="flex h-48 w-64 items-center justify-center bg-gradient-to-br from-purple-800 to-pink-700 text-5xl">
            📸
          </div>
        )}
      </div>

      {caption && (
        <div className="relative mt-1 rounded-xl bg-gradient-to-r from-purple-900/90 via-pink-900/75 to-purple-900/90 px-4 py-2.5 text-center">
          <p className="font-display text-sm font-bold text-amber-200 sm:text-base">
            {caption}
          </p>
        </div>
      )}
    </motion.div>
  );
};
