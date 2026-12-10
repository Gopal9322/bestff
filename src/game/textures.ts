import Phaser from 'phaser';

/**
 * Generates crisp procedural 2D spritesheets, tiles, lighting glows,
 * and parallax layers directly onto Phaser CanvasTextures so zero external
 * sprite files can break or 404.
 */
export function generateGameTextures(scene: Phaser.Scene) {
  if (scene.textures.exists('player')) return;

  createPlayerSpriteSheet(scene);
  createEnvironmentTextures(scene);
  createParallaxTextures(scene);
  createAnimations(scene);
}

function createPlayerSpriteSheet(scene: Phaser.Scene) {
  const fw = 48;
  const fh = 56;
  const frames = 8;
  const tex = scene.textures.createCanvas('player', fw * frames, fh);
  if (!tex) return;
  const ctx = tex.getContext();

  for (let f = 0; f < frames; f++) {
    const ox = f * fw;
    ctx.save();
    ctx.translate(ox + fw / 2, fh / 2 + 4);

    // Frame offsets for animation
    const bob = f === 1 ? 1.5 : f === 2 || f === 4 ? -2 : f === 6 ? -3 : 0;
    const legSwing =
      f === 2 ? 6 : f === 3 ? 2 : f === 4 ? -6 : f === 5 ? -2 : f === 6 ? 4 : f === 7 ? -4 : 0;
    const armSwing = -legSwing * 0.8;
    const capeWave = f >= 2 && f <= 5 ? Math.sin(f * 1.6) * 4 : f === 6 ? 6 : 0;

    ctx.translate(0, bob);

    // Flowing party cape (pink/magenta)
    ctx.fillStyle = '#EC4899';
    ctx.strokeStyle = '#190B33';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-7, -2);
    ctx.quadraticCurveTo(-20, 6 + capeWave, -17, 17 + capeWave * 0.6);
    ctx.lineTo(-4, 13);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Back leg
    ctx.fillStyle = '#312E81';
    ctx.beginPath();
    ctx.roundRect(-6 - legSwing * 0.5, 11, 7, 12, 3);
    ctx.fill();
    ctx.stroke();

    // Front leg
    ctx.fillStyle = '#4338CA';
    ctx.beginPath();
    ctx.roundRect(1 + legSwing * 0.5, 11, 7, 12, 3);
    ctx.fill();
    ctx.stroke();

    // Torso (cool purple hoodie)
    ctx.fillStyle = '#7C3AED';
    ctx.beginPath();
    ctx.roundRect(-10, -4, 20, 18, 6);
    ctx.fill();
    ctx.stroke();

    // Golden belt buckle
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(-9, 9, 18, 3);

    // Head (cartoon orange-cat adventurer / party hero)
    ctx.fillStyle = '#FB923C';
    ctx.beginPath();
    ctx.ellipse(0, -11, 13, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Cat ears
    ctx.beginPath();
    ctx.moveTo(-11, -16);
    ctx.lineTo(-14, -26);
    ctx.lineTo(-4, -20);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(11, -16);
    ctx.lineTo(14, -26);
    ctx.lineTo(4, -20);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Tiny golden party hat
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.moveTo(-5, -20);
    ctx.lineTo(0, -31);
    ctx.lineTo(5, -20);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Cool dark party sunglasses
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.roundRect(-10, -15, 9, 6, 2);
    ctx.roundRect(1, -15, 9, 6, 2);
    ctx.fill();
    ctx.fillStyle = '#38BDF8';
    ctx.fillRect(-8, -14, 3, 2);
    ctx.fillRect(3, -14, 3, 2);

    // Cheerful grin
    ctx.strokeStyle = '#190B33';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, -7, 4, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();

    // Front Arm
    ctx.fillStyle = '#FB923C';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(6 + armSwing * 0.4, -1, 6, 11, 3);
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }

  tex.refresh();
  // Slice frames into sprite sheet
  for (let i = 0; i < frames; i++) {
    tex.add(i, 0, i * fw, 0, fw, fh);
  }
}

function createAnimations(scene: Phaser.Scene) {
  if (!scene.anims.exists('player-idle')) {
    scene.anims.create({
      key: 'player-idle',
      frames: scene.anims.generateFrameNumbers('player', { start: 0, end: 1 }),
      frameRate: 3,
      repeat: -1,
    });
  }
  if (!scene.anims.exists('player-run')) {
    scene.anims.create({
      key: 'player-run',
      frames: scene.anims.generateFrameNumbers('player', { start: 2, end: 5 }),
      frameRate: 11,
      repeat: -1,
    });
  }
  if (!scene.anims.exists('player-jump')) {
    scene.anims.create({
      key: 'player-jump',
      frames: [{ key: 'player', frame: 6 }],
      frameRate: 1,
    });
  }
  if (!scene.anims.exists('player-fall')) {
    scene.anims.create({
      key: 'player-fall',
      frames: [{ key: 'player', frame: 7 }],
      frameRate: 1,
    });
  }
}

