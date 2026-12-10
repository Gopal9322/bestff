import React, { useState } from 'react';
import { MediaItem } from '../types/game';

interface CartoonCatProps {
  variant: 'welcome' | 'meme';
  customMedia?: MediaItem | null;
  className?: string;
}

export const CartoonCat: React.FC<CartoonCatProps> = ({
  variant,
  customMedia,
  className = '',
}) => {
  const [imgError, setImgError] = useState(false);

  if (customMedia && customMedia.dataUrl) {
    if (customMedia.kind === 'video') {
      return (
        <div
          className={`relative overflow-hidden rounded-3xl border-4 border-amber-300/80 bg-[#251047] shadow-2xl ${className}`}
        >
          <video
            src={customMedia.dataUrl}
            autoPlay
            loop
            muted
            playsInline
            className="h-full w-full object-cover"
          />
        </div>
      );
    }

    return (
      <div
        className={`relative overflow-hidden rounded-3xl border-4 border-amber-300/80 bg-[#251047] shadow-2xl ${
          variant === 'welcome' ? 'animate-cat-bounce' : 'animate-meme-glare'
        } ${className}`}
      >
        <img
          src={customMedia.dataUrl}
          alt={variant === 'welcome' ? 'मजेदार बर्थडे मांजर' : 'मीम मांजर'}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="h-full w-full object-cover"
        />
      </div>
    );
  }

  if (variant === 'welcome') {
    return (
      <div
        className={`relative overflow-hidden rounded-3xl border-4 border-amber-300/90 bg-gradient-to-br from-purple-700 via-fuchsia-600 to-indigo-800 shadow-[0_14px_40px_rgba(236,72,153,0.35)] animate-cat-bounce ${className}`}
      >
        {!imgError ? (
          <img
            src="/assets/aistudio/cat-flowers-cat-flower_cea8af72.gif"
            alt="पार्टी मागणारी वायरल मांजर"
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center p-6 text-center">
            <span className="text-7xl">😹</span>
            <p className="mt-2 font-display text-lg font-bold text-amber-200">पार्टी कॅट</p>
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      className={`relative overflow-hidden rounded-3xl border-4 border-amber-300 bg-[#12062B] shadow-[0_16px_48px_rgba(245,158,11,0.35)] animate-meme-glare ${className}`}
    >
      {!imgError ? (
        <img
          src="/assets/aistudio/g4_2a4f1a49.jpg"
          alt="पार्टी दे आधी"
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="h-full w-full object-contain"
        />
      ) : (
        <div className="flex h-full w-full flex-col items-center justify-center p-6 text-center">
          <span className="text-8xl">📸</span>
        </div>
      )}
    </div>
  );
};
