import { HiddenPhotoEntry } from '../types/game';

export interface HudState {
  level: number;
  title: string;
  objective: string;
  score: number;
  targetScore?: number;
  health: number;
  maxHealth: number;
  timeLeft: number | null;
  checkpointText?: string;
  canInteract?: boolean;
  interactLabel?: string;
}

export interface PuzzlePrompt {
  id: string;
  title: string;
  question: string;
  hint?: string;
  placeholder?: string;
  expectedCode: string;
  onSuccess: () => void;
  onCancel?: () => void;
}

export interface VirtualInputState {
  moveX: number; // -1 to 1
  moveY: number; // -1 to 1
  jumpHeld: boolean;
  jumpQueued: boolean;
  interactQueued: boolean;
}

class GameBridge {
  public virtualInput: VirtualInputState = {
    moveX: 0,
    moveY: 0,
    jumpHeld: false,
    jumpQueued: false,
    interactQueued: false,
  };

  public isPaused = false;
  public birthdayBoyName = 'पेंटर';
  public popSfxUrl: string | null = null;
  public winSfxUrl: string | null = null;
  public levelHiddenPhotos: Record<number, HiddenPhotoEntry[]> = {};
  public collectedPhotoIds: string[] = [];

  private hudListener?: (hud: HudState) => void;
  private dialogueListener?: (speaker: string, text: string) => void;
  private memoryListener?: (entry: HiddenPhotoEntry) => void;
  private puzzleListener?: (puzzle: PuzzlePrompt) => void;
  private completeListener?: (level: number, score: number, timeBonus: number) => void;
  private failListener?: (level: number, reason: string) => void;

  public subscribe(handlers: {
    onHudUpdate: (hud: HudState) => void;
    onDialogue: (speaker: string, text: string) => void;
    onCollectMemory: (entry: HiddenPhotoEntry) => void;
    onOpenPuzzle: (puzzle: PuzzlePrompt) => void;
    onLevelComplete: (level: number, score: number, timeBonus: number) => void;
    onLevelFailed: (level: number, reason: string) => void;
  }) {
    this.hudListener = handlers.onHudUpdate;
    this.dialogueListener = handlers.onDialogue;
    this.memoryListener = handlers.onCollectMemory;
    this.puzzleListener = handlers.onOpenPuzzle;
    this.completeListener = handlers.onLevelComplete;
    this.failListener = handlers.onLevelFailed;
  }

  public getPendingPhotosForLevel(level: number): HiddenPhotoEntry[] {
    const list = this.levelHiddenPhotos[level] || [];
    return list.filter((item) => !this.collectedPhotoIds.includes(item.uniqueId));
  }

  public emitHud(hud: HudState) {
    this.hudListener?.(hud);
  }

  public emitDialogue(speaker: string, text: string) {
    this.dialogueListener?.(speaker, text);
  }

  public emitMemory(entry: HiddenPhotoEntry) {
    if (!this.collectedPhotoIds.includes(entry.uniqueId)) {
      this.collectedPhotoIds = [...this.collectedPhotoIds, entry.uniqueId];
    }
    this.memoryListener?.(entry);
  }

  public emitPuzzle(puzzle: PuzzlePrompt) {
    this.puzzleListener?.(puzzle);
  }

  public emitComplete(level: number, score: number, timeBonus = 0) {
    this.completeListener?.(level, score, timeBonus);
  }

  public emitFail(level: number, reason: string) {
    this.failListener?.(level, reason);
  }

  public resetInputs() {
    this.virtualInput.moveX = 0;
    this.virtualInput.moveY = 0;
    this.virtualInput.jumpHeld = false;
    this.virtualInput.jumpQueued = false;
    this.virtualInput.interactQueued = false;
  }

  public queueJump() {
    this.virtualInput.jumpHeld = true;
    this.virtualInput.jumpQueued = true;
  }

  public releaseJump() {
    this.virtualInput.jumpHeld = false;
  }

  public queueInteract() {
    this.virtualInput.interactQueued = true;
  }
}

export const gameBridge = new GameBridge();
