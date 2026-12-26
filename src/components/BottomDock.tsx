import React from 'react';
import {
  ChevronDown,
  ChevronUp,
  Home,
  Layers,
  Moon,
  Snowflake,
  Sun,
  Trees,
} from 'lucide-react';
import type { CameraMode, HotspotInfo, Season, TimeOfDay, WallCutawayMode } from '../game/types';

interface BottomDockProps {
  cameraMode: CameraMode;
  cutawayMode: WallCutawayMode;
  timeOfDay: TimeOfDay;
  season: Season;
  collapsed: boolean;
  focusedHotspot?: HotspotInfo | null;
  onHotspotAction?: (id: string) => void;
  onCameraChange: (mode: CameraMode) => void;
  onCutawayChange: (mode: WallCutawayMode) => void;
  onTimeChange: (tod: TimeOfDay) => void;
  onSeasonChange: (season: Season) => void;
  onOpenStudio: () => void;
  onToggleCollapse: () => void;
}

const CAMERA_OPTIONS: { id: CameraMode; label: string; keyHint: string }[] = [
  { id: 'first', label: '1-е лицо', keyHint: '1' },
  { id: 'third', label: '3-е лицо', keyHint: '2' },
  { id: 'isometric', label: 'Изометрия', keyHint: '3' },
];