function createEnvironmentTextures(scene: Phaser.Scene) {
  const g = scene.add.graphics();

  // 1. Ground Tile (64x64)
  g.clear();
  g.fillStyle(0x2e155c, 1);
  g.fillRect(0, 0, 64, 64);
  g.fillStyle(0x431e82, 1);
  g.fillRect(2, 10, 28, 22);
  g.fillRect(34, 10, 28, 22);
  g.fillRect(14, 36, 36, 22);
  g.fillStyle(0xec4899, 1);
  g.fillRect(0, 0, 64, 7);
  g.fillStyle(0xfde047, 0.7);
  g.fillRect(0, 6, 64, 2);
  g.generateTexture('ground_tile', 64, 64);

  // 2. Floating Platform (128x28)
  g.clear();
  g.fillStyle(0x4c1d95, 1);
  g.fillRoundedRect(0, 0, 128, 28, 8);
  g.fillStyle(0xa855f7, 1);
  g.fillRoundedRect(2, 2, 124, 9, 5);
  g.lineStyle(2, 0xfacc15, 0.9);
  g.strokeRoundedRect(1, 1, 126, 26, 8);
  g.generateTexture('platform_tile', 128, 28);

  // 3. Moving Crystal Platform (128x24)
  g.clear();
  g.fillStyle(0x0369a1, 1);
  g.fillRoundedRect(0, 0, 128, 24, 10);
  g.fillStyle(0x38bdf8, 1);
  g.fillRoundedRect(4, 3, 120, 7, 5);
  g.lineStyle(2, 0xbae6fd, 1);
  g.strokeRoundedRect(1, 1, 126, 22, 10);
  g.generateTexture('moving_platform', 128, 24);

  // 4. Timed Platform (112x24)
  g.clear();
  g.fillStyle(0x9d174d, 1);
  g.fillRoundedRect(0, 0, 112, 24, 8);
  g.fillStyle(0xf472b6, 1);
  g.fillRoundedRect(4, 3, 104, 7, 4);
  g.lineStyle(2, 0xfde047, 1);
  g.strokeRoundedRect(1, 1, 110, 22, 8);
  g.generateTexture('timed_platform', 112, 24);

  // 5. Birthday Cake Collectible (36x36)
  g.clear();
  g.fillStyle(0xfde047, 0.28);
  g.fillCircle(18, 20, 16);
  g.fillStyle(0xf472b6, 1);
  g.fillRoundedRect(6, 17, 24, 14, 4);
  g.fillStyle(0xffffff, 1);
  g.fillRoundedRect(6, 14, 24, 6, 3);
  g.fillStyle(0x38bdf8, 1);
  g.fillRect(16, 6, 4, 8);
  g.fillStyle(0xfacc15, 1);
  g.fillCircle(18, 4, 3.5);
  g.generateTexture('cake', 36, 36);

  // 6. Memory Photo Orb (38x38)
  g.clear();
  g.fillStyle(0x38bdf8, 0.3);
  g.fillCircle(19, 19, 18);
  g.fillStyle(0xfacc15, 1);
  g.fillRoundedRect(7, 8, 24, 22, 5);
  g.fillStyle(0x1e1b4b, 1);
  g.fillRect(10, 11, 18, 12);
  g.fillStyle(0xf472b6, 1);
  g.fillCircle(19, 17, 4);
  g.generateTexture('memory_orb', 38, 38);

  // 7. Hazard Saw / Spike Wheel (40x40)
  g.clear();
  g.fillStyle(0xf43f5e, 1);
  g.fillCircle(20, 20, 14);
  g.lineStyle(3, 0xfde047, 1);
  g.strokeCircle(20, 20, 14);
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    g.fillStyle(0xfbbf24, 1);
    g.fillCircle(20 + Math.cos(a) * 16, 20 + Math.sin(a) * 16, 3.5);
  }
  g.fillStyle(0x190b33, 1);
  g.fillCircle(20, 20, 5);
  g.generateTexture('hazard_saw', 40, 40);

  // 8. Checkpoint Flag Off & On (40x64)
  g.clear();
  g.fillStyle(0xcbd5e1, 1);
  g.fillRect(8, 6, 4, 56);
  g.fillStyle(0x64748b, 1);
  g.fillTriangle(12, 8, 36, 18, 12, 28);
  g.generateTexture('checkpoint_off', 40, 64);

  g.clear();
  g.fillStyle(0xfde047, 1);
  g.fillRect(8, 6, 4, 56);
  g.fillStyle(0x22c55e, 1);
  g.fillTriangle(12, 8, 38, 18, 12, 28);
  g.fillStyle(0xfef08a, 0.5);
  g.fillCircle(20, 18, 14);
  g.generateTexture('checkpoint_on', 40, 64);

  // 9. Exit Portal (64x84)
  g.clear();
  g.fillStyle(0xa855f7, 0.35);
  g.fillEllipse(32, 42, 60, 80);
  g.lineStyle(4, 0xfacc15, 1);
  g.strokeEllipse(32, 42, 48, 70);
  g.fillStyle(0x38bdf8, 0.75);
  g.fillEllipse(32, 42, 34, 54);
  g.fillStyle(0xffffff, 0.85);
  g.fillEllipse(32, 42, 16, 32);
  g.generateTexture('exit_portal', 64, 84);

  // 10. Maze Wall (48x48) & Floor (48x48)
  g.clear();
  g.fillStyle(0x3b1770, 1);
  g.fillRect(0, 0, 48, 48);
  g.fillStyle(0x5b21b6, 1);
  g.fillRoundedRect(3, 3, 42, 42, 6);
  g.lineStyle(2, 0xf472b6, 0.55);
  g.strokeRoundedRect(3, 3, 42, 42, 6);
  g.generateTexture('maze_wall', 48, 48);

  g.clear();
  g.fillStyle(0x190b33, 1);
  g.fillRect(0, 0, 48, 48);
  g.lineStyle(1, 0x3b1770, 0.5);
  g.strokeRect(0, 0, 48, 48);
  g.generateTexture('maze_floor', 48, 48);

  // 11. Locked & Open Door (48x48)
  g.clear();
  g.fillStyle(0x991b1b, 1);
  g.fillRoundedRect(2, 2, 44, 44, 6);
  g.lineStyle(3, 0xfacc15, 1);
  g.strokeRoundedRect(2, 2, 44, 44, 6);
  g.fillStyle(0xfacc15, 1);
  g.fillCircle(24, 24, 7);
  g.generateTexture('door_locked', 48, 48);

  g.clear();
  g.fillStyle(0x10b981, 0.35);
  g.fillRoundedRect(4, 4, 40, 40, 6);
  g.lineStyle(2, 0x34d399, 1);
  g.strokeRoundedRect(4, 4, 40, 40, 6);
  g.generateTexture('door_open', 48, 48);

  // 12. Clue Scroll (36x36)
  g.clear();
  g.fillStyle(0xfde047, 0.25);
  g.fillCircle(18, 18, 16);
  g.fillStyle(0xfef3c7, 1);
  g.fillRoundedRect(8, 7, 20, 22, 3);
  g.fillStyle(0x92400e, 1);
  g.fillRect(11, 12, 14, 2);
  g.fillRect(11, 17, 14, 2);
  g.fillRect(11, 22, 10, 2);
  g.generateTexture('clue_scroll', 36, 36);

  // 13. Switch Off / On (36x36)
  g.clear();
  g.fillStyle(0x334155, 1);
  g.fillRoundedRect(4, 18, 28, 14, 4);
  g.fillStyle(0xf43f5e, 1);
  g.fillCircle(18, 14, 8);
  g.generateTexture('switch_off', 36, 36);

  g.clear();
  g.fillStyle(0x334155, 1);
  g.fillRoundedRect(4, 18, 28, 14, 4);
  g.fillStyle(0x22c55e, 1);
  g.fillCircle(18, 14, 8);
  g.fillStyle(0x86efac, 0.45);
  g.fillCircle(18, 14, 14);
  g.generateTexture('switch_on', 36, 36);

  // 14. Golden Key (34x34)
  g.clear();
  g.fillStyle(0xfacc15, 1);
  g.fillCircle(11, 17, 7);
  g.fillStyle(0x190b33, 1);
  g.fillCircle(11, 17, 3);
  g.fillStyle(0xfacc15, 1);
  g.fillRect(16, 15, 14, 4);
  g.fillRect(24, 19, 3, 5);
  g.fillRect(28, 19, 3, 4);
  g.generateTexture('key_gold', 34, 34);

  // 15. Final Gift Box (56x56)
  g.clear();
  g.fillStyle(0xec4899, 1);
  g.fillRoundedRect(6, 16, 44, 34, 6);
  g.fillStyle(0xa855f7, 1);
  g.fillRoundedRect(3, 10, 50, 12, 4);
  g.fillStyle(0xfacc15, 1);
  g.fillRect(24, 10, 8, 40);
  g.fillRect(6, 28, 44, 7);
  g.fillCircle(22, 7, 5);
  g.fillCircle(34, 7, 5);
  g.generateTexture('gift_box', 56, 56);

  // 16. Particle Spark (12x12)
  g.clear();
  g.fillStyle(0xffffff, 1);
  g.fillCircle(6, 6, 5);
  g.generateTexture('particle_spark', 12, 12);

  // 17. Drop Shadow (36x10)
  g.clear();
  g.fillStyle(0x000000, 0.45);
  g.fillEllipse(18, 5, 34, 9);
  g.generateTexture('shadow_oval', 36, 10);

  // 18. Festive Party Bush / Balloon Stand (54x48) - hides photos behind it
  g.clear();
  g.fillStyle(0x4c1d95, 1);
  g.fillCircle(16, 30, 14);
  g.fillCircle(38, 30, 14);
  g.fillCircle(27, 20, 16);
  g.fillStyle(0xa855f7, 0.85);
  g.fillCircle(20, 24, 9);
  g.fillCircle(34, 25, 8);
  g.fillStyle(0xec4899, 1);
  g.fillCircle(14, 18, 5);
  g.fillCircle(39, 17, 5);
  g.fillStyle(0xfacc15, 1);
  g.fillCircle(27, 11, 5);
  g.fillRect(6, 40, 42, 7);
  g.generateTexture('bush_decor', 54, 48);

  // 19. Interactive Escape Room Chest (44x40)
  g.clear();
  g.fillStyle(0x78350f, 1);
  g.fillRoundedRect(3, 14, 38, 23, 5);
  g.fillStyle(0xb45309, 1);
  g.fillRoundedRect(3, 6, 38, 12, 5);
  g.lineStyle(2.5, 0xfacc15, 1);
  g.strokeRoundedRect(3, 6, 38, 31, 5);
  g.fillStyle(0xfacc15, 1);
  g.fillRect(19, 13, 6, 9);
  g.fillCircle(22, 18, 3);
  g.generateTexture('chest_decor', 44, 40);

  // 20. Secret Maze Door (48x48)
  g.clear();
  g.fillStyle(0x134e4a, 1);
  g.fillRoundedRect(2, 2, 44, 44, 7);
  g.lineStyle(3, 0x38bdf8, 0.95);
  g.strokeRoundedRect(2, 2, 44, 44, 7);
  g.fillStyle(0xfacc15, 1);
  g.fillCircle(24, 24, 6);
  g.lineStyle(2, 0x2dd4bf, 0.7);
  g.strokeCircle(24, 24, 14);
  g.generateTexture('secret_door', 48, 48);

  g.destroy();
}

