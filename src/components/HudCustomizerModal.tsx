import { useEffect, useState } from 'react';
import { ExternalLink, Keyboard, Layout, Lock, Move, RotateCcw, Sliders, X } from 'lucide-react';
import {
  CLOAK_COLOR_SWATCHES,
  HAIR_STYLE_OPTIONS,
  TUNIC_COLOR_SWATCHES,
  type HeroAppearance,
} from '../shared/britannia';
import {
  CAMERA_PRESET_OPTIONS,
  HERO_BACK_OPTIONS,
  HERO_BEARD_OPTIONS,
  HERO_BUILD_OPTIONS,
  HERO_HEADWEAR_OPTIONS,
  HERO_MOVE_OPTIONS,
  MODEL_ASSET_PLACES,
} from '../shared/assetPlaces';
import {
  DEFAULT_KEYBINDS,
  DODGE_LOCKED_KEY,
  HUD_PRESETS,
  KEYBIND_LABELS,
  formatKeyCode,
  type HudLayoutConfig,
  type HudPresetId,
  type KeybindAction,
  type KeybindMap,
} from '../shared/homestead';

interface HudCustomizerModalProps {
  hudConfig: HudLayoutConfig;
  keybinds: KeybindMap;
  appearance?: HeroAppearance;
  cloakColor?: string;
  onUpdateHudConfig: (next: HudLayoutConfig) => void;
  onUpdateKeybinds: (next: KeybindMap) => void;
  onUpdateAppearance?: (next: HeroAppearance) => void;
  onUpdateCloakColor?: (hex: string) => void;
  onClose: () => void;
}

