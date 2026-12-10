import Phaser from 'phaser';
import { generateGameTextures } from '../textures';

export class BootScene extends Phaser.Scene {
  private defaultLevel: number;
  private targetLevel = 1;

  constructor(defaultLevel = 1) {
    super({ key: 'BootScene' });
    this.defaultLevel = defaultLevel;
    this.targetLevel = defaultLevel;
  }

  init(data?: { level?: number }) {
    const regLevel = this.registry?.get('targetLevel') as number | undefined;
    const chosen = data?.level || regLevel || this.defaultLevel || 1;
    this.targetLevel = Math.min(5, Math.max(1, Number(chosen) || 1));
  }

  create() {
    generateGameTextures(this);
    this.scene.start(`Level${this.targetLevel}Scene`);
  }
}