function createParallaxTextures(scene: Phaser.Scene) {
  const texStars = scene.textures.createCanvas('bg_stars', 512, 512);
  if (texStars) {
    const ctx = texStars.getContext();
    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0, '#0F0624');
    grad.addColorStop(1, '#26104C');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);

    for (let i = 0; i < 65; i++) {
      const x = (i * 73) % 512;
      const y = (i * 139) % 512;
      const r = (i % 3) + 0.8;
      ctx.fillStyle = i % 4 === 0 ? '#FDE047' : i % 3 === 0 ? '#F472B6' : '#E0F2FE';
      ctx.globalAlpha = 0.35 + (i % 5) * 0.12;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    texStars.refresh();
  }

  const texCity = scene.textures.createCanvas('bg_city', 512, 256);
  if (texCity) {
    const ctx = texCity.getContext();
    ctx.clearRect(0, 0, 512, 256);
    const heights = [110, 150, 90, 180, 130, 165, 105, 140];
    const w = 64;
    heights.forEach((h, idx) => {
      ctx.fillStyle = idx % 2 === 0 ? 'rgba(46, 16, 101, 0.85)' : 'rgba(59, 7, 100, 0.85)';
      ctx.fillRect(idx * w, 256 - h, w - 4, h);
      // Glowing festive windows
      ctx.fillStyle = 'rgba(250, 204, 21, 0.45)';
      for (let wy = 256 - h + 16; wy < 236; wy += 24) {
        ctx.fillRect(idx * w + 12, wy, 10, 12);
        ctx.fillRect(idx * w + 34, wy, 10, 12);
      }
    });
    texCity.refresh();
  }
}
