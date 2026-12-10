import Phaser from 'phaser';
import { gameBridge } from '../gameBridge';
import { InputKeys, pollMovement, setupKeys, spawnBurst } from '../sceneUtils';
import { soundEngine } from '../../utils/soundEngine';

// 21 x 15 Escape Room (Lounge + Inner Secret Vault separated by inner locked door I)
// # = wall, . = floor, P = start, N = clue note, 1/2/3 = colored switches, I = inner door, K = golden key, V = vault exit lock, E = exit portal, C = interactive chest (slot 0), L = corner chest (slot 2), Q = switch-unlock spot (slot 1), R = vault-unlock spot (slot 3)
const ROOM_GRID = [
  '#####################',
  '#1......#...#.....RE#',
  '#..##...#...#..###.V#',
  '#.......#...#..#....#',
  '#..N....I......#..K.#',
  '#.......#..Q#..#....#',
  '####.####...#..######',
  '#...........#.......#',
  '#..P........#.......#',
  '#...........#.......#',
  '#..####.....#....2..#',
  '#..#..#.............#',
  '#..#..#....####.....#',
  '#3.......C.#.......L#',
  '#####################',
];

const EXPECTED_ORDER = [2, 1, 3]; // निळा (Switch 2) -> गुलाबी (Switch 1) -> जांभळा (Switch 3)

export class Level4Scene extends Phaser.Scene {
  private player!: Phaser.Physics.Arcade.Sprite;
  private keys: InputKeys | null = null;
  private innerDoor!: Phaser.Physics.Arcade.Image;
  private vaultDoor!: Phaser.Physics.Arcade.Image;

  private switchOrder: number[] = [];
  private switchSprites: Map<number, Phaser.GameObjects.Image> = new Map();
  private innerOpen = false;
  private hasKey = false;
  private vaultOpen = false;
  private puzzleOpen = false;
  private score = 0;
  private timeLeft = 120;
  private finished = false;
  private lastInteractKey = '';

  private interactables: Array<{
    x: number;
    y: number;
    label: string;
    active: boolean;
    onInteract: () => void;
  }> = [];

  constructor() {
    super({ key: 'Level4Scene' });
  }

