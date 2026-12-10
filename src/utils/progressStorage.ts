import { SaveProgress } from '../types/game';

const PROGRESS_KEY = 'penter-ultimate-escape-progress-v1';

const DEFAULT_PROGRESS: SaveProgress = {
  unlockedLevel: 1,
  completedLevels: [],
  bestScores: {},
  collectedPhotoIds: [],
  secretBonusClaimed: false,
};

export function computeSequentialUnlockedLevel(completedLevels: number[]): number {
  let unlocked = 1;
  while (unlocked < 5 && completedLevels.includes(unlocked)) {
    unlocked += 1;
  }
  return unlocked;
}

export function loadProgress(): SaveProgress {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    if (!raw) return { ...DEFAULT_PROGRESS };
    const parsed = JSON.parse(raw) as Partial<SaveProgress>;
    const completedLevels = Array.isArray(parsed.completedLevels)
      ? Array.from(new Set(parsed.completedLevels.filter((lvl) => lvl >= 1 && lvl <= 5)))
      : [];
    const unlockedLevel = computeSequentialUnlockedLevel(completedLevels);

    return {
      unlockedLevel,
      completedLevels,
      bestScores: parsed.bestScores && typeof parsed.bestScores === 'object' ? parsed.bestScores : {},
      collectedPhotoIds: Array.isArray(parsed.collectedPhotoIds) ? parsed.collectedPhotoIds : [],
      secretBonusClaimed: Boolean(parsed.secretBonusClaimed),
    };
  } catch {
    return { ...DEFAULT_PROGRESS };
  }
}

export function saveProgress(progress: SaveProgress): void {
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage errors
  }
}

export function resetProgress(): SaveProgress {
  const fresh: SaveProgress = {
    unlockedLevel: 1,
    completedLevels: [],
    bestScores: {},
    collectedPhotoIds: [],
    secretBonusClaimed: false,
  };
  saveProgress(fresh);
  return fresh;
}
