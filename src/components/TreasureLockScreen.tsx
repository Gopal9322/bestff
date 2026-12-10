import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { ConfettiBurst } from './ConfettiBurst';
import {
  CountdownParts,
  FIXED_UNLOCK_TIMESTAMP_MS,
  getEstimatedServerNowMs,
  ServerTimeAnchor,
  splitRemainingTime,
  syncServerTime,
} from '../utils/serverTime';

interface TreasureLockScreenProps {
  onUnlocked: () => void;
}

type LockPhase = 'SYNCING' | 'LOCKED' | 'OPENING';

const STARDUST_PARTICLES = [
  { left: '8%', top: '76%', size: 8, delay: '0s', duration: '5.6s' },
  { left: '18%', top: '24%', size: 10, delay: '1.1s', duration: '6.4s' },
  { left: '31%', top: '82%', size: 7, delay: '2.2s', duration: '5.3s' },
  { left: '47%', top: '14%', size: 9, delay: '0.6s', duration: '6.8s' },
  { left: '63%', top: '84%', size: 10, delay: '1.8s', duration: '6.0s' },
  { left: '78%', top: '22%', size: 11, delay: '0.4s', duration: '6.5s' },
  { left: '88%', top: '65%', size: 9, delay: '2.5s', duration: '5.7s' },
  { left: '92%', top: '34%', size: 7, delay: '1.4s', duration: '5.2s' },
];

const OPENING_BURST_SPARKLES = [
  { x: -135, y: -120, delay: 0.15, size: 18 },
  { x: -85, y: -155, delay: 0.22, size: 14 },
  { x: -30, y: -175, delay: 0.18, size: 20 },
  { x: 35, y: -170, delay: 0.25, size: 18 },
  { x: 92, y: -148, delay: 0.2, size: 15 },
  { x: 140, y: -112, delay: 0.28, size: 17 },
  { x: -110, y: -65, delay: 0.34, size: 14 },
  { x: 115, y: -62, delay: 0.32, size: 16 },
  { x: 0, y: -125, delay: 0.12, size: 22 },
];

const padTwo = (value: number): string => String(value).padStart(2, '0');