  create() {
    this.switchOrder = [];
    this.switchSprites.clear();
    this.innerOpen = false;
    this.hasKey = false;
    this.vaultOpen = false;
    this.puzzleOpen = false;
    this.score = 0;
    this.timeLeft = 120;
    this.finished = false;
    this.lastInteractKey = '';
    this.interactables = [];

    const tileSize = 48;
    const rows = ROOM_GRID.length;
    const cols = ROOM_GRID[0].length;
    const worldW = cols * tileSize;
    const worldH = rows * tileSize;

    this.physics.world.setBounds(0, 0, worldW, worldH);
    this.physics.world.gravity.y = 0;

    const walls = this.physics.add.staticGroup();
    let startPos = { x: 160, y: 400 };
    let exitPortal: Phaser.Physics.Arcade.Image | null = null;

    const pendingBySlot = new Map(
      gameBridge.getPendingPhotosForLevel(4).map((entry) => [entry.slotIndex, entry])
    );

    let puzzleRewardPos1: { x: number; y: number } | null = null;
    let puzzleRewardPos3: { x: number; y: number } | null = null;

    const spawnUnlockOrb = (wx: number, wy: number, slotIndex: number) => {
      const entry = pendingBySlot.get(slotIndex);
      if (!entry) return;
      const orb = this.physics.add.staticImage(wx, wy, 'memory_orb').setDepth(6);
      this.tweens.add({
        targets: orb,
        scale: 1.18,
        duration: 800,
        yoyo: true,
        repeat: -1,
      });
      spawnBurst(this, wx, wy, 0x38bdf8, 18);
      this.physics.add.overlap(this.player, orb, () => {
        spawnBurst(this, wx, wy, 0x38bdf8, 22);
        orb.destroy();
        soundEngine.playDiscovery();
        this.score += 250;
        this.emitHud();
        gameBridge.emitMemory(entry);
      });
    };

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const ch = ROOM_GRID[r][c];
        const wx = c * tileSize + tileSize / 2;
        const wy = r * tileSize + tileSize / 2;
        this.add.image(wx, wy, 'maze_floor').setDepth(0);

        if (ch === '#') {
          walls.create(wx, wy, 'maze_wall').setDepth(3);
        } else if (ch === 'P') {
          startPos = { x: wx, y: wy };
        } else if (ch === 'N') {
          const scroll = this.add.image(wx, wy, 'clue_scroll').setDepth(5);
          this.interactables.push({
            x: wx,
            y: wy,
            label: 'चिठ्ठी वाचा (E)',
            active: true,
            onInteract: () => {
              soundEngine.playCatch();
              spawnBurst(this, wx, wy, 0xfde047, 10);
              gameBridge.emitDialogue(
                'गुप्त चिठ्ठी 📜',
                'बटणांचा अचूक क्रम: आधी निळा (२), मग गुलाबी (१), शेवटी जांभळा (३)! कोपऱ्यातील पेट्या (E) तपासायला विसरू नको!'
              );
            },
          });
          void scroll;
        } else if (ch === '1' || ch === '2' || ch === '3') {
          const swNum = Number(ch);
          const swSprite = this.add.image(wx, wy, 'switch_off').setDepth(5);
          const colorTint = swNum === 1 ? 0xf472b6 : swNum === 2 ? 0x38bdf8 : 0xc084fc;
          const colorName = swNum === 1 ? 'गुलाबी (१)' : swNum === 2 ? 'निळा (२)' : 'जांभळा (३)';
          swSprite.setTint(colorTint);
          this.switchSprites.set(swNum, swSprite);

          this.add
            .text(wx, wy - 24, `${swNum}`, {
              fontSize: '13px',
              color: '#FDE047',
              fontStyle: 'bold',
            })
            .setOrigin(0.5)
            .setDepth(6);

          const swItem = {
            x: wx,
            y: wy,
            label: `${colorName} बटण दाबा (E)`,
            active: true,
            onInteract: () => {
              if (this.innerOpen || this.switchOrder.includes(swNum)) return;
              this.switchOrder.push(swNum);
              swSprite.setTexture('switch_on');
              soundEngine.playPop(gameBridge.popSfxUrl);
              spawnBurst(this, wx, wy, colorTint, 12);

              const step = this.switchOrder.length - 1;
              if (this.switchOrder[step] !== EXPECTED_ORDER[step]) {
                soundEngine.playBonk();
                this.switchOrder = [];
                this.switchSprites.forEach((sp) => sp.setTexture('switch_off'));
                gameBridge.emitDialogue(
                  'मांजर 😹',
                  'अरे चुकीचा क्रम! आधी चिठ्ठी वाचून निळा (२) -> गुलाबी (१) -> जांभळा (३) दाब!'
                );
                return;
              }

              if (this.switchOrder.length === 3) {
                this.innerOpen = true;
                this.innerDoor.setTexture('door_open');
                const innerBody = this.innerDoor.body as Phaser.Physics.Arcade.StaticBody;
                innerBody.enable = false;
                innerBody.checkCollision.none = true;
                soundEngine.playWin(gameBridge.winSfxUrl);
                spawnBurst(this, this.innerDoor.x, this.innerDoor.y, 0x22c55e, 24);
                this.score += 250;
                if (puzzleRewardPos1) {
                  spawnUnlockOrb(puzzleRewardPos1.x, puzzleRewardPos1.y, 1);
                }
                this.emitHud();
                gameBridge.emitDialogue(
                  'मांजर 🎉',
                  'शाब्बास! गुप्त खोलीचा दरवाजा उघडला! आत सोन्याची चावी आणि बर्थडे आठवण उघडली आहे!'
                );
              } else {
                gameBridge.emitDialogue('मांजर 👀', `${colorName} बरोबर दाबलं! पुढचं बटण शोध!`);
              }
            },
          };
          this.interactables.push(swItem);
        } else if (ch === 'I') {
          this.innerDoor = this.physics.add.staticImage(wx, wy, 'door_locked').setDepth(6);
        } else if (ch === 'K') {
          const keySprite = this.add.image(wx, wy, 'key_gold').setDepth(6);
          this.tweens.add({
            targets: keySprite,
            y: wy - 5,
            duration: 750,
            yoyo: true,
            repeat: -1,
          });
          const keyItem = {
            x: wx,
            y: wy,
            label: 'सोन्याची चावी उचला (E)',
            active: true,
            onInteract: () => {
              if (!keyItem.active) return;
              keyItem.active = false;
              keySprite.destroy();
              this.hasKey = true;
              this.score += 250;
              soundEngine.playCatch();
              spawnBurst(this, wx, wy, 0xfacc15, 20);
              this.emitHud();
              gameBridge.emitDialogue(
                'मांजर 🗝️',
                'चावी सापडली! आता तिजोरीच्या दाराजवळ जाऊन कोडे सोडव (उत्तर: ८)!'
              );
            },
          };
          this.interactables.push(keyItem);
        } else if (ch === 'V') {
          this.vaultDoor = this.physics.add.staticImage(wx, wy, 'door_locked').setDepth(6);
          const vItem = {
            x: wx,
            y: wy,
            label: 'तिजोरी उघडा (E)',
            active: true,
            onInteract: () => {
              if (this.vaultOpen || this.puzzleOpen) return;
              if (!this.hasKey) {
                soundEngine.playBonk();
                gameBridge.emitDialogue('मांजर 🔐', 'आधी आतील खोलीतून सोन्याची चावी (🗝️) घेऊन ये!');
                return;
              }
              this.puzzleOpen = true;
              gameBridge.isPaused = true;
              gameBridge.emitPuzzle({
                id: 'escape-vault',
                title: 'तिजोरीचे अंतिम कोडे 🔐',
                question:
                  'मांजराचे ४ पाय + बर्थडे केकचे ३ थर + १ बर्थडे हिरो = तिजोरीचा नंबर किती?',
                hint: 'साधी बेरीज कर: 4 + 3 + 1 = ?',
                placeholder: 'अंक टाका...',
                expectedCode: '8',
                onSuccess: () => {
                  this.vaultOpen = true;
                  vItem.active = false;
                  this.puzzleOpen = false;
                  gameBridge.isPaused = false;
                  this.vaultDoor.setTexture('door_open');
                  const vBody = this.vaultDoor.body as Phaser.Physics.Arcade.StaticBody;
                  vBody.enable = false;
                  vBody.checkCollision.none = true;
                  spawnBurst(this, wx, wy, 0xfacc15, 26);
                  soundEngine.playWin(gameBridge.winSfxUrl);
                  this.score += 350;
                  if (puzzleRewardPos3) {
                    spawnUnlockOrb(puzzleRewardPos3.x, puzzleRewardPos3.y, 3);
                  }
                  this.emitHud();
                  gameBridge.emitDialogue('मांजर 🎉', 'तिजोरी उघडली! पोर्टलजवळील शेवटची आठवण घेऊन बाहेर पळ!');
                },
                onCancel: () => {
                  this.puzzleOpen = false;
                  gameBridge.isPaused = false;
                },
              });
            },
          };
          this.interactables.push(vItem);
        } else if (ch === 'C' || ch === 'L') {
          const slotIdx = ch === 'C' ? 0 : 2;
          const chest = this.add.image(wx, wy, 'chest_decor').setDepth(5);
          const entry = pendingBySlot.get(slotIdx);
          const chestItem = {
            x: wx,
            y: wy,
            label: 'खजिन्याची पेटी उघडा (E)',
            active: true,
            onInteract: () => {
              if (!chestItem.active) return;
              chestItem.active = false;
              chest.setAlpha(0.45);
              if (entry) {
                spawnBurst(this, wx, wy, 0x38bdf8, 22);
                soundEngine.playDiscovery();
                this.score += 250;
                this.emitHud();
                gameBridge.emitMemory(entry);
              } else {
                soundEngine.playCatch();
                spawnBurst(this, wx, wy, 0xfacc15, 14);
                this.score += 100;
                this.emitHud();
                gameBridge.emitDialogue('मांजर 🎁', 'रिकामी पेटी! पण बोनस +१०० गुण मिळाले!');
              }
            },
          };
          this.interactables.push(chestItem);
        } else if (ch === 'Q') {
          puzzleRewardPos1 = { x: wx, y: wy };
        } else if (ch === 'R') {
          puzzleRewardPos3 = { x: wx, y: wy };
        } else if (ch === 'E') {
          exitPortal = this.physics.add.staticImage(wx, wy, 'exit_portal').setDepth(5).setScale(0.75);
        }
      }
    }

    this.player = this.physics.add.sprite(startPos.x, startPos.y, 'player', 0);
    this.player.setDepth(10).setScale(0.82);
    const body = this.player.body as Phaser.Physics.Arcade.Body;
    body.setSize(28, 28);
    body.setOffset(10, 20);

    this.physics.add.collider(this.player, walls);
    this.physics.add.collider(this.player, this.innerDoor);
    this.physics.add.collider(this.player, this.vaultDoor);

    if (exitPortal) {
      this.physics.add.overlap(this.player, exitPortal, () => {
        if (this.finished || !this.vaultOpen) return;
        this.finished = true;
        const bonus = this.timeLeft * 15;
        soundEngine.playWin(gameBridge.winSfxUrl);
        gameBridge.emitComplete(4, this.score + bonus, bonus);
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
          gameBridge.emitFail(4, 'एस्केप रूमची वेळ संपली! पुन्हा प्रयत्न कर!');
        }
      },
    });

    this.emitHud();
    gameBridge.emitDialogue(
      'मांजर 🕵️',
      'टप्पा ४: खोलीतील चिठ्ठी (📜) वाचून ३ बटणांचा क्रम लाव आणि चावी शोध!'
    );
  }

  private emitHud(canInteract = false, interactLabel = '') {
    let objective = 'चिठ्ठी वाचून ३ बटणे योग्य क्रमाने दाब';
    if (this.innerOpen && !this.hasKey) objective = 'आतील खोलीतून सोन्याची चावी (🗝️) शोध';
    else if (this.hasKey && !this.vaultOpen) objective = 'तिजोरीचे कोडे सोडवून बाहेर पड';
    else if (this.vaultOpen) objective = 'बाहेर पडण्याच्या पोर्टलमध्ये जा!';

    gameBridge.emitHud({
      level: 4,
      title: 'टप्पा ४: गुप्त खोली सुटका',
      objective,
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
    const speed = 220;
    this.player.setVelocity(input.vx * speed, input.vy * speed);

    if (input.vx < -0.1) this.player.setFlipX(true);
    else if (input.vx > 0.1) this.player.setFlipX(false);

    if (Math.abs(input.vx) > 0.1 || Math.abs(input.vy) > 0.1) {
      this.player.play('player-run', true);
    } else {
      this.player.play('player-idle', true);
    }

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
