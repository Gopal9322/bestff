export type AppView =
  | 'MAIN_MENU'
  | 'LEVEL_SELECT'
  | 'PLAYING'
  | 'VICTORY_FINALE';

export type MediaKind = 'image' | 'video' | 'audio';

export type PhotoCategory = 'my_photo' | 'birthday_boy' | 'friendship';

export interface MediaItem {
  id: string;
  name: string;
  kind: MediaKind;
  mimeType: string;
  dataUrl: string;
  caption?: string;
  category?: PhotoCategory;
  assignedLevel?: number; // 1..5
}

export interface HiddenPhotoEntry {
  uniqueId: string;
  level: number;
  slotIndex: number;
  photo: MediaItem;
  locationHint: string;
  isFinalMemoryBonus?: boolean;
}

export interface GameConfig {
  birthdayBoyName: string;
  welcomeCatMedia: MediaItem | null;
  memeCatMedia: MediaItem | null;
  bgMusic: MediaItem | null;
  popSfx: MediaItem | null;
  winSfx: MediaItem | null;
  birthdayPhotos: MediaItem[];
  hiddenPhotoCountPerLevel: Record<number, number>;
}

export interface LevelMeta {
  id: number;
  code: string;
  title: string;
  subtitle: string;
  mode: 'platformer' | 'topdown';
  description: string;
  difficulty: string;
}

export interface SaveProgress {
  unlockedLevel: number; // 1..5
  completedLevels: number[];
  bestScores: Record<number, number>;
  collectedPhotoIds: string[];
  secretBonusClaimed?: boolean;
}

export const LEVELS: LevelMeta[] = [
  {
    id: 1,
    code: 'LEVEL 1',
    title: 'केक संग्राहक',
    subtitle: 'Cake Collector',
    mode: 'platformer',
    description: '६० सेकंदांत अडथळ्यांपासून वाचून १५ बर्थडे केक गोळा कर!',
    difficulty: 'सोपा',
  },
  {
    id: 2,
    code: 'LEVEL 2',
    title: 'मंच पलायन',
    subtitle: 'Platform Escape',
    mode: 'platformer',
    description: 'उंच-सखल आणि फिरत्या प्लॅटफॉर्म्सवरून उड्या मारत बाहेर पडण्याचा मार्ग गाठ!',
    difficulty: 'मध्यम',
  },
  {
    id: 3,
    code: 'LEVEL 3',
    title: 'रहस्यमय भूलभुलैया',
    subtitle: 'Mystery Maze',
    mode: 'topdown',
    description: 'भूलभुलैयातील सुगावे शोध, मराठी कोड सोडव आणि बंद दरवाजा उघड!',
    difficulty: 'मध्यम+',
  },
  {
    id: 4,
    code: 'LEVEL 4',
    title: 'गुप्त खोली सुटका',
    subtitle: 'Escape Room',
    mode: 'topdown',
    description: 'लपलेल्या वस्तू, बटणांचा अचूक क्रम आणि तिजोरीचे कोडे सोडवून खोलीतून निसट!',
    difficulty: 'कठीण',
  },
  {
    id: 5,
    code: 'LEVEL 5',
    title: 'अंतिम वाढदिवस मोहीम',
    subtitle: 'Final Birthday Mission',
    mode: 'platformer',
    description: 'प्लॅटफॉर्मिंग, स्विचेस, चावी आणि अंतिम बर्थडे गिफ्ट उघडण्याची महामोहीम!',
    difficulty: 'महा-चॅलेंज',
  },
];

export const DEFAULT_BIRTHDAY_PHOTOS: MediaItem[] = [
  {
    id: 'gallery-kurta',
    name: 'कुर्ता स्वॅग आठवण',
    kind: 'image',
    mimeType: 'image/jpeg',
    dataUrl: '/assets/aistudio/add_57555d15.jpg',
    caption: 'कुर्ता स्वॅग आणि कडक मैत्रीची पोझ! 😎✨',
    category: 'friendship',
  },
  {
    id: 'gallery-pool',
    name: 'स्विमिंग पूल मस्ती',
    kind: 'image',
    mimeType: 'image/jpeg',
    dataUrl: '/assets/aistudio/r4_0ab8b6c6.jpg',
    caption: 'स्विमिंग पूलमधली कूल बर्थडे स्माईल! 🏊‍♂️🥳',
    category: 'birthday_boy',
  },
  {
    id: 'gallery-guava-1',
    name: 'पेरू पार्टी',
    kind: 'image',
    mimeType: 'image/jpeg',
    dataUrl: '/assets/aistudio/add1_0ef3ebe5.jpg',
    caption: 'पेरू खात-खात दोस्तांच्या निवांत गप्पा! 🍐😄',
    category: 'friendship',
  },
  {
    id: 'gallery-tea',
    name: 'रात्रीचा चहा',
    kind: 'image',
    mimeType: 'image/jpeg',
    dataUrl: '/assets/aistudio/V1_6abe5954.jpg',
    caption: 'चहाचा कप आणि रात्रीची खास मैफल! ☕🎉',
    category: 'friendship',
  },
  {
    id: 'gallery-waterfall',
    name: 'धबधब्याची सहल',
    kind: 'image',
    mimeType: 'image/jpeg',
    dataUrl: '/assets/aistudio/add2_148cfa23.jpg',
    caption: 'धबधब्याखालची धम्माल आणि वेडी मैत्री! 🌊🙌',
    category: 'friendship',
  },
  {
    id: 'gallery-wall',
    name: 'स्पायडरमॅन मित्र',
    kind: 'image',
    mimeType: 'image/jpeg',
    dataUrl: '/assets/aistudio/g4_2a4f1a49.jpg',
    caption: 'भिंतीवर लटकलेला आपला सुपरहिरो मित्र! 😂🦸‍♂️',
    category: 'my_photo',
  },
  {
    id: 'gallery-guava-candid',
    name: 'कॅन्डिड शॉट',
    kind: 'image',
    mimeType: 'image/jpeg',
    dataUrl: '/assets/aistudio/rr_58da7888.jpg',
    caption: 'पेरू खाता-खाता पकडलेला मजेदार कॅन्डिड शॉट! 📸🤣',
    category: 'my_photo',
  },
];

export const DEFAULT_HIDDEN_COUNTS: Record<number, number> = {
  1: 2,
  2: 2,
  3: 2,
  4: 2,
  5: 2,
};

export const DEFAULT_CONFIG: GameConfig = {
  birthdayBoyName: 'पेंटर',
  welcomeCatMedia: null,
  memeCatMedia: null,
  bgMusic: null,
  popSfx: null,
  winSfx: null,
  birthdayPhotos: [],
  hiddenPhotoCountPerLevel: { ...DEFAULT_HIDDEN_COUNTS },
};
