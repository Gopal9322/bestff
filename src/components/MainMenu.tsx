import React, { useState } from 'react';
import { Gift } from 'lucide-react';
import { motion } from 'motion/react';
import { ConfettiBurst } from './ConfettiBurst';

interface MainMenuProps {
  onOpenGift: () => void;
}

interface BalloonSpec {
  color: string;
  highlight: string;
  glow: string;
  positionClass: string;
  delay: string;
  sizeClass: string;
}

const LEFT_BALLOONS: BalloonSpec[] = [
  {
    color: '#EC4899',
    highlight: '#FBCFE8',
    glow: 'rgba(236,72,153,0.65)',
    positionClass: 'top-10 left-3 sm:top-14 sm:left-8',
    delay: '0s',
    sizeClass: 'w-14 h-18 sm:w-20 sm:h-24',
  },
  {
    color: '#38BDF8',
    highlight: '#BAE6FD',
    glow: 'rgba(56,189,248,0.65)',
    positionClass: 'top-24 left-14 sm:top-32 sm:left-24',
    delay: '-1.6s',
    sizeClass: 'w-12 h-16 sm:w-16 sm:h-20',
  },
  {
    color: '#FACC15',
    highlight: '#FEF08A',
    glow: 'rgba(250,204,21,0.6)',
    positionClass: 'bottom-24 left-4 hidden sm:block sm:left-10',
    delay: '-2.8s',
    sizeClass: 'w-16 h-20',
  },
];

const RIGHT_BALLOONS: BalloonSpec[] = [
  {
    color: '#A855F7',
    highlight: '#E9D5FF',
    glow: 'rgba(168,85,247,0.65)',
    positionClass: 'top-10 right-3 sm:top-12 sm:right-10',
    delay: '-0.8s',
    sizeClass: 'w-14 h-18 sm:w-20 sm:h-24',
  },
  {
    color: '#22D3EE',
    highlight: '#CFFAFE',
    glow: 'rgba(34,211,238,0.65)',
    positionClass: 'top-28 right-14 sm:top-36 sm:right-28',
    delay: '-2.3s',
    sizeClass: 'w-12 h-16 sm:w-16 sm:h-20',
  },
  {
    color: '#F43F5E',
    highlight: '#FECDD3',
    glow: 'rgba(244,63,94,0.65)',
    positionClass: 'bottom-28 right-6 hidden sm:block sm:right-14',
    delay: '-3.4s',
    sizeClass: 'w-16 h-20',
  },
];

const GLOW_PARTICLES = [
  { left: '7%', top: '74%', size: 10, color: 'bg-cyan-300', delay: '0s', duration: '5.5s' },
  { left: '16%', top: '28%', size: 14, color: 'bg-pink-400', delay: '1.1s', duration: '6.6s' },
  { left: '28%', top: '84%', size: 11, color: 'bg-amber-300', delay: '2.1s', duration: '5.2s' },
  { left: '42%', top: '16%', size: 12, color: 'bg-fuchsia-400', delay: '0.6s', duration: '6.9s' },
  { left: '58%', top: '86%', size: 13, color: 'bg-sky-300', delay: '1.7s', duration: '6.1s' },
  { left: '72%', top: '20%', size: 15, color: 'bg-amber-300', delay: '0.4s', duration: '6.4s' },
  { left: '84%', top: '62%', size: 12, color: 'bg-pink-400', delay: '2.4s', duration: '5.8s' },
  { left: '91%', top: '34%', size: 10, color: 'bg-cyan-300', delay: '1.3s', duration: '5.3s' },
];

const STRING_LIGHT_COLORS = [
  'bg-pink-400 shadow-[0_0_16px_#f472b6]',
  'bg-cyan-300 shadow-[0_0_16px_#67e8f9]',
  'bg-amber-300 shadow-[0_0_16px_#fcd34d]',
  'bg-purple-400 shadow-[0_0_16px_#c084fc]',
  'bg-rose-400 shadow-[0_0_16px_#fb7185]',
  'bg-sky-300 shadow-[0_0_16px_#7dd3fc]',
];

const NeonBalloon: React.FC<{ spec: BalloonSpec }> = ({ spec }) => (
  <div
    aria-hidden="true"
    className={`animate-balloon-float pointer-events-none absolute ${spec.positionClass} opacity-90`}
    style={{ animationDelay: spec.delay }}
  >
    <svg
      viewBox="0 0 80 120"
      className={`${spec.sizeClass} overflow-visible`}
      style={{ filter: `drop-shadow(0 0 14px ${spec.glow})` }}
    >
      <path
        d="M40 84 Q36 96 42 106 Q46 113 38 122"
        fill="none"
        stroke="rgba(255,255,255,0.55)"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <ellipse cx="40" cy="42" rx="31" ry="38" fill={spec.color} />
      <ellipse cx="29" cy="27" rx="8" ry="14" transform="rotate(-22 29 27)" fill={spec.highlight} opacity="0.65" />
      <polygon points="35,79 45,79 40,86" fill={spec.color} />
    </svg>
  </div>
);

