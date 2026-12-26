import type { InventoryItem } from './britannia.ts';
import type {
  CameraPresetMode,
  HeroMoveStyle,
  HomesteadHouseStyle,
} from './assetPlaces.ts';

export type WeatherKind = 'CLEAR' | 'OVERCAST' | 'RAIN' | 'STORM' | 'SNOW';
export type DayPhase = 'DAWN' | 'DAY' | 'DUSK' | 'NIGHT';

export interface WeatherState {
  kind: WeatherKind;
  intensity: number; // 0..1
  nextChangeAt: number;
  forecast: WeatherKind;
}

export const WEATHER_META: Record<
  WeatherKind,
  { label: string; summary: string; color: string; autoWatersCrops: boolean; chillRate: number }
> = {
  CLEAR: {
    label: 'Clear Skies',
    summary: 'Mild breeze across the realm',
    color: '#E5B24C',
    autoWatersCrops: false,
    chillRate: 0,
  },
  OVERCAST: {
    label: 'Overcast Mist',
    summary: 'Heavy cloudbank dims the horizon',
    color: '#9BA3B4',
    autoWatersCrops: false,
    chillRate: 0.25,
  },
  RAIN: {
    label: 'Steady Rain',
    summary: 'Waters homestead crops automatically; cools outdoors',
    color: '#38BDF8',
    autoWatersCrops: true,
    chillRate: 0.75,
  },
  STORM: {
    label: 'Thunderstorm',
    summary: 'Lightning squalls & rapid chill; auto-waters farm plots',
    color: '#818CF8',
    autoWatersCrops: true,
    chillRate: 1.45,
  },
  SNOW: {
    label: 'Frostfall',
    summary: 'Bittersweet squalls drain warmth unless sheltered or cloaked',
    color: '#BAE6FD',
    autoWatersCrops: false,
    chillRate: 2.1,
  },
};

export function computeWarmthTargetAndRate(params: {
  zone: 'TOWN' | 'DUNGEON' | 'HOMESTEAD';
  weather: WeatherKind;
  dayPhase: DayPhase;
  nearFire: boolean;
  nearTownHearth: boolean;
  insulationScore: number; // 0..1 based on cloak/fur/armor
  inHighlands: boolean;
}): { ratePerSec: number; isSheltered: boolean; statusLabel: string } {
  if (params.nearFire || params.nearTownHearth || params.zone === 'HOMESTEAD') {
    return {
      ratePerSec: params.zone === 'HOMESTEAD' ? 7.5 : 8.5,
      isSheltered: true,
      statusLabel: params.zone === 'HOMESTEAD' ? 'Hearth Warmth' : 'Fireside Shelter',
    };
  }
  const nightChill = params.dayPhase === 'NIGHT' ? 0.95 : params.dayPhase === 'DUSK' || params.dayPhase === 'DAWN' ? 0.35 : 0;
  const weatherChill = WEATHER_META[params.weather].chillRate;
  const highlandChill = params.inHighlands ? 0.85 : 0;
  const dungeonChill = params.zone === 'DUNGEON' ? 0.45 : 0;
  const totalChill = nightChill + weatherChill + highlandChill + dungeonChill;

  const mitigation = Math.min(0.75, params.insulationScore * 0.65);
  const netChill = Math.max(0, totalChill * (1 - mitigation));

  if (netChill <= 0.3) {
    return { ratePerSec: 1.8, isSheltered: false, statusLabel: 'Mild' };
  }
  return {
    ratePerSec: -netChill * 1.15,
    isSheltered: false,
    statusLabel: netChill > 1.8 ? 'Freezing' : 'Chilled',
  };
}

export type CropId = 'wheat' | 'sun_basil' | 'silverleaf' | 'moonbell' | 'mandrake' | 'frostberry';

export interface CropDef {
  id: CropId;
  name: string;
  seedTemplateId: string;
  harvestTemplateId: string;
  seedPrice: number;
  growSec: number;
  yieldQty: number;
  color: string;
  rarity: 'COMMON' | 'MAGIC' | 'RARE';
  description: string;
}

