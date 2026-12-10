import Phaser from 'phaser';
import { gameBridge } from './gameBridge';

export interface InputKeys {
  cursors: Phaser.Types.Input.Keyboard.CursorKeys;
  w: Phaser.Input.Keyboard.Key;
  a: Phaser.Input.Keyboard.Key;
  s: Phaser.Input.Keyboard.Key;
  d: Phaser.Input.Keyboard.Key;
  space: Phaser.Input.Keyboard.Key;
  e: Phaser.Input.Keyboard.Key;
}

export function setupKeys(scene: Phaser.Scene): InputKeys | null {
  if (!scene.input.keyboard) return null;
  return {
    cursors: scene.input.keyboard.createCursorKeys(),
    w: scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W),
    a: scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A),
    s: scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S),
    d: scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D),
    space: scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE),
    e: scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.E),
  };
}

export function pollMovement(keys: InputKeys | null) {
  let vx = gameBridge.virtualInput.moveX;
  let vy = gameBridge.virtualInput.moveY;

  if (keys) {
    if (keys.cursors.left.isDown || keys.a.isDown) vx = -1;
    else if (keys.cursors.right.isDown || keys.d.isDown) vx = 1;

    if (keys.cursors.up.isDown || keys.w.isDown) vy = -1;
    else if (keys.cursors.down.isDown || keys.s.isDown) vy = 1;
  }

  const jumpJust =
    gameBridge.virtualInput.jumpQueued ||
    (keys
      ? Phaser.Input.Keyboard.JustDown(keys.space) ||
        Phaser.Input.Keyboard.JustDown(keys.cursors.up) ||
        Phaser.Input.Keyboard.JustDown(keys.w)
      : false);

  const interactJust =
    gameBridge.virtualInput.interactQueued ||
    (keys ? Phaser.Input.Keyboard.JustDown(keys.e) : false);

  // Consume single-frame queued presses
  gameBridge.virtualInput.jumpQueued = false;
  gameBridge.virtualInput.interactQueued = false;

  return {
    vx: Phaser.Math.Clamp(vx, -1, 1),
    vy: Phaser.Math.Clamp(vy, -1, 1),
    jumpJust,
    interactJust,
  };
}

export function addParallaxBackdrop(
  scene: Phaser.Scene,
  worldWidth: number,
  worldHeight: number
) {
  const { width, height } = scene.scale;
  const stars = scene.add
    .tileSprite(0, 0, Math.max(width, 1024), Math.max(height, 700), 'bg_stars')
    .setOrigin(0, 0)
    .setScrollFactor(0)
    .setDepth(-20);

  const city = scene.add
    .tileSprite(0, Math.max(0, height - 256), Math.max(width, 1024), 256, 'bg_city')
    .setOrigin(0, 0)
    .setScrollFactor(0)
    .setDepth(-15);

  return {
    update(camX: number, camY: number) {
      stars.tilePositionX = camX * 0.12;
      stars.tilePositionY = camY * 0.06;
      city.tilePositionX = camX * 0.35;
      city.y = Math.max(0, scene.scale.height - 240);
      void worldWidth;
      void worldHeight;
    },
  };
}

export function spawnBurst(
  scene: Phaser.Scene,
  x: number,
  y: number,
  tint: number,
  count = 14
) {
  const emitter = scene.add.particles(x, y, 'particle_spark', {
    speed: { min: 55, max: 190 },
    angle: { min: 0, max: 360 },
    scale: { start: 1.1, end: 0 },
    alpha: { start: 1, end: 0 },
    lifespan: 480,
    tint,
    emitting: false,
  });
  emitter.setDepth(30);
  emitter.explode(count);
  scene.time.delayedCall(600, () => emitter.destroy());
}

export function updatePlatformerSpriteAnim(
  player: Phaser.Physics.Arcade.Sprite,
  vx: number
) {
  const body = player.body as Phaser.Physics.Arcade.Body;
  if (vx < -10) player.setFlipX(true);
  else if (vx > 10) player.setFlipX(false);

  if (!body.blocked.down && !body.touching.down) {
    if (body.velocity.y < 0) player.play('player-jump', true);
    else player.play('player-fall', true);
  } else if (Math.abs(body.velocity.x) > 20) {
    player.play('player-run', true);
  } else {
    player.play('player-idle', true);
  }
}

export interface RotatingBarrier {
  cx: number;
  cy: number;
  length: number;
  angle: number;
  speed: number;
  gfx: Phaser.GameObjects.Graphics;
}

export function createRotatingBarrier(
  scene: Phaser.Scene,
  cx: number,
  cy: number,
  length: number,
  speed: number
): RotatingBarrier {
  const gfx = scene.add.graphics().setDepth(12);
  return { cx, cy, length, angle: 0, speed, gfx };
}

export function updateRotatingBarrier(
  barrier: RotatingBarrier,
  dtSec: number,
  player: Phaser.Physics.Arcade.Sprite
): boolean {
  barrier.angle += barrier.speed * dtSec;
  const x1 = barrier.cx - Math.cos(barrier.angle) * barrier.length;
  const y1 = barrier.cy - Math.sin(barrier.angle) * barrier.length;
  const x2 = barrier.cx + Math.cos(barrier.angle) * barrier.length;
  const y2 = barrier.cy + Math.sin(barrier.angle) * barrier.length;

  barrier.gfx.clear();
  // Outer glow
  barrier.gfx.lineStyle(12, 0xf43f5e, 0.25);
  barrier.gfx.lineBetween(x1, y1, x2, y2);
  // Core laser beam
  barrier.gfx.lineStyle(6, 0xfb7185, 1);
  barrier.gfx.lineBetween(x1, y1, x2, y2);
  // Center hub
  barrier.gfx.fillStyle(0xfacc15, 1);
  barrier.gfx.fillCircle(barrier.cx, barrier.cy, 10);

  // Distance from player center to line segment
  const px = player.x;
  const py = player.y;
  const line = new Phaser.Geom.Line(x1, y1, x2, y2);
  const nearest = Phaser.Geom.Line.GetNearestPoint(line, new Phaser.Math.Vector2(px, py));
  const dist = Phaser.Math.Distance.Between(px, py, nearest.x, nearest.y);
  return dist < 21;
}
