import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Check,
  Code2,
  Download,
  Frame,
  Loader2,
  RotateCcw,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { DEFAULT_HOUSE_BLUEPRINT, normalizeBlueprint } from '../game/blueprint';
import type { FloorStyle, HouseBlueprint } from '../game/types';

interface HouseStudioModalProps {
  open: boolean;
  blueprint: HouseBlueprint;
  onClose: () => void;
  onApplyBlueprint: (next: HouseBlueprint, toastMessage?: string) => void;
  onResetDefault: () => void;
}

type StudioTab = 'ai' | 'photos' | 'editor';

interface StagedImage {
  id: string;
  name: string;
  mimeType: string;
  base64: string;
  previewUrl: string;
}

const FLOOR_LABELS: { id: FloorStyle; label: string }[] = [
  { id: 'amber_plank', label: 'Доска' },
  { id: 'parquet', label: 'Паркет' },
  { id: 'laminate', label: 'Ламинат' },
  { id: 'tile', label: 'Плитка' },
  { id: 'carpet', label: 'Ковёр' },
];

async function compressImageFile(
  file: File,
  maxDim = 1152,
  quality = 0.82,
): Promise<{ dataUrl: string; base64: string; mimeType: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Не удалось прочитать файл изображения'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Файл не является корректным изображением'));
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height, 1));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Не удалось обработать изображение'));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        const mimeType = 'image/jpeg';
        const dataUrl = canvas.toDataURL(mimeType, quality);
        const base64 = dataUrl.split(',')[1] ?? '';
        resolve({ dataUrl, base64, mimeType });
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export const HouseStudioModal: React.FC<HouseStudioModalProps> = ({
  open,
  blueprint,
  onClose,
  onApplyBlueprint,
  onResetDefault,
}) => {
  const [tab, setTab] = useState<StudioTab>('ai');
  const [stagedImages, setStagedImages] = useState<StagedImage[]>([]);
  const [description, setDescription] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiSummary, setAiSummary] = useState<string | null>(null);

  const [jsonText, setJsonText] = useState('');
  const [jsonError, setJsonError] = useState<string | null>(null);

  const aiFileInputRef = useRef<HTMLInputElement | null>(null);
  const jsonFileInputRef = useRef<HTMLInputElement | null>(null);

  // Keep JSON preview synced whenever blueprint updates (stripping bulky photo base64 for readability)
  useEffect(() => {
    if (!open) return;
    const compact: Record<string, unknown> = {
      ...blueprint,
      windowViewPhotoUrl: blueprint.windowViewPhotoUrl ? '(загружено фото окна)' : undefined,
      photoFrames: blueprint.photoFrames.map((pf) => ({
        ...pf,
        imageDataUrl: pf.imageDataUrl ? '(загружено фото)' : undefined,
      })),
    };
    setJsonText(JSON.stringify(compact, null, 2));
    setJsonError(null);
  }, [blueprint, open]);

  if (!open) return null;

  const handleStageAiFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setAiError(null);
    const remaining = Math.max(0, 5 - stagedImages.length);
    const chosen = Array.from(files).slice(0, remaining);
    if (chosen.length === 0) {
      setAiError('Можно прикрепить не более 5 фотографий за один раз.');
      return;
    }

    try {
      const processed: StagedImage[] = [];
      for (const file of chosen) {
        const res = await compressImageFile(file, 1152, 0.8);
        processed.push({
          id: `${file.name}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          name: file.name,
          mimeType: res.mimeType,
          base64: res.base64,
          previewUrl: res.dataUrl,
        });
      }
      setStagedImages((prev) => [...prev, ...processed]);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Ошибка чтения фотографии');
    }
  };

  const handleAnalyzeHouse = async () => {
    if (stagedImages.length === 0 && !description.trim()) {
      setAiError('Загрузите хотя бы 1 фотографию дома/плана или опишите комнаты текстом.');
      return;
    }
    setAnalyzing(true);
    setAiError(null);
    setAiSummary(null);

    try {
      const response = await fetch('/api/analyze-house', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          images: stagedImages.map((img) => ({ mimeType: img.mimeType, data: img.base64 })),
          description: description.trim(),
        }),
      });
      const payload = (await response.json()) as {
        blueprint?: unknown;
        summary?: string;
        error?: string;
      };
      if (!response.ok || !payload.blueprint) {
        throw new Error(payload.error || 'Не удалось проанализировать дом');
      }

      // Preserve existing user wall photos & window view when applying new AI colors/rooms
      const merged = normalizeBlueprint(payload.blueprint);
      merged.windowViewPhotoUrl = blueprint.windowViewPhotoUrl;
      merged.photoFrames = merged.photoFrames.map((frame) => {
        const existing = blueprint.photoFrames.find((pf) => pf.id === frame.id);
        return existing?.imageDataUrl ? { ...frame, imageDataUrl: existing.imageDataUrl } : frame;
      });

      const summary = payload.summary || 'Палитра, материалы и мебель обновлены по вашим данным.';
      setAiSummary(summary);
      onApplyBlueprint(merged, `Дом обновлён: ${merged.name}`);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Ошибка соединения с сервером анализа');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleFramePhotoUpload = async (slotId: string, file: File | null) => {
    if (!file) return;
    try {
      const res = await compressImageFile(file, 960, 0.82);
      if (slotId === 'window_view') {
        const next: HouseBlueprint = {
          ...blueprint,
          windowViewPhotoUrl: res.dataUrl,
        };
        onApplyBlueprint(next, 'Фото вида из окна установлено в 3D-сцене');
        return;
      }
      const next: HouseBlueprint = {
        ...blueprint,
        photoFrames: blueprint.photoFrames.map((pf) =>
          pf.id === slotId ? { ...pf, imageDataUrl: res.dataUrl } : pf,
        ),
      };
      onApplyBlueprint(next, 'Ваше фото размещено в рамке на стене');
    } catch {
      // Ignore corrupt file
    }
  };

  const handleClearFramePhoto = (slotId: string) => {
    if (slotId === 'window_view') {
      const next: HouseBlueprint = { ...blueprint };
      delete next.windowViewPhotoUrl;
      onApplyBlueprint(next, 'Стандартный пейзаж за окном восстановлен');
      return;
    }
    const next: HouseBlueprint = {
      ...blueprint,
      photoFrames: blueprint.photoFrames.map((pf) => {
        if (pf.id !== slotId) return pf;
        const copy = { ...pf };
        delete copy.imageDataUrl;
        return copy;
      }),
    };
    onApplyBlueprint(next, 'Стандартная картина возвращена в рамку');
  };

  const updateExteriorColor = (field: 'exteriorWallColor' | 'roofColor' | 'trimColor', val: string) => {
    const next: HouseBlueprint = { ...blueprint, [field]: val };
    onApplyBlueprint(next);
  };

  const updateRoomField = (
    roomId: string,
    patch: Partial<{ wallColor: string; floorStyle: FloorStyle; name: string }>,
  ) => {
    const next: HouseBlueprint = {
      ...blueprint,
      rooms: blueprint.rooms.map((r) => (r.id === roomId ? { ...r, ...patch } : r)),
    };
    onApplyBlueprint(next);
  };

  const handleApplyJson = () => {
    setJsonError(null);
    try {
      const parsed = JSON.parse(jsonText) as Record<string, unknown>;
      const normalized = normalizeBlueprint(parsed);
      // Preserve live photos if placeholder markers were kept in the editor text
      if (parsed.windowViewPhotoUrl === '(загружено фото окна)') {
        normalized.windowViewPhotoUrl = blueprint.windowViewPhotoUrl;
      }
      normalized.photoFrames = normalized.photoFrames.map((pf) => {
        const prev = blueprint.photoFrames.find((b) => b.id === pf.id);
        return !pf.imageDataUrl && prev?.imageDataUrl
          ? { ...pf, imageDataUrl: prev.imageDataUrl }
          : pf;
      });
      onApplyBlueprint(normalized, 'JSON-схема дома применена');
    } catch {
      setJsonError('Ошибка синтаксиса JSON. Проверьте кавычки и запятые.');
    }
  };

  const handleDownloadJson = () => {
    const blob = new Blob([JSON.stringify(blueprint, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'moy-dom-blueprint.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleUploadJsonFile = async (file: File | null) => {
    if (!file) return;
    setJsonError(null);
    try {
      const txt = await file.text();
      const parsed = JSON.parse(txt);
      const normalized = normalizeBlueprint(parsed);
      onApplyBlueprint(normalized, `Загружена схема «${normalized.name}»`);
    } catch {
      setJsonError('Не удалось прочитать JSON-файл схемы дома.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(12, 13, 16, 0.78)' }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="house-studio-title"
    >
      <div className="w-full max-w-2xl max-h-[88vh] flex flex-col rounded-2xl bg-[#1c1f24] border border-white/12 shadow-2xl text-[#f4f1ea] overflow-hidden">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 px-6 pt-5 pb-4 border-b border-white/10">
          <div>
            <h2 id="house-studio-title" className="text-lg font-semibold tracking-tight">
              Мой дом — фото, схема и отделка
            </h2>
            <p className="text-xs text-[#b5b0a6] mt-0.5">
              Перенесите атмосферу своего дома без Blender: по фото, картинам на стенах или JSON-схеме
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть студию дома"
            className="p-2 rounded-lg text-[#b5b0a6] hover:text-white hover:bg-white/8 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Clean 3-Tab Switcher */}
        <div className="flex items-center gap-1.5 px-6 pt-3 pb-3 bg-[#17191d] border-b border-white/8 overflow-x-auto">
          <button
            type="button"
            onClick={() => setTab('ai')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              tab === 'ai'
                ? 'bg-[#d9823b] text-[#171614] font-semibold'
                : 'text-[#d4cfc5] hover:text-white hover:bg-white/6'
            }`}
          >
            <Camera className="w-3.5 h-3.5" aria-hidden="true" />
            Фото и план (ИИ)
          </button>
          <button
            type="button"
            onClick={() => setTab('photos')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              tab === 'photos'
                ? 'bg-[#d9823b] text-[#171614] font-semibold'
                : 'text-[#d4cfc5] hover:text-white hover:bg-white/6'
            }`}
          >
            <Frame className="w-3.5 h-3.5" aria-hidden="true" />
            Фото на стены и окно
          </button>
          <button
            type="button"
            onClick={() => setTab('editor')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              tab === 'editor'
                ? 'bg-[#d9823b] text-[#171614] font-semibold'
                : 'text-[#d4cfc5] hover:text-white hover:bg-white/6'
            }`}
          >
            <Code2 className="w-3.5 h-3.5" aria-hidden="true" />
            Комнаты и JSON
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {tab === 'ai' && (
            <>
              <div>
                <label className="block text-xs font-medium text-[#d4cfc5] mb-2">
                  1. Загрузите 1–5 фото комнат, фасада или набросок плана
                </label>
                <div
                  onClick={() => aiFileInputRef.current?.click()}
                  className="rounded-xl border border-dashed border-white/20 hover:border-[#e59a54]/70 bg-[#14161a] px-5 py-5 text-center cursor-pointer transition-colors"
                >
                  <Upload className="w-6 h-6 text-[#e59a54] mx-auto mb-2" aria-hidden="true" />
                  <div className="text-xs sm:text-sm font-medium text-[#f4f1ea]">
                    Нажмите, чтобы выбрать фотографии со смартфона или ПК
                  </div>
                  <div className="text-[11px] text-[#9c988e] mt-1">
                    JPG, PNG, WEBP · автоматически сжимаются перед анализом
                  </div>
                  <input
                    ref={aiFileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                    className="hidden"
                    onChange={(e) => {
                      void handleStageAiFiles(e.target.files);
                      e.target.value = '';
                    }}
                  />
                </div>

                {stagedImages.length > 0 && (
                  <div className="grid grid-cols-3 sm:grid-cols-5 gap-2 mt-3">
                    {stagedImages.map((img) => (
                      <div
                        key={img.id}
                        className="relative group rounded-lg overflow-hidden border border-white/12 aspect-square bg-[#121417]"
                      >
                        <img
                          src={img.previewUrl}
                          alt={img.name}
                          className="w-full h-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setStagedImages((prev) => prev.filter((item) => item.id !== img.id))
                          }
                          aria-label={`Удалить ${img.name}`}
                          className="absolute top-1 right-1 p-1 rounded bg-black/75 text-white hover:bg-red-600 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <label
                  htmlFor="house-notes-input"
                  className="block text-xs font-medium text-[#d4cfc5] mb-2"
                >
                  2. Короткое описание вашего дома (можно использовать и без фото)
                </label>
                <textarea
                  id="house-notes-input"
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Например: деревянный светлый фасад, тёмно-зелёная крыша, в гостиной бежевые стены, дубовый паркет и терракотовый диван, на кухне светлая плитка..."
                  className="w-full rounded-xl bg-[#14161a] border border-white/12 px-3.5 py-2.5 text-xs sm:text-sm text-[#f4f1ea] placeholder-[#7d7970] focus:outline-none focus:border-[#e59a54]"
                />
              </div>

              {aiError && (
                <div className="rounded-lg bg-red-950/60 border border-red-500/40 px-3.5 py-2.5 text-xs text-red-200">
                  {aiError}
                </div>
              )}

              {aiSummary && (
                <div className="rounded-lg bg-emerald-950/50 border border-emerald-500/40 px-3.5 py-2.5 text-xs text-emerald-100 flex items-start gap-2">
                  <Check className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span>{aiSummary}</span>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <button
                  type="button"
                  disabled={analyzing}
                  onClick={() => void handleAnalyzeHouse()}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#d9823b] hover:bg-[#e5924c] disabled:opacity-60 text-[#171614] font-semibold text-xs sm:text-sm transition-colors cursor-pointer"
                >
                  {analyzing ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Анализируем палитру и комнаты...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      Распознать и пересобрать дом
                    </>
                  )}
                </button>
                <span className="text-[11px] text-[#9c988e]">
                  Все изменения сохраняются локально в браузере
                </span>
              </div>
            </>
          )}

          {tab === 'photos' && (
            <div className="space-y-4">
              <p className="text-xs text-[#c7c2b8] leading-relaxed">
                Загрузите реальные фотографии ваших картин, семейных рамок или реальный вид из окна
                вашего дома — они сразу появятся прямо на 3D-стенах и за окном спальни.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {blueprint.photoFrames.map((frame) => (
                  <div
                    key={frame.id}
                    className="rounded-xl bg-[#15171b] border border-white/10 p-3 flex flex-col justify-between gap-3"
                  >
                    <div>
                      <div className="text-xs font-semibold text-[#f4f1ea] mb-2">{frame.label}</div>
                      <div className="aspect-[4/3] rounded-lg overflow-hidden bg-[#22252b] border border-white/8 flex items-center justify-center">
                        {frame.imageDataUrl ? (
                          <img
                            src={frame.imageDataUrl}
                            alt={frame.label}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <span className="text-[11px] text-[#8c887f] text-center px-2">
                            Стандартная картина
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <label className="flex-1 text-center px-2.5 py-1.5 rounded-md bg-[#282c33] hover:bg-[#333842] text-xs font-medium text-[#f4f1ea] cursor-pointer transition-colors">
                        Выбрать фото
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          className="hidden"
                          onChange={(e) => {
                            void handleFramePhotoUpload(frame.id, e.target.files?.[0] ?? null);
                            e.target.value = '';
                          }}
                        />
                      </label>
                      {frame.imageDataUrl && (
                        <button
                          type="button"
                          onClick={() => handleClearFramePhoto(frame.id)}
                          aria-label={`Сбросить ${frame.label}`}
                          className="p-1.5 rounded-md bg-[#282c33] hover:bg-red-900/60 text-[#c7c2b8] hover:text-white transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}

                {/* Rear window real vista photo */}
                <div className="rounded-xl bg-[#15171b] border border-white/10 p-3 flex flex-col justify-between gap-3">
                  <div>
                    <div className="text-xs font-semibold text-[#f4f1ea] mb-2">Вид за окном</div>
                    <div className="aspect-[4/3] rounded-lg overflow-hidden bg-[#22252b] border border-white/8 flex items-center justify-center">
                      {blueprint.windowViewPhotoUrl ? (
                        <img
                          src={blueprint.windowViewPhotoUrl}
                          alt="Вид за окном"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span className="text-[11px] text-[#8c887f] text-center px-2">
                          3D-сад и холмы
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <label className="flex-1 text-center px-2.5 py-1.5 rounded-md bg-[#282c33] hover:bg-[#333842] text-xs font-medium text-[#f4f1ea] cursor-pointer transition-colors">
                      Выбрать фото
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="hidden"
                        onChange={(e) => {
                          void handleFramePhotoUpload('window_view', e.target.files?.[0] ?? null);
                          e.target.value = '';
                        }}
                      />
                    </label>
                    {blueprint.windowViewPhotoUrl && (
                      <button
                        type="button"
                        onClick={() => handleClearFramePhoto('window_view')}
                        aria-label="Сбросить вид из окна"
                        className="p-1.5 rounded-md bg-[#282c33] hover:bg-red-900/60 text-[#c7c2b8] hover:text-white transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === 'editor' && (
            <div className="space-y-5">
              {/* Exterior Palette Quick Controls */}
              <div className="rounded-xl bg-[#15171b] border border-white/10 p-4">
                <div className="text-xs font-semibold text-[#f4f1ea] mb-3">Фасад и кровля</div>
                <div className="grid grid-cols-3 gap-3">
                  <label className="flex items-center justify-between gap-2 rounded-lg bg-[#1e2127] px-3 py-2 border border-white/8 cursor-pointer">
                    <span className="text-xs text-[#d4cfc5]">Фасад</span>
                    <input
                      type="color"
                      value={blueprint.exteriorWallColor}
                      onChange={(e) => updateExteriorColor('exteriorWallColor', e.target.value)}
                      className="w-6 h-6 rounded border-0 bg-transparent cursor-pointer"
                    />
                  </label>
                  <label className="flex items-center justify-between gap-2 rounded-lg bg-[#1e2127] px-3 py-2 border border-white/8 cursor-pointer">
                    <span className="text-xs text-[#d4cfc5]">Крыша</span>
                    <input
                      type="color"
                      value={blueprint.roofColor}
                      onChange={(e) => updateExteriorColor('roofColor', e.target.value)}
                      className="w-6 h-6 rounded border-0 bg-transparent cursor-pointer"
                    />
                  </label>
                  <label className="flex items-center justify-between gap-2 rounded-lg bg-[#1e2127] px-3 py-2 border border-white/8 cursor-pointer">
                    <span className="text-xs text-[#d4cfc5]">Дерево</span>
                    <input
                      type="color"
                      value={blueprint.trimColor}
                      onChange={(e) => updateExteriorColor('trimColor', e.target.value)}
                      className="w-6 h-6 rounded border-0 bg-transparent cursor-pointer"
                    />
                  </label>
                </div>
              </div>

              {/* Per-room wall color & floor finish */}
              <div className="space-y-2.5">
                <div className="text-xs font-semibold text-[#f4f1ea]">Отделка комнат</div>
                {blueprint.rooms.map((room) => (
                  <div
                    key={room.id}
                    className="rounded-xl bg-[#15171b] border border-white/10 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3">
                      <input
                        type="color"
                        aria-label={`Цвет стен: ${room.name}`}
                        value={room.wallColor}
                        onChange={(e) => updateRoomField(room.id, { wallColor: e.target.value })}
                        className="w-7 h-7 rounded border-0 bg-transparent cursor-pointer shrink-0"
                      />
                      <div>
                        <div className="text-xs font-semibold text-[#f4f1ea]">{room.name}</div>
                        <div className="text-[11px] text-[#9c988e]">Цвет стен: {room.wallColor}</div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1">
                      {FLOOR_LABELS.map((fl) => {
                        const active = room.floorStyle === fl.id;
                        return (
                          <button
                            key={fl.id}
                            type="button"
                            onClick={() => updateRoomField(room.id, { floorStyle: fl.id })}
                            className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer ${
                              active
                                ? 'bg-[#f4f1ea] text-[#171614] font-semibold'
                                : 'bg-[#22252c] text-[#c7c2b8] hover:text-white'
                            }`}
                          >
                            {fl.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>

              {/* Raw Blueprint JSON Import / Export */}
              <div className="rounded-xl bg-[#15171b] border border-white/10 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#f4f1ea]">
                    Модульная JSON-схема дома
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleDownloadJson}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#262a31] hover:bg-[#323740] text-[11px] text-[#e5e0d5] cursor-pointer"
                    >
                      <Download className="w-3 h-3" />
                      Скачать .json
                    </button>
                    <button
                      type="button"
                      onClick={() => jsonFileInputRef.current?.click()}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#262a31] hover:bg-[#323740] text-[11px] text-[#e5e0d5] cursor-pointer"
                    >
                      <Upload className="w-3 h-3" />
                      Загрузить .json
                    </button>
                    <input
                      ref={jsonFileInputRef}
                      type="file"
                      accept=".json,application/json"
                      className="hidden"
                      onChange={(e) => {
                        void handleUploadJsonFile(e.target.files?.[0] ?? null);
                        e.target.value = '';
                      }}
                    />
                  </div>
                </div>

                <textarea
                  rows={6}
                  value={jsonText}
                  onChange={(e) => setJsonText(e.target.value)}
                  spellCheck={false}
                  className="w-full rounded-lg bg-[#101215] border border-white/10 p-3 font-mono text-[11px] text-[#d4cfc5] focus:outline-none focus:border-[#e59a54]"
                />

                {jsonError && <div className="text-xs text-red-300">{jsonError}</div>}

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={handleApplyJson}
                    className="px-4 py-1.5 rounded-lg bg-[#d9823b] hover:bg-[#e5924c] text-[#171614] font-semibold text-xs transition-colors cursor-pointer"
                  >
                    Применить JSON
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onResetDefault();
                      setAiSummary(null);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-transparent hover:bg-white/6 text-[#b5b0a6] hover:text-white text-xs border border-white/10 transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Сбросить к стандарту ({DEFAULT_HOUSE_BLUEPRINT.rooms.length} комнаты)
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
