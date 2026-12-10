import React, { useEffect, useRef } from 'react';
import Phaser from 'phaser';
import { BootScene } from '../game/scenes/BootScene';
import { Level1Scene } from '../game/scenes/Level1Scene';
import { Level2Scene } from '../game/scenes/Level2Scene';
import { Level3Scene } from '../game/scenes/Level3Scene';
import { Level4Scene } from '../game/scenes/Level4Scene';
import { Level5Scene } from '../game/scenes/Level5Scene';
import { gameBridge } from '../game/gameBridge';

interface PhaserGameCanvasProps {
  level: number;
  runKey: number;
}

export const PhaserGameCanvas: React.FC<PhaserGameCanvasProps> = ({ level, runKey }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const gameRef = useRef<Phaser.Game | null>(null);

  useEffect(() => {
    const parent = containerRef.current;
    if (!parent) return;

    gameBridge.resetInputs();
    gameBridge.isPaused = false;

    const safeLevel = Math.min(5, Math.max(1, Number(level) || 1));

    // Measure actual container so portrait mobile phones render a large portrait-proportioned
    // camera view instead of shrinking a 16:10 box to a tiny strip!
    const rect = parent.getBoundingClientRect();
    const cw = Math.max(300, rect.width || window.innerWidth);
    const ch = Math.max(300, rect.height || window.innerHeight * 0.65);
    const isPortraitMobile = window.innerWidth < 768 && ch > cw;

    let logicalWidth = 960;
    let logicalHeight = 580;

    if (isPortraitMobile) {
      // Keep logicalHeight <= 680 so all levels (worldH >= 720) stay cleanly inside camera bounds,
      // while matching container aspect ratio so the game fills 100% of mobile screen & scales sprites ~2.3x larger!
      logicalHeight = 640;
      logicalWidth = Math.max(360, Math.min(600, Math.round((logicalHeight * cw) / ch)));
    } else if (window.innerWidth < 768) {
      // Mobile landscape: fill full available width/height cleanly
      logicalHeight = 520;
      logicalWidth = Math.max(640, Math.min(980, Math.round((logicalHeight * cw) / ch)));
    }

    const config: Phaser.Types.Core.GameConfig = {
      type: Phaser.AUTO,
      parent,
      width: logicalWidth,
      height: logicalHeight,
      backgroundColor: '#12062B',
      scale: {
        mode: Phaser.Scale.FIT,
        autoCenter: Phaser.Scale.CENTER_BOTH,
      },
      physics: {
        default: 'arcade',
        arcade: {
          gravity: { x: 0, y: 0 },
          debug: false,
        },
      },
      scene: [
        new BootScene(safeLevel),
        Level1Scene,
        Level2Scene,
        Level3Scene,
        Level4Scene,
        Level5Scene,
      ],
    };

    const game = new Phaser.Game(config);
    gameRef.current = game;
    game.registry.set('targetLevel', safeLevel);

    const handleResize = () => {
      if (!gameRef.current) return;
      gameRef.current.scale.refresh();
    };
    window.addEventListener('resize', handleResize);
    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => handleResize())
        : null;
    resizeObserver?.observe(parent);

    return () => {
      window.removeEventListener('resize', handleResize);
      resizeObserver?.disconnect();
      gameBridge.resetInputs();
      gameBridge.isPaused = false;
      game.destroy(true);
      gameRef.current = null;
    };
  }, [level, runKey]);

  return (
    <div
      ref={containerRef}
      className="h-full w-full overflow-hidden bg-[#12062B] md:rounded-2xl md:border-2 md:border-purple-400/35 md:shadow-[0_20px_60px_rgba(0,0,0,0.65)]"
    />
  );
};