export const CROPS: Record<CropId, CropDef> = {
  wheat: {
    id: 'wheat',
    name: 'Golden Wheat',
    seedTemplateId: 'seed_wheat',
    harvestTemplateId: 'flour',
    seedPrice: 12,
    growSec: 32,
    yieldQty: 3,
    color: '#E5B24C',
    rarity: 'COMMON',
    description: 'Fast-growing grain milled into Sack of Flour for hearth baking.',
  },
  sun_basil: {
    id: 'sun_basil',
    name: 'Sun-Basil',
    seedTemplateId: 'seed_sun_basil',
    harvestTemplateId: 'herb_sun_basil',
    seedPrice: 18,
    growSec: 42,
    yieldQty: 2,
    color: '#FACC15',
    rarity: 'COMMON',
    description: 'Warming golden herb steeped into restorative tonics and stews.',
  },
  silverleaf: {
    id: 'silverleaf',
    name: 'Silverleaf Sage',
    seedTemplateId: 'seed_silverleaf',
    harvestTemplateId: 'herb_silverleaf',
    seedPrice: 28,
    growSec: 55,
    yieldQty: 2,
    color: '#34D399',
    rarity: 'MAGIC',
    description: 'Reagent leaf used to brew Greater Cure Drafts & bandaging salves.',
  },
  moonbell: {
    id: 'moonbell',
    name: 'Moonbell Blossom',
    seedTemplateId: 'seed_moonbell',
    harvestTemplateId: 'herb_moonbell',
    seedPrice: 40,
    growSec: 70,
    yieldQty: 2,
    color: '#60A5FA',
    rarity: 'MAGIC',
    description: 'Luminous azure flower distilled into Sapphire Mana Elixirs.',
  },
  mandrake: {
    id: 'mandrake',
    name: 'Mandrake Root',
    seedTemplateId: 'seed_mandrake',
    harvestTemplateId: 'herb_mandrake',
    seedPrice: 65,
    growSec: 90,
    yieldQty: 2,
    color: '#C084FC',
    rarity: 'RARE',
    description: 'Prized arcane root refining Arcane Essence & high-circle scrolls.',
  },
  frostberry: {
    id: 'frostberry',
    name: 'Frostberry Bush',
    seedTemplateId: 'seed_frostberry',
    harvestTemplateId: 'herb_frostberry',
    seedPrice: 52,
    growSec: 75,
    yieldQty: 3,
    color: '#38BDF8',
    rarity: 'RARE',
    description: 'Winter-hardy berries brewed into spiced hearth warmth draughts.',
  },
};

export type CropStage = 'EMPTY' | 'SEEDLING' | 'SPROUT' | 'BLOOM' | 'RIPE';

export interface CropPlotState {
  plotIndex: number;
  cropId: CropId | null;
  plantedAt: number;
  watered: boolean;
  progressSec: number;
  stage: CropStage;
}

export interface PlacedFurniture {
  id: string;
  templateId: string;
  name: string;
  x: number;
  z: number;
  rotY: number;
}

export interface HomesteadTierDef {
  tier: 1 | 2 | 3;
  name: string;
  plotCount: number;
  stashCapacity: number;
  upgradeGold: number;
  upgradeTimber: number;
  upgradeOre: number;
  restBonusLabel: string;
}

export const HOMESTEAD_TIERS: HomesteadTierDef[] = [
  {
    tier: 1,
    name: 'Timber Cottage',
    plotCount: 4,
    stashCapacity: 24,
    upgradeGold: 0,
    upgradeTimber: 0,
    upgradeOre: 0,
    restBonusLabel: 'Hearth Shelter & 4 Garden Plots',
  },
  {
    tier: 2,
    name: 'Stone Manorstead',
    plotCount: 6,
    stashCapacity: 36,
    upgradeGold: 600,
    upgradeTimber: 10,
    upgradeOre: 8,
    restBonusLabel: '+20% Crop Speed & 6 Garden Plots',
  },
  {
    tier: 3,
    name: 'Grand Britannia Estate',
    plotCount: 9,
    stashCapacity: 50,
    upgradeGold: 1600,
    upgradeTimber: 20,
    upgradeOre: 16,
    restBonusLabel: '+40% Crop Speed, 9 Plots & Full Hearth Rest',
  },
];

