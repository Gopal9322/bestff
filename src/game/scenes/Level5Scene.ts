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

export class Level5Scene extends Phaser.Scene {
  private player!: Phaser.Physics.Arcade.Sprite;
  private keys: InputKeys | null = null;
  private backdrop!: { update: (x: number, y: number) => void };
  private movingPlats: MovingPlat[] = [];

  private checkpoint = { x: 100, y: 920 };
  private checkpointLabel = 'सुरुवात';
  private switchesDone = 0;
  private hasMasterKey = false;
  private score = 0;
  private health = 5;
  private maxHealth = 5;
  private timeLeft = 120;
  private invulnUntil = 0;
  private finished = false;
  private coyoteUntil = 0;

  private interactables: Array<{
    x: number;
    y: number;
    label: string;
    active: boolean;
    onInteract: () => void;
  }> = [];

  constructor() {
    super({ key: 'Level5Scene' });
  }

  create() {
    this.switchesDone = 0;
    this.hasMasterKey = false;
    this.score = 0;
    this.health = 5;
    this.timeLeft = 120;
    this.invulnUntil = 0;
    this.finished = false;
    this.movingPlats = [];
    this.interactables = [];
    this.checkpoint = { x: 100, y: 920 };
    this.checkpointLabel = 'सुरुवात';

    const worldW = 3250;
    const worldH = 1080;
    this.physics.world.setBounds(0, 0, worldW, worldH + 140);
    this.physics.world.gravity.y = 950;

    this.backdrop = addParallaxBackdrop(this, worldW, worldH);

    const solidGroup = this.physics.add.staticGroup();
    [64, 128, 192, 256].forEach((gx) => solidGroup.create(gx, 1000, 'ground_tile'));
    [1024, 1088, 1152].forEach((gx) => solidGroup.create(gx, 860, 'ground_tile'));
    [2048, 2112, 2176].forEach((gx) => solidGroup.create(gx, 660, 'ground_tile'));
    [2960, 3024, 3088, 3152].forEach((gx) => solidGroup.create(gx, 440, 'ground_tile'));

    [
      { x: 390, y: 920 },
      { x: 600, y: 830 },
      { x: 820, y: 890 },
      { x: 1320, y: 760 },
      { x: 1780, y: 690 },
      { x: 2350, y: 580 },
      { x: 2740, y: 460 },
      { x: 2860, y: 440 },
    ].forEach((p) => solidGroup.create(p.x, p.y, 'platform_tile'));

    const movingGroup = this.physics.add.group({ allowGravity: false, immovable: true });
    [
      { x: 1550, y: 720, dx: 80, dy: 0, speed: 1.8 },
      { x: 2560, y: 520, dx: 0, dy: 70, speed: 2.0 },
    ].forEach((md, idx) => {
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
        phase: idx,
        prevX: md.x,
        prevY: md.y,
      });
    });

    this.player = this.physics.add.sprite(this.checkpoint.x, this.checkpoint.y, 'player', 0);
    this.player.setDepth(10);
    const body = this.player.body as Phaser.Physics.Arcade.Body;
    body.setSize(28, 46);
    body.setOffset(10, 8);

    this.physics.add.collider(this.player, solidGroup);
    this.physics.add.collider(this.player, movingGroup);

    [
      { x: 1088, y: 796, label: 'चेकपॉइंट १' },
      { x: 2112, y: 596, label: 'चेकपॉइंट २' },
    ].forEach((cp) => {
      const flag = this.physics.add.staticImage(cp.x, cp.y, 'checkpoint_off').setDepth(6);
      flag.setData('done', false);
      this.physics.add.overlap(this.player, flag, () => {
        if (flag.getData('done')) return;
        flag.setData('done', true);
        flag.setTexture('checkpoint_on');
        this.checkpoint = { x: cp.x, y: cp.y - 24 };
        this.checkpointLabel = cp.label;
        this.score += 200;
        soundEngine.playCatch();
        spawnBurst(this, cp.x, cp.y - 16, 0x22c55e, 14);
        this.emitHud();
      });
    });

    [
      { x: 820, y: 858, name: 'स्विच १' },
      { x: 1780, y: 658, name: 'स्विच २' },
    ].forEach((sw) => {
      const sp = this.add.image(sw.x, sw.y, 'switch_off').setDepth(6);
      const item = {
        x: sw.x,
        y: sw.y,
        label: `${sw.name} सुरू करा (E)`,
        active: true,
        onInteract: () => {
          if (!item.active) return;
          item.active = false;
          sp.setTexture('switch_on');
          this.switchesDone += 1;
          this.score += 200;
          soundEngine.playCatch();
          spawnBurst(this, sw.x, sw.y, 0x22c55e, 16);
          this.emitHud();
          gameBridge.emitDialogue('मांजर ⚡', `${sw.name} सुरू झाला! (${this.switchesDone}/2)`);
        },
      };
      this.interactables.push(item);
    });

    const keySprite = this.add.image(2350, 535, 'key_gold').setDepth(7);
    this.tweens.add({ targets: keySprite, y: 525, duration: 750, yoyo: true, repeat: -1 });
    const keyItem = {
      x: 2350,
      y: 535,
      label: 'मास्टर चावी घ्या (E)',
      active: true,
      onInteract: () => {
        if (!keyItem.active) return;
        keyItem.active = false;
        keySprite.destroy();
        this.hasMasterKey = true;
        this.score += 300;
        soundEngine.playDoor();
        spawnBurst(this, 2350, 535, 0xfacc15, 22);
        this.emitHud();
        gameBridge.emitDialogue('मांजर 🗝️', 'मास्टर चावी मिळाली! आता अंतिम बर्थडे गिफ्ट बॉक्स उघड!');
      },
    };
    this.interactables.push(keyItem);

    const gift = this.add.image(3088, 378, 'gift_box').setDepth(8).setScale(1.25);
    this.tweens.add({ targets: gift, y: 370, duration: 900, yoyo: true, repeat: -1 });

    const giftItem = {
      x: 3088,
      y: 378,
      label: 'अंतिम गिफ्ट उघडा! (E)',
      active: true,
      onInteract: () => {
        if (this.finished) return;
        if (this.switchesDone < 2 || !this.hasMasterKey) {
          soundEngine.playBonk();
          gameBridge.emitDialogue(
            'मांजर 😼',
            `थांब! आधी २ स्विचेस (${this.switchesDone}/2) आणि मास्टर चावी (${
              this.hasMasterKey ? 'आहे' : 'नाही'
            }) घेऊन ये!`
          );
          return;
        }
        this.finished = true;
        giftItem.active = false;
        const bonus = this.timeLeft * 30;
        soundEngine.playWin(gameBridge.winSfxUrl);
        spawnBurst(this, gift.x, gift.y, 0xfacc15, 36);
        gameBridge.emitComplete(5, this.score + 600 + bonus, bonus);
      },
    };
    this.interactables.push(giftItem);

    const cakes = this.physics.add.group({ allowGravity: false });
    [390, 1088, 1550, 2112, 2560].forEach((cx, i) => {
      cakes.create(cx, i === 0 ? 870 : i === 1 ? 780 : i === 2 ? 645 : i === 3 ? 580 : 440, 'cake');
    });
    this.physics.add.overlap(this.player, cakes, (_p, cObj) => {
      const c = cObj as Phaser.Physics.Arcade.Image;
      spawnBurst(this, c.x, c.y, 0xfde047, 10);
      c.destroy();
      soundEngine.playCatch();
      this.score += 100;
      this.emitHud();
    });

    // Secret friendship exploration platforms for hidden photos
    [
      { x: 1120, y: 950 },
      { x: 1280, y: 950 },
      { x: 2210, y: 495 },
      { x: 2350, y: 410 },
    ].forEach((p) => {
      const sp = solidGroup.create(p.x, p.y, 'platform_tile') as Phaser.Physics.Arcade.Image;
      sp.refreshBody();
    });

    const pendingPhotos = gameBridge.getPendingPhotosForLevel(5);
    const hiddenSpots = [
      { x: 1280, y: 902, hasBush: false, bushX: 0, bushY: 0 },
      { x: 2350, y: 362, hasBush: false, bushX: 0, bushY: 0 },
      { x: 2048, y: 600, hasBush: true, bushX: 2048, bushY: 604 },
      { x: 3152, y: 380, hasBush: false, bushX: 0, bushY: 0 },
    ];

    const memoryOrbs = this.physics.add.group({ allowGravity: false });
    const decorBushes: Phaser.GameObjects.Image[] = [];

    pendingPhotos.forEach((entry) => {
      const spotIdx = entry.isFinalMemoryBonus ? 3 : entry.slotIndex % 3;
      const spot = hiddenSpots[spotIdx];
      const orb = memoryOrbs.create(spot.x, spot.y, 'memory_orb') as Phaser.Physics.Arcade.Image;
      orb.setData('entry', entry);
      orb.setDepth(spot.hasBush ? 7 : 9);
      this.tweens.add({
        targets: orb,
        scale: 1.16,
        duration: 850,
        yoyo: true,
        repeat: -1,
      });

      if (spot.hasBush) {
        const bush = this.add.image(spot.bushX, spot.bushY, 'bush_decor').setDepth(12);
        decorBushes.push(bush);
      }
    });

    this.data.set('decorBushes', decorBushes);

    this.physics.add.overlap(this.player, memoryOrbs, (_p, orbObj) => {
      const orb = orbObj as Phaser.Physics.Arcade.Image;
      const entry = orb.getData('entry');
      if (!entry) return;
      spawnBurst(this, orb.x, orb.y, 0x38bdf8, 24);
      orb.destroy();
      soundEngine.playDiscovery();
      this.score += entry.isFinalMemoryBonus ? 450 : 250;
      this.emitHud();
      if (entry.isFinalMemoryBonus) {
        gameBridge.emitDialogue(
          'मांजर 💖',
          'अभिनंदन! अंतिम खास वाढदिवस आठवण सापडली! +४५० बोनस गुण!'
        );
      }
      gameBridge.emitMemory(entry);
    });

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
          gameBridge.emitFail(5, 'महा-मोहिमेची वेळ संपली! पुन्हा जोरदार प्रयत्न कर!');
        }
      },
    });

    this.emitHud();
    gameBridge.emitDialogue(
      'मांजर 👑',
      'अंतिम टप्पा: २ स्विचेस सुरू कर, मास्टर चावी घे आणि वरचा बर्थडे गिफ्ट बॉक्स उघड!'
    );
  }

  private hitHazard(msg: string) {
    if (this.finished || this.time.now < this.invulnUntil) return;
    this.invulnUntil = this.time.now + 1000;
    this.health = Math.max(0, this.health - 1);
    soundEngine.playBonk();
    spawnBurst(this, this.player.x, this.player.y, 0xf43f5e, 16);
    this.cameras.main.shake(180, 0.012);
    this.emitHud();

    if (this.health <= 0) {
      this.finished = true;
      gameBridge.emitFail(5, 'सगळे जीव संपले! पुन्हा एकदा महा-मोहीम खेळ!');
    } else {
      this.player.setPosition(this.checkpoint.x, this.checkpoint.y);
      this.player.setVelocity(0, 0);
      gameBridge.emitDialogue('मांजर 😜', msg);
    }
  }

  private emitHud(canInteract = false, interactLabel = '') {
    gameBridge.emitHud({
      level: 5,
      title: 'टप्पा ५: अंतिम वाढदिवस मोहीम',
      objective: `स्विचेस: ${this.switchesDone}/2 · चावी: ${this.hasMasterKey ? 'मिळाली' : 'शोध'}`,
      score: this.score,
      health: this.health,
      maxHealth: this.maxHealth,
      timeLeft: this.timeLeft,
      checkpointText: this.checkpointLabel,
      canInteract,
      interactLabel,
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

    const pBody = this.player.body as Phaser.Physics.Arcade.Body;
    for (const mp of this.movingPlats) {
      mp.prevX = mp.sprite.x;
      mp.prevY = mp.sprite.y;
      mp.phase += mp.speed * dt;
      const nx = mp.startX + Math.sin(mp.phase) * mp.dx;
      const ny = mp.startY + Math.cos(mp.phase) * mp.dy;
      mp.sprite.setPosition(nx, ny);
      (mp.sprite.body as Phaser.Physics.Arcade.Body).updateFromGameObject();

      if (pBody.blocked.down || pBody.touching.down) {
        if (Math.abs(this.player.x - nx) < 72 && Math.abs(pBody.bottom - (ny - 12)) < 14) {
          this.player.x += nx - mp.prevX;
          this.player.y += ny - mp.prevY;
        }
      }
    }

    if (this.finished) {
      this.player.setVelocityX(0);
      return;
    }

    const input = pollMovement(this.keys);
    this.player.setVelocityX(input.vx * 280);

    if (pBody.blocked.down || pBody.touching.down) {
      this.coyoteUntil = this.time.now + 115;
    }
    if (input.jumpJust && this.time.now <= this.coyoteUntil) {
      this.player.setVelocityY(-575);
      this.coyoteUntil = 0;
      soundEngine.playPop(gameBridge.popSfxUrl);
    }

    this.player.x = Phaser.Math.Clamp(this.player.x, 24, 3226);

    if (this.player.y > 1110) {
      this.hitHazard('अरेरे! खाली पडलास! चेकपॉइंटवरून पुन्हा सुरू!');
    }

    let nearest: (typeof this.interactables)[0] | null = null;
    let bestDist = 72;
    for (const item of this.interactables) {
      if (!item.active) continue;
      const d = Phaser.Math.Distance.Between(this.player.x, this.player.y, item.x, item.y);
      if (d < bestDist) {
        bestDist = d;
        nearest = item;
      }
    }

    this.emitHud(Boolean(nearest), nearest?.label || '');
    if (nearest && input.interactJust) {
      nearest.onInteract();
    }

    // Reveal hidden photo spots when player approaches decorative bushes
    const decorBushes = (this.data.get('decorBushes') as Phaser.GameObjects.Image[] | undefined) || [];
    for (const bush of decorBushes) {
      const dist = Phaser.Math.Distance.Between(this.player.x, this.player.y, bush.x, bush.y);
      bush.setAlpha(dist < 78 ? 0.32 : 1);
    }

    updatePlatformerSpriteAnim(this.player, pBody.velocity.x);
  }
}