export const TreasureLockScreen: React.FC<TreasureLockScreenProps> = ({ onUnlocked }) => {
  const [phase, setPhase] = useState<LockPhase>('SYNCING');
  const [countdown, setCountdown] = useState<CountdownParts>(() =>
    splitRemainingTime(FIXED_UNLOCK_TIMESTAMP_MS)
  );
  const [syncError, setSyncError] = useState(false);

  const anchorRef = useRef<ServerTimeAnchor | null>(null);
  const openingStartedRef = useRef(false);
  const verifyingUnlockRef = useRef(false);
  const onUnlockedRef = useRef(onUnlocked);
  onUnlockedRef.current = onUnlocked;

  const triggerOpeningSequence = () => {
    if (openingStartedRef.current) return;
    openingStartedRef.current = true;
    setCountdown({
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      totalRemainingMs: 0,
    });
    setPhase('OPENING');
  };

  // Fetch authoritative server time on mount, periodically, and on tab focus
  useEffect(() => {
    let cancelled = false;

    const performSync = async (isInitial: boolean) => {
      try {
        const anchor = await syncServerTime();
        if (cancelled) return;
        anchorRef.current = anchor;
        setSyncError(false);

        if (anchor.unlocked) {
          if (isInitial) {
            // Already past unlock time when page loaded: open immediately
            onUnlockedRef.current();
          } else {
            triggerOpeningSequence();
          }
          return;
        }

        const remainingMs = Math.max(0, anchor.unlockAtMs - anchor.serverNowMs);
        setCountdown(splitRemainingTime(remainingMs));
        setPhase((prev) => (prev === 'OPENING' ? prev : 'LOCKED'));
      } catch {
        if (!cancelled && !anchorRef.current) {
          setSyncError(true);
        }
      }
    };

    void performSync(true);

    // Periodic server clock re-sync every 20 seconds (or retry every 3s if initial sync failed)
    const resyncInterval = window.setInterval(() => {
      if (openingStartedRef.current) return;
      void performSync(anchorRef.current === null);
    }, 20000);

    const retryInterval = window.setInterval(() => {
      if (!anchorRef.current && !openingStartedRef.current) {
        void performSync(true);
      }
    }, 3000);

    const handleVisibility = () => {
      if (document.visibilityState === 'visible' && !openingStartedRef.current) {
        void performSync(anchorRef.current === null);
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      cancelled = true;
      window.clearInterval(resyncInterval);
      window.clearInterval(retryInterval);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  // Tick live countdown using monotonic performance.now() anchored to server time
  useEffect(() => {
    if (phase !== 'LOCKED') return;

    const tick = window.setInterval(() => {
      const anchor = anchorRef.current;
      if (!anchor || openingStartedRef.current) return;

      const estimatedNow = getEstimatedServerNowMs(anchor);
      const remainingMs = Math.max(0, anchor.unlockAtMs - estimatedNow);
      setCountdown(splitRemainingTime(remainingMs));

      if (remainingMs <= 0 && !verifyingUnlockRef.current) {
        verifyingUnlockRef.current = true;
        // Re-verify directly with server before unlocking!
        syncServerTime()
          .then((freshAnchor) => {
            anchorRef.current = freshAnchor;
            if (freshAnchor.unlocked) {
              triggerOpeningSequence();
            } else {
              const freshRemaining = Math.max(0, freshAnchor.unlockAtMs - freshAnchor.serverNowMs);
              setCountdown(splitRemainingTime(freshRemaining));
            }
          })
          .catch(() => {
            // Keep locked until server confirms
          })
          .finally(() => {
            verifyingUnlockRef.current = false;
          });
      }
    }, 250);

    return () => window.clearInterval(tick);
  }, [phase]);

  // Complete chest opening animation and reveal the existing first game screen
  useEffect(() => {
    if (phase !== 'OPENING') return;

    const timer = window.setTimeout(() => {
      onUnlockedRef.current();
    }, 2800);

    return () => window.clearTimeout(timer);
  }, [phase]);

  const isOpening = phase === 'OPENING';

  return (
    <section className="relative flex min-h-dvh w-full flex-col items-center justify-center overflow-hidden bg-[radial-gradient(circle_at_50%_38%,#3f186f_0%,#1c0938_50%,#090318_100%)] px-4 py-8 text-center text-white select-none">
      {/* Ambient Golden & Royal Aurora Orbs */}
      <div
        aria-hidden="true"
        className="animate-start-aurora pointer-events-none absolute -top-28 left-1/2 h-80 w-80 -translate-x-1/2 rounded-full bg-amber-400/20 blur-3xl sm:h-[28rem] sm:w-[28rem]"
      />
      <div
        aria-hidden="true"
        className="animate-start-aurora pointer-events-none absolute -bottom-24 left-1/4 h-72 w-72 rounded-full bg-fuchsia-600/25 blur-3xl sm:h-96 sm:w-96"
        style={{ animationDelay: '-3s' }}
      />

      {/* Subtle Floating Golden Stardust */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        {STARDUST_PARTICLES.map((p, idx) => (
          <span
            key={idx}
            className="animate-particle-rise absolute rounded-full bg-amber-300 opacity-75"
            style={{
              left: p.left,
              top: p.top,
              width: `${p.size}px`,
              height: `${p.size}px`,
              animationDelay: p.delay,
              animationDuration: p.duration,
              boxShadow: '0 0 16px rgba(252, 211, 77, 0.9)',
            }}
          />
        ))}
      </div>

      {/* Confetti Burst when the chest opens */}
      {isOpening && <ConfettiBurst active={true} continuous={true} />}

      {/* Main Centered Treasure Vault Container */}
      <div className="relative z-10 flex w-full max-w-2xl flex-col items-center">
        {/* Treasure Chest Stage */}
        <div className="relative flex h-56 w-64 items-center justify-center sm:h-68 sm:w-80">
          {/* Golden Halo behind chest */}
          <motion.div
            aria-hidden="true"
            animate={
              isOpening
                ? { scale: [1, 1.8, 2.2], opacity: [0.55, 0.95, 1] }
                : { scale: [0.96, 1.07, 0.96], opacity: [0.45, 0.72, 0.45] }
            }
            transition={
              isOpening
                ? { duration: 1.4, ease: 'easeOut' }
                : { duration: 3.4, repeat: Infinity, ease: 'easeInOut' }
            }
            className="pointer-events-none absolute h-44 w-44 rounded-full bg-[radial-gradient(circle,rgba(253,224,71,0.75)_0%,rgba(245,158,11,0.32)_45%,transparent_75%)] blur-2xl sm:h-56 sm:w-56"
          />

          {/* Vertical Golden Light Beam when chest unlocks */}
          {isOpening && (
            <motion.div
              aria-hidden="true"
              initial={{ opacity: 0, scaleY: 0.1, scaleX: 0.4 }}
              animate={{ opacity: [0, 1, 0.95], scaleY: [0.1, 1.2, 1.4], scaleX: [0.4, 1.15, 1.35] }}
              transition={{ duration: 1.1, delay: 0.25, ease: [0.16, 1, 0.3, 1] }}
              style={{ transformOrigin: 'bottom center' }}
              className="pointer-events-none absolute bottom-20 h-72 w-56 bg-[linear-gradient(to_top,rgba(254,240,138,0.95)_0%,rgba(251,191,36,0.45)_45%,rgba(251,191,36,0)_100%)] blur-xl sm:bottom-24 sm:h-88 sm:w-72"
            />
          )}

          {/* Bursting Golden Sparkles on Open */}
          {isOpening &&
            OPENING_BURST_SPARKLES.map((sp, i) => (
              <motion.svg
                key={i}
                viewBox="0 0 24 24"
                aria-hidden="true"
                initial={{ opacity: 0, x: 0, y: 0, scale: 0.2, rotate: 0 }}
                animate={{
                  opacity: [0, 1, 1, 0],
                  x: sp.x,
                  y: sp.y,
                  scale: [0.2, 1.2, 0.9, 0.4],
                  rotate: [0, 110, 180],
                }}
                transition={{ duration: 1.5, delay: sp.delay, ease: 'easeOut' }}
                style={{ width: sp.size, height: sp.size }}
                className="pointer-events-none absolute z-20 drop-shadow-[0_0_12px_rgba(253,224,71,0.95)]"
              >
                <path
                  d="M12 0 L14.8 9.2 L24 12 L14.8 14.8 L12 24 L9.2 14.8 L0 12 L9.2 9.2 Z"
                  fill="#FEF08A"
                />
              </motion.svg>
            ))}

          {/* Animated Closed -> Opening Golden Treasure Chest SVG */}
          <motion.div
            animate={
              isOpening
                ? {
                    y: [0, -10, 0],
                    scale: [1, 1.07, 1.03],
                  }
                : {
                    y: [0, -7, 0],
                  }
            }
            transition={
              isOpening
                ? { duration: 0.9, ease: [0.16, 1, 0.3, 1] }
                : { duration: 3.6, repeat: Infinity, ease: 'easeInOut' }
            }
            className="relative z-10 w-56 sm:w-72"
          >
            <svg
              viewBox="0 0 260 220"
              className="h-auto w-full overflow-visible drop-shadow-[0_22px_40px_rgba(0,0,0,0.65)]"
              role="img"
              aria-label={isOpening ? 'Opening golden treasure chest' : 'Closed golden treasure chest'}
            >
              <defs>
                <linearGradient id="goldFrame" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#FEF08A" />
                  <stop offset="32%" stopColor="#F59E0B" />
                  <stop offset="68%" stopColor="#FDE047" />
                  <stop offset="100%" stopColor="#B45309" />
                </linearGradient>
                <linearGradient id="goldBright" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#FFFBEB" />
                  <stop offset="45%" stopColor="#FACC15" />
                  <stop offset="100%" stopColor="#D97706" />
                </linearGradient>
                <linearGradient id="woodBody" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#7C2D12" />
                  <stop offset="55%" stopColor="#581C0C" />
                  <stop offset="100%" stopColor="#3B1006" />
                </linearGradient>
                <linearGradient id="innerGlow" x1="0%" y1="100%" x2="0%" y2="0%">
                  <stop offset="0%" stopColor="#F59E0B" />
                  <stop offset="60%" stopColor="#FEF08A" />
                  <stop offset="100%" stopColor="#FFFFFF" />
                </linearGradient>
              </defs>

              {/* Soft shadow beneath chest */}
              <ellipse cx="130" cy="198" rx="95" ry="13" fill="rgba(0,0,0,0.48)" />

              {/* Chest Base */}
              <g>
                {/* Inner radiant gold cavity visible as lid opens */}
                {isOpening && (
                  <motion.ellipse
                    cx="130"
                    cy="114"
                    rx="88"
                    ry="20"
                    fill="url(#innerGlow)"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.45, delay: 0.15 }}
                  />
                )}

                {/* Main lower wooden & golden chest box */}
                <rect
                  x="30"
                  y="112"
                  width="200"
                  height="80"
                  rx="14"
                  fill="url(#woodBody)"
                  stroke="url(#goldFrame)"
                  strokeWidth="7"
                />

                {/* Horizontal wood plank seams */}
                <line x1="36" y1="138" x2="224" y2="138" stroke="#2B0903" strokeWidth="2.5" opacity="0.65" />
                <line x1="36" y1="164" x2="224" y2="164" stroke="#2B0903" strokeWidth="2.5" opacity="0.65" />

                {/* Vertical golden straps */}
                <rect x="64" y="112" width="16" height="80" fill="url(#goldFrame)" />
                <rect x="180" y="112" width="16" height="80" fill="url(#goldFrame)" />

                {/* Lower golden trim bar */}
                <rect x="28" y="176" width="204" height="16" rx="6" fill="url(#goldFrame)" />

                {/* Decorative rivets on straps */}
                {[125, 150, 170].map((cy) => (
                  <g key={cy}>
                    <circle cx="72" cy={cy} r="2.6" fill="#FFFBEB" />
                    <circle cx="188" cy={cy} r="2.6" fill="#FFFBEB" />
                  </g>
                ))}
              </g>

              {/* Hinged Treasure Chest Lid */}
              <motion.g
                style={{ transformOrigin: '130px 112px' }}
                animate={
                  isOpening
                    ? {
                        y: -38,
                        rotate: -18,
                        scaleY: 0.88,
                      }
                    : { y: 0, rotate: 0, scaleY: 1 }
                }
                transition={{ duration: 0.75, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
              >
                {/* Domed Lid */}
                <path
                  d="M26 112 C26 56, 68 42, 130 42 C192 42, 234 56, 234 112 Z"
                  fill="url(#woodBody)"
                  stroke="url(#goldFrame)"
                  strokeWidth="7"
                />
                {/* Lid curved gold ribs */}
                <path
                  d="M64 112 C64 65, 76 47, 82 44 L96 43 C90 48, 80 65, 80 112 Z"
                  fill="url(#goldFrame)"
                />
                <path
                  d="M196 112 C196 65, 184 47, 178 44 L164 43 C170 48, 180 65, 180 112 Z"
                  fill="url(#goldFrame)"
                />
                {/* Center golden crest band */}
                <path
                  d="M118 42 L142 42 L142 112 L118 112 Z"
                  fill="url(#goldBright)"
                />
                {/* Lid bottom rim */}
                <rect x="24" y="102" width="212" height="16" rx="7" fill="url(#goldFrame)" />

                {/* Top crown gem */}
                <polygon
                  points="130,52 141,65 130,78 119,65"
                  fill="#EC4899"
                  stroke="#FFFBEB"
                  strokeWidth="2"
                />
              </motion.g>

              {/* Center Golden Padlock & Keyhole */}
              <motion.g
                style={{ transformOrigin: '130px 124px' }}
                animate={
                  isOpening
                    ? { y: 18, scale: 0.65, opacity: 0, rotate: 18 }
                    : { scale: [1, 1.04, 1], opacity: 1 }
                }
                transition={
                  isOpening
                    ? { duration: 0.45, ease: 'easeIn' }
                    : { duration: 2.6, repeat: Infinity, ease: 'easeInOut' }
                }
              >
                {/* Lock shackle */}
                <path
                  d="M117 114 V101 C117 92, 143 92, 143 101 V114"
                  fill="none"
                  stroke="url(#goldBright)"
                  strokeWidth="6"
                  strokeLinecap="round"
                />
                {/* Lock shield body */}
                <rect
                  x="110"
                  y="110"
                  width="40"
                  height="34"
                  rx="9"
                  fill="url(#goldBright)"
                  stroke="#78350F"
                  strokeWidth="2.5"
                />
                {/* Keyhole */}
                <circle cx="130" cy="123" r="4.5" fill="#451A03" />
                <polygon points="127,125 133,125 135,137 125,137" fill="#451A03" />
              </motion.g>
            </svg>
          </motion.div>
        </div>

        {/* Main Message */}
        <h1 className="mt-2 font-display text-2xl font-extrabold leading-tight text-amber-200 [text-wrap:balance] drop-shadow-[0_2px_16px_rgba(250,204,21,0.45)] sm:mt-4 sm:text-4xl">
          {isOpening
            ? 'The Treasure Is Unlocked! 🎉'
            : 'A Special Birthday Surprise Is Waiting! 🎁'}
        </h1>

        {/* Live Countdown Boxes (only while locked; hidden during opening animation) */}
        {!isOpening && (
          <>
            <div
              className="mt-6 grid w-full max-w-lg grid-cols-4 gap-2.5 sm:mt-7 sm:gap-4"
              aria-live="polite"
            >
              {[
                { label: 'Days', value: padTwo(countdown.days) },
                { label: 'Hours', value: padTwo(countdown.hours) },
                { label: 'Minutes', value: padTwo(countdown.minutes) },
                { label: 'Seconds', value: padTwo(countdown.seconds) },
              ].map((unit) => (
                <div
                  key={unit.label}
                  className="flex flex-col items-center justify-center rounded-2xl border border-amber-300/40 bg-[#1B0B36]/85 px-2 py-3.5 shadow-[0_12px_30px_rgba(0,0,0,0.45)] backdrop-blur-md sm:px-4 sm:py-5"
                >
                  <span className="font-mono text-3xl font-bold tracking-tight text-amber-300 tabular-nums sm:text-5xl">
                    {phase === 'SYNCING' ? '--' : unit.value}
                  </span>
                  <span className="mt-1 text-xs font-semibold tracking-wide text-purple-200 sm:text-sm">
                    {unit.label}
                  </span>
                </div>
              ))}
            </div>

            {/* Unlock Date & Time Info */}
            <p className="mt-5 text-sm font-semibold text-amber-100/90 sm:mt-6 sm:text-base">
              {syncError
                ? 'Connecting to server clock to verify unlock time...'
                : 'Unlocks on January 5, 2027 · 12:00 AM (Asia/Kolkata)'}
            </p>
          </>
        )}
      </div>
    </section>
  );
};