export interface HomesteadFurnitureCatalogEntry {
  id: string;
  templateId: string;
  name: string;
  goldCost: number;
  timberCost: number;
  oreCost: number;
  defaultX: number;
  defaultZ: number;
  description: string;
}

export const HOMESTEAD_FURNITURE_CATALOG: HomesteadFurnitureCatalogEntry[] = [
  {
    id: 'furn_chair',
    templateId: 'wooden_chair',
    name: 'Britain Oak Chair',
    goldCost: 60,
    timberCost: 2,
    oreCost: 0,
    defaultX: -3.4,
    defaultZ: 1.5,
    description: 'Carved fireside chair facing the cottage hearth.',
  },
  {
    id: 'furn_chest',
    templateId: 'oak_chest',
    name: 'Carved Oak Chest',
    goldCost: 110,
    timberCost: 4,
    oreCost: 1,
    defaultX: 3.6,
    defaultZ: -1.6,
    description: 'Reinforced heirloom chest beside the cottage porch.',
  },
  {
    id: 'furn_brazier',
    templateId: 'hearth_brazier',
    name: 'Courtyard Brazier',
    goldCost: 140,
    timberCost: 1,
    oreCost: 3,
    defaultX: -5.2,
    defaultZ: 4.8,
    description: 'Warm bronze fire-bowl lighting the garden terrace.',
  },
  {
    id: 'furn_lantern',
    templateId: 'lantern_post',
    name: 'Iron Lantern Post',
    goldCost: 95,
    timberCost: 2,
    oreCost: 2,
    defaultX: 5.2,
    defaultZ: 5.0,
    description: 'Beacon post guiding travelers home through storm and night.',
  },
  {
    id: 'furn_well',
    templateId: 'garden_well',
    name: 'Stone Garden Well',
    goldCost: 240,
    timberCost: 4,
    oreCost: 5,
    defaultX: -6.8,
    defaultZ: -0.6,
    description: 'Keeps soil fertile so watered crops grow 15% faster.',
  },
];

export interface HomesteadState {
  tier: 1 | 2 | 3;
  houseStyle?: HomesteadHouseStyle;
  name: string;
  plots: CropPlotState[];
  furniture: PlacedFurniture[];
  stash: InventoryItem[];
  totalHarvested: number;
  lastUpdatedAt: number;
}

const HOMESTEAD_STORAGE_PREFIX = 'waypoint_homestead_v1_';
const LEGACY_HOMESTEAD_STORAGE_PREFIX = 'shardwalk_homestead_v1_';

export function createDefaultHomestead(heroName = 'Adventurer'): HomesteadState {
  const plots: CropPlotState[] = Array.from({ length: 9 }, (_, i) => ({
    plotIndex: i,
    cropId: i === 0 ? 'wheat' : i === 1 ? 'sun_basil' : null,
    plantedAt: Date.now(),
    watered: i < 2,
    progressSec: i === 0 ? 22 : i === 1 ? 15 : 0,
    stage: i === 0 ? 'BLOOM' : i === 1 ? 'SPROUT' : 'EMPTY',
  }));
  return {
    tier: 1,
    houseStyle: 'COTTAGE',
    name: `${heroName}’s Homestead`,
    plots,
    furniture: [
      { id: 'starter_chair', templateId: 'wooden_chair', name: 'Britain Oak Chair', x: -3.4, z: 1.5, rotY: 0.45 },
    ],
    stash: [],
    totalHarvested: 0,
    lastUpdatedAt: Date.now(),
  };
}

