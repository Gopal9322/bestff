import Phaser from 'phaser';
import { gameBridge } from '../gameBridge';
import { InputKeys, pollMovement, setupKeys, spawnBurst } from '../sceneUtils';
import { soundEngine } from '../../utils/soundEngine';

// 21 x 15 Grid Maze (48px per cell = 1008 x 720)
// # = wall, . = floor, P = player start, C = clue, D = locked door, E = exit portal, S = secret door, H = photo clue, 0..3 = hidden photo slots
const MAZE_GRID = [
  '#####################',
  '#P..#....H..#...C...#',
  '#.#.#.#####.#.#####.#',
  '#.#...#...#...#..3..#',
  '#.#####.#.#####.###.#',
  '#.......#.....#.#0#.#',
  '###.#########.#.#S#.#',
  '#C..#...2...#...#...#',
  '#.###.#####.#######.#',
  '#..H#.....#.....#...#',
  '#.#.#####.#####.#.###',
  '#.#.....#.....#.#..C#',
  '#S#####.#####.#.###.#',
  '#1....#.......D....E#',
  '#####################',
];

const CLUE_TEXTS = [
  'सुगावा १: केकवर जळणाऱ्या खास मेणबत्त्या = ४',
  'सुगावा २: मांजराच्या डोक्यावरच्या टोप्या = २',
  'सुगावा ३: खोलीतले सोन्याचे फुगे = ७ (कोड: ४-२-७)',
];

const PHOTO_CLUE_TEXTS = [
  '📸 फोटो सुगावा: या भूलभुलैयात निळे गुप्त दरवाजे आहेत — जवळ जाऊन E दाब!',
  '📸 फोटो सुगावा: नैऋत्य कोपऱ्यातील आणि उजव्या भागातील गुप्त दरवाजामागे आठवणी लपल्या आहेत!',
];

export class Level3Scene extends Phaser.Scene {
  private player!: Phaser.Physics.Arcade.Sprite;
  private keys: InputKeys | null = null;
  private doorSprite!: Phaser.Physics.Arcade.Image;
  private doorUnlocked = false;
  private cluesFound = 0;
  private score = 0;
  private timeLeft = 100;
  private finished = false;
  private puzzleOpen = false;
  private lastInteractKey = '';

  private interactables: Array<{
    x: number;
    y: number;
    label: string;
    onInteract: () => void;
    active: boolean;
  }> = [];

  constructor() {
    super({ key: 'Level3Scene' });
  }

