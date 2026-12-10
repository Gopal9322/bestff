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

interface MovingPlat {
  sprite: Phaser.Physics.Arcade.Image;
  startX: number;
  startY: number;
  dx: number;
  dy: number;
  speed: number;
  phase: number;
  prevX: number;
  prevY: number;
}

export class Level2Scene extends Phaser.Scene {
  private player!: Phaser.Physics.Arcade.Sprite;
  private keys: InputKeys | null = null;
  private backdrop!: { update: (x: number, y: number) => void };
  private movingPlats: MovingPlat[] = [];
  private checkpoint = { x: 110, y: 900 };
  private checkpointLabel = 'सुरुवात';

  private score = 0;
  private health = 4;
  private maxHealth = 4;
  private timeLeft = 90;
  private finished = false;
  private coyoteUntil = 0;

  constructor() {
    super({ key: 'Level2Scene' });
  }

  create() {
    this.score = 0;
    this.health = 4;
    this.timeLeft = 90;
    this.finished = false;
    this.movingPlats = [];
    this.checkpoint = { x: 110, y: 900 };
    this.checkpointLabel = 'सुरुवात';

    const worldW = 2400;
    const worldH = 1050;
    this.physics.world.setBounds(0, 0, worldW, worldH + 140);
    this.physics.world.gravity.y = 940;

    this.backdrop = addParallaxBackdrop(this, worldW, worldH);

    // Static safe zones & elevated platforms
    const platforms = this.physics.add.staticGroup();
    // Safe start island
    for (let x = 32; x <= 288; x += 64) {
      platforms.create(x, 980, 'ground_tile');
    }

    const staticPlats = [
      { x: 400, y: 880 },
      { x: 600, y: 790 },
      // Safe landing checkpoint 1
      { x: 960, y: 740 },
      { x: 1320, y: 650 },
      // Safe landing checkpoint 2
      { x: 1580, y: 540 },
      { x: 1850, y: 420 },
      // Summit landing zone
      { x: 2220, y: 290 },
      { x: 2330, y: 290 },
    ];
    staticPlats.forEach((p) => {
      const plat = platforms.create(p.x, p.y, 'platform_tile') as Phaser.Physics.Arcade.Image;
      plat.refreshBody();
    });

    // Moving Platforms
    const movingGroup = this.physics.add.group({ allowGravity: false, immovable: true });
    const movingDefs = [
      { x: 775, y: 760, dx: 95, dy: 0, speed: 1.6 },
      { x: 1140, y: 690, dx: 0, dy: 80, speed: 1.8 },
      { x: 1715, y: 480, dx: 70, dy: 0, speed: 1.9 },
      { x: 2040, y: 345, dx: 90, dy: 45, speed: 1.7 },
    ];
    movingDefs.forEach((md, i) => {
      const sp = movingGroup.create(md.x, md.y, 'moving_platform') as Phaser.Physics.Arcade.Image;
      sp.setImmovable(true);
      (sp.body as Phaser.Physics.Arcade.Body).setAllowGravity(false);
      this.movingPlats.push({
        sprite: sp,
        startX: md.x,
        startY: md.y,
        dx: md.dx,
        dy: md.dy,
        speed: md.speed,
        phase: i * 1.1,
        prevX: md.x,
        prevY: md.y,
      });
    });

    // Player
    this.player = this.physics.add.sprite(this.checkpoint.x, this.checkpoint.y, 'player', 0);
    this.player.setCollideWorldBounds(false);
    this.player.setDepth(10);
    const body = this.player.body as Phaser.Physics.Arcade.Body;
    body.setSize(28, 46);
    body.setOffset(10, 8);

    this.physics.add.collider(this.player, platforms);
    this.physics.add.collider(this.player, movingGroup);

    // Checkpoints
    const cpList = [
      { x: 960, y: 695, label: 'चेकपॉइंट १' },
      { x: 1580, y: 495, label: 'चेकपॉइंट २' },
    ];
    cpList.forEach((cp) => {
      const flag = this.physics.add.staticImage(cp.x, cp.y, 'checkpoint_off').setDepth(6);
      flag.setData('activated', false);
      this.physics.add.overlap(this.player, flag, () => {
        if (flag.getData('activated')) return;
        flag.setData('activated', true);
        flag.setTexture('checkpoint_on');
        this.checkpoint = { x: cp.x, y: cp.y - 24 };
        this.checkpointLabel = cp.label;
        this.score += 150;
        soundEngine.playCatch();
        spawnBurst(this, cp.x, cp.y - 16, 0x22c55e, 16);
        this.emitHud();
        gameBridge.emitDialogue('मांजर 😎', `${cp.label} सेव्ह झाला! वर चढत रहा!`);
      });
    });

    // Bonus Cakes & Memory Orbs
    const cakes = this.physics.add.group({ allowGravity: false });
    [
      { x: 400, y: 835 },
      { x: 600, y: 745 },
      { x: 1140, y: 590 },
      { x: 1320, y: 605 },
      { x: 1850, y: 375 },
    ].forEach((c) => cakes.create(c.x, c.y, 'cake'));

    this.physics.add.overlap(this.player, cakes, (_p, cObj) => {
      const c = cObj as Phaser.Physics.Arcade.Image;
      spawnBurst(this, c.x, c.y, 0xfde047, 10);
      c.destroy();
      soundEngine.playCatch();
      this.score += 100;
      this.emitHud();
    });

    // Secret off-path & corner platforms for Hidden Photo Easter Eggs
    [
      { x: 250, y: 810 },
      { x: 130, y: 715 },
      { x: 1760, y: 640 },
      { x: 1960, y: 700 },
      { x: 1140, y: 510 },
      { x: 2350, y: 190 },
    ].forEach((p) => {
      const plat = platforms.create(p.x, p.y, 'platform_tile') as Phaser.Physics.Arcade.Image;
      plat.refreshBody();
    });

    // Hidden Photo Easter Eggs
    const pendingPhotos = gameBridge.getPendingPhotosForLevel(2);
    const hiddenSpots = [
      { x: 130, y: 665 },
      { x: 1960, y: 650 },
      { x: 1140, y: 460 },
      { x: 2350, y: 140 },
    ];
    const memoryOrbs = this.physics.add.group({ allowGravity: false });
    pendingPhotos.forEach((entry) => {
      const spot = hiddenSpots[entry.slotIndex % hiddenSpots.length];
      const orb = memoryOrbs.create(spot.x, spot.y, 'memory_orb') as Phaser.Physics.Arcade.Image;
      orb.setData('entry', entry);
      orb.setDepth(9);
      this.tweens.add({
        targets: orb,
        scale: 1.15,
        duration: 850,
        yoyo: true,
        repeat: -1,
      });
    });

    this.physics.add.overlap(this.player, memoryOrbs, (_p, oObj) => {
      const o = oObj as Phaser.Physics.Arcade.Image;
      const entry = o.getData('entry');
      if (!entry) return;
      spawnBurst(this, o.x, o.y, 0x38bdf8, 22);
      o.destroy();
      soundEngine.playDiscovery();
      this.score += 250;
      this.emitHud();
      gameBridge.emitMemory(entry);
    });

    // Exit Portal at Summit
    const portal = this.physics.add.staticImage(2280, 232, 'exit_portal').setDepth(7);
    this.tweens.add({
      targets: portal,
      scale: 1.07,
      duration: 900,
      yoyo: true,
      repeat: -1,
    });

    this.physics.add.overlap(this.player, portal, () => {
      if (this.finished) return;
      this.finished = true;
      const bonus = this.timeLeft * 20;
      soundEngine.playWin(gameBridge.winSfxUrl);
      spawnBurst(this, portal.x, portal.y, 0xfacc15, 28);
      gameBridge.emitComplete(2, this.score + 300 + bonus, bonus);
    });

    // Camera
    this.cameras.main.setBounds(0, 0, worldW, worldH);
    this.cameras.main.startFollow(this.player, true, 0.1, 0.1);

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
          gameBridge.emitFail(2, 'वेळ संपला! पुन्हा उड्या मारून वर पोहोच!');
        }
      },
    });

    this.emitHud();
    gameBridge.emitDialogue(
      'मांजर 🚀',
      'टप्पा २: फिरत्या प्लॅटफॉर्म्सवरून वरती चढ! पडलास तरी चेकपॉइंटवरून सुरू होईल!'
    );
  }

  private emitHud() {
    gameBridge.emitHud({
      level: 2,
      title: 'टप्पा २: मंच पलायन',
      objective: 'शिखरावरील पोर्टल गाठा',
      score: this.score,
      health: this.health,
      maxHealth: this.maxHealth,
      timeLeft: this.timeLeft,
      checkpointText: this.checkpointLabel,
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

    // Update moving platforms & carry player if standing on one
    const playerBody = this.player.body as Phaser.Physics.Arcade.Body;
    for (const mp of this.movingPlats) {
      mp.prevX = mp.sprite.x;
      mp.prevY = mp.sprite.y;
      mp.phase += mp.speed * dt;
      const nx = mp.startX + Math.sin(mp.phase) * mp.dx;
      const ny = mp.startY + Math.cos(mp.phase) * mp.dy;
      mp.sprite.setPosition(nx, ny);
      (mp.sprite.body as Phaser.Physics.Arcade.Body).updateFromGameObject();

      const dx = nx - mp.prevX;
      const dy = ny - mp.prevY;
      // Check if player stands directly above this platform
      if (
        playerBody.blocked.down ||
        playerBody.touching.down
      ) {
        const horizOverlap = Math.abs(this.player.x - nx) < 72;
        const vertClose = Math.abs(playerBody.bottom - (ny - 12)) < 14;
        if (horizOverlap && vertClose) {
          this.player.x += dx;
          this.player.y += dy;
        }
      }
    }

    if (this.finished) {
      this.player.setVelocityX(0);
      return;
    }

    const input = pollMovement(this.keys);
    this.player.setVelocityX(input.vx * 265);

    if (playerBody.blocked.down || playerBody.touching.down) {
      this.coyoteUntil = this.time.now + 115;
    }
    if (input.jumpJust && this.time.now <= this.coyoteUntil) {
      this.player.setVelocityY(-575);
      this.coyoteUntil = 0;
      soundEngine.playPop(gameBridge.popSfxUrl);
    }

    // Horizontal world clamp
    this.player.x = Phaser.Math.Clamp(this.player.x, 24, 2376);

    // Fall into abyss -> respawn at last checkpoint
    if (this.player.y > 1065) {
      this.health = Math.max(0, this.health - 1);
      soundEngine.playBonk();
      this.cameras.main.shake(180, 0.01);
      this.emitHud();

      if (this.health <= 0) {
        this.finished = true;
        gameBridge.emitFail(2, 'सगळे जीव संपले! पुन्हा प्रयत्न कर!');
      } else {
        this.player.setPosition(this.checkpoint.x, this.checkpoint.y);
        this.player.setVelocity(0, 0);
        spawnBurst(this, this.checkpoint.x, this.checkpoint.y, 0x38bdf8, 14);
        gameBridge.emitDialogue('मांजर 😹', 'अरेरे! खाली पडलास! चेकपॉइंटवरून पुन्हा झेप घे!');
      }
    }

    updatePlatformerSpriteAnim(this.player, playerBody.velocity.x);
  }
}