export function loadHomesteadState(heroName: string): HomesteadState {
  try {
    const suffix = (heroName || 'default').toLowerCase();
    const raw =
      localStorage.getItem(HOMESTEAD_STORAGE_PREFIX + suffix) ??
      localStorage.getItem(LEGACY_HOMESTEAD_STORAGE_PREFIX + suffix);
    if (!raw) return createDefaultHomestead(heroName);
    const parsed = JSON.parse(raw) as Partial<HomesteadState>;
    const base = createDefaultHomestead(heroName);
    const plots = Array.isArray(parsed.plots) && parsed.plots.length >= 9 ? parsed.plots.slice(0, 9) : base.plots;
    const validHouseStyle: HomesteadHouseStyle =
      parsed.houseStyle === 'TIMBER_MANOR' ||
      parsed.houseStyle === 'STONE_VILLA' ||
      parsed.houseStyle === 'HARBOR_LODGE'
        ? parsed.houseStyle
        : 'COTTAGE';
    return {
      tier: parsed.tier === 2 || parsed.tier === 3 ? parsed.tier : 1,
      houseStyle: validHouseStyle,
      name: typeof parsed.name === 'string' && parsed.name.trim() ? parsed.name : base.name,
      plots,
      furniture: Array.isArray(parsed.furniture) ? parsed.furniture : base.furniture,
      stash: Array.isArray(parsed.stash) ? parsed.stash : [],
      totalHarvested: typeof parsed.totalHarvested === 'number' ? parsed.totalHarvested : 0,
      lastUpdatedAt: typeof parsed.lastUpdatedAt === 'number' ? parsed.lastUpdatedAt : Date.now(),
    };
  } catch {
    return createDefaultHomestead(heroName);
  }
}

export function saveHomesteadState(heroName: string, state: HomesteadState): void {
  try {
    const key = HOMESTEAD_STORAGE_PREFIX + (heroName || 'default').toLowerCase();
    localStorage.setItem(key, JSON.stringify({ ...state, lastUpdatedAt: Date.now() }));
  } catch {
    // ignore storage errors
  }
}

export function computeCropStage(cropId: CropId | null, progressSec: number): CropStage {
  if (!cropId) return 'EMPTY';
  const def = CROPS[cropId];
  const ratio = Math.min(1, progressSec / Math.max(1, def.growSec));
  if (ratio >= 1) return 'RIPE';
  if (ratio >= 0.65) return 'BLOOM';
  if (ratio >= 0.3) return 'SPROUT';
  return 'SEEDLING';
}

export function tickHomesteadGrowth(
  state: HomesteadState,
  elapsedSec: number,
  isRaining: boolean,
): { next: HomesteadState; changed: boolean } {
  if (elapsedSec <= 0) return { next: state, changed: false };
  const tierMult = state.tier === 3 ? 1.4 : state.tier === 2 ? 1.2 : 1.0;
  const wellBonus = state.furniture.some((f) => f.templateId === 'garden_well') ? 1.15 : 1.0;
  const activeLimit = HOMESTEAD_TIERS[state.tier - 1].plotCount;

  let changed = false;
  const nextPlots = state.plots.map((plot, idx) => {
    if (idx >= activeLimit || !plot.cropId) return plot;
    const shouldWater = plot.watered || isRaining;
    if (shouldWater !== plot.watered) changed = true;
    const rate = shouldWater ? tierMult * wellBonus : tierMult * 0.38;
    const def = CROPS[plot.cropId];
    const nextProgress = Math.min(def.growSec, plot.progressSec + elapsedSec * rate);
    const nextStage = computeCropStage(plot.cropId, nextProgress);
    if (nextProgress !== plot.progressSec || nextStage !== plot.stage || shouldWater !== plot.watered) {
      changed = true;
    }
    return {
      ...plot,
      watered: shouldWater,
      progressSec: nextProgress,
      stage: nextStage,
    };
  });

  if (!changed) return { next: state, changed: false };
  return {
    next: { ...state, plots: nextPlots, lastUpdatedAt: Date.now() },
    changed: true,
  };
}