  create() {
    this.doorUnlocked = false;
    this.cluesFound = 0;
    this.score = 0;
    this.timeLeft = 100;
    this.finished = false;
    this.puzzleOpen = false;
    this.lastInteractKey = '';
    this.interactables = [];

    const tileSize = 48;
    const rows = MAZE_GRID.length;
    const cols = MAZE_GRID[0].length;
    const worldW = cols * tileSize;
    const worldH = rows * tileSize;

    this.physics.world.setBounds(0, 0, worldW, worldH);
    this.physics.world.gravity.y = 0;

    const walls = this.physics.add.staticGroup();
    const secretDoors: Phaser.Physics.Arcade.Image[] = [];
    const memoryOrbsToBind: Array<{ orb: Phaser.Physics.Arcade.Image; entry: NonNullable<ReturnType<typeof gameBridge.getPendingPhotosForLevel>[number]> }> = [];
    let exitPortal: Phaser.Physics.Arcade.Image | null = null;
    const pendingBySlot = new Map(
      gameBridge.getPendingPhotosForLevel(3).map((entry) => [entry.slotIndex, entry])
    );

    let clueIdx = 0;
    let photoClueIdx = 0;
    let startPos = { x: 72, y: 72 };

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const ch = MAZE_GRID[r][c];
        const wx = c * tileSize + tileSize / 2;
        const wy = r * tileSize + tileSize / 2;

        this.add.image(wx, wy, 'maze_floor').setDepth(0);

        if (ch === '#') {
          walls.create(wx, wy, 'maze_wall').setDepth(3);
        } else if (ch === 'P') {
          startPos = { x: wx, y: wy };
        } else if (ch === 'C') {
          const scroll = this.add.image(wx, wy, 'clue_scroll').setDepth(5);
          const myClue = CLUE_TEXTS[clueIdx % CLUE_TEXTS.length];
          clueIdx++;
          this.tweens.add({
            targets: scroll,
            y: wy - 4,
            duration: 800,
            yoyo: true,
            repeat: -1,
          });
          const item = {
            x: wx,
            y: wy,
            label: 'सुगावा वाचा (E)',
            active: true,
            onInteract: () => {
              if (!item.active) return;
              item.active = false;
              scroll.setAlpha(0.35);
              this.cluesFound += 1;
              this.score += 150;
              soundEngine.playCatch();
              spawnBurst(this, wx, wy, 0xfde047, 14);
              this.emitHud();
              gameBridge.emitDialogue('सुगावा 📜', myClue);
            },
          };
          this.interactables.push(item);
        } else if (ch === 'H') {
          const scroll = this.add.image(wx, wy, 'clue_scroll').setDepth(5).setTint(0x38bdf8);
          const myPhotoClue = PHOTO_CLUE_TEXTS[photoClueIdx % PHOTO_CLUE_TEXTS.length];
          photoClueIdx++;
          this.tweens.add({
            targets: scroll,
            y: wy - 4,
            duration: 900,
            yoyo: true,
            repeat: -1,
          });
          const item = {
            x: wx,
            y: wy,
            label: 'फोटो सुगावा वाचा (E)',
            active: true,
            onInteract: () => {
              soundEngine.playCatch();
              spawnBurst(this, wx, wy, 0x38bdf8, 12);
              gameBridge.emitDialogue('फोटो सुगावा 📸', myPhotoClue);
            },
          };
          this.interactables.push(item);
        } else if (ch === 'S') {
          const sDoor = this.physics.add.staticImage(wx, wy, 'secret_door').setDepth(6);
          secretDoors.push(sDoor);
          const sItem = {
            x: wx,
            y: wy,
            label: 'गुप्त दरवाजा उघडा (E)',
            active: true,
            onInteract: () => {
              if (!sItem.active) return;
              sItem.active = false;
              sDoor.setTexture('door_open');
              const sBody = sDoor.body as Phaser.Physics.Arcade.StaticBody;
              sBody.enable = false;
              sBody.checkCollision.none = true;
              soundEngine.playDoor();
              spawnBurst(this, wx, wy, 0x38bdf8, 20);
              this.score += 100;
              this.emitHud();
              gameBridge.emitDialogue('मांजर ✨', 'अरे वा! गुप्त दरवाजा उघडला! आत बर्थडे आठवण बघ!');
            },
          };
          this.interactables.push(sItem);
        } else if (ch === '0' || ch === '1' || ch === '2' || ch === '3') {
          const slotIdx = Number(ch);
          const entry = pendingBySlot.get(slotIdx);
          if (entry) {
            const orb = this.physics.add.staticImage(wx, wy, 'memory_orb').setDepth(5);
            this.tweens.add({
              targets: orb,
              scale: 1.15,
              duration: 850,
              yoyo: true,
              repeat: -1,
            });
            memoryOrbsToBind.push({ orb, entry });
          }
        } else if (ch === 'D') {
          this.doorSprite = this.physics.add.staticImage(wx, wy, 'door_locked').setDepth(6);
          const doorItem = {
            x: wx,
            y: wy,
            label: 'कोड टाका (E)',
            active: true,
            onInteract: () => {
              if (this.doorUnlocked || this.puzzleOpen) return;
              this.puzzleOpen = true;
              gameBridge.isPaused = true;
              gameBridge.emitPuzzle({
                id: 'maze-door',
                title: 'गुप्त दरवाजा कोड लॉक 🔐',
                question:
                  'भूलभुलैयातील ३ सुगाव्यांवरून मिळालेला ३-अंकी गुप्त कोड टाका (उदा. १२३ किंवा 123):',
                hint: 'पहिला अंक: मेणबत्त्या (4), दुसरा: टोप्या (2), तिसरा: फुगे (7)',
                placeholder: '३ अंकी कोड टाका...',
                expectedCode: '427',
                onSuccess: () => {
                  this.doorUnlocked = true;
                  doorItem.active = false;
                  this.puzzleOpen = false;
                  gameBridge.isPaused = false;
                  this.doorSprite.setTexture('door_open');
                  const dBody = this.doorSprite.body as Phaser.Physics.Arcade.StaticBody;
                  dBody.enable = false;
                  dBody.checkCollision.none = true;
                  spawnBurst(this, wx, wy, 0x22c55e, 24);
                  soundEngine.playWin(gameBridge.winSfxUrl);
                  this.score += 300;
                  this.emitHud();
                  gameBridge.emitDialogue('मांजर 🎉', 'अरे वा! दरवाजा उघडला! आता पोर्टलकडे पळ!');
                },
                onCancel: () => {
                  this.puzzleOpen = false;
                  gameBridge.isPaused = false;
                },
              });
            },
          };
          this.interactables.push(doorItem);
        } else if (ch === 'E') {
          exitPortal = this.physics.add.staticImage(wx, wy, 'exit_portal').setDepth(5).setScale(0.75);
        }
      }
    }

    // Player top-down sprite
    this.player = this.physics.add.sprite(startPos.x, startPos.y, 'player', 0);
    this.player.setDepth(10);
    this.player.setScale(0.82);
    const body = this.player.body as Phaser.Physics.Arcade.Body;
    body.setSize(28, 28);
    body.setOffset(10, 20);

    this.physics.add.collider(this.player, walls);
    this.physics.add.collider(this.player, this.doorSprite);
    secretDoors.forEach((sd) => {
      this.physics.add.collider(this.player, sd);
    });

    memoryOrbsToBind.forEach(({ orb, entry }) => {
      this.physics.add.overlap(this.player, orb, () => {
        spawnBurst(this, orb.x, orb.y, 0x38bdf8, 22);
        orb.destroy();
        soundEngine.playDiscovery();
        this.score += 250;
        this.emitHud();
        gameBridge.emitMemory(entry);
      });
    });

    if (exitPortal) {
      this.physics.add.overlap(this.player, exitPortal, () => {
        if (this.finished || !this.doorUnlocked) return;
        this.finished = true;
        const bonus = this.timeLeft * 15;
        soundEngine.playWin(gameBridge.winSfxUrl);
        gameBridge.emitComplete(3, this.score + bonus, bonus);
      });
    }

    this.cameras.main.setBounds(0, 0, worldW, worldH);
    this.cameras.main.startFollow(this.player, true, 0.14, 0.14);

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
          gameBridge.emitFail(3, 'भूलभुलैयात वेळ संपला! पुन्हा कोड शोधून बाहेर पड!');
        }
      },
    });

    this.emitHud();
    gameBridge.emitDialogue(
      'मांजर 🕵️',
      'टप्पा ३: या भूलभुलैयात ३ सुगावे (📜) लपले आहेत! ते वाचून E ने बंद दरवाजा उघड!'
    );
  }

  private emitHud(canInteract = false, interactLabel = '') {
    gameBridge.emitHud({
      level: 3,
      title: 'टप्पा ३: रहस्यमय भूलभुलैया',
      objective: this.doorUnlocked ? 'बाहेर पडण्याचा मार्ग गाठा!' : `सुगावे: ${this.cluesFound}/3 · दरवाजा उघडा`,
      score: this.score,
      health: 3,
      maxHealth: 3,
      timeLeft: this.timeLeft,
      canInteract,
      interactLabel,
    });
  }

  update() {
    if (gameBridge.isPaused) {
      this.physics.world.pause();
      return;
    } else if (this.physics.world.isPaused) {
      this.physics.world.resume();
    }

    if (this.finished) {
      this.player.setVelocity(0, 0);
      return;
    }

    const input = pollMovement(this.keys);
    const speed = 215;
    this.player.setVelocity(input.vx * speed, input.vy * speed);

    if (input.vx < -0.1) this.player.setFlipX(true);
    else if (input.vx > 0.1) this.player.setFlipX(false);

    if (Math.abs(input.vx) > 0.1 || Math.abs(input.vy) > 0.1) {
      this.player.play('player-run', true);
    } else {
      this.player.play('player-idle', true);
    }

    // Check nearest interactable
    let nearest: (typeof this.interactables)[0] | null = null;
    let bestDist = 66;
    for (const item of this.interactables) {
      if (!item.active) continue;
      const d = Phaser.Math.Distance.Between(this.player.x, this.player.y, item.x, item.y);
      if (d < bestDist) {
        bestDist = d;
        nearest = item;
      }
    }

    const interactKey = `${Boolean(nearest)}:${nearest?.label || ''}`;
    if (interactKey !== this.lastInteractKey) {
      this.lastInteractKey = interactKey;
      this.emitHud(Boolean(nearest), nearest?.label || '');
    }

    if (nearest && input.interactJust) {
      nearest.onInteract();
    }
  }
}