export const BottomDock: React.FC<BottomDockProps> = ({
  cameraMode,
  cutawayMode,
  timeOfDay,
  season,
  collapsed,
  focusedHotspot,
  onHotspotAction,
  onCameraChange,
  onCutawayChange,
  onTimeChange,
  onSeasonChange,
  onOpenStudio,
  onToggleCollapse,
}) => {
  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center max-w-[96vw] pointer-events-none">
      {/* Contextual Interactive Hotspot Prompt stacked cleanly above dock so it never overlaps on narrow screens */}
      {focusedHotspot && onHotspotAction && (
        <button
          type="button"
          onClick={(e) => {
            e.currentTarget.blur();
            onHotspotAction(focusedHotspot.id);
          }}
          className="pointer-events-auto mb-2 flex items-center gap-2 max-w-[92vw] px-3.5 py-2 rounded-xl border border-[#e59a54]/50 text-xs sm:text-sm font-medium text-[#f7f4ed] shadow-xl hover:bg-[#2a2722] transition-colors cursor-pointer"
          style={{ backgroundColor: 'rgba(24, 25, 29, 0.92)' }}
        >
          <span className="font-semibold text-[#e59a54] truncate">{focusedHotspot.name}</span>
          <span aria-hidden="true" className="text-white/30 shrink-0">
            ·
          </span>
          <span className="whitespace-nowrap shrink-0">
            {focusedHotspot.active ? focusedHotspot.activeLabel : focusedHotspot.actionLabel}
          </span>
          <span className="font-mono-num text-[11px] text-[#a8a399] shrink-0">[E]</span>
        </button>
      )}

      {/* Collapse / Expand tab for Zen / Cinema mode */}
      <button
        type="button"
        onClick={(e) => {
          e.currentTarget.blur();
          onToggleCollapse();
        }}
        aria-label={collapsed ? 'Показать панель управления' : 'Скрыть панель управления'}
        className="pointer-events-auto inline-flex items-center gap-1.5 px-3 py-1 mb-1.5 rounded-md text-xs font-medium text-[#d8d3c9] hover:text-white border border-white/10 transition-colors cursor-pointer whitespace-nowrap"
        style={{ backgroundColor: 'rgba(22, 24, 27, 0.88)' }}
      >
        {collapsed ? (
          <>
            <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
            Панель
          </>
        ) : (
          <>
            <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
            Скрыть
          </>
        )}
      </button>

      {/* Unified Architectural Control Dock */}
      {!collapsed && (
        <div
          className="pointer-events-auto flex flex-wrap sm:flex-nowrap items-center justify-center gap-1.5 sm:gap-2.5 px-2.5 sm:px-3 py-2 rounded-xl border border-white/12 shadow-2xl"
          style={{ backgroundColor: 'rgba(22, 24, 27, 0.92)' }}
        >
          {/* Camera Mode Segmented Control */}
          <div
            className="flex items-center gap-1 p-1 rounded-lg bg-[#141619] border border-white/6"
            role="group"
            aria-label="Режим камеры"
          >
            {CAMERA_OPTIONS.map((opt) => {
              const active = cameraMode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onCameraChange(opt.id);
                  }}
                  aria-pressed={active}
                  className={`px-2.5 sm:px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#d9823b] text-[#171614] font-semibold'
                      : 'text-[#d4cfc5] hover:text-white hover:bg-white/6'
                  }`}
                >
                  {opt.label}
                  <span
                    className={`hidden md:inline ml-1.5 text-[10px] font-mono-num ${
                      active ? 'text-[#171614]/75' : 'text-[#8c887f]'
                    }`}
                  >
                    {opt.keyHint}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Wall Cutaway Toggle (only visible in Isometric mode) */}
          {cameraMode === 'isometric' && (
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onCutawayChange(cutawayMode === 'auto' ? 'full' : 'auto');
              }}
              aria-pressed={cutawayMode === 'auto'}
              title="Автоматический срез ближних стен в изометрии"
              className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                cutawayMode === 'auto'
                  ? 'bg-[#f4f1ea] text-[#171614] border-[#f4f1ea] font-semibold'
                  : 'bg-[#23262c] text-[#f4f1ea] border-white/10 hover:bg-[#2d3138]'
              }`}
            >
              <Layers className="w-3.5 h-3.5" aria-hidden="true" />
              {cutawayMode === 'auto' ? 'Срез стен' : 'Полные стены'}
            </button>
          )}

          <div className="hidden sm:block w-px h-6 bg-white/10" aria-hidden="true" />

          {/* Lighting: Day / Cozy Evening */}
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onTimeChange(timeOfDay === 'day' ? 'evening' : 'day');
            }}
            aria-label={timeOfDay === 'day' ? 'Переключить на уютный вечер' : 'Переключить на день'}
            className="inline-flex items-center gap-1 px-2 sm:px-3 py-1.5 sm:py-2 rounded-lg bg-[#23262c] hover:bg-[#2d3138] text-xs font-medium text-[#f4f1ea] border border-white/8 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            {timeOfDay === 'day' ? (
              <>
                <Sun className="w-3.5 h-3.5 text-[#e59a54]" aria-hidden="true" />
                День
              </>
            ) : (
              <>
                <Moon className="w-3.5 h-3.5 text-[#9eb9e8]" aria-hidden="true" />
                Вечер
              </>
            )}
          </button>

          {/* Season: Summer / Winter */}
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onSeasonChange(season === 'summer' ? 'winter' : 'summer');
            }}
            aria-label={season === 'summer' ? 'Включить зимний сезон' : 'Включить летний сезон'}
            className="inline-flex items-center gap-1 px-2 sm:px-3 py-1.5 sm:py-2 rounded-lg bg-[#23262c] hover:bg-[#2d3138] text-xs font-medium text-[#f4f1ea] border border-white/8 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            {season === 'summer' ? (
              <>
                <Trees className="w-3.5 h-3.5 text-[#7cc27a]" aria-hidden="true" />
                Лето
              </>
            ) : (
              <>
                <Snowflake className="w-3.5 h-3.5 text-[#9fd4ff]" aria-hidden="true" />
                Зима
              </>
            )}
          </button>

          {/* My Home Photo / Blueprint Studio CTA */}
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenStudio();
            }}
            className="inline-flex items-center gap-1 px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-lg bg-[#2c3138] hover:bg-[#383e47] text-xs font-medium text-[#f4f1ea] border border-[#e59a54]/45 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Home className="w-3.5 h-3.5 text-[#e59a54]" aria-hidden="true" />
            Мой дом
          </button>
        </div>
      )}
    </div>
  );
};