export function HudCustomizerModal(props: HudCustomizerModalProps) {
  const { hudConfig, keybinds, appearance, cloakColor } = props;
  const [tab, setTab] = useState<'LAYOUT' | 'MODELS_MOVE' | 'KEYBINDS'>('LAYOUT');
  const [listeningAction, setListeningAction] = useState<KeybindAction | null>(null);
  const [bindWarning, setBindWarning] = useState<string | null>(null);

  useEffect(() => {
    if (!listeningAction) return;
    const onKeyDown = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (e.code === 'Escape') {
        setListeningAction(null);
        setBindWarning(null);
        return;
      }
      if (e.code === DODGE_LOCKED_KEY) {
        setBindWarning('Spacebar is strictly locked for Dodge Roll and cannot be reassigned.');
        return;
      }
      const next = { ...keybinds };
      // If another action used this code, swap it cleanly
      const oldCode = next[listeningAction];
      for (const act of Object.keys(next) as KeybindAction[]) {
        if (act !== listeningAction && next[act] === e.code) {
          next[act] = oldCode;
        }
      }
      next[listeningAction] = e.code;
      props.onUpdateKeybinds(next);
      setListeningAction(null);
      setBindWarning(null);
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [listeningAction, keybinds, props]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
      <div className="hud-panel flex max-h-[86vh] w-full max-w-2xl flex-col rounded-xl border border-[#b08e52]/45 bg-[#0d1017] text-[#F4EFE2] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E5B24C]/40 bg-[#181d28] text-[#E5B24C]">
              <Sliders className="h-4 w-4" />
            </div>
            <div>
              <h2 className="font-serif text-base font-bold tracking-wide text-[#E5B24C]">
                HUD, 3D Models &amp; Movement Customizer
              </h2>
              <p className="text-[11px] text-[#9BA3B4]">
                Tune HUD layout, 3D character look, movement &amp; camera feel, and keybinds
              </p>
            </div>
          </div>
          <button
            onClick={props.onClose}
            className="rounded p-1.5 text-[#9BA3B4] hover:bg-white/10 hover:text-white"
            aria-label="Close customizer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="grid grid-cols-3 gap-2 border-b border-white/10 bg-[#11151f] px-5 py-2">
          <button
            onClick={() => {
              setListeningAction(null);
              setTab('LAYOUT');
            }}
            className={`flex items-center justify-center gap-1.5 rounded py-1.5 text-xs font-semibold whitespace-nowrap ${
              tab === 'LAYOUT' ? 'bg-[#E5B24C]/20 text-[#E5B24C] border border-[#E5B24C]/40' : 'text-[#9BA3B4] hover:bg-white/5'
            }`}
          >
            <Layout className="h-3.5 w-3.5" /> HUD Layout
          </button>
          <button
            onClick={() => {
              setListeningAction(null);
              setTab('MODELS_MOVE');
            }}
            className={`flex items-center justify-center gap-1.5 rounded py-1.5 text-xs font-semibold whitespace-nowrap ${
              tab === 'MODELS_MOVE' ? 'bg-[#E5B24C]/20 text-[#E5B24C] border border-[#E5B24C]/40' : 'text-[#9BA3B4] hover:bg-white/5'
            }`}
          >
            <Move className="h-3.5 w-3.5" /> 3D &amp; Move
          </button>
          <button
            onClick={() => setTab('KEYBINDS')}
            className={`flex items-center justify-center gap-1.5 rounded py-1.5 text-xs font-semibold whitespace-nowrap ${
              tab === 'KEYBINDS' ? 'bg-[#E5B24C]/20 text-[#E5B24C] border border-[#E5B24C]/40' : 'text-[#9BA3B4] hover:bg-white/5'
            }`}
          >
            <Keyboard className="h-3.5 w-3.5" /> Keybinds
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {tab === 'LAYOUT' && (
            <>
              <div>
                <div className="mb-2 text-xs font-semibold text-[#E5B24C]">HUD Presets</div>
                <div className="grid grid-cols-3 gap-2">
                  {(['DEFAULT', 'MINIMAL', 'TACTICAL'] as HudPresetId[]).map((presetId) => {
                    const active = hudConfig.preset === presetId;
                    return (
                      <button
                        key={presetId}
                        onClick={() => props.onUpdateHudConfig({ ...HUD_PRESETS[presetId] })}
                        className={`rounded-lg border px-3 py-2.5 text-left transition ${
                          active
                            ? 'border-[#E5B24C] bg-[#E5B24C]/15 text-[#F4EFE2]'
                            : 'border-white/10 bg-[#141925] text-[#9BA3B4] hover:border-white/25'
                        }`}
                      >
                        <div className="text-xs font-bold text-[#E5B24C]">
                          {presetId === 'DEFAULT' ? 'Classic' : presetId === 'MINIMAL' ? 'Minimalist' : 'Tactical'}
                        </div>
                        <div className="mt-0.5 text-[10px]">
                          {presetId === 'DEFAULT'
                            ? 'Balanced radar, vitals & dock'
                            : presetId === 'MINIMAL'
                              ? 'Hide minimap, compact hotbar'
                              : 'Slightly larger crisp HUD'}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-lg border border-white/10 bg-[#141925] p-3.5 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#F4EFE2]">HUD Scale</span>
                  <span className="font-mono text-[#E5B24C]">{Math.round(hudConfig.scale * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0.85}
                  max={1.15}
                  step={0.01}
                  value={hudConfig.scale}
                  onChange={(e) =>
                    props.onUpdateHudConfig({ ...hudConfig, scale: Number(e.target.value) })
                  }
                  className="w-full accent-[#E5B24C]"
                />
              </div>

              <div className="space-y-1.5">
                <div className="text-xs font-semibold text-[#E5B24C]">Visible HUD Panels</div>
                {(
                  [
                    ['showVitals', 'Hero Vitals & Gold Card', 'Top corner HP, Mana, Stamina & Warmth'],
                    ['showMinimap', 'Live Corner Minimap', 'Real-time terrain & dungeon radar'],
                    ['showWeatherChip', 'Weather & Day-Night Status', 'Forecast & temperature hazard indicator'],
                    ['showHotbar', 'Bottom Combat Hotbar Dock', 'LMB/RMB, Slots 1–5, 6 Focus, 7 Bandage, SPC Dodge'],
                    ['compactHotbar', 'Compact Hotbar Spacing', 'Tighter button padding at bottom center'],
                    ['swapSides', 'Swap Vitals & Minimap Sides', 'Flip top-left and top-right HUD clusters'],
                  ] as [keyof HudLayoutConfig, string, string][]
                ).map(([key, title, desc]) => (
                  <label
                    key={key}
                    className="flex cursor-pointer items-center justify-between gap-3 rounded-lg border border-white/10 bg-[#141925] px-3 py-2"
                  >
                    <div>
                      <div className="text-xs font-medium text-[#F4EFE2]">{title}</div>
                      <div className="text-[10px] text-[#9BA3B4]">{desc}</div>
                    </div>
                    <input
                      type="checkbox"
                      checked={Boolean(hudConfig[key])}
                      onChange={(e) =>
                        props.onUpdateHudConfig({ ...hudConfig, [key]: e.target.checked })
                      }
                      className="h-4 w-4 accent-[#E5B24C]"
                    />
                  </label>
                ))}
              </div>
            </>
          )}

          {tab === 'MODELS_MOVE' && (
            <>
              {/* Movement Stance & Camera Customization */}
              <div className="rounded-lg border border-[#b08e52]/30 bg-[#141925] p-3.5 space-y-3">
                <div className="text-xs font-semibold text-[#E5B24C]">Hero Movement &amp; Camera Feel</div>

                <div>
                  <div className="mb-1.5 text-[11px] font-medium text-[#B3AB99]">Locomotion Animation Stance</div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {HERO_MOVE_OPTIONS.map((opt) => {
                      const activeMove = (hudConfig.moveStyle || appearance?.moveStyle || 'HEROIC_STRIDE') === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            props.onUpdateHudConfig({ ...hudConfig, moveStyle: opt.id });
                            if (appearance && props.onUpdateAppearance) {
                              props.onUpdateAppearance({ ...appearance, moveStyle: opt.id });
                            }
                          }}
                          className={`rounded border px-2.5 py-2 text-left transition ${
                            activeMove
                              ? 'border-[#E5B24C] bg-[#E5B24C]/15 text-[#F4EFE2]'
                              : 'border-white/10 bg-[#0d1017] text-[#9BA3B4] hover:border-white/25'
                          }`}
                        >
                          <div className="text-[11px] font-semibold text-[#E5B24C]">{opt.label}</div>
                          <div className="text-[9.5px] text-[#9BA3B4]">{opt.note}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <div className="mb-1.5 text-[11px] font-medium text-[#B3AB99]">Camera Framing Preset</div>
                    <div className="flex flex-wrap gap-1.5">
                      {CAMERA_PRESET_OPTIONS.map((cam) => (
                        <button
                          key={cam.id}
                          type="button"
                          onClick={() => props.onUpdateHudConfig({ ...hudConfig, cameraPreset: cam.id })}
                          className={`rounded border px-2.5 py-1 text-[11px] font-medium whitespace-nowrap ${
                            (hudConfig.cameraPreset || 'CLASSIC') === cam.id
                              ? 'border-[#E5B24C] bg-[#E5B24C] text-[#14161c]'
                              : 'border-white/10 bg-[#0d1017] text-[#D8D1C2] hover:border-white/25'
                          }`}
                        >
                          {cam.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="mb-1.5 text-[11px] font-medium text-[#B3AB99]">Camera Follow Response</div>
                    <div className="flex gap-1.5">
                      {(['CINEMATIC', 'SNAPPY'] as const).map((mode) => (
                        <button
                          key={mode}
                          type="button"
                          onClick={() => props.onUpdateHudConfig({ ...hudConfig, cameraSmooth: mode })}
                          className={`flex-1 rounded border px-2.5 py-1 text-[11px] font-medium ${
                            (hudConfig.cameraSmooth || 'CINEMATIC') === mode
                              ? 'border-[#E5B24C] bg-[#E5B24C] text-[#14161c]'
                              : 'border-white/10 bg-[#0d1017] text-[#D8D1C2] hover:border-white/25'
                          }`}
                        >
                          {mode === 'CINEMATIC' ? 'Cinematic Glide' : 'Snappy Follow'}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Live In-Game 3D Hero Model Customization */}
              {appearance && props.onUpdateAppearance && (
                <div className="rounded-lg border border-white/10 bg-[#141925] p-3.5 space-y-3">
                  <div className="text-xs font-semibold text-[#E5B24C]">Live 3D Hero Model &amp; Accessories</div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <div className="mb-1 text-[10.5px] text-[#9BA3B4]">3D Frame Build</div>
                      <div className="flex flex-wrap gap-1">
                        {HERO_BUILD_OPTIONS.map((b) => (
                          <button
                            key={b.id}
                            type="button"
                            onClick={() => props.onUpdateAppearance?.({ ...appearance, buildStyle: b.id })}
                            className={`rounded border px-2 py-1 text-[10.5px] whitespace-nowrap ${
                              (appearance.buildStyle || 'STANDARD') === b.id
                                ? 'border-[#E5B24C] bg-[#E5B24C] text-[#14161c]'
                                : 'border-white/10 bg-[#0d1017] text-[#D8D1C2]'
                            }`}
                          >
                            {b.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <div className="mb-1 text-[10.5px] text-[#9BA3B4]">Beard Style</div>
                      <div className="flex flex-wrap gap-1">
                        {HERO_BEARD_OPTIONS.map((b) => (
                          <button
                            key={b.id}
                            type="button"
                            onClick={() => props.onUpdateAppearance?.({ ...appearance, beardStyle: b.id })}
                            className={`rounded border px-2 py-1 text-[10.5px] whitespace-nowrap ${
                              (appearance.beardStyle || 'NONE') === b.id
                                ? 'border-[#E5B24C] bg-[#E5B24C] text-[#14161c]'
                                : 'border-white/10 bg-[#0d1017] text-[#D8D1C2]'
                            }`}
                          >
                            {b.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div>
                    <div className="mb-1 text-[10.5px] text-[#9BA3B4]">Headwear &amp; Hat</div>
                    <div className="flex flex-wrap gap-1">
                      {HERO_HEADWEAR_OPTIONS.map((h) => (
                        <button
                          key={h.id}
                          type="button"
                          onClick={() => props.onUpdateAppearance?.({ ...appearance, headwearStyle: h.id })}
                          className={`rounded border px-2 py-1 text-[10.5px] whitespace-nowrap ${
                            (appearance.headwearStyle || 'NONE') === h.id
                              ? 'border-[#E5B24C] bg-[#E5B24C] text-[#14161c]'
                              : 'border-white/10 bg-[#0d1017] text-[#D8D1C2]'
                          }`}
                        >
                          {h.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <div className="mb-1 text-[10.5px] text-[#9BA3B4]">Back Gear &amp; Pack</div>
                      <div className="flex flex-wrap gap-1">
                        {HERO_BACK_OPTIONS.map((bg) => (
                          <button
                            key={bg.id}
                            type="button"
                            onClick={() => props.onUpdateAppearance?.({ ...appearance, backStyle: bg.id })}
                            className={`rounded border px-2 py-1 text-[10.5px] whitespace-nowrap ${
                              (appearance.backStyle || 'CAPE') === bg.id
                                ? 'border-[#E5B24C] bg-[#E5B24C] text-[#14161c]'
                                : 'border-white/10 bg-[#0d1017] text-[#D8D1C2]'
                            }`}
                          >
                            {bg.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <div className="mb-1 text-[10.5px] text-[#9BA3B4]">Hair Style</div>
                      <div className="flex flex-wrap gap-1">
                        {HAIR_STYLE_OPTIONS.map((hs) => (
                          <button
                            key={hs.id}
                            type="button"
                            onClick={() => props.onUpdateAppearance?.({ ...appearance, hairStyle: hs.id })}
                            className={`rounded border px-2 py-1 text-[10.5px] whitespace-nowrap ${
                              appearance.hairStyle === hs.id
                                ? 'border-[#E5B24C] bg-[#E5B24C] text-[#14161c]'
                                : 'border-white/10 bg-[#0d1017] text-[#D8D1C2]'
                            }`}
                          >
                            {hs.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <div className="mb-1 text-[10.5px] text-[#9BA3B4]">Tunic Color</div>
                      <div className="flex flex-wrap gap-1.5">
                        {TUNIC_COLOR_SWATCHES.map((s) => (
                          <button
                            key={s.hex}
                            type="button"
                            onClick={() => props.onUpdateAppearance?.({ ...appearance, tunicColor: s.hex })}
                            title={s.label}
                            className={`h-5 w-5 rounded-full border-2 ${
                              appearance.tunicColor === s.hex ? 'border-[#E5B24C] scale-110' : 'border-white/25'
                            }`}
                            style={{ backgroundColor: s.hex }}
                          />
                        ))}
                      </div>
                    </div>

                    {props.onUpdateCloakColor && (
                      <div>
                        <div className="mb-1 text-[10.5px] text-[#9BA3B4]">Cloak &amp; Mantle Dye</div>
                        <div className="flex flex-wrap gap-1.5">
                          {CLOAK_COLOR_SWATCHES.map((s) => (
                            <button
                              key={s.hex}
                              type="button"
                              onClick={() => props.onUpdateCloakColor?.(s.hex)}
                              title={s.label}
                              className={`h-5 w-5 rounded-full border-2 ${
                                cloakColor === s.hex ? 'border-[#E5B24C] scale-110' : 'border-white/25'
                              }`}
                              style={{ backgroundColor: s.hex }}
                            />
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* 3D Model & Asset Places Directory */}
              <div className="rounded-lg border border-[#b08e52]/30 bg-[#141925] p-3.5 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#E5B24C]">3D Model &amp; Asset Places</span>
                  <span className="text-[10px] text-[#9BA3B4]">Houses, Towns &amp; PBR Kits</span>
                </div>
                <div className="space-y-1.5">
                  {MODEL_ASSET_PLACES.map((place) => (
                    <a
                      key={place.id}
                      href={place.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between gap-2 rounded border border-white/10 bg-[#0d1017] px-3 py-2 transition hover:border-[#E5B24C]/60"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-semibold text-[#F4EFE2]">{place.name}</span>
                          <span className="text-[10px] font-mono text-[#E5B24C]">{place.formats}</span>
                        </div>
                        <div className="truncate text-[10px] text-[#9BA3B4]">{place.specialty}</div>
                        <div className="text-[9.5px] text-[#6CC490]">{place.url} · {place.licenseNote}</div>
                      </div>
                      <ExternalLink className="h-3.5 w-3.5 shrink-0 text-[#E5B24C]" />
                    </a>
                  ))}
                </div>
              </div>
            </>
          )}

          {tab === 'KEYBINDS' && (
            <>
              {bindWarning && (
                <div className="rounded-lg border border-red-500/40 bg-red-950/35 px-3 py-2 text-xs text-red-200">
                  {bindWarning}
                </div>
              )}

              {/* Locked Spacebar Dodge Row */}
              <div className="flex items-center justify-between rounded-lg border border-[#E5B24C]/40 bg-[#191d28] px-3.5 py-2.5">
                <div className="flex items-center gap-2">
                  <Lock className="h-3.5 w-3.5 text-[#E5B24C]" />
                  <div>
                    <div className="text-xs font-bold text-[#F4EFE2]">Dodge Roll (Evasion)</div>
                    <div className="text-[10px] text-[#9BA3B4]">Spacebar is permanent &amp; non-changeable</div>
                  </div>
                </div>
                <span className="rounded border border-[#E5B24C]/40 bg-[#0d1017] px-3 py-1 font-mono text-xs font-bold text-[#E5B24C]">
                  SPC (LOCKED)
                </span>
              </div>

              <div className="grid gap-2 sm:grid-cols-2">
                {KEYBIND_LABELS.map((entry) => {
                  const isListening = listeningAction === entry.action;
                  return (
                    <div
                      key={entry.action}
                      className="flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-[#141925] px-3 py-2"
                    >
                      <span className="truncate text-xs text-[#F4EFE2]">{entry.label}</span>
                      <button
                        onClick={() => {
                          setBindWarning(null);
                          setListeningAction(isListening ? null : entry.action);
                        }}
                        className={`min-w-[64px] shrink-0 rounded border px-2.5 py-1 font-mono text-xs font-bold transition ${
                          isListening
                            ? 'border-[#38BDF8] bg-[#38BDF8]/20 text-[#38BDF8]'
                            : 'border-white/15 bg-[#0d1017] text-[#E5B24C] hover:border-[#E5B24C]'
                        }`}
                      >
                        {isListening ? 'Press…' : formatKeyCode(keybinds[entry.action])}
                      </button>
                    </div>
                  );
                })}
              </div>

              <div className="flex justify-end pt-2">
                <button
                  onClick={() => {
                    setListeningAction(null);
                    setBindWarning(null);
                    props.onUpdateKeybinds({ ...DEFAULT_KEYBINDS });
                  }}
                  className="hud-btn flex items-center gap-1.5 rounded px-3 py-1.5 text-xs text-[#9BA3B4] hover:text-white"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> Reset Default Keybinds
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
