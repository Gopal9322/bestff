import React, { useRef, useState } from 'react';
import {
  X,
  Upload,
  Trash2,
  Music,
  Volume2,
  Image as ImageIcon,
  Film,
  RotateCcw,
  Check,
  Sparkles,
  RefreshCw,
} from 'lucide-react';
import {
  DEFAULT_BIRTHDAY_PHOTOS,
  DEFAULT_HIDDEN_COUNTS,
  GameConfig,
  LEVELS,
  MediaItem,
  PhotoCategory,
} from '../types/game';
import { fileToMediaItem } from '../utils/mediaStorage';
import { PHOTO_CATEGORY_LABELS } from '../utils/hiddenPhotos';
import { soundEngine } from '../utils/soundEngine';

interface MediaCustomizerModalProps {
  open: boolean;
  config: GameConfig;
  onClose: () => void;
  onUpdateConfig: (next: GameConfig) => void;
  onResetAll: () => void;
}

export const MediaCustomizerModal: React.FC<MediaCustomizerModalProps> = ({
  open,
  config,
  onClose,
  onUpdateConfig,
  onResetAll,
}) => {
  const [busyMsg, setBusyMsg] = useState<string | null>(null);
  const [previewAudioUrl, setPreviewAudioUrl] = useState<string | null>(null);
  const audioPreviewRef = useRef<HTMLAudioElement | null>(null);

  if (!open) return null;

  const stopAudioPreview = () => {
    if (audioPreviewRef.current) {
      audioPreviewRef.current.pause();
      audioPreviewRef.current = null;
    }
    setPreviewAudioUrl(null);
  };

  const toggleAudioPreview = (url: string) => {
    if (previewAudioUrl === url) {
      stopAudioPreview();
      return;
    }
    stopAudioPreview();
    const audio = new Audio(url);
    audio.onended = () => setPreviewAudioUrl(null);
    audio.play().catch(() => {});
    audioPreviewRef.current = audio;
    setPreviewAudioUrl(url);
  };

  const handleSingleUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    field: 'welcomeCatMedia' | 'memeCatMedia' | 'bgMusic' | 'popSfx' | 'winSfx'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusyMsg('मीडिया सेव्ह होत आहे...');
    try {
      const item = await fileToMediaItem(file);
      onUpdateConfig({ ...config, [field]: item });
    } finally {
      setBusyMsg(null);
      e.target.value = '';
    }
  };

  const handlePhotosUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    category: PhotoCategory
  ) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setBusyMsg('फोटो अपलोड होत आहेत...');
    try {
      const items: MediaItem[] = [];
      const existingCount = config.birthdayPhotos.length;
      for (let i = 0; i < files.length; i++) {
        const f = files[i];
        const defaultCaption =
          category === 'friendship'
            ? 'आपल्या धम्माल मैत्रीची आठवण! 😂❤️'
            : category === 'my_photo'
            ? 'खास फोटो आठवण! 📸'
            : 'बर्थडे हिरोची खास झलक! 🎂✨';
        const item = await fileToMediaItem(f, defaultCaption);
        item.category = category;
        item.assignedLevel = ((existingCount + i) % 5) + 1;
        items.push(item);
      }
      onUpdateConfig({
        ...config,
        birthdayPhotos: [...config.birthdayPhotos, ...items],
      });
    } finally {
      setBusyMsg(null);
      e.target.value = '';
    }
  };

  const handleReplacePhoto = async (
    e: React.ChangeEvent<HTMLInputElement>,
    targetId: string
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusyMsg('फोटो बदलत आहे...');
    try {
      const fresh = await fileToMediaItem(file);
      onUpdateConfig({
        ...config,
        birthdayPhotos: config.birthdayPhotos.map((p) =>
          p.id === targetId
            ? {
                ...p,
                name: fresh.name,
                mimeType: fresh.mimeType,
                dataUrl: fresh.dataUrl,
              }
            : p
        ),
      });
    } finally {
      setBusyMsg(null);
      e.target.value = '';
    }
  };

  const updatePhotoField = <K extends keyof MediaItem>(
    id: string,
    key: K,
    value: MediaItem[K]
  ) => {
    onUpdateConfig({
      ...config,
      birthdayPhotos: config.birthdayPhotos.map((p) =>
        p.id === id ? { ...p, [key]: value } : p
      ),
    });
  };

  const removePhoto = (id: string) => {
    onUpdateConfig({
      ...config,
      birthdayPhotos: config.birthdayPhotos.filter((p) => p.id !== id),
    });
  };

  const setLevelHiddenCount = (levelId: number, count: number) => {
    const clamped = Math.max(0, Math.min(4, count));
    onUpdateConfig({
      ...config,
      hiddenPhotoCountPerLevel: {
        ...DEFAULT_HIDDEN_COUNTS,
        ...config.hiddenPhotoCountPerLevel,
        [levelId]: clamped,
      },
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="गेम कस्टमाइझ डॅशबोर्ड"
    >
      <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-t-3xl border border-purple-400/30 bg-[#211042] text-white shadow-2xl sm:rounded-3xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-purple-400/20 bg-[#2C1557] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <Sparkles className="h-5 w-5 text-amber-300" />
            <h2 className="font-display text-lg font-extrabold text-amber-300 sm:text-xl">
              अॅडमिन कस्टमायझेशन स्टुडिओ
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              stopAudioPreview();
              onClose();
            }}
            aria-label="बंद करा"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl bg-purple-800/60 text-purple-100 hover:bg-purple-700 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 space-y-6 overflow-y-auto p-4 sm:p-6">
          {busyMsg && (
            <div className="rounded-xl bg-amber-400/20 px-4 py-2.5 text-sm font-bold text-amber-200">
              {busyMsg}
            </div>
          )}

          {/* 1. Birthday Boy Name */}
          <section className="rounded-2xl border border-purple-400/25 bg-[#2A1552] p-4">
            <label
              htmlFor="birthday-boy-name"
              className="block font-display text-base font-bold text-amber-300"
            >
              १. वाढदिवस मुलाचे नाव बदला
            </label>
            <p className="mt-0.5 text-xs text-purple-200">
              हे नाव टायटल आणि मांजराच्या डायलॉगमध्ये दिसेल (डीफॉल्ट: पेंटर)
            </p>
            <input
              id="birthday-boy-name"
              type="text"
              value={config.birthdayBoyName}
              onChange={(e) =>
                onUpdateConfig({ ...config, birthdayBoyName: e.target.value })
              }
              placeholder="उदा. पेंटर"
              className="mt-3 w-full rounded-xl border border-purple-400/35 bg-[#190B33] px-4 py-3 text-base font-bold text-white outline-none focus:border-pink-400"
            />
          </section>

          {/* 2. Hidden Easter Egg Photos Upload & Level Assignment */}
          <section className="rounded-2xl border border-purple-400/25 bg-[#2A1552] p-4 space-y-4">
            <div>
              <h3 className="font-display text-base font-bold text-sky-300">
                २. लपलेले फोटो (Easter Eggs) अपलोड व लेव्हल वाटप
              </h3>
              <p className="mt-0.5 text-xs text-purple-200">
                JPG, JPEG, PNG किंवा WEBP फोटो अपलोड करा, त्यांना टप्पा निवडा आणि मराठी कॅप्शन लिहा.
              </p>
            </div>

            {/* 3 Category Upload Buttons */}
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              <label className="flex min-h-[46px] cursor-pointer items-center justify-center gap-2 rounded-xl bg-sky-500 px-3 py-2 text-xs font-extrabold text-slate-950 hover:bg-sky-400">
                <Upload className="h-4 w-4" />
                <span>माझे फोटो अपलोड</span>
                <input
                  type="file"
                  accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                  multiple
                  className="hidden"
                  onChange={(e) => handlePhotosUpload(e, 'my_photo')}
                />
              </label>

              <label className="flex min-h-[46px] cursor-pointer items-center justify-center gap-2 rounded-xl bg-amber-400 px-3 py-2 text-xs font-extrabold text-slate-950 hover:bg-amber-300">
                <Upload className="h-4 w-4" />
                <span>बर्थडे मुलाचे फोटो</span>
                <input
                  type="file"
                  accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                  multiple
                  className="hidden"
                  onChange={(e) => handlePhotosUpload(e, 'birthday_boy')}
                />
              </label>

              <label className="flex min-h-[46px] cursor-pointer items-center justify-center gap-2 rounded-xl bg-pink-500 px-3 py-2 text-xs font-extrabold text-white hover:bg-pink-400">
                <Upload className="h-4 w-4" />
                <span>मैत्रीचे मजेदार फोटो</span>
                <input
                  type="file"
                  accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                  multiple
                  className="hidden"
                  onChange={(e) => handlePhotosUpload(e, 'friendship')}
                />
              </label>
            </div>

            {/* Number of Hidden Photos Per Level */}
            <div className="rounded-xl border border-purple-300/20 bg-[#1B0C38] p-3.5">
              <p className="text-xs font-bold text-amber-200 mb-2.5">
                प्रत्येक टप्प्यात किती लपलेले फोटो ठेवायचे ते निवडा (० ते ४):
              </p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-5">
                {LEVELS.map((lvl) => {
                  const cnt =
                    config.hiddenPhotoCountPerLevel?.[lvl.id] ??
                    DEFAULT_HIDDEN_COUNTS[lvl.id];
                  return (
                    <div
                      key={lvl.id}
                      className="flex items-center justify-between rounded-xl border border-purple-400/20 bg-[#25124B] px-3 py-2 sm:flex-col sm:gap-1.5"
                    >
                      <span className="text-xs font-bold text-purple-100">
                        टप्पा {lvl.id}
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setLevelHiddenCount(lvl.id, cnt - 1)}
                          className="flex h-7 w-7 items-center justify-center rounded-lg bg-purple-800 text-sm font-extrabold hover:bg-purple-700 cursor-pointer"
                        >
                          -
                        </button>
                        <span className="w-4 text-center font-mono text-sm font-bold text-amber-300 tabular-nums">
                          {cnt}
                        </span>
                        <button
                          type="button"
                          onClick={() => setLevelHiddenCount(lvl.id, cnt + 1)}
                          className="flex h-7 w-7 items-center justify-center rounded-lg bg-purple-800 text-sm font-extrabold hover:bg-purple-700 cursor-pointer"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Uploaded Photos List with Category, Assigned Level, Caption, Replace & Delete */}
            {config.birthdayPhotos.length === 0 ? (
              <div className="rounded-xl border border-dashed border-purple-300/30 bg-[#1B0C38]/70 p-4">
                <p className="text-xs font-semibold text-purple-200 mb-3">
                  सध्या डीफॉल्ट {DEFAULT_BIRTHDAY_PHOTOS.length} फोटो लपलेले आहेत (वरच्या बटणांवरून तुमचे फोटो अपलोड करा):
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {DEFAULT_BIRTHDAY_PHOTOS.map((p) => (
                    <div key={p.id} className="overflow-hidden rounded-lg bg-purple-950">
                      <img
                        src={p.dataUrl}
                        alt={p.name}
                        className="h-20 w-full object-cover"
                      />
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                {config.birthdayPhotos.map((photo, index) => (
                  <div
                    key={photo.id}
                    className="flex flex-col gap-3 rounded-xl border border-purple-400/25 bg-[#1B0C38] p-3 sm:flex-row sm:items-start"
                  >
                    <img
                      src={photo.dataUrl}
                      alt={photo.name}
                      className="h-28 w-full shrink-0 rounded-xl object-cover sm:w-28 border border-purple-300/30"
                    />
                    <div className="flex-1 space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-purple-200">
                        <span className="font-bold flex items-center gap-1.5">
                          <ImageIcon className="h-3.5 w-3.5 text-sky-300" />
                          <span>
                            #{index + 1} · {photo.name}
                          </span>
                        </span>
                        <div className="flex items-center gap-1.5">
                          <label className="flex min-h-[34px] cursor-pointer items-center gap-1 rounded-lg bg-sky-500/20 px-2.5 text-xs font-bold text-sky-200 hover:bg-sky-500/35">
                            <RefreshCw className="h-3.5 w-3.5" />
                            <span>बदला</span>
                            <input
                              type="file"
                              accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                              className="hidden"
                              onChange={(e) => handleReplacePhoto(e, photo.id)}
                            />
                          </label>
                          <button
                            type="button"
                            onClick={() => removePhoto(photo.id)}
                            aria-label="फोटो काढा"
                            className="flex min-h-[34px] min-w-[34px] items-center justify-center rounded-lg bg-rose-500/20 text-rose-300 hover:bg-rose-500/40 cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        <select
                          value={photo.category || 'birthday_boy'}
                          onChange={(e) =>
                            updatePhotoField(
                              photo.id,
                              'category',
                              e.target.value as PhotoCategory
                            )
                          }
                          aria-label="फोटो प्रकार"
                          className="rounded-lg border border-purple-400/30 bg-[#25124B] px-3 py-2 text-xs font-bold text-white outline-none focus:border-amber-300"
                        >
                          {(Object.keys(PHOTO_CATEGORY_LABELS) as PhotoCategory[]).map((cat) => (
                            <option key={cat} value={cat}>
                              {PHOTO_CATEGORY_LABELS[cat]}
                            </option>
                          ))}
                        </select>

                        <select
                          value={photo.assignedLevel || 1}
                          onChange={(e) =>
                            updatePhotoField(
                              photo.id,
                              'assignedLevel',
                              Number(e.target.value)
                            )
                          }
                          aria-label="टप्पा निवडा"
                          className="rounded-lg border border-purple-400/30 bg-[#25124B] px-3 py-2 text-xs font-bold text-amber-200 outline-none focus:border-amber-300"
                        >
                          {LEVELS.map((lvl) => (
                            <option key={lvl.id} value={lvl.id}>
                              टप्पा {lvl.id}: {lvl.title}
                            </option>
                          ))}
                        </select>
                      </div>

                      <input
                        type="text"
                        value={photo.caption || ''}
                        onChange={(e) =>
                          updatePhotoField(photo.id, 'caption', e.target.value)
                        }
                        placeholder="मराठी कॅप्शन लिहा..."
                        className="w-full rounded-lg border border-purple-400/30 bg-[#25124B] px-3 py-2 text-sm text-white outline-none focus:border-amber-300"
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* 3. Cat GIFs / Images / Videos */}
          <section className="rounded-2xl border border-purple-400/25 bg-[#2A1552] p-4 space-y-4">
            <div>
              <h3 className="font-display text-base font-bold text-pink-300">
                ३. मांजराचे GIF, फोटो किंवा व्हिडिओ अपलोड करा
              </h3>
              <p className="mt-0.5 text-xs text-purple-200">
                स्वागत मांजर आणि अंतिम मीम मांजरासाठी कस्टम मीडिया लावा
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-purple-300/20 bg-[#1B0C38] p-3.5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-sky-200">स्वागत मांजर</span>
                  {config.welcomeCatMedia && (
                    <button
                      type="button"
                      onClick={() => onUpdateConfig({ ...config, welcomeCatMedia: null })}
                      className="text-xs font-semibold text-pink-300 hover:underline cursor-pointer"
                    >
                      डीफॉल्ट लावा
                    </button>
                  )}
                </div>

                <div className="relative h-36 w-full overflow-hidden rounded-xl bg-purple-950/80 flex items-center justify-center">
                  {config.welcomeCatMedia ? (
                    config.welcomeCatMedia.kind === 'video' ? (
                      <video
                        src={config.welcomeCatMedia.dataUrl}
                        autoPlay
                        loop
                        muted
                        playsInline
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <img
                        src={config.welcomeCatMedia.dataUrl}
                        alt="स्वागत मांजर प्रिव्ह्यू"
                        className="h-full w-full object-cover"
                      />
                    )
                  ) : (
                    <img
                      src="/assets/aistudio/cat-flowers-cat-flower_cea8af72.gif"
                      alt="डीफॉल्ट स्वागत मांजर"
                      className="h-full w-full object-cover"
                    />
                  )}
                </div>

                <label className="flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-purple-600 px-3 py-2 text-xs font-bold text-white hover:bg-purple-500">
                  <Film className="h-4 w-4" />
                  <span>GIF / फोटो / व्हिडिओ निवडा</span>
                  <input
                    type="file"
                    accept="image/*,video/*"
                    className="hidden"
                    onChange={(e) => handleSingleUpload(e, 'welcomeCatMedia')}
                  />
                </label>
              </div>

              <div className="rounded-xl border border-purple-300/20 bg-[#1B0C38] p-3.5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-amber-200">अंतिम मीम मांजर</span>
                  {config.memeCatMedia && (
                    <button
                      type="button"
                      onClick={() => onUpdateConfig({ ...config, memeCatMedia: null })}
                      className="text-xs font-semibold text-pink-300 hover:underline cursor-pointer"
                    >
                      डीफॉल्ट लावा
                    </button>
                  )}
                </div>

                <div className="relative h-36 w-full overflow-hidden rounded-xl bg-purple-950/80 flex items-center justify-center">
                  {config.memeCatMedia ? (
                    config.memeCatMedia.kind === 'video' ? (
                      <video
                        src={config.memeCatMedia.dataUrl}
                        autoPlay
                        loop
                        muted
                        playsInline
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <img
                        src={config.memeCatMedia.dataUrl}
                        alt="मीम मांजर प्रिव्ह्यू"
                        className="h-full w-full object-cover"
                      />
                    )
                  ) : (
                    <img
                      src="/assets/aistudio/g4_2a4f1a49.jpg"
                      alt="डीफॉल्ट अंतिम सरप्राईज फोटो"
                      className="h-full w-full object-contain"
                    />
                  )}
                </div>

                <label className="flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-pink-600 px-3 py-2 text-xs font-bold text-white hover:bg-pink-500">
                  <Film className="h-4 w-4" />
                  <span>GIF / फोटो / व्हिडिओ निवडा</span>
                  <input
                    type="file"
                    accept="image/*,video/*"
                    className="hidden"
                    onChange={(e) => handleSingleUpload(e, 'memeCatMedia')}
                  />
                </label>
              </div>
            </div>
          </section>

          {/* 4. Background Music & Sound Effects */}
          <section className="rounded-2xl border border-purple-400/25 bg-[#2A1552] p-4 space-y-4">
            <h3 className="font-display text-base font-bold text-amber-300">
              ४. बॅकग्राउंड संगीत आणि साउंड इफेक्ट्स
            </h3>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-purple-300/20 bg-[#1B0C38] p-3 space-y-2.5">
                <div className="flex items-center gap-1.5 text-xs font-bold text-purple-100">
                  <Music className="h-4 w-4 text-pink-400" />
                  <span>बॅकग्राउंड संगीत</span>
                </div>
                <p className="truncate text-[11px] text-purple-300">
                  {config.bgMusic ? config.bgMusic.name : 'डीफॉल्ट मजेदार संगीत'}
                </p>
                <div className="flex items-center gap-1.5">
                  <label className="flex min-h-[40px] flex-1 cursor-pointer items-center justify-center rounded-lg bg-purple-600 px-2 text-xs font-bold hover:bg-purple-500">
                    अपलोड
                    <input
                      type="file"
                      accept="audio/*"
                      className="hidden"
                      onChange={(e) => handleSingleUpload(e, 'bgMusic')}
                    />
                  </label>
                  {config.bgMusic && (
                    <>
                      <button
                        type="button"
                        onClick={() => toggleAudioPreview(config.bgMusic!.dataUrl)}
                        className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg bg-sky-500/25 text-sky-200 cursor-pointer"
                        title="ऐका"
                      >
                        <Volume2 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          stopAudioPreview();
                          onUpdateConfig({ ...config, bgMusic: null });
                        }}
                        className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg bg-rose-500/25 text-rose-200 cursor-pointer"
                        title="काढा"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </>
                  )}
                </div>
              </div>

              <div className="rounded-xl border border-purple-300/20 bg-[#1B0C38] p-3 space-y-2.5">
                <div className="flex items-center gap-1.5 text-xs font-bold text-purple-100">
                  <Volume2 className="h-4 w-4 text-sky-400" />
                  <span>उडी / पॉप आवाज</span>
                </div>
                <p className="truncate text-[11px] text-purple-300">
                  {config.popSfx ? config.popSfx.name : 'डीफॉल्ट कार्टून पॉप'}
                </p>
                <div className="flex items-center gap-1.5">
                  <label className="flex min-h-[40px] flex-1 cursor-pointer items-center justify-center rounded-lg bg-sky-600 px-2 text-xs font-bold hover:bg-sky-500">
                    अपलोड
                    <input
                      type="file"
                      accept="audio/*"
                      className="hidden"
                      onChange={(e) => handleSingleUpload(e, 'popSfx')}
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.unlock();
                      soundEngine.playPop(config.popSfx?.dataUrl);
                    }}
                    className="flex min-h-[40px] px-2.5 items-center justify-center rounded-lg bg-amber-400/20 text-xs font-bold text-amber-200 cursor-pointer"
                  >
                    ऐका
                  </button>
                  {config.popSfx && (
                    <button
                      type="button"
                      onClick={() => onUpdateConfig({ ...config, popSfx: null })}
                      className="flex min-h-[40px] min-w-[36px] items-center justify-center rounded-lg bg-rose-500/25 text-rose-200 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>

              <div className="rounded-xl border border-purple-300/20 bg-[#1B0C38] p-3 space-y-2.5">
                <div className="flex items-center gap-1.5 text-xs font-bold text-purple-100">
                  <Volume2 className="h-4 w-4 text-amber-400" />
                  <span>विजयाचा आवाज</span>
                </div>
                <p className="truncate text-[11px] text-purple-300">
                  {config.winSfx ? config.winSfx.name : 'डीफॉल्ट सेलिब्रेशन'}
                </p>
                <div className="flex items-center gap-1.5">
                  <label className="flex min-h-[40px] flex-1 cursor-pointer items-center justify-center rounded-lg bg-amber-500 px-2 text-xs font-bold text-slate-950 hover:bg-amber-400">
                    अपलोड
                    <input
                      type="file"
                      accept="audio/*"
                      className="hidden"
                      onChange={(e) => handleSingleUpload(e, 'winSfx')}
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.unlock();
                      soundEngine.playWin(config.winSfx?.dataUrl);
                    }}
                    className="flex min-h-[40px] px-2.5 items-center justify-center rounded-lg bg-amber-400/20 text-xs font-bold text-amber-200 cursor-pointer"
                  >
                    ऐका
                  </button>
                  {config.winSfx && (
                    <button
                      type="button"
                      onClick={() => onUpdateConfig({ ...config, winSfx: null })}
                      className="flex min-h-[40px] min-w-[36px] items-center justify-center rounded-lg bg-rose-500/25 text-rose-200 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-purple-400/20 bg-[#2C1557] px-5 py-3.5">
          <button
            type="button"
            onClick={() => {
              stopAudioPreview();
              onResetAll();
            }}
            className="flex min-h-[44px] items-center gap-1.5 rounded-xl border border-rose-400/35 bg-rose-500/15 px-4 py-2 text-xs font-bold text-rose-200 hover:bg-rose-500/30 cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" />
            <span>सर्व डीफॉल्ट करा</span>
          </button>

          <button
            type="button"
            onClick={() => {
              stopAudioPreview();
              onClose();
            }}
            className="flex min-h-[44px] items-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-pink-500 px-6 py-2.5 text-sm font-extrabold text-slate-950 shadow-lg hover:brightness-110 active:scale-95 cursor-pointer"
          >
            <Check className="h-4 w-4" />
            <span>सेव्ह करा आणि खेळायला जा!</span>
          </button>
        </div>
      </div>
    </div>
  );
};
