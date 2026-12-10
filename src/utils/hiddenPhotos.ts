import {
  DEFAULT_BIRTHDAY_PHOTOS,
  DEFAULT_HIDDEN_COUNTS,
  GameConfig,
  HiddenPhotoEntry,
  MediaItem,
  PhotoCategory,
} from '../types/game';

export const PHOTO_CATEGORY_LABELS: Record<PhotoCategory, string> = {
  my_photo: 'माझा फोटो',
  birthday_boy: 'वाढदिवस हिरो',
  friendship: 'मैत्रीची आठवण',
};

export const LEVEL_LOCATION_HINTS: Record<number, string[]> = {
  1: [
    'सजावटीच्या झुडुपामागे लपलेला आहे',
    'उंच कठीण प्लॅटफॉर्मवर लपलेला आहे',
    'दुसऱ्या सजावटीच्या स्टँडमागे आहे',
    'उजव्या कोपऱ्यातील उंच कड्यावर आहे',
  ],
  2: [
    'डाव्या बाजूच्या गुप्त प्लॅटफॉर्मवर आहे',
    'लपलेल्या खालच्या कोपऱ्यात आहे',
    'फिरत्या प्लॅटफॉर्मच्या वर उंचावर आहे',
    'शिखराच्या गुप्त कड्यावर आहे',
  ],
  3: [
    'गुप्त दरवाजा १ च्या मागे लपलेला आहे',
    'गुप्त दरवाजा २ च्या मागे लपलेला आहे',
    'भूलभुलैयातील सुगाव्यांच्या कोपऱ्यात आहे',
    'नैऋत्य गुप्त मार्गावर लपलेला आहे',
  ],
  4: [
    'खोलीतील खजिन्याच्या पेटीत (E) लपलेला आहे',
    '३ बटणांचा क्रम सोडवल्यावर अनलॉक होतो',
    'सजावटीच्या लॅम्पजवळ (E) लपलेला आहे',
    'तिजोरी उघडल्यावर आतील कप्प्यात आहे',
  ],
  5: [
    'खालच्या गुप्त काठावर मैत्रीची दुर्मिळ आठवण आहे',
    'मास्टर चावीच्या वरच्या गुप्त प्लॅटफॉर्मवर आहे',
    'चेकपॉइंट २ जवळील सजावटीमागे आहे',
    'अंतिम शिखरावरील खास बोनस आठवण आहे',
  ],
};

const DEFAULT_FALLBACK_POOL: MediaItem[] = [
  DEFAULT_BIRTHDAY_PHOTOS[0],
  DEFAULT_BIRTHDAY_PHOTOS[4],
  DEFAULT_BIRTHDAY_PHOTOS[2],
  DEFAULT_BIRTHDAY_PHOTOS[5],
  DEFAULT_BIRTHDAY_PHOTOS[3],
  DEFAULT_BIRTHDAY_PHOTOS[1],
  DEFAULT_BIRTHDAY_PHOTOS[6],
];

export function getHiddenCountForLevel(config: GameConfig, level: number): number {
  const val = config.hiddenPhotoCountPerLevel?.[level];
  if (typeof val === 'number' && val >= 0 && val <= 4) return val;
  return DEFAULT_HIDDEN_COUNTS[level] ?? 2;
}

export function getLevelCompletionPhoto(config: GameConfig, level: number): MediaItem {
  const pool =
    config.birthdayPhotos.length > 0 ? config.birthdayPhotos : DEFAULT_BIRTHDAY_PHOTOS;
  // Spread across levels 1..5 in a varied non-repeating order
  const orderMap = [0, 4, 3, 5, 1];
  const idx =
    config.birthdayPhotos.length > 0
      ? (level - 1) % pool.length
      : orderMap[(level - 1) % orderMap.length] % pool.length;
  return pool[idx] || pool[0];
}

export function getActiveHiddenPhotos(config: GameConfig): HiddenPhotoEntry[] {
  const result: HiddenPhotoEntry[] = [];
  const uploaded = config.birthdayPhotos || [];

  // Track which uploaded photos have been assigned so unassigned ones can fill gaps cleanly
  const usedUploadedIds = new Set<string>();

  // First pass: collect photos explicitly assigned to each level
  const perLevelAssigned: Record<number, MediaItem[]> = { 1: [], 2: [], 3: [], 4: [], 5: [] };
  for (const photo of uploaded) {
    const lvl = photo.assignedLevel;
    if (lvl && lvl >= 1 && lvl <= 5) {
      perLevelAssigned[lvl].push(photo);
      usedUploadedIds.add(photo.id);
    }
  }

  const unassignedPool = uploaded.filter((p) => !usedUploadedIds.has(p.id));
  let unassignedCursor = 0;
  let fallbackCursor = 0;

  for (let level = 1; level <= 5; level++) {
    const count = getHiddenCountForLevel(config, level);
    const assignedList = perLevelAssigned[level];

    for (let slotIndex = 0; slotIndex < count; slotIndex++) {
      let chosen: MediaItem;
      if (slotIndex < assignedList.length) {
        chosen = assignedList[slotIndex];
      } else if (unassignedCursor < unassignedPool.length) {
        chosen = unassignedPool[unassignedCursor++];
      } else if (uploaded.length > 0) {
        chosen = uploaded[(level + slotIndex) % uploaded.length];
      } else {
        chosen = DEFAULT_FALLBACK_POOL[fallbackCursor % DEFAULT_FALLBACK_POOL.length];
        fallbackCursor++;
      }

      const uniqueId = `easter-L${level}-S${slotIndex}-${chosen.id}`;
      const hints = LEVEL_LOCATION_HINTS[level] || [];
      const isFinalBonus = level === 5 && slotIndex === count - 1;

      result.push({
        uniqueId,
        level,
        slotIndex,
        photo: {
          ...chosen,
          category: chosen.category || (level === 5 ? 'friendship' : 'birthday_boy'),
        },
        locationHint: hints[slotIndex] || `टप्पा ${level} मध्ये लपलेला आहे`,
        isFinalMemoryBonus: isFinalBonus,
      });
    }
  }

  return result;
}

export function getHiddenPhotosForLevel(
  config: GameConfig,
  level: number
): HiddenPhotoEntry[] {
  return getActiveHiddenPhotos(config).filter((entry) => entry.level === level);
}