// ==========================================
// CUSTOMIZABLE HUD LAYOUTS & HOTBAR KEYBINDS
// ==========================================

export type HudPresetId = 'DEFAULT' | 'MINIMAL' | 'TACTICAL';

export interface HudLayoutConfig {
  preset: HudPresetId;
  scale: number; // 0.85 .. 1.15
  showVitals: boolean;
  showMinimap: boolean;
  showWeatherChip: boolean;
  showHotbar: boolean;
  compactHotbar: boolean;
  swapSides: boolean; // swaps vitals & minimap corners if desired
  moveStyle?: HeroMoveStyle;
  cameraPreset?: CameraPresetMode;
  cameraSmooth?: 'SNAPPY' | 'CINEMATIC';
}

export const HUD_PRESETS: Record<HudPresetId, HudLayoutConfig> = {
  DEFAULT: {
    preset: 'DEFAULT',
    scale: 1,
    showVitals: true,
    showMinimap: true,
    showWeatherChip: true,
    showHotbar: true,
    compactHotbar: false,
    swapSides: false,
    moveStyle: 'HEROIC_STRIDE',
    cameraPreset: 'CLASSIC',
    cameraSmooth: 'CINEMATIC',
  },
  MINIMAL: {
    preset: 'MINIMAL',
    scale: 0.94,
    showVitals: true,
    showMinimap: false,
    showWeatherChip: true,
    showHotbar: true,
    compactHotbar: true,
    swapSides: false,
    moveStyle: 'SWIFT_SCOUT',
    cameraPreset: 'WIDE_WORLD',
    cameraSmooth: 'CINEMATIC',
  },
  TACTICAL: {
    preset: 'TACTICAL',
    scale: 1.04,
    showVitals: true,
    showMinimap: true,
    showWeatherChip: true,
    showHotbar: true,
    compactHotbar: false,
    swapSides: false,
    moveStyle: 'HEAVY_MARCH',
    cameraPreset: 'CLOSE_ACTION',
    cameraSmooth: 'SNAPPY',
  },
};

export type KeybindAction =
  | 'slot1'
  | 'slot2'
  | 'slot3'
  | 'slot4'
  | 'slot5'
  | 'focus'
  | 'bandage'
  | 'detectHidden'
  | 'character'
  | 'skills'
  | 'inventory'
  | 'craft'
  | 'party'
  | 'atlas'
  | 'guide'
  | 'homestead'
  | 'marketplace'
  | 'leaderboard';

export type KeybindMap = Record<KeybindAction, string>;

// Space is strictly locked & non-changeable per Chapter 1 contract.
export const DODGE_LOCKED_KEY = 'Space';

export const DEFAULT_KEYBINDS: KeybindMap = {
  slot1: 'Digit1',
  slot2: 'Digit2',
  slot3: 'Digit3',
  slot4: 'Digit4',
  slot5: 'Digit5',
  focus: 'Digit6',
  bandage: 'Digit7',
  detectHidden: 'KeyF',
  character: 'KeyH',
  skills: 'KeyK',
  inventory: 'KeyI',
  craft: 'KeyC',
  party: 'KeyP',
  atlas: 'KeyG',
  guide: 'KeyJ',
  homestead: 'KeyB',
  marketplace: 'KeyM',
  leaderboard: 'KeyL',
};