const DecorativeGiftBox: React.FC<{
  boxColor: string;
  ribbonColor: string;
  glowColor: string;
  className?: string;
}> = ({ boxColor, ribbonColor, glowColor, className = '' }) => (
  <svg
    aria-hidden="true"
    viewBox="0 0 110 110"
    className={`pointer-events-none ${className}`}
    style={{ filter: `drop-shadow(0 0 18px ${glowColor})` }}
  >
    <rect x="16" y="42" width="78" height="58" rx="10" fill={boxColor} />
    <rect x="10" y="28" width="90" height="18" rx="6" fill={boxColor} stroke="rgba(255,255,255,0.35)" strokeWidth="2" />
    <rect x="48" y="28" width="14" height="72" fill={ribbonColor} />
    <rect x="16" y="63" width="78" height="12" fill={ribbonColor} />
    <path
      d="M55 28 C38 8, 22 18, 35 28 Z"
      fill={ribbonColor}
    />
    <path
      d="M55 28 C72 8, 88 18, 75 28 Z"
      fill={ribbonColor}
    />
  </svg>
);

export const MainMenu: React.FC<MainMenuProps> = ({ onOpenGift }) => {
  const [imgError, setImgError] = useState(false);

  return (
    <section className="relative flex min-h-dvh w-full items-center justify-center overflow-hidden bg-[radial-gradient(circle_at_22%_30%,#581c87_0%,#1e093d_45%,#0c0524_100%)] px-3 py-6 sm:px-8 sm:py-10">
      {/* Neon Party Gradient Spotlights */}
      <div
        aria-hidden="true"
        className="animate-start-aurora pointer-events-none absolute -top-28 -left-24 h-80 w-80 rounded-full bg-fuchsia-500/40 blur-3xl sm:h-[30rem] sm:w-[30rem]"
      />
      <div
        aria-hidden="true"
        className="animate-start-aurora pointer-events-none absolute -top-16 -right-24 h-80 w-80 rounded-full bg-cyan-400/35 blur-3xl sm:h-[28rem] sm:w-[28rem]"
        style={{ animationDelay: '-2.8s' }}
      />
      <div
        aria-hidden="true"
        className="animate-start-aurora pointer-events-none absolute -bottom-24 left-1/3 h-80 w-80 rounded-full bg-pink-600/35 blur-3xl sm:h-[28rem] sm:w-[28rem]"
        style={{ animationDelay: '-4.8s' }}
      />

      {/* Top Party String Lights */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between px-3 sm:px-10"
      >
        {Array.from({ length: 12 }).map((_, i) => (
          <div
            key={i}
            className={`flex flex-col items-center ${i % 2 === 1 ? 'mt-2 sm:mt-4' : ''}`}
          >
            <span className="h-3 w-0.5 bg-purple-300/40 sm:h-5" />
            <span
              className={`h-3 w-3 rounded-full sm:h-4 sm:w-4 ${
                STRING_LIGHT_COLORS[i % STRING_LIGHT_COLORS.length]
              }`}
            />
          </div>
        ))}
      </div>

      {/* Neon Party Balloons */}
      {LEFT_BALLOONS.map((spec, idx) => (
        <NeonBalloon key={`left-b-${idx}`} spec={spec} />
      ))}
      {RIGHT_BALLOONS.map((spec, idx) => (
        <NeonBalloon key={`right-b-${idx}`} spec={spec} />
      ))}

      {/* Decorative Corner Gift Boxes */}
      <DecorativeGiftBox
        boxColor="#9333EA"
        ribbonColor="#FACC15"
        glowColor="rgba(250,204,21,0.45)"
        className="animate-float-slow absolute bottom-2 left-2 h-14 w-14 opacity-85 sm:bottom-6 sm:left-8 sm:h-24 sm:w-24"
      />
      <DecorativeGiftBox
        boxColor="#EC4899"
        ribbonColor="#38BDF8"
        glowColor="rgba(56,189,248,0.45)"
        className="animate-float-slow absolute right-2 bottom-2 h-14 w-14 opacity-85 sm:right-8 sm:bottom-6 sm:h-24 sm:w-24"
      />

      {/* Glowing Floating Particles */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        {GLOW_PARTICLES.map((p, idx) => (
          <span
            key={idx}
            className={`animate-particle-rise absolute rounded-full ${p.color} opacity-80 blur-[0.5px]`}
            style={{
              left: p.left,
              top: p.top,
              width: `${p.size}px`,
              height: `${p.size}px`,
              animationDelay: p.delay,
              animationDuration: p.duration,
              boxShadow: '0 0 18px currentColor',
            }}
          />
        ))}
      </div>

      {/* Subtle Continuous Confetti */}
      <ConfettiBurst active={true} continuous={true} />

      {/* Main Split Stage: Left = Animated Cat GIF | Center-Right = Dialogue + Glowing GIFT Button */}
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 grid w-full max-w-5xl grid-cols-1 items-center gap-5 sm:gap-8 lg:grid-cols-12 lg:gap-10"
      >
        {/* LEFT: Uploaded Animated Cat GIF (original animation & looping preserved) */}
        <div className="flex items-center justify-center lg:col-span-5">
          <div className="relative flex items-center justify-center">
            <div
              aria-hidden="true"
              className="absolute inset-0 scale-115 rounded-full bg-gradient-to-tr from-pink-500/45 via-amber-300/35 to-cyan-400/45 blur-2xl"
            />
            <div className="animate-cat-bounce relative h-64 w-64 overflow-hidden rounded-3xl border-4 border-amber-300 bg-[#0d041d] shadow-[0_0_55px_rgba(236,72,153,0.6),0_0_25px_rgba(56,189,248,0.45)] sm:h-76 sm:w-76 lg:h-80 lg:w-80">
              {!imgError ? (
                <img
                  src="/assets/aistudio/cat-flowers-cat-flower_cea8af72.gif"
                  alt="काय रे aadyaa! Birthday आहे तेरा, Party कब देगा?"
                  referrerPolicy="no-referrer"
                  onError={() => setImgError(true)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-purple-800 to-pink-700 text-7xl">
                  😻
                </div>
              )}
            </div>
          </div>
        </div>

        {/* CENTER-RIGHT: Prominent Dialogue + Large Glowing GIFT Button */}
        <div className="flex flex-col items-center text-center lg:col-span-7 lg:items-start lg:text-left">
          <motion.div
            initial={{ opacity: 0, x: 16 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.42, delay: 0.1 }}
            className="relative w-full max-w-xl rounded-3xl border-2 border-cyan-300/90 bg-purple-950/85 px-5 py-4 shadow-[0_0_45px_rgba(34,211,238,0.35),0_18px_45px_rgba(0,0,0,0.5)] backdrop-blur-md sm:px-8 sm:py-7"
          >
            <p className="font-display text-2xl font-extrabold leading-snug text-white [text-wrap:balance] drop-shadow-[0_2px_14px_rgba(236,72,153,0.65)] sm:text-3xl lg:text-4xl">
              &ldquo;काय रे aadyaa! Birthday आहे तेरा, Party कब देगा? 😂&rdquo;
            </p>
            {/* Speech tail toward the cat on desktop */}
            <span
              aria-hidden="true"
              className="hidden lg:block absolute top-1/2 -left-3 h-6 w-6 -translate-y-1/2 rotate-45 border-b-2 border-l-2 border-cyan-300/90 bg-purple-950"
            />
          </motion.div>

          {/* Single Main Glowing Button: GIFT */}
          <div className="relative mt-6 flex w-full items-center justify-center sm:mt-8 sm:w-auto lg:mt-10 lg:self-center">
            <span
              aria-hidden="true"
              className="animate-neon-glow-pulse pointer-events-none absolute -inset-3 rounded-3xl bg-gradient-to-r from-amber-300 via-pink-500 to-cyan-400 opacity-75 blur-xl"
            />
            <motion.button
              type="button"
              onClick={onOpenGift}
              whileHover={{ scale: 1.06 }}
              whileTap={{ scale: 0.95 }}
              className="relative flex min-h-[68px] w-full max-w-[290px] items-center justify-center gap-3.5 rounded-2xl border-2 border-amber-200 bg-gradient-to-r from-amber-400 via-pink-500 to-purple-600 px-10 py-4 font-display text-2xl font-extrabold tracking-widest text-white shadow-[0_0_45px_rgba(236,72,153,0.75),inset_0_2px_12px_rgba(255,255,255,0.45)] transition-shadow hover:shadow-[0_0_65px_rgba(250,204,21,0.85)] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-cyan-300 cursor-pointer whitespace-nowrap shrink-0 sm:w-auto sm:min-w-[270px] sm:px-14 sm:text-3xl"
            >
              <Gift className="h-7 w-7 sm:h-8 sm:w-8" />
              <span>GIFT</span>
            </motion.button>
          </div>
        </div>
      </motion.div>
    </section>
  );
};
