import React, { useRef, useState } from 'react';
import { ArrowUp, Hand } from 'lucide-react';
import { gameBridge } from '../game/gameBridge';

interface MobileTouchControlsProps {
  mode: 'platformer' | 'topdown';
  canInteract?: boolean;
  interactLabel?: string;
}

export const MobileTouchControls: React.FC<MobileTouchControlsProps> = ({
  mode,
  canInteract,
  interactLabel,
}) => {
  const padRef = useRef<HTMLDivElement | null>(null);
  const [knobOffset, setKnobOffset] = useState({ x: 0, y: 0 });
  const activePointerRef = useRef<number | null>(null);

  const maxRadius = 38;

  const updateStick = (clientX: number, clientY: number) => {
    const pad = padRef.current;
    if (!pad) return;
    const rect = pad.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = clientX - cx;
    const dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(dist, maxRadius);
    const angle = Math.atan2(dy, dx);
    const ox = Math.cos(angle) * clamped;
    const oy = Math.sin(angle) * clamped;

    setKnobOffset({ x: ox, y: oy });
    gameBridge.virtualInput.moveX = Math.abs(ox) < 6 ? 0 : ox / maxRadius;
    gameBridge.virtualInput.moveY = Math.abs(oy) < 6 ? 0 : oy / maxRadius;
  };

  const resetStick = () => {
    activePointerRef.current = null;
    setKnobOffset({ x: 0, y: 0 });
    gameBridge.virtualInput.moveX = 0;
    gameBridge.virtualInput.moveY = 0;
  };

  return (
    <div className="z-30 flex w-full shrink-0 items-center justify-between border-t border-purple-400/25 bg-[#15082E]/95 px-4 py-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] md:pointer-events-none md:fixed md:inset-x-0 md:bottom-3 md:border-t-0 md:bg-transparent md:px-8 md:py-0">
      {/* Left: Virtual Analog Joystick */}
      <div
        ref={padRef}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          activePointerRef.current = e.pointerId;
          updateStick(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (activePointerRef.current === e.pointerId) {
            updateStick(e.clientX, e.clientY);
          }
        }}
        onPointerUp={(e) => {
          if (activePointerRef.current === e.pointerId) resetStick();
        }}
        onPointerCancel={resetStick}
        className="pointer-events-auto relative flex h-28 w-28 touch-none select-none items-center justify-center rounded-full border-2 border-purple-300/55 bg-[#1B0C38]/85 backdrop-blur-md shadow-xl"
        aria-label="व्हर्च्युअल जॉयस्टिक"
      >
        {/* Crosshair guides */}
        <div className="pointer-events-none absolute inset-4 rounded-full border border-dashed border-purple-300/30" />
        {/* Stick Knob */}
        <div
          style={{
            transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)`,
          }}
          className="h-12 w-12 rounded-full border-2 border-amber-200 bg-gradient-to-br from-pink-500 to-purple-600 shadow-lg"
        />
      </div>

      {/* Right: Jump & Interact Buttons */}
      <div className="pointer-events-auto flex items-center gap-3">
        <button
          type="button"
          onPointerDown={() => gameBridge.queueInteract()}
          className={`flex h-16 min-w-[78px] touch-none select-none flex-col items-center justify-center rounded-2xl border-2 px-3 font-display text-xs font-extrabold transition active:scale-90 cursor-pointer ${
            canInteract
              ? 'border-amber-200 bg-gradient-to-br from-amber-400 to-pink-500 text-slate-950 shadow-[0_0_24px_rgba(250,204,21,0.65)] animate-pulse'
              : 'border-sky-300/40 bg-[#1B0C38]/85 text-sky-200 backdrop-blur-md'
          }`}
        >
          <Hand className="h-5 w-5" />
          <span className="mt-0.5 max-w-[92px] truncate text-xs">
            {canInteract && interactLabel ? interactLabel.replace(' (E)', '') : 'वापरा (E)'}
          </span>
        </button>

        {mode === 'platformer' && (
          <button
            type="button"
            onPointerDown={() => gameBridge.queueJump()}
            onPointerUp={() => gameBridge.releaseJump()}
            onPointerCancel={() => gameBridge.releaseJump()}
            className="flex h-20 w-20 touch-none select-none flex-col items-center justify-center rounded-full border-2 border-amber-300 bg-gradient-to-br from-pink-500 via-purple-600 to-indigo-700 font-display text-sm font-extrabold text-white shadow-[0_8px_24px_rgba(236,72,153,0.45)] active:scale-90 cursor-pointer"
          >
            <ArrowUp className="h-7 w-7" />
            <span>उडी</span>
          </button>
        )}
      </div>
    </div>
  );
};