export const KEYBIND_LABELS: { action: KeybindAction; label: string; group: 'COMBAT' | 'PANELS' }[] = [
  { action: 'slot1', label: 'Hotbar Slot 1', group: 'COMBAT' },
  { action: 'slot2', label: 'Hotbar Slot 2', group: 'COMBAT' },
  { action: 'slot3', label: 'Hotbar Slot 3', group: 'COMBAT' },
  { action: 'slot4', label: 'Hotbar Slot 4', group: 'COMBAT' },
  { action: 'slot5', label: 'Hotbar Slot 5', group: 'COMBAT' },
  { action: 'focus', label: 'Focus Meditation', group: 'COMBAT' },
  { action: 'bandage', label: 'Apply Bandage', group: 'COMBAT' },
  { action: 'detectHidden', label: 'Detect Hidden', group: 'COMBAT' },
  { action: 'character', label: 'Character & Paperdoll', group: 'PANELS' },
  { action: 'skills', label: 'Skills & Masteries', group: 'PANELS' },
  { action: 'inventory', label: 'Adventurer Pack', group: 'PANELS' },
  { action: 'craft', label: 'Crafting Workshop', group: 'PANELS' },
  { action: 'homestead', label: 'Homestead & Farm', group: 'PANELS' },
  { action: 'marketplace', label: 'Shard Marketplace', group: 'PANELS' },
  { action: 'party', label: 'Party & Guild', group: 'PANELS' },
  { action: 'atlas', label: 'World Atlas', group: 'PANELS' },
  { action: 'guide', label: 'Adventurer Guide', group: 'PANELS' },
  { action: 'leaderboard', label: 'Speedrun Leaderboard', group: 'PANELS' },
];

const HUD_CONFIG_KEY = 'waypoint_hud_config_v1';
const LEGACY_HUD_CONFIG_KEY = 'shardwalk_hud_config_v1';
const KEYBINDS_STORAGE_KEY = 'waypoint_keybinds_v1';
const LEGACY_KEYBINDS_STORAGE_KEY = 'shardwalk_keybinds_v1';

export function loadHudConfig(): HudLayoutConfig {
  try {
    const raw = localStorage.getItem(HUD_CONFIG_KEY) ?? localStorage.getItem(LEGACY_HUD_CONFIG_KEY);
    if (!raw) return { ...HUD_PRESETS.DEFAULT };
    const parsed = JSON.parse(raw) as Partial<HudLayoutConfig>;
    return {
      ...HUD_PRESETS.DEFAULT,
      ...parsed,
      scale: typeof parsed.scale === 'number' ? Math.max(0.85, Math.min(1.15, parsed.scale)) : 1,
    };
  } catch {
    return { ...HUD_PRESETS.DEFAULT };
  }
}

export function saveHudConfig(cfg: HudLayoutConfig): void {
  try {
    localStorage.setItem(HUD_CONFIG_KEY, JSON.stringify(cfg));
  } catch {
    // ignore
  }
}

export function loadKeybinds(): KeybindMap {
  try {
    const raw = localStorage.getItem(KEYBINDS_STORAGE_KEY) ?? localStorage.getItem(LEGACY_KEYBINDS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_KEYBINDS };
    const parsed = JSON.parse(raw) as Partial<KeybindMap>;
    const merged: KeybindMap = { ...DEFAULT_KEYBINDS };
    for (const k of Object.keys(DEFAULT_KEYBINDS) as KeybindAction[]) {
      const val = parsed[k];
      if (typeof val === 'string' && val && val !== DODGE_LOCKED_KEY) {
        merged[k] = val;
      }
    }
    return merged;
  } catch {
    return { ...DEFAULT_KEYBINDS };
  }
}

export function saveKeybinds(map: KeybindMap): void {
  try {
    localStorage.setItem(KEYBINDS_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // ignore
  }
}

export function formatKeyCode(code: string): string {
  if (!code) return '?';
  if (code === 'Space') return 'SPC';
  if (code.startsWith('Digit')) return code.slice(5);
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Numpad')) return `N${code.slice(6)}`;
  if (code === 'BracketLeft') return '[';
  if (code === 'BracketRight') return ']';
  if (code === 'Semicolon') return ';';
  if (code === 'Comma') return ',';
  if (code === 'Period') return '.';
  if (code === 'Slash') return '/';
  return code.slice(0, 4).toUpperCase();
}
