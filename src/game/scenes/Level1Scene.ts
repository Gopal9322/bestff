import Phaser from 'phaser';
import { gameBridge } from '../gameBridge';
import {
  addParallaxBackdrop,
  InputKeys,
  pollMovement,
  setupKeys,
  spawnBurst,
  updatePlatformerSpriteAnim,
} from '../sceneUtils';
import { soundEngine } from '../../utils/soundEngine';

export class Level1Scene extends Phaser.Scene {
  private player!: Phaser.Physics.Arcade.Sprite;
  private shadow!: Phaser.GameObjects.Image;
  private keys: InputKeys | null = null;
  private backdrop!: { update: (x: number, y: number) => void };
  private hazards: Array<{ sprite: Phaser.Physics.Arcade.Image; minX: number; maxX: number; speed: number }> = [];

  private cakesCollected = 0;
  private targetCakes = 15;
  private score = 0;
  private health = 3;
  private maxHealth = 3;
  private timeLeft = 60;
  private invulnUntil = 0;
  private finished = false;
  private coyoteUntil = 0;

  constructor() {
    super({ key: 'Level1Scene' });
  }

  create() {
    this.cakesCollected = 0;
    this.score = 0;
    this.health = 3;
    this.timeLeft = 60;
    this.invulnUntil = 0;
    this.finished = false;
    this.hazards = [];

    const worldW = 2200;
    const worldH = 720;

    this.physics.world.setBounds(0, 0, worldW, worldH);
    this.physics.world.gravity.y = 920;

    this.backdrop = addParallaxBackdrop(this, worldW, worldH);

    // Static ground & platforms
    const platforms = this.physics.add.staticGroup();
    for (let gx = 32; gx < worldW; gx += 64) {
      platforms.create(gx, worldH - 32, 'ground_tile');
    }

    const platformCoords = [
      { x: 280, y: 560 },
      { x: 520, y: 465 },
      { x: 770, y: 540 },
      { x: 1020, y: 420 },
      { x: 1280, y: 520 },
      { x: 1520, y: 410 },
      { x: 1760, y: 515 },
      { x: 1990, y: 415 },
    ];
    platformCoords.forEach((p) => {
      const plat = platforms.create(p.x, p.y, 'platform_tile') as Phaser.Physics.Arcade.Image;
      plat.refreshBody();
    });

    // Player
    this.player = this.physics.add.sprite(110, worldH - 120, 'player', 0);
    this.player.setCollideWorldBounds(true);
    this.player.setBounce(0.05);
    this.player.setDepth(10);
    const body = this.player.body as Phaser.Physics.Arcade.Body;
    body.setSize(28, 46);
    body.setOffset(10, 8);

    this.shadow = this.add.image(this.player.x, worldH - 64, 'shadow_oval').setDepth(5).setAlpha(0.55);

    this.physics.add.collider(this.player, platforms);

    // 15 Birthday Cakes
    const cakePositions = [
      { x: 210, y: 610 },
      { x: 280, y: 515 },
      { x: 420, y: 610 },
      { x: 520, y: 420 },
      { x: 640, y: 610 },
      { x: 770, y: 495 },
      { x: 920, y: 610 },
      { x: 1020, y: 375 },
      { x: 1150, y: 610 },
      { x: 1280, y: 475 },
      { x: 1410, y: 610 },
      { x: 1520, y: 365 },
      { x: 1660, y: 610 },
      { x: 1760, y: 470 },
      { x: 1990, y: 370 },
    ];

    const cakes = this.physics.add.group({ allowGravity: false });
    cakePositions.forEach((pos, idx) => {
      const c = cakes.create(pos.x, pos.y, 'cake') as Phaser.Physics.Arcade.Image;
      c.setDepth(8);
      this.tweens.add({
        targets: c,
        y: pos.y - 8,
        duration: 900 + (idx % 3) * 180,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    });

    this.physics.add.overlap(this.player, cakes, (_p, cakeObj) => {
      if (this.finished) return;
      const c = cakeObj as Phaser.Physics.Arcade.Image;
      spawnBurst(this, c.x, c.y, 0xfde047, 14);
      c.destroy();
      soundEngine.playCatch();

      this.cakesCollected += 1;
      this.score += 100;
      this.emitHud();

      if (this.cakesCollected === 5) {
        gameBridge.emitDialogue('मांजर 😹', 'शाब्बास! ५ केक झाले, अजून १० पकड!');
      } else if (this.cakesCollected === 10) {
        gameBridge.emitDialogue('मांजर 😼', 'मस्त स्पीड आहे! फक्त ५ केक राहिले!');
      }

      if (this.cakesCollected >= this.targetCakes) {
        this.finished = true;
        const timeBonus = this.timeLeft * 20;
        soundEngine.playWin(gameBridge.winSfxUrl);
        gameBridge.emitComplete(1, this.score + timeBonus, timeBonus);
      }
    });

    // Bonus hard-to-reach elevated platforms for hidden photos
    [
      { x: 1380, y: 340 },
      { x: 1520, y: 260 },
      { x: 2110, y: 305 },
    ].forEach((p) => {
      const plat = platforms.create(p.x, p.y, 'platform_tile') as Phaser.Physics.Arcade.Image;
      plat.refreshBody();
    });

    // Hidden Photo Easter Eggs (dynamic per config & persistence)
    const pendingPhotos = gameBridge.getPendingPhotosForLevel(1);
    const hiddenSpots = [
      { x: 680, y: 626, hasBush: true, bushX: 680, bushY: 632 },
      { x: 1520, y: 212, hasBush: false, bushX: 0, bushY: 0 },
      { x: 1180, y: 626, hasBush: true, bushX: 1180, bushY: 632 },
      { x: 2110, y: 256, hasBush: false, bushX: 0, bushY: 0 },
    ];

    const memoryOrbs = this.physics.add.group({ allowGravity: false });
    const decorBushes: Phaser.GameObjects.Image[] = [];

    pendingPhotos.forEach((entry) => {
      const spot = hiddenSpots[entry.slotIndex % hiddenSpots.length];
      const orb = memoryOrbs.create(spot.x, spot.y, 'memory_orb') as Phaser.Physics.Arcade.Image;
      orb.setData('entry', entry);
      orb.setDepth(spot.hasBush ? 7 : 9);
      this.tweens.add({
        targets: orb,
        scale: 1.15,
        duration: 850,
        yoyo: true,
        repeat: -1,
      });

      if (spot.hasBush) {
        const bush = this.add.image(spot.bushX, spot.bushY, 'bush_decor').setDepth(12);
        decorBushes.push(bush);
      }
    });

    // Store bushes on scene registry-free property via data for fade effect
    this.data.set('decorBushes', decorBushes);

    this.physics.add.overlap(this.player, memoryOrbs, (_p, orbObj) => {
      const orb = orbObj as Phaser.Physics.Arcade.Image;
      const entry = orb.getData('entry');
      if (!entry) return;
      spawnBurst(this, orb.x, orb.y, 0x38bdf8, 22);
      orb.destroy();
      soundEngine.playDiscovery();
      this.score += 250;
      this.emitHud();
      gameBridge.emitMemory(entry);
    });

    // Moving patrol obstacles
    const hazardDefs = [
      { x: 450, y: worldH - 82, minX: 300, maxX: 620, speed: 135 },
      { x: 960, y: worldH - 82, minX: 780, maxX: 1180, speed: 165 },
      { x: 1500, y: worldH - 82, minX: 1300, maxX: 1740, speed: 185 },
      { x: 1020, y: 388, minX: 965, maxX: 1075, speed: 95 },
      { x: 1920, y: worldH - 82, minX: 1780, maxX: 2120, speed: 170 },
    ];

    const hazardGroup = this.physics.add.group({ allowGravity: false });
    hazardDefs.forEach((hd) => {
      const sp = hazardGroup.create(hd.x, hd.y, 'hazard_saw') as Phaser.Physics.Arcade.Image;
      sp.setCircle(16, 4, 4);
      sp.setDepth(9);
      this.hazards.push({ sprite: sp, minX: hd.minX, maxX: hd.maxX, speed: hd.speed });
    });

    this.physics.add.overlap(this.player, hazardGroup, () => {
      this.handleDamage('अरेरे! अडथळ्याला धडकलास! 😂');
    });

    // Camera setup
    this.cameras.main.setBounds(0, 0, worldW, worldH);
    this.cameras.main.startFollow(this.player, true, 0.1, 0.1);

    // Input & Timer
    this.keys = setupKeys(this);
    this.time.addEvent({
      delay: 1000,
      loop: true,
      callback: () => {
        if (this.finished || gameBridge.isPaused) return;
        this.timeLeft = Math.max(0, this.timeLeft - 1);
        this.emitHud();
        if (this.timeLeft <= 0) {
          this.finished = true;
          soundEngine.playBonk();
          gameBridge.emitFail(1, '६० सेकंद संपले! १५ केक गोळा होऊ शकले नाहीत!');
        }
      },
    });

    this.emitHud();
    gameBridge.emitDialogue(
      'मांजर 😹',
      `काय रे ${gameBridge.birthdayBoyName}! ६० सेकंदांत १५ केक गोळा कर आणि अडथळ्यांपासून वाच!`
    );
  }

  private handleDamage(msg: string) {
    if (this.finished) return;
    const now = this.time.now;
    if (now < this.invulnUntil) return;
    this.invulnUntil = now + 1100;
    this.health = Math.max(0, this.health - 1);
    soundEngine.playBonk();
    spawnBurst(this, this.player.x, this.player.y, 0xf43f5e, 16);
    this.cameras.main.shake(180, 0.012);
    this.player.setVelocityY(-320);
    this.emitHud();

    if (this.health <= 0) {
      this.finished = true;
      gameBridge.emitFail(1, 'सगळी ताकद संपली! पुन्हा एकदा प्रयत्न कर!');
    } else {
      gameBridge.emitDialogue('मांजर 😜', msg);
    }
  }

  private emitHud() {
    gameBridge.emitHud({
      level: 1,
      title: 'टप्पा १: केक संग्राहक',
      objective: `केक: ${this.cakesCollected} / ${this.targetCakes}`,
      score: this.score,
      targetScore: this.targetCakes,
      health: this.health,
      maxHealth: this.maxHealth,
      timeLeft: this.timeLeft,
    });
  }

  update(_time: number, delta: number) {
    if (gameBridge.isPaused) {
      this.physics.world.pause();
      return;
    } else if (this.physics.world.isPaused) {
      this.physics.world.resume();
    }

    const dt = Math.min(0.05, delta / 1000);
    this.backdrop.update(this.cameras.main.scrollX, this.cameras.main.scrollY);

    // Move patrol hazards
    for (const h of this.hazards) {
      h.sprite.x += h.speed * dt;
      h.sprite.rotation += 5 * dt;
      if (h.sprite.x <= h.minX) {
        h.sprite.x = h.minX;
        h.speed = Math.abs(h.speed);
      } else if (h.sprite.x >= h.maxX) {
        h.sprite.x = h.maxX;
        h.speed = -Math.abs(h.speed);
      }
    }

    if (this.finished) {
      this.player.setVelocityX(0);
      return;
    }

    const input = pollMovement(this.keys);
    const body = this.player.body as Phaser.Physics.Arcade.Body;

    const moveSpeed = 270;
    this.player.setVelocityX(input.vx * moveSpeed);

    if (body.blocked.down) {
      this.coyoteUntil = this.time.now + 110;
    }
    if (input.jumpJust && this.time.now <= this.coyoteUntil) {
      this.player.setVelocityY(-580);
      this.coyoteUntil = 0;
      soundEngine.playPop(gameBridge.popSfxUrl);
    }

    // Invulnerability flicker
    this.player.setAlpha(this.time.now < this.invulnUntil ? (Math.floor(this.time.now / 80) % 2 ? 0.45 : 1) : 1);

    // Shadow tracking
    this.shadow.setPosition(this.player.x, 656);
    const heightRatio = Phaser.Math.Clamp(1 - (656 - this.player.y) / 360, 0.3, 1);
    this.shadow.setScale(heightRatio);
    this.shadow.setAlpha(heightRatio * 0.5);

    // Reveal hidden photo spots when player approaches decorative bushes
    const decorBushes = (this.data.get('decorBushes') as Phaser.GameObjects.Image[] | undefined) || [];
    for (const bush of decorBushes) {
      const dist = Phaser.Math.Distance.Between(this.player.x, this.player.y, bush.x, bush.y);
      bush.setAlpha(dist < 78 ? 0.32 : 1);
    }

    updatePlatformerSpriteAnim(this.player, body.velocity.x);
  }
}
