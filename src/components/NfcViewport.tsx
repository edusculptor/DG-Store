import { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Layers,
  Palette,
  Smartphone,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { HEADER_COLOR_SWATCHES } from '../data/catalog';
import { NfcStudioScene } from '../three/NfcStudioScene';
import { FINISH_SPECS } from '../three/textures';
import {
  CameraPresetId,
  CardPersonalization,
  FinishId,
  FormFactorId,
} from '../three/types';

interface NfcViewportProps {
  finish: FinishId;
  formFactor: FormFactorId;
  personalization: CardPersonalization;
  exploded: number;
  cameraPreset: CameraPresetId;
  tapSignal: number;
  onFinishChange: (finish: FinishId) => void;
  onFormFactorChange: (ff: FormFactorId) => void;
  onPersonalizationChange: (next: CardPersonalization) => void;
  onExplodedChange: (val: number) => void;
  onCameraPresetChange: (preset: CameraPresetId) => void;
  onTriggerTap: () => void;
  onTapDetected: () => void;
}

const CAMERA_LABELS: { id: CameraPresetId; label: string }[] = [
  { id: 'hero', label: 'Hero' },
  { id: 'angle45', label: '45°' },
  { id: 'edge', label: 'Profile' },
  { id: 'rear', label: 'QR Back' },
];

export function NfcViewport({
  finish,
  formFactor,
  personalization,
  exploded,
  cameraPreset,
  tapSignal,
  onFormFactorChange,
  onPersonalizationChange,
  onExplodedChange,
  onCameraPresetChange,
  onTriggerTap,
  onTapDetected,
}: NfcViewportProps) {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<NfcStudioScene | null>(null);
  const onTapDetectedRef = useRef(onTapDetected);
  onTapDetectedRef.current = onTapDetected;

  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [contextLost, setContextLost] = useState(false);

  useEffect(() => {
    const container = canvasMountRef.current;
    if (!container) return;

    const studio = new NfcStudioScene(container, {
      onTapComplete: () => onTapDetectedRef.current(),
      onWebGLContextLost: () => setContextLost(true),
      onWebGLContextRestored: () => setContextLost(false),
    });
    sceneRef.current = studio;

    return () => {
      studio.dispose();
      sceneRef.current = null;
    };
  }, []);

  useEffect(() => {
    sceneRef.current?.setFinish(finish);
  }, [finish]);

  useEffect(() => {
    sceneRef.current?.setFormFactor(formFactor);
  }, [formFactor]);

  useEffect(() => {
    sceneRef.current?.setPersonalization(personalization);
  }, [personalization]);

  useEffect(() => {
    sceneRef.current?.setExploded(exploded);
  }, [exploded]);

  useEffect(() => {
    sceneRef.current?.setCameraPreset(cameraPreset);
  }, [cameraPreset]);

  useEffect(() => {
    sceneRef.current?.setSoundEnabled(soundEnabled);
  }, [soundEnabled]);

  useEffect(() => {
    if (tapSignal > 0) {
      sceneRef.current?.triggerNfcTapDemo();
    }
  }, [tapSignal]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'h' || e.key === 'H') {
        setDockCollapsed((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const activeFinish = FINISH_SPECS[finish];

  return (
    <section
      id="studio"
      aria-label="Interactive 3D NFC Hardware Studio"
      className="relative w-full h-[74vh] min-h-[540px] max-h-[800px] bg-[#F4F3EF] overflow-hidden border-b border-[#E0DFD8]"
    >
      <div
        ref={canvasMountRef}
        className="absolute inset-0 w-full h-full cursor-grab active:cursor-grabbing"
      />

      {contextLost && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-[#F4F3EF] p-8 text-center">
          <div className="max-w-md rounded-xl border border-[#D4D3CC] bg-white p-6">
            <p className="font-display text-lg font-semibold text-[#111214]">
              3D Studio Paused
            </p>
            <p className="mt-2 text-sm text-[#52545C]">
              Graphics context was suspended by the browser. Use the catalog below or reload to resume the interactive 3D preview.
            </p>
          </div>
        </div>
      )}

      {/* Minimal Top-Left Spec & Title Readout */}
      <div className="pointer-events-none absolute top-5 left-6 z-10 max-w-md">
        <p className="text-xs font-medium text-[#52545C]">
          DG Store · NTAG215 Google Review Hardware
        </p>
        <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#111214] [text-wrap:balance]">
          Tap-to-Review Cards in Interactive 3D
        </h1>
        <p className="mt-1.5 text-xs sm:text-sm text-[#52545C]">
          {activeFinish.name} · {activeFinish.materialLabel} · Drag to orbit
        </p>
      </div>

      {/* Collapsible Unified Bottom Control Dock */}
      <div
        className={`absolute left-1/2 bottom-4 z-10 -translate-x-1/2 w-[min(980px,95vw)] transition-transform duration-300 ease-out ${
          dockCollapsed ? 'translate-y-[calc(100%-36px)]' : 'translate-y-0'
        }`}
      >
        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => setDockCollapsed((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-t-lg bg-[#FFFFFF]/95 border border-b-0 border-[#D8D7D0] text-xs font-medium text-[#111214] hover:bg-white cursor-pointer"
            aria-expanded={!dockCollapsed}
          >
            {dockCollapsed ? (
              <>
                <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Show Studio Controls (H)</span>
              </>
            ) : (
              <>
                <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Hide Controls (H)</span>
              </>
            )}
          </button>
        </div>

        <div className="rounded-xl bg-[#FFFFFF]/95 border border-[#D8D7D0] px-4 py-3 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            {/* 1. Card Color Swatches + Custom Color Picker */}
            <div className="flex items-center gap-1.5" role="group" aria-label="Card accent color">
              <span className="text-xs font-medium text-[#52545C] mr-1">Color</span>
              {HEADER_COLOR_SWATCHES.slice(0, 5).map((sw) => {
                const active =
                  personalization.headerColor.toLowerCase() === sw.hex.toLowerCase();
                return (
                  <button
                    key={sw.hex}
                    type="button"
                    onClick={() =>
                      onPersonalizationChange({
                        ...personalization,
                        headerColor: sw.hex,
                      })
                    }
                    title={sw.label}
                    aria-label={sw.label}
                    aria-pressed={active}
                    className={`w-6 h-6 rounded-full border transition-transform cursor-pointer ${
                      active
                        ? 'ring-2 ring-blue-600 ring-offset-2 border-[#111214] scale-105'
                        : 'border-[#C8C7BF] hover:scale-105'
                    }`}
                    style={{ backgroundColor: sw.hex }}
                  />
                );
              })}
              <label
                title="Choose custom card color"
                className="relative inline-flex items-center justify-center w-6 h-6 rounded-full border border-[#C8C7BF] bg-white hover:border-[#111214] cursor-pointer overflow-hidden"
              >
                <Palette className="w-3.5 h-3.5 text-[#111214]" aria-hidden="true" />
                <input
                  type="color"
                  aria-label="Custom card header color"
                  value={personalization.headerColor}
                  onChange={(e) =>
                    onPersonalizationChange({
                      ...personalization,
                      headerColor: e.target.value,
                    })
                  }
                  className="absolute inset-0 opacity-0 cursor-pointer"
                />
              </label>
            </div>

            {/* 2. Form Factor Segmented Control */}
            <div
              className="flex items-center gap-1 p-1 rounded-lg bg-[#EFEFE9]"
              role="group"
              aria-label="Hardware form factor"
            >
              {(
                [
                  { id: 'card', label: 'Card' },
                  { id: 'stand', label: 'Standee' },
                  { id: 'combo', label: 'Bundle' },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onFormFactorChange(item.id)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    formFactor === item.id
                      ? 'bg-white text-[#111214] shadow-xs'
                      : 'text-[#52545C] hover:text-[#111214]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            {/* 3. Exploded NFC Core Slider */}
            <div className="flex items-center gap-2 min-w-[155px]">
              <Layers className="w-4 h-4 text-[#52545C] shrink-0" aria-hidden="true" />
              <label
                htmlFor="exploded-slider"
                className="text-xs font-medium text-[#52545C] whitespace-nowrap"
              >
                Core
              </label>
              <input
                id="exploded-slider"
                type="range"
                min={0}
                max={100}
                value={Math.round(exploded * 100)}
                onChange={(e) => onExplodedChange(Number(e.target.value) / 100)}
                className="w-20 accent-blue-600 cursor-pointer"
              />
              <span className="font-mono text-xs tabular-nums text-[#111214] w-9 text-right">
                {Math.round(exploded * 100)}%
              </span>
            </div>

            {/* 4. Camera Presets */}
            <div className="hidden lg:flex items-center gap-1 p-1 rounded-lg bg-[#EFEFE9]">
              {CAMERA_LABELS.map((cam) => (
                <button
                  key={cam.id}
                  type="button"
                  onClick={() => onCameraPresetChange(cam.id)}
                  className={`px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    cameraPreset === cam.id
                      ? 'bg-white text-[#111214] shadow-xs'
                      : 'text-[#52545C] hover:text-[#111214]'
                  }`}
                >
                  {cam.label}
                </button>
              ))}
            </div>

            {/* 5. Simulate Tap + Audio Toggle */}
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onTriggerTap}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Smartphone className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Simulate Tap</span>
              </button>

              <button
                type="button"
                onClick={() => setSoundEnabled((s) => !s)}
                aria-label={soundEnabled ? 'Mute tap audio' : 'Unmute tap audio'}
                title={soundEnabled ? 'Mute tap audio' : 'Unmute tap audio'}
                className="p-2 rounded-lg border border-[#D8D7D0] bg-white text-[#111214] hover:bg-[#F5F5F2] transition-colors cursor-pointer"
              >
                {soundEnabled ? (
                  <Volume2 className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <VolumeX className="w-4 h-4 text-[#73757E]" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
