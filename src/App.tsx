import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Pause,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { ArchitectureModal } from './components/ArchitectureModal';
import { BottomDock } from './components/BottomDock';
import { HouseStudioModal } from './components/HouseStudioModal';
import { PauseModal } from './components/PauseModal';
import { TitleScreen } from './components/TitleScreen';
import { DEFAULT_HOUSE_BLUEPRINT, normalizeBlueprint } from './game/blueprint';
import type {
  CameraMode,
  GamePhase,
  HouseBlueprint,
  HudSnapshot,
  Season,
  TimeOfDay,
  WallCutawayMode,
} from './game/types';
import { HouseEngine } from './scene/HouseEngine';

const STORAGE_KEY = 'moy-dom-blueprint-v17-extended-facade';

function loadSavedBlueprint(): HouseBlueprint {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_HOUSE_BLUEPRINT;
    return normalizeBlueprint(JSON.parse(raw));
  } catch {
    return DEFAULT_HOUSE_BLUEPRINT;
  }
}

const INITIAL_HUD: HudSnapshot = {
  zoneId: 'front_yard',
  zoneName: 'Двор у красного забора и ворот',
  isIndoor: false,
  nearbyHotspot: null,
  hoveredHotspot: null,
  hotspots: [],
  playerX: -7.1,
  playerZ: 7.6,
};

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<HouseEngine | null>(null);

  const [blueprint, setBlueprint] = useState<HouseBlueprint>(() => loadSavedBlueprint());
  const initialBlueprintRef = useRef<HouseBlueprint>(blueprint);

  const [phase, setPhase] = useState<GamePhase>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('autostart') === '1' ? 'playing' : 'title';
  });
  const [cameraMode, setCameraMode] = useState<CameraMode>('third');
  const [cutawayMode, setCutawayMode] = useState<WallCutawayMode>('auto');
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay>('day');
  const [season, setSeason] = useState<Season>('winter');
  const [muted, setMuted] = useState(false);
  const [dockCollapsed, setDockCollapsed] = useState(false);

  const [studioOpen, setStudioOpen] = useState(false);
  const [archOpen, setArchOpen] = useState(false);
  const [objectsMenuOpen, setObjectsMenuOpen] = useState(false);
  const objectsMenuRef = useRef<HTMLDivElement | null>(null);

  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current !== null) {
      clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 3200);
  }, []);

  // Sync game state to document.body.dataset.state
  useEffect(() => {
    document.body.dataset.state = phase;
  }, [phase]);

  // Mount Three.js engine once cleanly (never torn down by HUD or blueprint updates)
  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    const engine = new HouseEngine(mount, initialBlueprintRef.current, {
      onHudUpdate: (snapshot) => setHud(snapshot),
      onActionToast: (message) => showToast(message),
    });
    engineRef.current = engine;
    (window as unknown as { __houseEngine?: HouseEngine }).__houseEngine = engine;

    if (new URLSearchParams(window.location.search).get('autostart') === '1') {
      engine.setPhase('playing', false);
    }

    return () => {
      delete (window as unknown as { __houseEngine?: HouseEngine }).__houseEngine;
      engine.dispose();
      engineRef.current = null;
      if (toastTimerRef.current !== null) {
        clearTimeout(toastTimerRef.current);
      }
    };
  }, [showToast]);

  // Block 3D engine keyboard/pointer/wheel while modal dialogs are open
  useEffect(() => {
    engineRef.current?.setInputBlocked(studioOpen || archOpen);
  }, [studioOpen, archOpen]);

  // Close Objects dropdown when clicking outside
  useEffect(() => {
    if (!objectsMenuOpen) return;
    const onOutsidePointer = (e: PointerEvent) => {
      if (objectsMenuRef.current && !objectsMenuRef.current.contains(e.target as Node)) {
        setObjectsMenuOpen(false);
      }
    };
    document.addEventListener('pointerdown', onOutsidePointer);
    return () => document.removeEventListener('pointerdown', onOutsidePointer);
  }, [objectsMenuOpen]);

  const handleStart = useCallback(() => {
    setPhase('playing');
    engineRef.current?.setPhase('playing', true);
  }, []);

  const handleCameraChange = useCallback((mode: CameraMode) => {
    setCameraMode(mode);
    engineRef.current?.setCameraMode(mode);
  }, []);

  const handleCutawayChange = useCallback((mode: WallCutawayMode) => {
    setCutawayMode(mode);
    engineRef.current?.setCutawayMode(mode);
  }, []);

  const handleTimeChange = useCallback((tod: TimeOfDay) => {
    setTimeOfDay(tod);
    engineRef.current?.setTimeOfDay(tod);
  }, []);

  const handleSeasonChange = useCallback((nextSeason: Season) => {
    setSeason(nextSeason);
    engineRef.current?.setSeason(nextSeason);
  }, []);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      engineRef.current?.setMuted(next);
      return next;
    });
  }, []);

  const handleApplyBlueprint = useCallback(
    (next: HouseBlueprint, toastMessage?: string) => {
      const clean = normalizeBlueprint(next);
      setBlueprint(clean);
      engineRef.current?.applyBlueprint(clean);
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(clean));
      } catch {
        // Ignore storage quota warnings on very large images
      }
      if (toastMessage) {
        showToast(toastMessage);
      }
    },
    [showToast],
  );

  const handleResetDefault = useCallback(() => {
    setBlueprint(DEFAULT_HOUSE_BLUEPRINT);
    engineRef.current?.applyBlueprint(DEFAULT_HOUSE_BLUEPRINT);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
    showToast('Восстановлен стандартный уютный дом (3 комнаты и сад)');
  }, [showToast]);

  const handleHotspotAction = useCallback((id: string) => {
    engineRef.current?.interactOrWalkToHotspot(id);
    setObjectsMenuOpen(false);
  }, []);

  // Global keyboard shortcuts (Enter/Space on Title, 1/2/3 cameras, M mute, H dock, Esc/P pause)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (phase === 'title') {
        if ((e.code === 'Enter' || e.code === 'Space') && !studioOpen && !archOpen) {
          e.preventDefault();
          handleStart();
        }
        return;
      }

      if (e.code === 'Escape') {
        if (studioOpen) {
          setStudioOpen(false);
          return;
        }
        if (archOpen) {
          setArchOpen(false);
          return;
        }
        if (objectsMenuOpen) {
          setObjectsMenuOpen(false);
          return;
        }
        setPhase((prev) => {
          const next = prev === 'paused' ? 'playing' : 'paused';
          engineRef.current?.setPhase(next);
          return next;
        });
        return;
      }

      if (studioOpen || archOpen) return;

      if (e.code === 'KeyP') {
        setPhase((prev) => {
          const next = prev === 'paused' ? 'playing' : 'paused';
          engineRef.current?.setPhase(next);
          return next;
        });
      } else if (phase === 'playing') {
        if (e.code === 'Digit1') handleCameraChange('first');
        else if (e.code === 'Digit2') handleCameraChange('third');
        else if (e.code === 'Digit3') handleCameraChange('isometric');
        else if (e.code === 'KeyM') handleToggleMute();
        else if (e.code === 'KeyH') setDockCollapsed((prev) => !prev);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    phase,
    studioOpen,
    archOpen,
    objectsMenuOpen,
    handleStart,
    handleCameraChange,
    handleToggleMute,
  ]);

  const focusedHotspot = hud.hoveredHotspot ?? hud.nearbyHotspot;

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#18191b]">
      {/* Isolated WebGL canvas mount — never re-renders on HUD state changes */}
      <div
        ref={canvasMountRef}
        data-testid="three-viewport"
        className="fixed inset-0 w-full h-full"
      />

      {/* Title Screen */}
      {phase === 'title' && (
        <TitleScreen
          houseName={blueprint.name}
          onStart={handleStart}
          onOpenStudio={() => setStudioOpen(true)}
        />
      )}

      {/* Playing HUD (Minimalist perimeter clusters, >= 85% unobstructed 3D viewport) */}
      {phase === 'playing' && (
        <div className="fixed inset-0 z-20 pointer-events-none">
          {/* Top-Left Minimal Zone Readout */}
          <div
            className="pointer-events-auto fixed top-3 left-3 sm:top-4 sm:left-4 px-3 py-2 sm:px-4 sm:py-2.5 rounded-xl border border-white/10 max-w-[168px] sm:max-w-xs"
            style={{ backgroundColor: 'rgba(22, 24, 27, 0.86)' }}
          >
            <div className="text-xs sm:text-sm font-semibold text-[#f7f4ed] leading-tight truncate">
              {hud.zoneName}
            </div>
            <div className="text-[11px] sm:text-xs text-[#b5b0a6] mt-0.5 flex items-center gap-1.5 truncate">
              <span>{season === 'summer' ? 'Лето' : 'Зима'}</span>
              <span aria-hidden="true">·</span>
              <span>{timeOfDay === 'day' ? 'День' : 'Вечер'}</span>
            </div>
          </div>

          {/* Top-Right Compact Utility Controls */}
          <div className="pointer-events-auto fixed top-3 right-3 sm:top-4 sm:right-4 flex items-center gap-1.5 sm:gap-2">
            <div className="relative" ref={objectsMenuRef}>
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  setObjectsMenuOpen((prev) => !prev);
                }}
                aria-expanded={objectsMenuOpen}
                aria-label="Двери и интерактивные объекты дома"
                className="inline-flex items-center justify-center gap-1.5 h-10 w-10 sm:w-auto sm:px-3 rounded-lg border border-white/12 text-xs font-medium text-[#f4f1ea] hover:bg-[#2a2e35] transition-colors cursor-pointer whitespace-nowrap"
                style={{ backgroundColor: 'rgba(22, 24, 27, 0.88)' }}
              >
                <Sparkles className="w-4 h-4 sm:w-3.5 sm:h-3.5 text-[#e59a54]" aria-hidden="true" />
                <span className="hidden sm:inline">Объекты</span>
              </button>

              {objectsMenuOpen && (
                <div
                  className="fixed top-16 left-3 right-3 sm:absolute sm:top-auto sm:left-auto sm:right-0 sm:mt-2 sm:w-64 rounded-xl border border-white/12 shadow-2xl p-1.5 max-h-[65vh] overflow-y-auto z-30"
                  style={{ backgroundColor: 'rgba(22, 24, 27, 0.96)' }}
                >
                  {hud.hotspots.map((hs) => {
                    const statusLabel =
                      hs.kind === 'door'
                        ? hs.active
                          ? 'Открыта'
                          : 'Закрыта'
                        : hs.active
                          ? 'Вкл'
                          : 'Выкл';
                    return (
                      <button
                        key={hs.id}
                        type="button"
                        onClick={() => handleHotspotAction(hs.id)}
                        className="w-full text-left px-3 py-2 rounded-lg hover:bg-white/8 transition-colors cursor-pointer flex items-center justify-between gap-2"
                      >
                        <div>
                          <div className="text-xs font-medium text-[#f4f1ea]">{hs.name}</div>
                          <div className="text-[11px] text-[#9c988e]">{hs.room}</div>
                        </div>
                        <span className="text-[11px] text-[#e59a54] font-medium whitespace-nowrap">
                          {statusLabel}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                setArchOpen(true);
              }}
              aria-label="Как перенести свой дом без Blender"
              title="Пайплайн переноса дома"
              className="w-10 h-10 rounded-lg border border-white/12 flex items-center justify-center text-[#d8d3c9] hover:text-white hover:bg-[#2a2e35] transition-colors cursor-pointer"
              style={{ backgroundColor: 'rgba(22, 24, 27, 0.88)' }}
            >
              <BookOpen className="w-4 h-4" />
            </button>

            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                handleToggleMute();
              }}
              aria-label={muted ? 'Включить звук' : 'Выключить звук'}
              title={muted ? 'Включить звук (M)' : 'Выключить звук (M)'}
              className="w-10 h-10 rounded-lg border border-white/12 flex items-center justify-center text-[#d8d3c9] hover:text-white hover:bg-[#2a2e35] transition-colors cursor-pointer"
              style={{ backgroundColor: 'rgba(22, 24, 27, 0.88)' }}
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>

            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                setPhase('paused');
                engineRef.current?.setPhase('paused');
              }}
              aria-label="Пауза"
              title="Пауза (Esc)"
              className="w-10 h-10 rounded-lg border border-white/12 flex items-center justify-center text-[#d8d3c9] hover:text-white hover:bg-[#2a2e35] transition-colors cursor-pointer"
              style={{ backgroundColor: 'rgba(22, 24, 27, 0.88)' }}
            >
              <Pause className="w-4 h-4" />
            </button>
          </div>

          {/* Subtle Action Feedback Toast */}
          {toast && (
            <div
              role="status"
              aria-live="polite"
              className="fixed top-16 sm:top-4 left-1/2 -translate-x-1/2 px-4 py-2 rounded-lg border border-white/12 text-xs font-medium text-[#f7f4ed] shadow-xl whitespace-nowrap max-w-[92vw] truncate"
              style={{ backgroundColor: 'rgba(24, 25, 29, 0.92)' }}
            >
              {toast}
            </div>
          )}

          {/* Collapsible Bottom Control Dock (includes stacked hotspot prompt for zero mobile overlap) */}
          <BottomDock
            cameraMode={cameraMode}
            cutawayMode={cutawayMode}
            timeOfDay={timeOfDay}
            season={season}
            collapsed={dockCollapsed}
            focusedHotspot={!studioOpen && !archOpen ? focusedHotspot : null}
            onHotspotAction={handleHotspotAction}
            onCameraChange={handleCameraChange}
            onCutawayChange={handleCutawayChange}
            onTimeChange={handleTimeChange}
            onSeasonChange={handleSeasonChange}
            onOpenStudio={() => setStudioOpen(true)}
            onToggleCollapse={() => setDockCollapsed((prev) => !prev)}
          />
        </div>
      )}

      {/* Modals */}
      <HouseStudioModal
        open={studioOpen}
        blueprint={blueprint}
        onClose={() => setStudioOpen(false)}
        onApplyBlueprint={handleApplyBlueprint}
        onResetDefault={handleResetDefault}
      />

      <ArchitectureModal
        open={archOpen}
        blueprint={blueprint}
        currentZoneId={hud.zoneId}
        onClose={() => setArchOpen(false)}
      />

      <PauseModal
        open={phase === 'paused'}
        zoneName={hud.zoneName}
        onResume={() => {
          setPhase('playing');
          engineRef.current?.setPhase('playing');
        }}
        onOpenStudio={() => setStudioOpen(true)}
        onBackToTitle={() => {
          setPhase('title');
          engineRef.current?.setPhase('title');
        }}
      />
    </div>
  );
}
