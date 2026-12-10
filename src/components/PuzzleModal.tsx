import React, { useEffect, useState } from 'react';
import { Lock, X } from 'lucide-react';
import { PuzzlePrompt } from '../game/gameBridge';
import { soundEngine } from '../utils/soundEngine';

interface PuzzleModalProps {
  puzzle: PuzzlePrompt | null;
  onClose: () => void;
}

const DEVANAGARI_DIGITS = '०१२३४५६७८९';

function normalizeDigits(raw: string): string {
  return raw
    .trim()
    .split('')
    .map((ch) => {
      const idx = DEVANAGARI_DIGITS.indexOf(ch);
      return idx >= 0 ? String(idx) : ch;
    })
    .join('')
    .replace(/\s+/g, '');
}

export const PuzzleModal: React.FC<PuzzleModalProps> = ({ puzzle, onClose }) => {
  const [answer, setAnswer] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setAnswer('');
    setErrorMsg(null);
  }, [puzzle?.id]);

  if (!puzzle) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = normalizeDigits(answer);
    if (cleaned === puzzle.expectedCode) {
      setAnswer('');
      setErrorMsg(null);
      puzzle.onSuccess();
      onClose();
    } else {
      soundEngine.playBonk();
      setErrorMsg('चुकीचा कोड! दरवाजा उघडला नाही — पुन्हा सुगावा वाचून कोड टाक! 😼');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 backdrop-blur-sm sm:p-4"
      role="dialog"
      aria-modal="true"
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md rounded-3xl border-2 border-amber-300/60 bg-gradient-to-b from-[#2E135F] to-[#1A0B38] p-4 text-white shadow-2xl sm:p-6"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Lock className="h-5 w-5 text-amber-300" />
            <h3 className="font-display text-xl font-extrabold text-amber-300">
              {puzzle.title}
            </h3>
          </div>
          <button
            type="button"
            onClick={() => {
              setAnswer('');
              setErrorMsg(null);
              puzzle.onCancel?.();
              onClose();
            }}
            className="flex min-h-[42px] min-w-[42px] items-center justify-center rounded-xl bg-purple-800/60 text-purple-100 hover:bg-purple-700 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-purple-100 sm:text-base">
          {puzzle.question}
        </p>

        {puzzle.hint && (
          <p className="mt-2 rounded-xl bg-purple-950/80 px-3 py-2 text-xs text-sky-200 sm:text-sm">
            टीप: {puzzle.hint}
          </p>
        )}

        <input
          type="text"
          value={answer}
          onChange={(e) => {
            setAnswer(e.target.value);
            setErrorMsg(null);
          }}
          placeholder={puzzle.placeholder || 'कोड टाका...'}
          autoFocus
          className="mt-4 w-full rounded-xl border-2 border-purple-400/40 bg-[#12062B] px-4 py-3 text-center font-mono text-xl font-bold tracking-widest text-amber-300 outline-none focus:border-amber-300"
        />

        {errorMsg && (
          <p className="mt-2.5 text-center text-xs font-bold text-rose-300 sm:text-sm">{errorMsg}</p>
        )}

        <div className="mt-5 flex gap-3">
          <button
            type="button"
            onClick={() => {
              setAnswer('');
              setErrorMsg(null);
              puzzle.onCancel?.();
              onClose();
            }}
            className="flex-1 min-h-[50px] rounded-xl border border-purple-400/35 bg-purple-900/50 text-sm font-bold text-purple-100 hover:bg-purple-800 cursor-pointer sm:text-base"
          >
            रद्द करा
          </button>
          <button
            type="submit"
            className="flex-1 min-h-[50px] rounded-xl bg-gradient-to-r from-amber-400 to-pink-500 text-sm font-extrabold text-slate-950 shadow-lg hover:brightness-110 cursor-pointer sm:text-base"
          >
            दरवाजा उघडा! 🔓
          </button>
        </div>
      </form>
    </div>
  );
};
