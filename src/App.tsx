import { Component, useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  Backpack,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Cloud,
  CloudLightning,
  CloudRain,
  Compass,
  Crosshair,
  Eye,
  Flame,
  Gamepad2,
  Hammer,
  Handshake,
  Hand,
  Heart,
  Home,
  Lock,
  LogIn,
  LogOut,
  Map as MapIcon,
  MapPin,
  Mic,
  Moon,
  MoreHorizontal,
  Mouse,
  Music,
  Pencil,
  Shield,
  ShoppingBag,
  Sliders,
  Snowflake,
  Sparkles,
  Sun,
  Sunset,
  Swords,
  Thermometer,
  UserCheck,
  UserPlus,
  Users,
  Volume2,
  VolumeX,
  Wind,
  Zap,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { AdventuresGuideDrawer, type GuideDrawerTab, type UaMacroCommand } from './components/AdventuresGuideDrawer';
import { CharacterCreatorScreen, type CharacterCreationResult } from './components/CharacterCreatorScreen';
import { CharacterSheetDrawer } from './components/CharacterSheetDrawer';
import { CraftingVirtuesDrawer, type CraftDrawerTab } from './components/CraftingVirtuesDrawer';
import { HeroPreview3D } from './components/HeroPreview3D';
import { HomesteadDrawer } from './components/HomesteadDrawer';
import { HudCustomizerModal } from './components/HudCustomizerModal';
import { MarketplaceModal } from './components/MarketplaceModal';
import { MinimapHUD } from './components/MinimapHUD';
import { NpcDialogueModal, type TownNpcInfo } from './components/NpcDialogueModal';
import { PaperdollInventoryDrawer } from './components/PaperdollInventoryDrawer';
import { PartyDrawer } from './components/PartyDrawer';
import { SkillsDrawer } from './components/SkillsDrawer';
import { TradeModal } from './components/TradeModal';
import { WorldAtlasDrawer } from './components/WorldAtlasDrawer';
import {
  LeaderboardModal,
  saveBossKillRecord,
  saveSpeedrunRecord,
} from './components/LeaderboardModal';
import {
  ANIMAL_BROKER_SPECIES,
  AUTO_REZ_COOLDOWN_MS,
  AUTO_REZ_WAIT_SEC,
  LIBRARY_LORE_ENTRIES,
  MURDER_COUNT_CLEANSE_GOLD,
  UA_EVIL_KARMA_THRESHOLD,
  UA_GUILDS,
  UA_STARTUP_BUILDS,
  calcMaxFollowerSlots,
  calcMaxHpFromStr,
  createDefaultUaState,
  createRandomInnQuest,
  getDungeonSkillGainMultiplier,
  getGuildJoinCost,
  getStatCap,
  getUsedFollowerSlots,
  loadUaState,
  rollStatGain,
  saveUaState,
  type BalanceAlignment,
  type CharacterMode,
  type GuildId,
  type UaBuffs,
  type UaGameSettings,
  type UaState,
} from './shared/ultimaAdventures';
import {
  auth,
  buyCloudMarketListing,
  cancelCloudMarketListing,
  claimCloudMarketEscrow,
  completeRedirectSignIn,
  createCloudMarketListing,
  formatAuthError,
  loadAdventurerFromCloud,
  saveAdventurerToCloud,
  signInWithGoogle,
  signOutUser,
  submitCloudLeaderboardEntry,
  subscribeCloudMarketListings,
  testConnection,
} from './firebase/client';
import { soundEngine } from './game/audio';
import { WaypointEngine, type HeroActionAnimKind } from './game/ShardwalkEngine';
import type { HomesteadHouseStyle } from './shared/assetPlaces';
import {
  ABILITIES,
  ABILITY_LIST,
  ACTIVE_MEDITATION_COOLDOWN,
  BASE_PACK_CAPACITY,
  CRAFT_TRADES,
  DEFAULT_HERO_APPEARANCE,
  DEFAULT_HOTBAR,
  ITEM_TEMPLATES,
  MAX_PACK_CAPACITY,
  MAX_WEAPON_MOD_SLOTS,
  PACK_UPGRADE_STEP,
  PASSIVE_MEDITATION_INTERVAL,
  PRACTICE_DRILL_CAP,
  SINGLE_SKILL_CAP,
  UO_ITEM_MODS,
  VENDOR_STOCK,
  calcActiveMeditation,
  calcCraftingOdds,
  calcIncomingDamage,
  calcMeleeDamage,
  calcPassiveMeditation,
  calcSpellPower,
  calcTamingChance,
  computeCharacterTitle,
  computeCraftModIntensity,
  computeEffectiveWeaponStats,
  computePaperdollStats,
  computeTotalSkillTenths,
  createDefaultAdventurer,
  createItemInstance,
  cycleLockMode,
  deriveNotoriety,
  formatModValue,
  formatTenths,
  getPackUpgradeCost,
  getPackUsedSlots,
  migrateSkillsTo46,
  rollCriticalStrike,
  rollRandomItemMods,
  tryAdvanceSkill,
  type AbilityDef,
  type AbilityId,
  type AdventurerProfile,
  type CraftingRecipe,
  type EquipSlot,
  type HeroAppearance,
  type HotbarBindings,
  type InventoryItem,
  type ItemModEntry,
  type ItemModId,
  type SkillKey,
  type TradeCraftSkillKey,
  type VirtueKey,
} from './shared/britannia';
import {
  buildAllTownWorldInteractables,
  generateOverworldWildernessSpawns,
  generateProceduralDungeon,
  type DungeonAltar,
  type DungeonChest,
  type DungeonLayout,
  type DungeonSwitch,
  type DungeonTrap,
  type DungeonUrn,
  type TownInteractable,
  type ZoneId,
} from './shared/dungeon';
import type {
  ChatMessage,
  ClientToServerMsg,
  GearVisual,
  LiveEnemyState,
  MarketListing,
  MarketSaleRecord,
  RemotePlayerState,
  ServerToClientMsg,
  TradeSessionState,
  WorldLootDrop,
} from './shared/protocol';
import {
  CROPS,
  DODGE_LOCKED_KEY,
  HOMESTEAD_FURNITURE_CATALOG,
  HOMESTEAD_TIERS,
  WEATHER_META,
  computeCropStage,
  computeWarmthTargetAndRate,
  createDefaultHomestead,
  formatKeyCode,
  loadHomesteadState,
  loadHudConfig,
  loadKeybinds,
  saveHomesteadState,
  saveHudConfig,
  saveKeybinds,
  tickHomesteadGrowth,
  type CropId,
  type DayPhase,
  type HomesteadState,
  type HudLayoutConfig,
  type KeybindMap,
  type WeatherState,
} from './shared/homestead';
import {
  DEFAULT_DUNGEON_ID,
  DEFAULT_TOWN_ID,
  TOWN_BY_ID,
  biomeFromWorldCoords,
  createDefaultWorldSpawns,
  createInitialDungeonSites,
  getTownDef,
  getTownWorldSpawnPos,
  nearestTownForWorldCoords,
  regionFromWorldCoords,
  worldToMapCoords,
  type CustomWorldSpawn,
  type DungeonSiteId,
  type DungeonSiteState,
  type TownId,
} from './shared/world';

const LOCAL_SAVE_KEY = 'waypoint_britannia_profile_v2';
const LEGACY_SHARDWALK_SAVE_KEY = 'shardwalk_britannia_profile_v2';
const LEGACY_SAVE_KEY = 'shardwalk_britannia_profile_v1';
const HERO_APPEARANCE_KEY = 'waypoint_hero_appearance_v1';
const LEGACY_HERO_APPEARANCE_KEY = 'shardwalk_hero_appearance_v1';
const PARTY_DUNGEONS_KEY = 'waypoint_party_dungeons_v1';
const LEGACY_PARTY_DUNGEONS_KEY = 'shardwalk_party_dungeons_v1';
const SELLER_TOKEN_KEY = 'waypoint_seller_token_v1';

function getOrCreateSellerToken(): string {
  try {
    const existing = window.localStorage.getItem(SELLER_TOKEN_KEY);
    if (existing && existing.length >= 16) return existing;
    const token =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `tok_${Date.now()}_${Math.random().toString(36).slice(2)}_${Math.random().toString(36).slice(2)}`;
    window.localStorage.setItem(SELLER_TOKEN_KEY, token);
    return token;
  } catch {
    return `tok_${Date.now()}_${Math.random().toString(36).slice(2)}_${Math.random().toString(36).slice(2)}`;
  }
}

function hasLocalProfileSaved(): boolean {
  try {
    return Boolean(
      window.localStorage.getItem(LOCAL_SAVE_KEY) ??
        window.localStorage.getItem(LEGACY_SHARDWALK_SAVE_KEY) ??
        window.localStorage.getItem(LEGACY_SAVE_KEY),
    );
  } catch {
    return false;
  }
}

function loadHeroAppearance(): HeroAppearance {
  try {
    const raw =
      window.localStorage.getItem(HERO_APPEARANCE_KEY) ??
      window.localStorage.getItem(LEGACY_HERO_APPEARANCE_KEY);
    if (!raw) return { ...DEFAULT_HERO_APPEARANCE };
    const parsed = JSON.parse(raw) as Partial<HeroAppearance>;
    return {
      skinColor: typeof parsed.skinColor === 'string' ? parsed.skinColor : DEFAULT_HERO_APPEARANCE.skinColor,
      hairStyle:
        parsed.hairStyle === 'SHORT' ||
        parsed.hairStyle === 'LONG' ||
        parsed.hairStyle === 'PONYTAIL' ||
        parsed.hairStyle === 'TOPKNOT' ||
        parsed.hairStyle === 'BALD'
          ? parsed.hairStyle
          : DEFAULT_HERO_APPEARANCE.hairStyle,
      hairColor: typeof parsed.hairColor === 'string' ? parsed.hairColor : DEFAULT_HERO_APPEARANCE.hairColor,
      tunicColor: typeof parsed.tunicColor === 'string' ? parsed.tunicColor : DEFAULT_HERO_APPEARANCE.tunicColor,
      buildStyle:
        parsed.buildStyle === 'SLENDER' || parsed.buildStyle === 'STANDARD' || parsed.buildStyle === 'BROAD'
          ? parsed.buildStyle
          : DEFAULT_HERO_APPEARANCE.buildStyle,
      beardStyle:
        parsed.beardStyle === 'NONE' ||
        parsed.beardStyle === 'STUBBLE' ||
        parsed.beardStyle === 'FULL_BEARD' ||
        parsed.beardStyle === 'GOATEE'
          ? parsed.beardStyle
          : DEFAULT_HERO_APPEARANCE.beardStyle,
      headwearStyle:
        parsed.headwearStyle === 'NONE' ||
        parsed.headwearStyle === 'HELM' ||
        parsed.headwearStyle === 'HOOD' ||
        parsed.headwearStyle === 'CROWN' ||
        parsed.headwearStyle === 'WIZARD_HAT' ||
        parsed.headwearStyle === 'CIRCLET'
          ? parsed.headwearStyle
          : DEFAULT_HERO_APPEARANCE.headwearStyle,
      backStyle:
        parsed.backStyle === 'CAPE' ||
        parsed.backStyle === 'TRAVELER_PACK' ||
        parsed.backStyle === 'QUIVER' ||
        parsed.backStyle === 'MANTLE' ||
        parsed.backStyle === 'NONE'
          ? parsed.backStyle
          : DEFAULT_HERO_APPEARANCE.backStyle,
      moveStyle:
        parsed.moveStyle === 'HEROIC_STRIDE' ||
        parsed.moveStyle === 'SWIFT_SCOUT' ||
        parsed.moveStyle === 'ARCANE_GLIDE' ||
        parsed.moveStyle === 'HEAVY_MARCH'
          ? parsed.moveStyle
          : DEFAULT_HERO_APPEARANCE.moveStyle,
    };
  } catch {
    return { ...DEFAULT_HERO_APPEARANCE };
  }
}

function saveHeroAppearance(appearance: HeroAppearance): void {
  try {
    window.localStorage.setItem(HERO_APPEARANCE_KEY, JSON.stringify(appearance));
  } catch {
    // ignore quota errors
  }
}

type DrawerId =
  | null
  | 'CHARACTER'
  | 'SKILLS'
  | 'INVENTORY'
  | 'CRAFT'
  | 'VENDOR'
  | 'VIRTUES'
  | 'HOMESTEAD'
  | 'PARTY'
  | 'ATLAS'
  | 'GUIDE';
type BindSlotTarget = null | 'LMB' | 'RMB' | 0 | 1 | 2 | 3 | 4;

interface ActiveCooldownBar {
  id: string;
  label: string;
  totalMs: number;
  startedAt: number;
  endsAt: number;
  color: string;
  glow: string;
}

class ErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean; message: string }> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error.message || 'Unexpected error' };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-screen w-screen flex-col items-center justify-center bg-[#111318] p-6 text-center text-[#F4EFE2]">
          <h1 className="font-display text-2xl text-[#E5B24C]">Waypoint Encountered an Error</h1>
          <p className="mt-2 max-w-md text-sm text-[#B3AB99]">{this.state.message}</p>
          <button
            onClick={() => window.location.reload()}
            className="hud-btn mt-4 rounded px-4 py-2 text-sm"
          >
            Reload Realm
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

function sanitizeHotbar(raw: unknown, fallback: HotbarBindings): HotbarBindings {
  if (!raw || typeof raw !== 'object') return { ...fallback, slots: [...fallback.slots] as HotbarBindings['slots'] };
  const obj = raw as Partial<HotbarBindings>;
  const valid = (id: unknown, fb: AbilityId): AbilityId =>
    typeof id === 'string' && id in ABILITIES ? (id as AbilityId) : fb;
  const rawSlots = Array.isArray(obj.slots) ? obj.slots : [];
  return {
    lmb: valid(obj.lmb, fallback.lmb),
    rmb: valid(obj.rmb, fallback.rmb),
    slots: [
      valid(rawSlots[0], fallback.slots[0]),
      valid(rawSlots[1], fallback.slots[1]),
      valid(rawSlots[2], fallback.slots[2]),
      valid(rawSlots[3], fallback.slots[3]),
      valid(rawSlots[4], fallback.slots[4]),
    ],
  };
}

function hydrateSavedInventory(items: InventoryItem[]): InventoryItem[] {
  return items.slice(0, 60).map((item) => {
    const tpl = ITEM_TEMPLATES[item.templateId];
    if (!tpl?.weaponStats || item.weaponStats) return item;
    return { ...item, weaponStats: { ...tpl.weaponStats } };
  });
}

function loadLocalProfile(): AdventurerProfile {
  try {
    const raw =
      window.localStorage.getItem(LOCAL_SAVE_KEY) ??
      window.localStorage.getItem(LEGACY_SHARDWALK_SAVE_KEY) ??
      window.localStorage.getItem(LEGACY_SAVE_KEY);
    if (!raw) return createDefaultAdventurer('Wanderer', 'custom');
    const parsed = JSON.parse(raw) as Partial<AdventurerProfile> & { skills?: Record<string, any> };
    const base = createDefaultAdventurer(parsed.name || 'Wanderer', parsed.templateId || 'custom');
    const migratedSkills = migrateSkillsTo46(parsed.skills);
    const merged: AdventurerProfile = {
      ...base,
      ...parsed,
      skills: migratedSkills,
      equipment: { ...base.equipment, ...(parsed.equipment || {}) },
      virtues: { ...base.virtues, ...(parsed.virtues || {}) },
      inventory:
        Array.isArray(parsed.inventory) && parsed.inventory.length > 0
          ? hydrateSavedInventory(parsed.inventory)
          : base.inventory,
      packCapacity: Math.max(BASE_PACK_CAPACITY, Math.min(MAX_PACK_CAPACITY, Math.floor(parsed.packCapacity ?? BASE_PACK_CAPACITY))),
      companions: Array.isArray(parsed.companions) ? parsed.companions : [],
      hotbar: sanitizeHotbar(parsed.hotbar, base.hotbar || DEFAULT_HOTBAR),
      homeTownId:
        typeof parsed.homeTownId === 'string' && parsed.homeTownId in TOWN_BY_ID
          ? parsed.homeTownId
          : DEFAULT_TOWN_ID,
    };
    merged.totalSkillTenths = computeTotalSkillTenths(merged.skills);
    return merged;
  } catch {
    return createDefaultAdventurer('Wanderer', 'custom');
  }
}

function getInitialRoomId(): string {
  const params = new URLSearchParams(window.location.search);
  const r = params.get('room');
  if (r) return r.replace(/[^a-zA-Z0-9\-_]/g, '').slice(0, 28) || 'britannia-1';
  return 'britannia-1';
}

function canAcceptLootItem(
  profile: Pick<AdventurerProfile, 'inventory' | 'equipment' | 'packCapacity'>,
  newItem: InventoryItem,
): boolean {
  const stackable =
    newItem.kind === 'MATERIAL' ||
    newItem.kind === 'CONSUMABLE' ||
    newItem.kind === 'TREAT' ||
    newItem.kind === 'SCROLL';
  if (stackable && !newItem.isExceptional) {
    const hasStack = profile.inventory.some(
      (i) => i.templateId === newItem.templateId && !i.isExceptional,
    );
    if (hasStack) return true;
  }
  const cap = profile.packCapacity ?? BASE_PACK_CAPACITY;
  return getPackUsedSlots(profile) < cap;
}

function addItemToInventory(
  inv: InventoryItem[],
  newItem: InventoryItem,
  equipment: Partial<Record<EquipSlot, string>> = {},
  packCapacity = BASE_PACK_CAPACITY,
): InventoryItem[] {
  const stackable =
    newItem.kind === 'MATERIAL' ||
    newItem.kind === 'CONSUMABLE' ||
    newItem.kind === 'TREAT' ||
    newItem.kind === 'SCROLL';
  if (stackable && !newItem.isExceptional) {
    const idx = inv.findIndex((i) => i.templateId === newItem.templateId && !i.isExceptional);
    if (idx >= 0) {
      const next = [...inv];
      next[idx] = { ...next[idx], quantity: next[idx].quantity + newItem.quantity };
      return next;
    }
  }
  const eqIds = new Set(Object.values(equipment).filter(Boolean));
  const usedSlots = inv.reduce((n, item) => (eqIds.has(item.id) ? n : n + 1), 0);
  if (usedSlots >= packCapacity) return inv;
  return [...inv, newItem];
}

function consumeTemplate(inv: InventoryItem[], templateId: string, qty: number): InventoryItem[] {
  let remaining = qty;
  const next: InventoryItem[] = [];
  for (const item of inv) {
    if (remaining > 0 && item.templateId === templateId) {
      if (item.quantity > remaining) {
        next.push({ ...item, quantity: item.quantity - remaining });
        remaining = 0;
      } else {
        remaining -= item.quantity;
      }
    } else {
      next.push(item);
    }
  }
  return next;
}

function hexToNumber(hex: string): number {
  return parseInt(hex.replace('#', ''), 16) || 0xf4efe2;
}

function AbilityIcon({ ability, className = 'h-4 w-4' }: { ability: AbilityDef; className?: string }) {
  const style = { color: ability.colorHex };
  if (ability.kind === 'HEAL') return <Heart className={className} style={style} />;
  if (ability.kind === 'DASH') return <Zap className={className} style={style} />;
  if (ability.kind === 'AOE_CURSOR') return <Flame className={className} style={style} />;
  if (ability.kind === 'PROJECTILE') return <Crosshair className={className} style={style} />;
  if (ability.kind === 'AOE_SELF') return <Sparkles className={className} style={style} />;
  return <Swords className={className} style={style} />;
}

const ALL_TOWN_INTERACTABLES = buildAllTownWorldInteractables();
const ALL_FORGES = ALL_TOWN_INTERACTABLES.filter((t) => t.kind === 'FORGE');
const ALL_HEARTHS = ALL_TOWN_INTERACTABLES.filter((t) => t.kind === 'HEARTH');

function nearestStationDist(
  pos: { x: number; z: number },
  list: TownInteractable[],
): { station: TownInteractable | null; dist: number } {
  let best: TownInteractable | null = null;
  let bestDist = Infinity;
  for (const item of list) {
    const d = Math.hypot(pos.x - item.x, pos.z - item.z);
    if (d < bestDist) {
      bestDist = d;
      best = item;
    }
  }
  return { station: best, dist: bestDist };
}

function resolveEnchantRung(item?: InventoryItem): 'NONE' | 'MAGIC' | 'RARE' | 'EPIC' | 'LEGENDARY' {
  if (!item) return 'NONE';
  const modCount = item.mods?.length ?? 0;
  const lowerName = (item.name || '').toLowerCase();
  const isLegendaryTier =
    item.rarity === 'EPIC' &&
    (Boolean(item.isExceptional) ||
      modCount >= 4 ||
      lowerName.includes('legend') ||
      lowerName.includes('mythic') ||
      lowerName.includes('artifact'));
  if (isLegendaryTier) return 'LEGENDARY';
  if (item.rarity === 'EPIC') return 'EPIC';
  if (item.rarity === 'RARE' && item.isExceptional && modCount >= 3) return 'EPIC';
  if (item.rarity === 'RARE') return 'RARE';
  if (item.rarity === 'MAGIC') return 'MAGIC';
  return 'NONE';
}

const ENCHANT_RUNG_RANK: Record<'NONE' | 'MAGIC' | 'RARE' | 'EPIC' | 'LEGENDARY', number> = {
  NONE: 0,
  MAGIC: 1,
  RARE: 2,
  EPIC: 3,
  LEGENDARY: 4,
};

function computeGearVisual(
  profile: AdventurerProfile,
  appearance: HeroAppearance = DEFAULT_HERO_APPEARANCE,
): GearVisual {
  const byId = (id?: string) => (id ? profile.inventory.find((i) => i.id === id) : undefined);
  const mainHand = byId(profile.equipment.MAIN_HAND);
  const offHand = byId(profile.equipment.OFF_HAND);
  const helm = byId(profile.equipment.HELM);
  const chest = byId(profile.equipment.CHEST);
  const hands = byId(profile.equipment.HANDS);
  const feet = byId(profile.equipment.FEET);
  const neck = byId(profile.equipment.NECK);
  const cloak = byId(profile.equipment.CLOAK);

  const weaponAuraRung = resolveEnchantRung(mainHand);
  let armorAuraRung: 'NONE' | 'MAGIC' | 'RARE' | 'EPIC' | 'LEGENDARY' = 'NONE';
  for (const piece of [chest, helm, hands, feet, neck, cloak, offHand]) {
    const r = resolveEnchantRung(piece);
    if (ENCHANT_RUNG_RANK[r] > ENCHANT_RUNG_RANK[armorAuraRung]) armorAuraRung = r;
  }

  let weaponStyle: GearVisual['weaponStyle'] = 'NONE';
  if (mainHand) {
    const n = `${mainHand.templateId} ${mainHand.name}`.toLowerCase();
    if (n.includes('bow') || n.includes('crossbow')) weaponStyle = 'BOW';
    else if (n.includes('staff') || n.includes('wand') || n.includes('rod')) weaponStyle = 'STAFF';
    else if (n.includes('dagger') || n.includes('stiletto') || n.includes('kris') || n.includes('dirk')) {
      weaponStyle = 'DAGGER';
    } else if (n.includes('claymore') || n.includes('great') || n.includes('halberd') || n.includes('axe')) {
      weaponStyle = 'CLAYMORE';
    } else weaponStyle = 'SWORD';
  }
  const weaponColor = mainHand
    ? weaponAuraRung === 'LEGENDARY'
      ? '#facc15'
      : weaponAuraRung === 'EPIC'
        ? '#fb923c'
        : weaponAuraRung === 'RARE'
          ? '#c4b5fd'
          : weaponAuraRung === 'MAGIC'
            ? '#38bdf8'
            : mainHand.isExceptional
              ? '#f4d37a'
              : '#d9e1ec'
    : '#d9e1ec';

  let armorStyle: GearVisual['armorStyle'] = 'CLOTH';
  let armorColor = appearance.tunicColor || '#3b4963';
  if (chest) {
    const cn = `${chest.templateId} ${chest.name}`.toLowerCase();
    if (cn.includes('plate') || cn.includes('chain') || cn.includes('mail') || cn.includes('iron') || cn.includes('steel')) {
      armorStyle = 'PLATE';
      armorColor = chest.isExceptional ? '#b8c4d8' : '#7c8698';
    } else if (cn.includes('leather') || cn.includes('hide') || cn.includes('studded') || cn.includes('jerkin')) {
      armorStyle = 'LEATHER';
      armorColor = chest.isExceptional ? '#8f5d38' : '#6e4a31';
    } else if (cn.includes('robe') || cn.includes('cassock') || cn.includes('vestment')) {
      armorStyle = 'ROBE';
      armorColor = chest.rarity === 'RARE' ? '#51377d' : chest.rarity === 'MAGIC' ? '#2c4f7a' : '#3a4b68';
    } else {
      armorStyle = 'CLOTH';
      armorColor = chest.isExceptional ? '#4a5f82' : appearance.tunicColor || '#3b4963';
    }
  }

  return {
    weaponStyle,
    weaponColor,
    hasShield: Boolean(offHand),
    hasHelm: Boolean(helm),
    armorStyle,
    armorColor,
    cloakColor: profile.cloakColor || '#2b4f8c',
    skinColor: appearance.skinColor,
    hairStyle: appearance.hairStyle,
    hairColor: appearance.hairColor,
    tunicColor: appearance.tunicColor,
    buildStyle: appearance.buildStyle,
    beardStyle: appearance.beardStyle,
    headwearStyle: appearance.headwearStyle,
    backStyle: appearance.backStyle,
    moveStyle: appearance.moveStyle,
    weaponAuraRung,
    armorAuraRung,
  };
}

function GameApp() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const floatLayerRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<WaypointEngine | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimerRef = useRef<number | null>(null);
  const saveTimerRef = useRef<number | null>(null);
  const cloudExistsRef = useRef(false);
  const soloModeRef = useRef<boolean>(false);
  const soloInitializedRef = useRef<boolean>(false);
  const soloDispatchRef = useRef<((msg: ClientToServerMsg) => void) | null>(null);
  const cloudClaimableMarketIdsRef = useRef<string[]>([]);

  const [phase, setPhase] = useState<'TITLE' | 'PLAYING'>('TITLE');
  const [zone, setZone] = useState<ZoneId>('TOWN');
  const [drawer, setDrawer] = useState<DrawerId>(null);
  const [activeTrade, setActiveTrade] = useState<TradeCraftSkillKey>('blacksmithing');
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [editingHotbar, setEditingHotbar] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [hoveredSlotHint, setHoveredSlotHint] = useState<string | null>(null);
  const [muted, setMuted] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [hoverInfo, setHoverInfo] = useState<{ label: string; x: number; y: number } | null>(null);
  const [bindTarget, setBindTarget] = useState<BindSlotTarget>(null);

  const [hasLocalSave, setHasLocalSave] = useState<boolean>(() => hasLocalProfileSaved());
  const [isCustomizing, setIsCustomizing] = useState<boolean>(() => !hasLocalProfileSaved());
  const [appearance, setAppearance] = useState<HeroAppearance>(() => loadHeroAppearance());
  const [profile, setProfile] = useState<AdventurerProfile>(() => loadLocalProfile());
  const [playerPos, setPlayerPos] = useState<{ x: number; z: number }>(() =>
    getTownWorldSpawnPos(getTownDef(profile.homeTownId).id),
  );
  const [playerRotY, setPlayerRotY] = useState(Math.PI);
  const overworldReturnPosRef = useRef<{ x: number; z: number }>(
    getTownWorldSpawnPos(getTownDef(profile.homeTownId).id),
  );
  const [uaState, setUaState] = useState<UaState>(() => loadUaState());
  const [ghostAt, setGhostAt] = useState<number | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  // World Atlas & multi-town / movable-dungeon state
  const [currentTownId, setCurrentTownId] = useState<TownId>(() => getTownDef(profile.homeTownId).id);
  const [activeDungeonId, setActiveDungeonId] = useState<DungeonSiteId>(DEFAULT_DUNGEON_ID);
  const [dungeonSites, setDungeonSites] = useState<DungeonSiteState[]>(() => createInitialDungeonSites());
  const [worldSpawns, setWorldSpawns] = useState<CustomWorldSpawn[]>(() => createDefaultWorldSpawns());

  // Co-op shard state
  const [roomId, setRoomId] = useState<string>(() => getInitialRoomId());
  const [wsConnected, setWsConnected] = useState(false);
  const [selfId, setSelfId] = useState<string | null>(null);
  const [floor, setFloor] = useState(1);
  const [bossDefeated, setBossDefeated] = useState(false);
  const [remotePlayers, setRemotePlayers] = useState<RemotePlayerState[]>([]);
  const [enemies, setEnemies] = useState<LiveEnemyState[]>([]);
  const [lootDrops, setLootDrops] = useState<WorldLootDrop[]>([]);
  const [dungeonLayoutState, setDungeonLayoutState] = useState<DungeonLayout | null>(null);
  const [dungeonChests, setDungeonChests] = useState<DungeonChest[]>([]);
  const [dungeonTraps, setDungeonTraps] = useState<DungeonTrap[]>([]);
  const [dungeonSwitches, setDungeonSwitches] = useState<DungeonSwitch[]>([]);
  const [dungeonAltars, setDungeonAltars] = useState<DungeonAltar[]>([]);
  const [dungeonUrns, setDungeonUrns] = useState<DungeonUrn[]>([]);
  const [secretRevealed, setSecretRevealed] = useState(false);
  const [sanctumUnlocked, setSanctumUnlocked] = useState(false);
  const [bossBanner, setBossBanner] = useState<string | null>(null);
  const [incomingTrade, setIncomingTrade] = useState<{ fromPlayerId: string; fromName: string } | null>(null);
  const [activeTradeSession, setActiveTradeSession] = useState<TradeSessionState | null>(null);
  const [timeMode, setTimeMode] = useState<'AUTO' | 'DAY' | 'DUSK' | 'NIGHT'>('AUTO');
  const [showJoystick, setShowJoystick] = useState<boolean>(() => {
    try {
      return typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches;
    } catch {
      return false;
    }
  });
  const [joyKnob, setJoyKnob] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const joyPointerRef = useRef<number | null>(null);
  const joyCenterRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const bossBannerTimerRef = useRef<number | null>(null);
  const [dmgFlash, setDmgFlash] = useState(false);
  const dmgFlashTimerRef = useRef<number | null>(null);
  const [chat, setChat] = useState<ChatMessage[]>([]);
  const [selectedEnemyId, setSelectedEnemyId] = useState<string | null>(null);
  const [activeNpc, setActiveNpc] = useState<TownNpcInfo | null>(null);
  const [guideTab, setGuideTab] = useState<GuideDrawerTab>('OVERVIEW');
  const [showLeaderboardModal, setShowLeaderboardModal] = useState(false);

  // Chapter 3: Homestead, Live Marketplace, Weather/Warmth, Ambient/Voice Audio, Custom HUD & Keybinds
  const [homestead, setHomestead] = useState<HomesteadState>(() => loadHomesteadState(profile.name));
  const [weatherState, setWeatherState] = useState<WeatherState>({
    kind: 'CLEAR',
    intensity: 0.7,
    nextChangeAt: Date.now() + 90000,
    forecast: 'OVERCAST',
  });
  const [dayPhase, setDayPhase] = useState<DayPhase>('DAY');
  const [warmth, setWarmth] = useState<number>(92);
  const [warmthStatus, setWarmthStatus] = useState<string>('Mild');
  const [marketListings, setMarketListings] = useState<MarketListing[]>([]);
  const [marketHistory, setMarketHistory] = useState<MarketSaleRecord[]>([]);
  const [marketEscrowGold, setMarketEscrowGold] = useState<number>(0);
  const [marketplaceOpen, setMarketplaceOpen] = useState(false);
  const [hudConfig, setHudConfig] = useState<HudLayoutConfig>(() => loadHudConfig());
  const [keybinds, setKeybinds] = useState<KeybindMap>(() => loadKeybinds());
  const [hudCustomizerOpen, setHudCustomizerOpen] = useState(false);
  const [ambientEnabled, setAmbientEnabled] = useState(true);
  const [musicEnabled, setMusicEnabled] = useState(true);
  const [voiceEnabled, setVoiceEnabled] = useState(true);

  const [partyEnteredDungeons, setPartyEnteredDungeons] = useState<Record<string, boolean>>(() => {
    try {
      const raw =
        window.localStorage.getItem(PARTY_DUNGEONS_KEY) ??
        window.localStorage.getItem(LEGACY_PARTY_DUNGEONS_KEY);
      return raw ? (JSON.parse(raw) as Record<string, boolean>) : {};
    } catch {
      return {};
    }
  });
  const campCooldownRef = useRef<Record<string, number>>({});

  // Active cast / channel cooldown bar (e.g., applying bandages)
  const [activeCooldownBar, setActiveCooldownBar] = useState<ActiveCooldownBar | null>(null);
  const activeCooldownTimerRef = useRef<number | null>(null);
  const activeCooldownBarRef = useRef<ActiveCooldownBar | null>(null);
  activeCooldownBarRef.current = activeCooldownBar;

  // Dungeon speedrun & boss fight timers
  const dungeonFloorStartRef = useRef<number>(Date.now());

  // Ability cooldowns (epoch ms)
  const [abilityCds, setAbilityCds] = useState<Partial<Record<AbilityId, number>>>({});
  const [medCdUntil, setMedCdUntil] = useState(0);
  const [dodgeCdUntil, setDodgeCdUntil] = useState(0);
  const [dodgeUntil, setDodgeUntil] = useState(0);
  const [clockTick, setClockTick] = useState(Date.now());

  // Mutable refs for engine & WS callbacks
  const profileRef = useRef(profile);
  const appearanceRef = useRef(appearance);
  const isCustomizingRef = useRef(isCustomizing);
  const zoneRef = useRef(zone);
  const townIdRef = useRef(currentTownId);
  const dungeonIdRef = useRef(activeDungeonId);
  const dungeonSitesRef = useRef(dungeonSites);
  const roomIdRef = useRef(roomId);
  const selfIdRef = useRef(selfId);
  const selectedEnemyRef = useRef(selectedEnemyId);
  const enemiesRef = useRef(enemies);
  const lootDropsRef = useRef(lootDrops);
  const dungeonChestsRef = useRef(dungeonChests);
  const dodgeUntilRef = useRef(dodgeUntil);
  const abilityCdsRef = useRef(abilityCds);
  const uaStateRef = useRef(uaState);
  const floorRef = useRef(floor);
  const remotePlayersRef = useRef(remotePlayers);
  const homesteadRef = useRef(homestead);
  const weatherRef = useRef(weatherState);
  const keybindsRef = useRef(keybinds);
  const hudCustomizerOpenRef = useRef(hudCustomizerOpen);
  const marketplaceOpenRef = useRef(marketplaceOpen);

  profileRef.current = profile;
  appearanceRef.current = appearance;
  isCustomizingRef.current = isCustomizing;
  zoneRef.current = zone;
  townIdRef.current = currentTownId;
  dungeonIdRef.current = activeDungeonId;
  dungeonSitesRef.current = dungeonSites;
  roomIdRef.current = roomId;
  selfIdRef.current = selfId;
  selectedEnemyRef.current = selectedEnemyId;
  enemiesRef.current = enemies;
  lootDropsRef.current = lootDrops;
  dungeonChestsRef.current = dungeonChests;
  dodgeUntilRef.current = dodgeUntil;
  abilityCdsRef.current = abilityCds;
  uaStateRef.current = uaState;
  floorRef.current = floor;
  remotePlayersRef.current = remotePlayers;
  homesteadRef.current = homestead;
  weatherRef.current = weatherState;
  keybindsRef.current = keybinds;
  hudCustomizerOpenRef.current = hudCustomizerOpen;
  marketplaceOpenRef.current = marketplaceOpen;

  const toastTimerRef = useRef<number | null>(null);
  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  const sendWs = useCallback((msg: ClientToServerMsg) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(msg));
      return;
    }
    if (soloModeRef.current && soloDispatchRef.current) {
      soloDispatchRef.current(msg);
    }
  }, []);

  const scheduleCloudSave = useCallback((nextProfile: AdventurerProfile) => {
    try {
      window.localStorage.setItem(LOCAL_SAVE_KEY, JSON.stringify(nextProfile));
    } catch {
      // ignore quota errors
    }
    const currentUser = auth.currentUser;
    if (!currentUser) return;
    if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    saveTimerRef.current = window.setTimeout(() => {
      saveAdventurerToCloud(
        currentUser.uid,
        nextProfile,
        cloudExistsRef.current,
        appearanceRef.current,
        homesteadRef.current,
      )
        .then(() => {
          cloudExistsRef.current = true;
        })
        .catch(() => {
          // structured error already logged by handler
        });
    }, 1500);
  }, []);

  const handleSignIn = useCallback(async () => {
    try {
      const signedInUser = await signInWithGoogle();
      if (!signedInUser) {
        showToast('Redirecting to Google Sign-In...');
      }
    } catch (err) {
      showToast(formatAuthError(err));
    }
  }, [showToast]);

  const mutateUa = useCallback((updater: (prev: UaState) => UaState) => {
    setUaState((prev) => {
      const next = updater(prev);
      saveUaState(next);
      return next;
    });
  }, []);

  const advanceInnQuestCategory = useCallback(
    (categories: Array<'SLAY' | 'GATHER' | 'DUNGEON' | 'CRAFT' | 'BOSS'>) => {
      const qCur = uaStateRef.current.innQuest;
      if (!qCur || qCur.progress >= qCur.targetCount) return;
      const cat = qCur.category ?? 'SLAY';
      if (!categories.includes(cat)) return;
      const completedNow = qCur.progress + 1 >= qCur.targetCount;
      mutateUa((prevUa) => {
        const q = prevUa.innQuest;
        if (!q || q.progress >= q.targetCount) return prevUa;
        const c = q.category ?? 'SLAY';
        if (!categories.includes(c)) return prevUa;
        return { ...prevUa, innQuest: { ...q, progress: Math.min(q.targetCount, q.progress + 1) } };
      });
      if (completedNow) {
        showToast(`Quest Ready: ${qCur.title} — speak with Rowan or open Codex!`);
      }
    },
    [mutateUa, showToast],
  );

  const applySkillRoll = useCallback(
    (
      base: AdventurerProfile,
      skillKey: SkillKey,
      opts: { guaranteedBonus?: boolean; maxCapTenths?: number; worldPos?: { x: number; z: number } } = {},
    ): AdventurerProfile => {
      const ua = uaStateRef.current;
      // Hunger & Thirst slowdown (UA Guide p.2)
      if ((ua.hunger < 15 || ua.thirst < 15) && Math.random() > 0.5) {
        return base;
      }
      const inDung = zoneRef.current === 'DUNGEON';
      const site = dungeonSitesRef.current.find((d) => d.id === dungeonIdRef.current);
      const dungMult = inDung ? getDungeonSkillGainMultiplier(site?.tier ?? 1, floorRef.current) : 1.0;

      const { skills, result } = tryAdvanceSkill(base.skills, skillKey, opts);
      let finalSkills = skills;
      let totalGain = result.gainedTenths;

      if (inDung && result.gainedTenths > 0 && dungMult > 1.3 && result.newValueTenths < SINGLE_SKILL_CAP) {
        const extraRoll = tryAdvanceSkill(skills, skillKey, { ...opts, guaranteedBonus: true });
        finalSkills = extraRoll.skills;
        totalGain += extraRoll.result.gainedTenths;
      }

      const next: AdventurerProfile = {
        ...base,
        skills: finalSkills,
        totalSkillTenths: computeTotalSkillTenths(finalSkills),
      };
      if (totalGain > 0) {
        soundEngine.playSkillGain();
        const pos = opts.worldPos || engineRef.current?.getPlayerPosition() || { x: 0, z: 0 };
        const swapNote = result.swappedFromName
          ? ` (swapped -${formatTenths(totalGain)} ${result.swappedFromName})`
          : '';
        const category = finalSkills[result.skillKey]?.category || 'COMBAT';
        engineRef.current?.spawnFloatingText(
          pos.x,
          2.6,
          pos.z,
          `+${formatTenths(totalGain)} ${result.displayName}`,
          {
            isSkillGain: true,
            skillCategory: category,
          },
        );
        if (swapNote) showToast(`+${formatTenths(totalGain)} ${result.displayName}${swapNote}`);
      } else if (result.blockedByCap) {
        showToast('Skill cap reached. Set a skill to DOWN (▼) to swap.');
      }
      return next;
    },
    [showToast],
  );

  const mutateProfile = useCallback(
    (updater: (prev: AdventurerProfile) => AdventurerProfile) => {
      setProfile((prev) => {
        const next = updater(prev);
        next.totalSkillTenths = computeTotalSkillTenths(next.skills);
        scheduleCloudSave(next);
        return next;
      });
    },
    [scheduleCloudSave],
  );

  const cancelCooldownBar = useCallback((silent = false) => {
    if (activeCooldownTimerRef.current !== null) {
      window.clearTimeout(activeCooldownTimerRef.current);
      activeCooldownTimerRef.current = null;
    }
    if (activeCooldownBarRef.current && !silent) {
      showToast(`Cancelled ${activeCooldownBarRef.current.label.replace(/\.\.\.$/, '')}.`);
    }
    setActiveCooldownBar(null);
  }, [showToast]);

  const handleApplyBandage = useCallback(() => {
    soundEngine.unlock();
    const p = profileRef.current;
    if (p.ghostMode) {
      showToast('Spirits cannot apply bandages. Resurrect at a priest or shrine.');
      return;
    }
    if (activeCooldownBarRef.current) {
      showToast('You are already busy applying a bandage.');
      return;
    }
    const hasBandage = p.inventory.some((i) => i.templateId === 'bandages' && i.quantity > 0);
    if (!hasBandage) {
      showToast('No Clean Bandages! Cut cloth with Scissors.');
      return;
    }
    const dex = uaStateRef.current.stats.dex || 50;
    const totalMs = Math.max(2800, Math.round(5200 - (dex / 100) * 1200));
    const startedAt = Date.now();
    const endsAt = startedAt + totalMs;

    setActiveCooldownBar({
      id: 'bandage_self',
      label: 'Applying Bandage...',
      totalMs,
      startedAt,
      endsAt,
      color: 'linear-gradient(90deg, #10b981 0%, #34d399 65%, #a7f3d0 100%)',
      glow: 'rgba(52, 211, 153, 0.55)',
    });
    setClockTick(startedAt);
    showToast(`Applying bandage... (${(totalMs / 1000).toFixed(1)}s)`);

    if (activeCooldownTimerRef.current !== null) {
      window.clearTimeout(activeCooldownTimerRef.current);
    }
    activeCooldownTimerRef.current = window.setTimeout(() => {
      activeCooldownTimerRef.current = null;
      setActiveCooldownBar(null);
      const cur = profileRef.current;
      if (cur.ghostMode) return;
      const stillHasBandage = cur.inventory.some((i) => i.templateId === 'bandages' && i.quantity > 0);
      if (!stillHasBandage) {
        showToast('Bandage application failed — no bandages remaining.');
        return;
      }
      const healAmt = Math.round(14 + (cur.skills.healing?.valueTenths ?? 0) / 40);
      const wasHurt = cur.hp < cur.maxHp;
      soundEngine.playHeal();
      engineRef.current?.triggerSwingAnim(false, 'HEAL');
      const pos = engineRef.current?.getPlayerPosition() || { x: 0, z: 0 };
      engineRef.current?.spawnBurst(pos.x, 1.3, pos.z, 0x34d399, 12, 3.0);
      engineRef.current?.spawnFloatingText(pos.x, 2.2, pos.z, `+${healAmt} HP`, {
        damageType: 'HEAL',
      });
      mutateProfile((prev) => {
        let next: AdventurerProfile = {
          ...prev,
          hp: Math.min(prev.maxHp, prev.hp + healAmt),
          inventory: consumeTemplate(prev.inventory, 'bandages', 1),
        };
        next = applySkillRoll(next, 'healing', { guaranteedBonus: wasHurt });
        if (wasHurt && Math.random() < 0.45) {
          next = applySkillRoll(next, 'focus', { guaranteedBonus: false });
        }
        return next;
      });
      showToast(`Bandage applied (+${healAmt} HP).`);
    }, totalMs);
  }, [applySkillRoll, mutateProfile, showToast]);

  // Cancel active bandage if player dies / enters Spirit form
  useEffect(() => {
    if (profile.ghostMode && activeCooldownBarRef.current) {
      cancelCooldownBar(true);
    }
  }, [profile.ghostMode, cancelCooldownBar]);

  // Cleanup bandage timer on unmount
  useEffect(() => {
    return () => {
      if (activeCooldownTimerRef.current !== null) {
        window.clearTimeout(activeCooldownTimerRef.current);
      }
    };
  }, []);

  const handleCreateCharacterComplete = useCallback(
    (result: CharacterCreationResult) => {
      const nextUa = createDefaultUaState('fighter');
      nextUa.stats = {
        ...nextUa.stats,
        str: result.stats.str,
        dex: result.stats.dex,
        int: result.stats.int,
      };
      nextUa.lastSavedAt = Date.now();
      saveUaState(nextUa);
      setUaState(nextUa);
      uaStateRef.current = nextUa;

      saveHeroAppearance(result.appearance);
      setAppearance(result.appearance);
      appearanceRef.current = result.appearance;

      setProfile(result.profile);
      profileRef.current = result.profile;
      scheduleCloudSave(result.profile);

      setCurrentTownId(result.homeTownId);
      townIdRef.current = result.homeTownId;
      setZone('TOWN');
      zoneRef.current = 'TOWN';
      setDrawer(null);
      setGhostAt(null);

      const nextHud = {
        ...hudConfig,
        moveStyle: result.appearance.moveStyle || hudConfig.moveStyle || 'HEROIC_STRIDE',
      };
      setHudConfig(nextHud);
      saveHudConfig(nextHud);

      const gearVis = computeGearVisual(result.profile, result.appearance);
      const spawnWorldPos = getTownWorldSpawnPos(result.homeTownId);
      overworldReturnPosRef.current = spawnWorldPos;
      setPlayerPos(spawnWorldPos);
      engineRef.current?.setTown(result.homeTownId, true);
      engineRef.current?.setSelfGearVisual(gearVis);
      engineRef.current?.setMovementAndCameraConfig({
        moveStyle: nextHud.moveStyle,
        cameraPreset: nextHud.cameraPreset,
        cameraSmooth: nextHud.cameraSmooth,
      });

      const pos = engineRef.current?.getPlayerPosition() || { ...spawnWorldPos, rotY: Math.PI };
      sendWs({
        type: 'player:sync',
        name: result.profile.name,
        title: computeCharacterTitle(result.profile.skills).title,
        zone: 'TOWN',
        townId: result.homeTownId,
        dungeonId: dungeonIdRef.current,
        x: pos.x,
        z: pos.z,
        rotY: pos.rotY,
        hp: result.profile.hp,
        maxHp: result.profile.maxHp,
        ghostMode: false,
        notoriety: deriveNotoriety(result.profile),
        cloakColor: result.profile.cloakColor || '#2b4f8c',
        gearVisual: gearVis,
      });

      setHasLocalSave(true);
      setIsCustomizing(false);
      soundEngine.unlock();
      setPhase('PLAYING');
      showToast(`Welcome to ${getTownDef(result.homeTownId).name}, ${result.profile.name}!`);
    },
    [scheduleCloudSave, sendWs, showToast],
  );

  // Firebase startup connection check, redirect sign-in completion & Auth listener
  useEffect(() => {
    testConnection();
    completeRedirectSignIn().catch(() => {});
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      setUser(fbUser);
      setAuthReady(true);
      if (fbUser) {
        try {
          const cloudData = await loadAdventurerFromCloud(fbUser.uid);
          if (cloudData) {
            cloudExistsRef.current = true;
            setHasLocalSave(true);
            setIsCustomizing(false);
            setProfile((prev) => {
              const migratedSkills = migrateSkillsTo46(
                cloudData.skills as unknown as Record<string, Partial<AdventurerProfile['skills'][SkillKey]>>,
              );
              const merged: AdventurerProfile = {
                ...prev,
                ...cloudData,
                skills: migratedSkills,
                equipment: { ...prev.equipment, ...(cloudData.equipment || {}) },
                virtues: { ...prev.virtues, ...(cloudData.virtues || {}) },
                inventory: Array.isArray(cloudData.inventory)
                  ? hydrateSavedInventory(cloudData.inventory)
                  : prev.inventory,
                companions: Array.isArray(cloudData.companions) ? cloudData.companions : prev.companions,
                templateId:
                  typeof cloudData.templateId === 'string' && cloudData.templateId
                    ? cloudData.templateId
                    : prev.templateId,
                cloakColor:
                  typeof cloudData.cloakColor === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(cloudData.cloakColor)
                    ? cloudData.cloakColor
                    : prev.cloakColor,
                hotbar: sanitizeHotbar(cloudData.hotbar, prev.hotbar || DEFAULT_HOTBAR),
                packCapacity: Math.max(BASE_PACK_CAPACITY, Math.min(MAX_PACK_CAPACITY, Math.floor(cloudData.packCapacity ?? prev.packCapacity ?? BASE_PACK_CAPACITY))),
                homeTownId:
                  typeof cloudData.homeTownId === 'string' && cloudData.homeTownId in TOWN_BY_ID
                    ? cloudData.homeTownId
                    : prev.homeTownId || DEFAULT_TOWN_ID,
              };
              merged.totalSkillTenths = computeTotalSkillTenths(merged.skills);
              try {
                window.localStorage.setItem(LOCAL_SAVE_KEY, JSON.stringify(merged));
              } catch {
                // ignore quota errors
              }
              return merged;
            });
            if (cloudData.appearance && typeof cloudData.appearance === 'object') {
              const mergedAppearance: HeroAppearance = {
                ...DEFAULT_HERO_APPEARANCE,
                ...appearanceRef.current,
                ...cloudData.appearance,
              };
              setAppearance(mergedAppearance);
              appearanceRef.current = mergedAppearance;
              saveHeroAppearance(mergedAppearance);
            }
            if (cloudData.homestead && typeof cloudData.homestead === 'object') {
              const baseHome = createDefaultHomestead(
                typeof cloudData.name === 'string' && cloudData.name ? cloudData.name : profileRef.current.name,
              );
              const rawHome = cloudData.homestead;
              const mergedHome: HomesteadState = {
                ...baseHome,
                ...rawHome,
                tier: rawHome.tier === 2 || rawHome.tier === 3 ? rawHome.tier : 1,
                plots:
                  Array.isArray(rawHome.plots) && rawHome.plots.length >= 9
                    ? rawHome.plots.slice(0, 9)
                    : baseHome.plots,
                furniture: Array.isArray(rawHome.furniture) ? rawHome.furniture.slice(0, 20) : baseHome.furniture,
                stash: Array.isArray(rawHome.stash) ? rawHome.stash.slice(0, 50) : [],
                totalHarvested: typeof rawHome.totalHarvested === 'number' ? rawHome.totalHarvested : 0,
                lastUpdatedAt: Date.now(),
              };
              setHomestead(mergedHome);
              homesteadRef.current = mergedHome;
              saveHomesteadState(
                typeof cloudData.name === 'string' && cloudData.name ? cloudData.name : profileRef.current.name,
                mergedHome,
              );
              engineRef.current?.syncHomestead(mergedHome);
            }
            if (typeof cloudData.homeTownId === 'string' && cloudData.homeTownId in TOWN_BY_ID) {
              const cloudTown = cloudData.homeTownId as TownId;
              const cloudSpawn = getTownWorldSpawnPos(cloudTown);
              overworldReturnPosRef.current = cloudSpawn;
              setPlayerPos(cloudSpawn);
              setCurrentTownId(cloudTown);
              engineRef.current?.setTown(cloudTown, true);
            }
            showToast('Cloud adventurer loaded.');
          } else {
            cloudExistsRef.current = false;
            if (hasLocalProfileSaved()) {
              saveAdventurerToCloud(
                fbUser.uid,
                profileRef.current,
                false,
                appearanceRef.current,
                homesteadRef.current,
              )
                .then(() => {
                  cloudExistsRef.current = true;
                })
                .catch(() => {});
            }
          }
        } catch {
          showToast('Using local save while cloud sync settles.');
        }
      } else {
        cloudExistsRef.current = false;
      }
    });
    return unsub;
  }, [showToast]);

  // Firestore Cloud Marketplace listener (active whenever live shard WS is offline)
  useEffect(() => {
    if (!authReady || wsConnected) return;
    const unsub = subscribeCloudMarketListings(
      user?.uid ?? null,
      (state) => {
        setMarketListings(state.listings);
        setMarketHistory(state.history);
        setMarketEscrowGold(state.escrowGold);
        cloudClaimableMarketIdsRef.current = state.claimableIds;
      },
      () => {
        // leave current list if offline/blocked
      },
    );
    return unsub;
  }, [authReady, wsConnected, user?.uid]);

  // Core drills & meditation
  const handleTrainDummy = useCallback(
    (dummyIdOrEvt?: unknown) => {
      soundEngine.unlock();
      const p = profileRef.current;
      if (p.ghostMode) return showToast('Resurrect at a Virtue Shrine first.');
      const dummyId = typeof dummyIdOrEvt === 'string' ? dummyIdOrEvt : 'dummy_1';
      soundEngine.playSwordSwing();
      engineRef.current?.triggerSwingAnim(false, 'MELEE');
      engineRef.current?.triggerTownPropReaction(dummyId);
      const pos = engineRef.current?.getPlayerPosition() || { x: 0, z: 0 };
      const paper = computePaperdollStats(p);
      const eqWpn = p.equipment.MAIN_HAND ? p.inventory.find((i) => i.id === p.equipment.MAIN_HAND) : undefined;
      const crit = rollCriticalStrike({
        primaryTenths: p.skills.melee_fighting.valueTenths,
        focusTenths: p.skills.focus.valueTenths,
        masteriesTenths: p.skills.skill_masteries.valueTenths,
        hitChanceIncrease: paper.mods.hitChanceIncrease,
      });
      const dummyDmg = Math.round(
        calcMeleeDamage({
          weaponPower: paper.weaponAttack,
          weaponStats: eqWpn?.weaponStats,
          mods: paper.mods,
          weaponSkillTenths: p.skills.melee_fighting.valueTenths,
          tacticsTenths: p.skills.armslore.valueTenths,
          anatomyTenths: p.skills.focus.valueTenths,
          companionBonus: 0,
          weaponDurability: p.weaponDurability,
        }) * crit.multiplier,
      );
      engineRef.current?.spawnBurst(pos.x, 1.3, pos.z, crit.isCrit ? 0xfacc15 : 0xf2c86b, crit.isCrit ? 14 : 8, 3.4);
      engineRef.current?.spawnFloatingText(pos.x, 1.9, pos.z, `-${dummyDmg}`, {
        damageType: 'PHYSICAL',
        isCrit: crit.isCrit,
      });
      if (p.skills.melee_fighting.valueTenths >= PRACTICE_DRILL_CAP) {
        return showToast('Practice dummy caps at 60.0. Fight dungeon foes to advance further.');
      }
      mutateProfile((prev) => {
        let next = applySkillRoll(prev, 'melee_fighting', {
          guaranteedBonus: true,
          maxCapTenths: PRACTICE_DRILL_CAP,
        });
        next = applySkillRoll(next, 'armslore', {
          guaranteedBonus: false,
          maxCapTenths: PRACTICE_DRILL_CAP,
        });
        next.stamina = Math.max(0, next.stamina - 4);
        return next;
      });
    },
    [applySkillRoll, mutateProfile, showToast],
  );

  const handleTrainSpell = useCallback(() => {
    soundEngine.unlock();
    const p = profileRef.current;
    if (p.ghostMode) return showToast('Resurrect at a Virtue Shrine first.');
    if (p.mana < 8) return showToast('Need 8 Mana for arcane spell drill.');
    if (p.skills.magery_eval_med.valueTenths >= PRACTICE_DRILL_CAP) {
      return showToast('Spell drill caps at 60.0. Cast spells in dungeons to advance further.');
    }
    soundEngine.playFireball();
    engineRef.current?.triggerSwingAnim(false, 'CAST');
    const pos = engineRef.current?.getPlayerPosition() || { x: 0, z: 0 };
    engineRef.current?.spawnBurst(pos.x, 1.5, pos.z, 0x4ca9ff, 12, 3.8);
    mutateProfile((prev) => {
      let next = { ...prev, mana: Math.max(0, prev.mana - 8) };
      next = applySkillRoll(next, 'magery_eval_med', {
        guaranteedBonus: true,
        maxCapTenths: PRACTICE_DRILL_CAP,
      });
      next = applySkillRoll(next, 'focus', {
        guaranteedBonus: false,
        maxCapTenths: PRACTICE_DRILL_CAP,
      });
      return next;
    });
  }, [applySkillRoll, mutateProfile, showToast]);

  const handleMeditate = useCallback(() => {
    soundEngine.unlock();
    const now = Date.now();
    if (now < medCdUntil) return;
    const p = profileRef.current;
    if (p.ghostMode) return showToast('Spirits cannot meditate.');
    const paper = computePaperdollStats(p);
    const { manaRestored, hampered } = calcActiveMeditation({
      meditationTenths: p.skills.magery_eval_med.valueTenths,
      armorRating: paper.totalArmorRating,
      mageArmor: paper.mods.mageArmor,
    });
    const stamRestored = Math.round(12 + p.skills.focus.valueTenths / 75);
    soundEngine.playMeditate();
    engineRef.current?.triggerSwingAnim(false, 'HEAL');
    setMedCdUntil(now + ACTIVE_MEDITATION_COOLDOWN * 1000);
    const pos = engineRef.current?.getPlayerPosition() || { x: 0, z: 0 };
    engineRef.current?.spawnBurst(pos.x, 1.2, pos.z, 0x38bdf8, 10, 2.5);
    engineRef.current?.spawnFloatingText(pos.x, 2.0, pos.z, `+${manaRestored} MP · +${stamRestored} ST`, {
      damageType: 'ARCANE',
    });
    if (hampered) showToast('Heavy armor hampers focus (0.55× meditation gain).');
    sendWs({ type: 'player:action', action: 'MEDITATE' });
    mutateProfile((prev) => {
      let next: AdventurerProfile = {
        ...prev,
        mana: Math.min(prev.maxMana, prev.mana + manaRestored),
        stamina: Math.min(prev.maxStamina, prev.stamina + stamRestored),
      };
      next = applySkillRoll(next, 'focus', { guaranteedBonus: true });
      return applySkillRoll(next, 'magery_eval_med', { guaranteedBonus: false });
    });
  }, [applySkillRoll, medCdUntil, mutateProfile, sendWs, showToast]);

  const handleDodgeRoll = useCallback(() => {
    soundEngine.unlock();
    const now = Date.now();
    if (now < dodgeCdUntil) return;
    const p = profileRef.current;
    if (p.ghostMode) return showToast('Spirits cannot dodge roll.');
    if (p.stamina < 18) return showToast('Need 18 Stamina to dodge roll.');
    soundEngine.playDodge();
    soundEngine.playCombatVoice('DODGE');
    setDodgeCdUntil(now + 1300);
    setDodgeUntil(now + 1200);
    engineRef.current?.triggerSwingAnim(false, 'DODGE');
    engineRef.current?.dashTowardCursor(4.8, 0x93c5fd);
    sendWs({ type: 'player:action', action: 'DODGE' });
    mutateProfile((prev) => {
      let next = { ...prev, stamina: Math.max(0, prev.stamina - 18) };
      if (Math.random() <= 0.35) next = applySkillRoll(next, 'ninjitsu', { guaranteedBonus: false });
      return next;
    });
  }, [applySkillRoll, dodgeCdUntil, mutateProfile, sendWs, showToast]);

  const pickTargetEnemy = useCallback(
    (preferX?: number, preferZ?: number, maxRange = 12): LiveEnemyState | null => {
      const list = enemiesRef.current.filter(
        (e) =>
          e.alive &&
          e.zone === zoneRef.current &&
          (zoneRef.current === 'TOWN' || e.locationId === dungeonIdRef.current),
      );
      if (list.length === 0) return null;
      if (preferX !== undefined && preferZ !== undefined) {
        let best: LiveEnemyState | null = null;
        let bestDist = 4.2;
        for (const e of list) {
          const d = Math.hypot(e.x - preferX, e.z - preferZ);
          if (d < bestDist) {
            bestDist = d;
            best = e;
          }
        }
        if (best) return best;
      }
      if (selectedEnemyRef.current) {
        const sel = list.find((e) => e.id === selectedEnemyRef.current);
        if (sel) return sel;
      }
      const pos = engineRef.current?.getPlayerPosition() || { x: 0, z: 0 };
      let nearest: LiveEnemyState | null = null;
      let best = Infinity;
      for (const e of list) {
        const d = Math.hypot(e.x - pos.x, e.z - pos.z);
        if (d < best) {
          best = d;
          nearest = e;
        }
      }
      return best <= maxRange ? nearest : null;
    },
    [],
  );

  // Unified Diablo-style 14-ability runner
  const executeAbility = useCallback(
    (abilityId: AbilityId, targetX?: number, targetZ?: number, explicitEnemyId?: string | null) => {
      soundEngine.unlock();
      const def = ABILITIES[abilityId];
      if (!def) return;
      const now = Date.now();
      const cdUntil = abilityCdsRef.current[abilityId] ?? 0;
      if (now < cdUntil) return;

      const p = profileRef.current;
      if (p.ghostMode) return showToast('Resurrect at a Virtue Shrine first.');

      const paper = computePaperdollStats(p);
      const mods = paper.mods;
      const equippedWeapon = p.equipment.MAIN_HAND
        ? p.inventory.find((i) => i.id === p.equipment.MAIN_HAND)
        : undefined;
      const effWeapon = computeEffectiveWeaponStats(equippedWeapon, mods);
      const isMagic = def.manaCost > 0 && def.kind !== 'MELEE';
      const effectiveManaCost =
        def.manaCost > 0 ? Math.max(1, Math.round(def.manaCost * (1 - mods.lowerManaCost / 100))) : 0;

      if (effectiveManaCost > 0 && p.mana < effectiveManaCost) {
        return showToast(`Need ${effectiveManaCost} Mana.`);
      }
      if (def.staminaCost > 0 && p.stamina < def.staminaCost) {
        return showToast(`Need ${def.staminaCost} Stamina.`);
      }

      const pos = engineRef.current?.getPlayerPosition() || { x: 0, z: 0 };
      const cursor = engineRef.current?.getCursorWorld() || { x: pos.x, z: pos.z - 4 };
      const aimX = targetX ?? cursor.x;
      const aimZ = targetZ ?? cursor.z;
      const colorNum = hexToNumber(def.colorHex);
      const companionBonus = p.companions.reduce((a, c) => a + c.powerBonus, 0);

      // Compute cooldown factoring Weapon Speed + Swing Speed Increase for strikes, FC/FCR for spells
      const effectiveCooldownSec =
        abilityId === 'basic_strike'
          ? effWeapon.combatCooldownSec
          : isMagic
            ? Math.max(0.55, def.cooldownSec * (1 - mods.fasterCasting * 0.08 - mods.fasterCastRecovery * 0.04))
            : def.kind === 'MELEE' || abilityId === 'archery_volley'
              ? Math.max(0.5, def.cooldownSec * (1 - Math.min(0.35, mods.swingSpeedIncrease / 100)))
              : def.cooldownSec;

      setAbilityCds((prev) => ({ ...prev, [abilityId]: now + Math.round(effectiveCooldownSec * 1000) }));

      // HEAL
      if (def.kind === 'HEAL') {
        const baseAmount = calcSpellPower({
          basePower: def.basePower,
          mageryTenths: p.skills.magery_eval_med.valueTenths,
          synergyTenths: p.skills.healing.valueTenths,
          isHeal: true,
          mods,
        });
        const crit = rollCriticalStrike({
          primaryTenths: p.skills[def.skillKey].valueTenths,
          focusTenths: p.skills.focus.valueTenths,
          masteriesTenths: p.skills.skill_masteries.valueTenths,
          hitChanceIncrease: mods.hitChanceIncrease,
        });
        const amount = Math.round(baseAmount * crit.multiplier);
        soundEngine.playHeal();
        soundEngine.playCombatVoice('CAST');
        engineRef.current?.triggerSwingAnim(crit.isCrit, 'HEAL');
        engineRef.current?.spawnBurst(pos.x, 1.3, pos.z, colorNum, crit.isCrit ? 20 : 14, 3.2);
        engineRef.current?.spawnFloatingText(pos.x, 2.2, pos.z, `+${amount} HP`, {
          damageType: 'HEAL',
          isCrit: crit.isCrit,
        });
        sendWs({ type: 'player:action', action: abilityId });
        mutateProfile((prev) => {
          let next = {
            ...prev,
            mana: Math.max(0, prev.mana - effectiveManaCost),
            stamina: Math.max(0, prev.stamina - def.staminaCost),
            hp: Math.min(prev.maxHp, prev.hp + amount),
          };
          next = applySkillRoll(next, def.skillKey, { guaranteedBonus: true });
          if (def.secondarySkillKey) {
            next = applySkillRoll(next, def.secondarySkillKey, { guaranteedBonus: false });
          }
          return next;
        });
        return;
      }

      const visibleEnemies = enemiesRef.current.filter(
        (e) =>
          e.alive &&
          e.zone === zoneRef.current &&
          (zoneRef.current === 'TOWN' || e.locationId === dungeonIdRef.current),
      );

      // Apply UO On-Hit weapon mod procs (Leeches, Hit Spells, Hit Areas, Slayer, Velocity, Lower Defense)
      const triggerWeaponOnHitEffects = (
        hitTarget: LiveEnemyState,
        dealtDmg: number,
        allowWeaponOnHit: boolean,
      ): { bonusHp: number; bonusMp: number; bonusSt: number; repairDur: number } => {
        const res = { bonusHp: 0, bonusMp: 0, bonusSt: 0, repairDur: 0 };
        if (!allowWeaponOnHit) return res;

        // Leech procs
        if (mods.hitLifeLeech > 0 && Math.random() * 100 < 55) {
          res.bonusHp += Math.max(1, Math.round(dealtDmg * (mods.hitLifeLeech / 100) * 0.45));
        }
        if (mods.hitManaLeech > 0 && Math.random() * 100 < 55) {
          res.bonusMp += Math.max(1, Math.round(dealtDmg * (mods.hitManaLeech / 100) * 0.45));
        }
        if (mods.hitStaminaLeech > 0 && Math.random() * 100 < 55) {
          res.bonusSt += Math.max(1, Math.round(dealtDmg * (mods.hitStaminaLeech / 100) * 0.45));
        }

        // Direct Hit Spell procs
        const singleSpellProcs: Array<{ chance: number; label: string; color: number; mult: number; dtype: 'FIRE' | 'ARCANE' | 'NECRO' }> = [
          { chance: mods.hitFireball, label: 'Fireball', color: 0xf97316, mult: 0.42, dtype: 'FIRE' },
          { chance: mods.hitLightning, label: 'Lightning', color: 0x38bdf8, mult: 0.45, dtype: 'ARCANE' },
          { chance: mods.hitHarm, label: 'Harm', color: 0x93c5fd, mult: 0.36, dtype: 'NECRO' },
          { chance: mods.hitMagicArrow, label: 'Magic Arrow', color: 0xfacc15, mult: 0.28, dtype: 'ARCANE' },
          { chance: mods.hitDispel, label: 'Dispel', color: 0xe2e8f0, mult: 0.34, dtype: 'ARCANE' },
        ];
        for (const sp of singleSpellProcs) {
          if (sp.chance > 0 && Math.random() * 100 < sp.chance) {
            const procDmg = Math.max(4, Math.round(dealtDmg * sp.mult));
            engineRef.current?.spawnBurst(hitTarget.x, 1.45, hitTarget.z, sp.color, 10, 4.2);
            engineRef.current?.spawnFloatingText(hitTarget.x + 0.35, 2.55, hitTarget.z, `${sp.label} -${procDmg}`, {
              damageType: sp.dtype,
            });
            sendWs({ type: 'enemy:hit', enemyId: hitTarget.id, damage: procDmg, source: `mod_${sp.label}` });
          }
        }

        // Hit Area AoE procs
        const areaProcs: Array<{ chance: number; label: string; color: number; dtype: 'FIRE' | 'ARCANE' | 'POISON' | 'PHYSICAL' }> = [
          { chance: mods.hitFireArea, label: 'Fire Area', color: 0xf97316, dtype: 'FIRE' },
          { chance: mods.hitColdArea, label: 'Cold Area', color: 0x60a5fa, dtype: 'ARCANE' },
          { chance: mods.hitPoisonArea, label: 'Poison Area', color: 0x84cc16, dtype: 'POISON' },
          { chance: mods.hitEnergyArea, label: 'Energy Area', color: 0x38bdf8, dtype: 'ARCANE' },
          { chance: mods.hitPhysicalArea, label: 'Cleave Area', color: 0xe2e8f0, dtype: 'PHYSICAL' },
        ];
        for (const ap of areaProcs) {
          if (ap.chance > 0 && Math.random() * 100 < ap.chance) {
            const areaDmg = Math.max(4, Math.round(dealtDmg * 0.32));
            engineRef.current?.spawnGroundBlast(hitTarget.x, hitTarget.z, 3.6, ap.color, 0.38);
            const nearby = visibleEnemies.filter((ne) => Math.hypot(ne.x - hitTarget.x, ne.z - hitTarget.z) <= 3.8);
            for (const ne of nearby) {
              engineRef.current?.spawnFloatingText(ne.x, 2.4, ne.z, `-${areaDmg}`, { damageType: ap.dtype });
              sendWs({ type: 'enemy:hit', enemyId: ne.id, damage: areaDmg, source: `mod_${ap.label}` });
            }
          }
        }

        // Hit Lower Defense / Lower Attack bonus pierce
        if (mods.hitLowerDefense > 0 && Math.random() * 100 < mods.hitLowerDefense) {
          const pierceDmg = Math.max(3, Math.round(dealtDmg * 0.22));
          engineRef.current?.spawnFloatingText(hitTarget.x - 0.35, 2.45, hitTarget.z, `Sunder -${pierceDmg}`, {
            damageType: 'PHYSICAL',
          });
          sendWs({ type: 'enemy:hit', enemyId: hitTarget.id, damage: pierceDmg, source: 'mod_lower_def' });
        }

        // Self Repair
        if (mods.selfRepair > 0 && Math.random() < mods.selfRepair * 0.1) {
          res.repairDur = 1;
        }
        return res;
      };

      const checkSlayerMultiplier = (enemy?: LiveEnemyState): number => {
        if (!enemy || mods.slayers.length === 0) return 1.0;
        const arch = enemy.archetype;
        const matches =
          (mods.slayers.includes('Undead Slayer') && (arch === 'SKELETON' || arch === 'WRAITH' || arch === 'BOSS_LICH')) ||
          (mods.slayers.includes('Arachnid Slayer') && arch === 'SPIDER') ||
          (mods.slayers.includes('Demon Slayer') && (arch === 'CULTIST' || arch === 'BOSS_LICH')) ||
          (mods.slayers.includes('Elemental Slayer') && arch === 'GOLEM') ||
          (mods.slayers.includes('Repond Slayer') && arch === 'BANDIT') ||
          (mods.slayers.includes('Reptilian Slayer') && arch === 'BOSS_WYRM');
        return matches ? 1.45 : 1.0;
      };

      // Resolve effective weapon skill (supports Use Best Weapon Skill & Mage Weapon mods)
      const resolveWeaponSkillTenths = (baseSkillKey: SkillKey): number => {
        let sk = p.skills[baseSkillKey]?.valueTenths ?? 0;
        if (mods.useBestWeaponSkill) {
          sk = Math.max(
            sk,
            p.skills.melee_fighting.valueTenths,
            p.skills.archery.valueTenths,
            p.skills.throwing.valueTenths,
            p.skills.bushido.valueTenths,
            p.skills.chivalry.valueTenths,
          );
        }
        if (mods.mageWeaponOffset !== null) {
          sk = Math.max(sk, Math.max(0, p.skills.magery_eval_med.valueTenths + mods.mageWeaponOffset * 10));
        }
        return sk;
      };

      // DASH
      if (def.kind === 'DASH') {
        soundEngine.playDodge();
        soundEngine.playCombatVoice('DODGE');
        setDodgeUntil(now + 950);
        engineRef.current?.triggerSwingAnim(true, 'DODGE');
        const landed = engineRef.current?.dashTowardCursor(def.range, colorNum) || pos;
        engineRef.current?.spawnGroundBlast(landed.x, landed.z, 2.2, colorNum, 0.38);
        sendWs({ type: 'player:action', action: abilityId, targetX: landed.x, targetZ: landed.z });
        const hit = visibleEnemies.filter((e) => Math.hypot(e.x - landed.x, e.z - landed.z) <= 3.6);
        let leechHp = 0;
        let leechMp = 0;
        let leechSt = 0;
        for (const e of hit) {
          const crit = rollCriticalStrike({
            primaryTenths: resolveWeaponSkillTenths(def.skillKey),
            focusTenths: p.skills.focus.valueTenths,
            masteriesTenths: p.skills.skill_masteries.valueTenths,
            hitChanceIncrease: mods.hitChanceIncrease,
          });
          const dmg = Math.round(
            calcMeleeDamage({
              weaponPower: Math.round(paper.weaponAttack * 0.8) + def.basePower * 0.4,
              weaponStats: equippedWeapon?.weaponStats,
              mods,
              weaponSkillTenths: resolveWeaponSkillTenths(def.skillKey),
              tacticsTenths: p.skills.armslore.valueTenths,
              anatomyTenths: p.skills.focus.valueTenths,
              companionBonus,
              weaponDurability: p.weaponDurability,
            }) *
              crit.multiplier *
              checkSlayerMultiplier(e),
          );
          if (crit.isCrit) {
            engineRef.current?.spawnBurst(e.x, 1.4, e.z, colorNum, 16, 4.8);
          }
          engineRef.current?.spawnFloatingText(e.x, 2.1, e.z, `-${dmg}`, {
            damageType: def.damageType,
            isCrit: crit.isCrit,
          });
          sendWs({ type: 'enemy:hit', enemyId: e.id, damage: dmg, source: abilityId });
          const proc = triggerWeaponOnHitEffects(e, dmg, true);
          leechHp += proc.bonusHp;
          leechMp += proc.bonusMp;
          leechSt += proc.bonusSt;
        }
        mutateProfile((prev) => {
          let next = {
            ...prev,
            hp: Math.min(prev.maxHp, prev.hp + leechHp),
            mana: Math.min(prev.maxMana, Math.max(0, prev.mana - effectiveManaCost) + leechMp),
            stamina: Math.min(prev.maxStamina, Math.max(0, prev.stamina - def.staminaCost) + leechSt),
          };
          next = applySkillRoll(next, def.skillKey, { guaranteedBonus: true });
          if (def.secondarySkillKey) {
            next = applySkillRoll(next, def.secondarySkillKey, { guaranteedBonus: false });
          }
          return next;
        });
        return;
      }

      const isRangedBasicStrike = abilityId === 'basic_strike' && effWeapon.isRanged;
      const effectiveKind = isRangedBasicStrike ? 'PROJECTILE' : def.kind;
      const effectiveRange =
        isRangedBasicStrike || abilityId === 'archery_volley'
          ? effWeapon.range
          : abilityId === 'basic_strike'
            ? effWeapon.range
            : def.range;

      const resolveActionKind = (): HeroActionAnimKind => {
        if (effectiveKind === 'AOE_SELF') return 'CLEAVE';
        if (effectiveKind === 'AOE_CURSOR') return 'CAST';
        if (effectiveKind === 'PROJECTILE') return effectiveManaCost > 0 ? 'CAST' : 'MELEE';
        return abilityId === 'bushido_cleave' || abilityId === 'chivalry_strike' ? 'CLEAVE' : 'MELEE';
      };

      const hasTownCombatTarget =
        zoneRef.current === 'TOWN' &&
        (Boolean(explicitEnemyId && visibleEnemies.some((e) => e.id === explicitEnemyId)) ||
          (effectiveKind === 'AOE_SELF' &&
            visibleEnemies.some((e) => Math.hypot(e.x - pos.x, e.z - pos.z) <= effectiveRange + 0.8)) ||
          (effectiveKind === 'AOE_CURSOR' &&
            visibleEnemies.some((e) => Math.hypot(e.x - aimX, e.z - aimZ) <= 4.0)) ||
          (effectiveKind === 'PROJECTILE' && Boolean(pickTargetEnemy(aimX, aimZ, effectiveRange))) ||
          (effectiveKind === 'MELEE' && Boolean(pickTargetEnemy(aimX, aimZ, Math.max(4.5, effectiveRange + 1.8)))));

      // Town fallback drills when no border/custom enemy is targeted in range
      if (zoneRef.current !== 'DUNGEON' && !hasTownCombatTarget) {
        const actionKind = resolveActionKind();
        if (effectiveKind === 'MELEE' || effectiveKind === 'AOE_SELF') {
          soundEngine.playSwordSwing();
          soundEngine.playCombatVoice(effectiveKind === 'AOE_SELF' ? 'SHOUT' : 'GRUNT');
          engineRef.current?.triggerSwingAnim(abilityId !== 'basic_strike', actionKind, colorNum);
          engineRef.current?.spawnGroundBlast(pos.x, pos.z, effectiveKind === 'AOE_SELF' ? effectiveRange : 1.8, colorNum, 0.4);
          engineRef.current?.spawnBurst(pos.x, 1.3, pos.z, colorNum, 10, 3.6);
        } else if (effectiveKind === 'PROJECTILE') {
          soundEngine.playFireball();
          soundEngine.playCombatVoice(effectiveManaCost > 0 ? 'CAST' : 'GRUNT');
          engineRef.current?.triggerSwingAnim(false, actionKind, colorNum);
          engineRef.current?.spawnProjectile(pos.x, pos.z, aimX, aimZ, colorNum, 0.28);
          engineRef.current?.spawnBurst(aimX, 1.2, aimZ, colorNum, 8, 3.2);
        } else if (effectiveKind === 'AOE_CURSOR') {
          soundEngine.playFlameStrike();
          soundEngine.playCombatVoice('CAST');
          engineRef.current?.triggerSwingAnim(true, actionKind, colorNum);
          engineRef.current?.spawnGroundBlast(aimX, aimZ, 3.2, colorNum, 0.5);
          engineRef.current?.spawnBurst(aimX, 1.3, aimZ, colorNum, 14, 4.2);
        }
        const drillSkill = isRangedBasicStrike ? 'archery' : def.skillKey;
        mutateProfile((prev) => {
          let next = {
            ...prev,
            mana: Math.max(0, prev.mana - effectiveManaCost),
            stamina: Math.max(0, prev.stamina - def.staminaCost),
          };
          next = applySkillRoll(next, drillSkill, {
            guaranteedBonus: true,
            maxCapTenths: PRACTICE_DRILL_CAP,
          });
          if (def.secondarySkillKey) {
            next = applySkillRoll(next, def.secondarySkillKey, {
              guaranteedBonus: false,
              maxCapTenths: PRACTICE_DRILL_CAP,
            });
          }
          return next;
        });
        return;
      }

      // LIVE COMBAT (Dungeon or Town Outskirts)
      const computeHitDmg = (enemy?: LiveEnemyState): { dmg: number; isCrit: boolean } => {
        const valorBonus = enemy?.isBoss ? p.virtues.VALOR.rank * 2 : 0;
        const primaryKey = isRangedBasicStrike ? 'archery' : def.skillKey;
        const wpnSkillTenths = isMagic ? p.skills[primaryKey].valueTenths : resolveWeaponSkillTenths(primaryKey);
        const crit = rollCriticalStrike({
          primaryTenths: wpnSkillTenths,
          focusTenths: p.skills.focus.valueTenths,
          masteriesTenths: p.skills.skill_masteries.valueTenths,
          hitChanceIncrease: mods.hitChanceIncrease,
        });
        let baseDmg = isMagic
          ? calcSpellPower({
              basePower: def.basePower,
              mageryTenths: p.skills[def.skillKey].valueTenths,
              synergyTenths: def.secondarySkillKey ? p.skills[def.secondarySkillKey].valueTenths : 0,
              isHeal: false,
              mods,
            }) + valorBonus
          : calcMeleeDamage({
              weaponPower: paper.weaponAttack + Math.round((def.basePower - 10) * 0.55),
              weaponStats: equippedWeapon?.weaponStats,
              mods,
              weaponSkillTenths: wpnSkillTenths,
              tacticsTenths: p.skills.armslore.valueTenths,
              anatomyTenths: p.skills.focus.valueTenths,
              companionBonus,
              weaponDurability: p.weaponDurability,
            }) + valorBonus;

        if (!isMagic && effWeapon.isRanged && mods.velocity > 0 && enemy) {
          const dist = Math.hypot(enemy.x - pos.x, enemy.z - pos.z);
          if (Math.random() * 100 < mods.velocity) {
            baseDmg += Math.round(Math.min(18, dist * 1.1));
          }
        }
        baseDmg = Math.round(baseDmg * checkSlayerMultiplier(enemy));
        return {
          dmg: Math.max(1, Math.round(baseDmg * crit.multiplier)),
          isCrit: crit.isCrit,
        };
      };

      if (effectiveKind === 'AOE_SELF') {
        soundEngine.playParryBash();
        soundEngine.playCombatVoice('SHOUT');
        engineRef.current?.triggerSwingAnim(true, 'CLEAVE', colorNum);
        engineRef.current?.spawnGroundBlast(pos.x, pos.z, effectiveRange, colorNum, 0.44);
        const hits = visibleEnemies.filter(
          (e) => Math.hypot(e.x - pos.x, e.z - pos.z) <= effectiveRange + 0.8,
        );
        let leechHp = 0;
        let leechMp = 0;
        let leechSt = 0;
        let repairDur = 0;
        for (const e of hits) {
          const { dmg, isCrit } = computeHitDmg(e);
          engineRef.current?.spawnBurst(e.x, 1.3, e.z, colorNum, isCrit ? 16 : 10, isCrit ? 5.0 : 4.2);
          engineRef.current?.spawnFloatingText(e.x, 2.2, e.z, `-${dmg}`, {
            damageType: def.damageType,
            isCrit,
          });
          sendWs({ type: 'enemy:hit', enemyId: e.id, damage: dmg, source: abilityId });
          const proc = triggerWeaponOnHitEffects(e, dmg, !isMagic);
          leechHp += proc.bonusHp;
          leechMp += proc.bonusMp;
          leechSt += proc.bonusSt;
          repairDur = Math.max(repairDur, proc.repairDur);
        }
        sendWs({ type: 'player:action', action: abilityId });
        const selfHeal = (abilityId === 'chivalry_strike' ? 8 : 0) + leechHp;
        mutateProfile((prev) => {
          let next = {
            ...prev,
            mana: Math.min(prev.maxMana, Math.max(0, prev.mana - effectiveManaCost) + leechMp),
            stamina: Math.min(prev.maxStamina, Math.max(0, prev.stamina - def.staminaCost) + leechSt),
            hp: Math.min(prev.maxHp, prev.hp + selfHeal),
            weaponDurability: Math.min(100, prev.weaponDurability + repairDur),
          };
          next = applySkillRoll(next, def.skillKey, { guaranteedBonus: hits.length > 0 });
          if (def.secondarySkillKey) {
            next = applySkillRoll(next, def.secondarySkillKey, { guaranteedBonus: false });
          }
          return next;
        });
        return;
      }

      if (effectiveKind === 'AOE_CURSOR') {
        soundEngine.playFlameStrike();
        soundEngine.playCombatVoice('CAST');
        engineRef.current?.triggerSwingAnim(true, 'CAST', colorNum);
        engineRef.current?.triggerScreenShake(0.32);
        engineRef.current?.spawnGroundBlast(aimX, aimZ, 3.6, colorNum, 0.52);
        engineRef.current?.spawnBurst(aimX, 1.3, aimZ, colorNum, 18, 4.8);
        const hits = visibleEnemies.filter(
          (e) => Math.hypot(e.x - aimX, e.z - aimZ) <= 4.0,
        );
        for (const e of hits) {
          const { dmg, isCrit } = computeHitDmg(e);
          if (isCrit) engineRef.current?.spawnBurst(e.x, 1.4, e.z, colorNum, 16, 5.0);
          engineRef.current?.spawnFloatingText(e.x, 2.3, e.z, `-${dmg}`, {
            damageType: def.damageType,
            isCrit,
          });
          sendWs({ type: 'enemy:hit', enemyId: e.id, damage: dmg, source: abilityId });
        }
        sendWs({ type: 'player:action', action: abilityId, targetX: aimX, targetZ: aimZ });
        mutateProfile((prev) => {
          let next = {
            ...prev,
            mana: Math.max(0, prev.mana - effectiveManaCost),
            stamina: Math.max(0, prev.stamina - def.staminaCost),
          };
          next = applySkillRoll(next, def.skillKey, { guaranteedBonus: true });
          if (def.secondarySkillKey) {
            next = applySkillRoll(next, def.secondarySkillKey, { guaranteedBonus: false });
          }
          return next;
        });
        return;
      }

      if (effectiveKind === 'PROJECTILE') {
        const target =
          (explicitEnemyId ? visibleEnemies.find((e) => e.id === explicitEnemyId) : null) ||
          pickTargetEnemy(aimX, aimZ, effectiveRange);
        const endX = target ? target.x : aimX;
        const endZ = target ? target.z : aimZ;
        soundEngine.playFireball();
        soundEngine.playCombatVoice(effectiveManaCost > 0 ? 'CAST' : 'GRUNT');
        engineRef.current?.triggerSwingAnim(false, effectiveManaCost > 0 ? 'CAST' : 'MELEE', colorNum);
        engineRef.current?.spawnProjectile(pos.x, pos.z, endX, endZ, isRangedBasicStrike ? 0x86efac : colorNum, 0.26);
        let leechHp = 0;
        let leechMp = 0;
        let leechSt = 0;
        let repairDur = 0;
        if (target) {
          const { dmg, isCrit } = computeHitDmg(target);
          engineRef.current?.spawnBurst(target.x, 1.35, target.z, colorNum, isCrit ? 18 : 12, isCrit ? 4.8 : 4.0);
          engineRef.current?.spawnFloatingText(target.x, 2.2, target.z, `-${dmg}`, {
            damageType: def.damageType,
            isCrit,
          });
          sendWs({ type: 'enemy:hit', enemyId: target.id, damage: dmg, source: abilityId });
          const proc = triggerWeaponOnHitEffects(target, dmg, !isMagic);
          leechHp = proc.bonusHp;
          leechMp = proc.bonusMp;
          leechSt = proc.bonusSt;
          repairDur = proc.repairDur;
        }
        sendWs({ type: 'player:action', action: abilityId, targetX: endX, targetZ: endZ });
        const projSkill = isRangedBasicStrike ? 'archery' : def.skillKey;
        mutateProfile((prev) => {
          let next = {
            ...prev,
            hp: Math.min(prev.maxHp, prev.hp + leechHp),
            mana: Math.min(prev.maxMana, Math.max(0, prev.mana - effectiveManaCost) + leechMp),
            stamina: Math.min(prev.maxStamina, Math.max(0, prev.stamina - def.staminaCost) + leechSt),
            weaponDurability: Math.min(100, prev.weaponDurability + repairDur),
          };
          next = applySkillRoll(next, projSkill, { guaranteedBonus: true });
          if (def.secondarySkillKey) {
            next = applySkillRoll(next, def.secondarySkillKey, { guaranteedBonus: false });
          }
          return next;
        });
        return;
      }

      // MELEE
      const meleeMaxReach = Math.max(4.5, effectiveRange + 2.2);
      const target =
        (explicitEnemyId ? visibleEnemies.find((e) => e.id === explicitEnemyId) : null) ||
        pickTargetEnemy(aimX, aimZ, meleeMaxReach);
      if (!target) {
        showToast('No enemy in melee reach.');
        return;
      }
      const { dmg, isCrit } = computeHitDmg(target);
      if (abilityId === 'basic_strike') {
        soundEngine.playSwordSwing();
        soundEngine.playCombatVoice('GRUNT');
      } else {
        soundEngine.playParryBash();
        soundEngine.playCombatVoice('SHOUT');
      }
      engineRef.current?.triggerSwingAnim(abilityId !== 'basic_strike' || isCrit, resolveActionKind(), colorNum);
      engineRef.current?.spawnBurst(target.x, 1.3, target.z, colorNum, isCrit ? 16 : 10, isCrit ? 5.0 : 4.2);
      if (isCrit) {
        engineRef.current?.spawnScreenShockwave(target.x, 1.25, target.z, {
          color: `#${colorNum.toString(16).padStart(6, '0')}`,
          radiusPx: 145,
          intensity: 0.95,
          duration: 0.38,
        });
      }
      engineRef.current?.spawnFloatingText(target.x, 2.1, target.z, `-${dmg}`, {
        damageType: def.damageType,
        isCrit,
      });
      sendWs({ type: 'enemy:hit', enemyId: target.id, damage: dmg, source: abilityId });
      const proc = triggerWeaponOnHitEffects(target, dmg, true);
      sendWs({ type: 'player:action', action: abilityId });
      mutateProfile((prev) => {
        let next = {
          ...prev,
          hp: Math.min(prev.maxHp, prev.hp + proc.bonusHp),
          mana: Math.min(prev.maxMana, Math.max(0, prev.mana - effectiveManaCost) + proc.bonusMp),
          stamina: Math.min(prev.maxStamina, Math.max(0, prev.stamina - def.staminaCost) + proc.bonusSt),
          weaponDurability: Math.min(100, prev.weaponDurability + proc.repairDur),
        };
        if (abilityId !== 'basic_strike' || Math.random() <= 0.25) {
          next = applySkillRoll(next, def.skillKey, { guaranteedBonus: abilityId !== 'basic_strike' });
          if (def.secondarySkillKey) {
            next = applySkillRoll(next, def.secondarySkillKey, { guaranteedBonus: false });
          }
        }
        return next;
      });
    },
    [applySkillRoll, mutateProfile, pickTargetEnemy, sendWs, showToast],
  );

  const handlePrayShrine = useCallback(
    (key: VirtueKey) => {
      const now = Date.now();
      mutateProfile((prev) => {
        const v = prev.virtues[key];
        if (now < v.shrineCooldownUntil) {
          showToast(`${v.name} Shrine is recharging.`);
          return prev;
        }
        const wasGhost = prev.ghostMode;
        const nextProgress = v.progress + 1;
        const leveledUp = nextProgress >= v.target;
        const nextVirtue = {
          ...v,
          rank: leveledUp ? v.rank + 1 : v.rank,
          progress: leveledUp ? 0 : nextProgress,
          target: leveledUp ? v.target + 2 : v.target,
          shrineCooldownUntil: now + 15000,
        };
        soundEngine.playHeal();
        const pos = engineRef.current?.getPlayerPosition() || { x: 0, z: 0 };
        engineRef.current?.spawnBurst(pos.x, 1.5, pos.z, 0x38bdf8, 16, 3.8);
        showToast(
          wasGhost
            ? `Resurrected at the Shrine of ${v.name}!`
            : leveledUp
              ? `${v.name} reached Rank ${nextVirtue.rank}!`
              : `Devoted at Shrine of ${v.name}. HP, MP & Stamina restored.`,
        );
        return {
          ...prev,
          ghostMode: false,
          hp: prev.maxHp,
          mana: prev.maxMana,
          stamina: prev.maxStamina,
          virtues: { ...prev.virtues, [key]: nextVirtue },
        };
      });
    },
    [mutateProfile, showToast],
  );

  const handleTameCreature = useCallback(
    (
      species: 'Britain Hart' | 'Timber Wolf' | 'Wild Boar' | 'Briar Bear',
      difficultyTenths: number,
      useTreat: boolean,
    ) => {
      soundEngine.unlock();
      mutateProfile((prev) => {
        if (prev.ghostMode) {
          showToast('Spirits cannot tame creatures.');
          return prev;
        }
        if (prev.companions.length >= 3) {
          showToast('You already lead 3 companions.');
          return prev;
        }
        const hasTreat = useTreat && prev.inventory.some((i) => i.templateId === 'taming_treat' && i.quantity > 0);
        const chance = calcTamingChance({
          tamingTenths: prev.skills.animal_taming.valueTenths,
          usedTreat: hasTreat,
          difficultyTenths,
        });
        let next = {
          ...prev,
          inventory: hasTreat ? consumeTemplate(prev.inventory, 'taming_treat', 1) : prev.inventory,
        };
        next = applySkillRoll(next, 'animal_taming', { guaranteedBonus: true });
        if (Math.random() <= chance) {
          soundEngine.playSkillGain();
          const metaBySpecies: Record<
            'Britain Hart' | 'Timber Wolf' | 'Wild Boar' | 'Briar Bear',
            { name: string; powerBonus: number; colorHex: string }
          > = {
            'Britain Hart': { name: 'Sylvan', powerBonus: 3, colorHex: '#9b6b43' },
            'Timber Wolf': { name: 'Fang', powerBonus: 6, colorHex: '#6b717c' },
            'Wild Boar': { name: 'Brambletusk', powerBonus: 5, colorHex: '#6e4e37' },
            'Briar Bear': { name: 'Grizzle', powerBonus: 8, colorHex: '#4d3828' },
          };
          const meta = metaBySpecies[species];
          const companion = {
            id: `pet_${Date.now()}`,
            species,
            name: meta.name,
            powerBonus: meta.powerBonus,
            colorHex: meta.colorHex,
          };
          next.companions = [...next.companions, companion];
          showToast(`Tamed ${species}! (+${companion.powerBonus} companion bonus)`);
        } else {
          showToast(`Taming failed (${Math.round(chance * 100)}% chance). Try again!`);
        }
        return next;
      });
    },
    [applySkillRoll, mutateProfile, showToast],
  );

  const handleCraft = useCallback(
    (recipe: CraftingRecipe) => {
      soundEngine.unlock();
      const tradeMeta = CRAFT_TRADES.find((t) => t.skillKey === recipe.tradeSkill);
      const pos = engineRef.current?.getPlayerPosition() || { x: 0, z: 0 };
      const distForge = nearestStationDist(pos, ALL_FORGES).dist;
      const distHearth = nearestStationDist(pos, ALL_HEARTHS).dist;

      mutateProfile((prev) => {
        if (tradeMeta) {
          const hasTool = tradeMeta.toolTemplateIds.some((tid) =>
            prev.inventory.some((i) => i.templateId === tid && i.quantity > 0),
          );
          if (!hasTool) {
            showToast(`Need ${tradeMeta.toolNames.join(' or ')} in backpack.`);
            return prev;
          }
        }
        if (recipe.requiredStation === 'FORGE' && (zoneRef.current !== 'TOWN' || distForge > 5.5)) {
          showToast(`Stand near the Forge & Anvil in ${getTownDef(townIdRef.current).name}.`);
          return prev;
        }
        if (
          recipe.requiredStation === 'HEARTH' &&
          zoneRef.current !== 'HOMESTEAD' &&
          (zoneRef.current !== 'TOWN' || distHearth > 5.5)
        ) {
          showToast(`Stand near a Cooking Hearth in ${getTownDef(townIdRef.current).name} or at your Homestead.`);
          return prev;
        }
        const skillTenths = prev.skills[recipe.tradeSkill].valueTenths;
        if (skillTenths < recipe.minSkillTenths) {
          showToast(
            `Need ${formatTenths(recipe.minSkillTenths)} ${prev.skills[recipe.tradeSkill].displayName}.`,
          );
          return prev;
        }
        for (const ing of recipe.ingredients) {
          const have = prev.inventory
            .filter((i) => i.templateId === ing.templateId)
            .reduce((a, i) => a + i.quantity, 0);
          if (have < ing.qty) {
            showToast(`Need ${ing.qty} ${ing.label}.`);
            return prev;
          }
        }

        const odds = calcCraftingOdds(skillTenths, recipe.minSkillTenths, recipe.canBeExceptional ?? false);
        const succeeded = Math.random() <= odds.successChance;
        let inv = prev.inventory;

        if (!succeeded) {
          for (const ing of recipe.ingredients) {
            inv = consumeTemplate(inv, ing.templateId, Math.ceil(ing.qty / 2));
          }
          soundEngine.playPlayerHit();
          showToast('Crafting failed — lost some materials.');
          return applySkillRoll({ ...prev, inventory: inv }, recipe.tradeSkill, { guaranteedBonus: true });
        }

        for (const ing of recipe.ingredients) {
          inv = consumeTemplate(inv, ing.templateId, ing.qty);
        }

        const isExc = Boolean(recipe.canBeExceptional) && Math.random() <= odds.exceptionalChance;
        const tpl = ITEM_TEMPLATES[recipe.output.templateId] ?? recipe.output;
        const isGM = skillTenths >= SINGLE_SKILL_CAP;
        const hasRunicForTrade =
          (recipe.tradeSkill === 'blacksmithing' && inv.some((i) => i.templateId === 'runic_smith_hammer' && i.quantity > 0)) ||
          (recipe.tradeSkill === 'bowcraft_fletching' && inv.some((i) => i.templateId === 'runic_fletcher_tools' && i.quantity > 0)) ||
          (recipe.tradeSkill === 'carpentry' && inv.some((i) => i.templateId === 'runic_saw' && i.quantity > 0));
        const runicTier = hasRunicForTrade ? 2 : isExc && tpl.slot ? 1 : 0;
        const extra: Parameters<typeof createItemInstance>[3] = isExc
          ? {
              isExceptional: true,
              rarity: 'RARE',
              name: `Exceptional ${tpl.name}`,
              powerBonus: tpl.powerBonus > 0 ? Math.ceil(tpl.powerBonus * 1.25) : 0,
              wardBonus: tpl.wardBonus ? Math.ceil(tpl.wardBonus * 1.25) : undefined,
              healAmount: tpl.healAmount ? Math.ceil(tpl.healAmount * 1.25) : undefined,
              maxDurability: tpl.slot ? 120 : undefined,
              craftedBy: isGM ? prev.name : undefined,
              rollMods: Boolean(tpl.slot),
              runicTier,
            }
          : hasRunicForTrade && tpl.slot
            ? { rollMods: true, runicTier: 1, rarity: 'MAGIC' }
            : undefined;

        const qty = recipe.outputQty ?? 1;
        const crafted = createItemInstance(recipe.output.templateId, qty, undefined, extra);
        const cap = prev.packCapacity ?? BASE_PACK_CAPACITY;
        const nextInv = addItemToInventory(inv, crafted, prev.equipment, cap);
        if (nextInv === inv) {
          showToast(`Backpack is full (${cap}/${cap}). Free a slot or expand your pack.`);
          return prev;
        }
        soundEngine.playCraft();
        showToast(
          isExc
            ? isGM
              ? `Exceptional! Maker's Mark stamped: ${crafted.name}`
              : `Exceptional craft! Created ${crafted.name}`
            : `Crafted ${crafted.name}${qty > 1 ? ` ×${qty}` : ''}!`,
        );
        return applySkillRoll({ ...prev, inventory: nextInv }, recipe.tradeSkill, { guaranteedBonus: true });
      });
      advanceInnQuestCategory(['CRAFT']);
    },
    [advanceInnQuestCategory, applySkillRoll, mutateProfile, showToast],
  );

  const handleModWeapon = useCallback(
    (weaponId: string, modId: ItemModId, action: 'APPLY' | 'REMOVE', slayerType?: string) => {
      soundEngine.unlock();
      const def = UO_ITEM_MODS[modId];
      if (!def) return;
      const pos = engineRef.current?.getPlayerPosition() || { x: 0, z: 0 };
      const distForge = nearestStationDist(pos, ALL_FORGES).dist;

      mutateProfile((prev) => {
        const wpnIdx = prev.inventory.findIndex((i) => i.id === weaponId);
        if (wpnIdx < 0) return prev;
        const weapon = prev.inventory[wpnIdx];
        if (!weapon.weaponStats) {
          showToast('Only weapons can be modded at the Profession Weapon Forge.');
          return prev;
        }

        const existingMods: ItemModEntry[] = weapon.mods ? weapon.mods.map((m) => ({ ...m })) : [];
        if (action === 'REMOVE') {
          const filtered = existingMods.filter((m) => m.modId !== modId);
          const nextWpn: InventoryItem = { ...weapon, mods: filtered };
          const nextInv = [...prev.inventory];
          nextInv[wpnIdx] = nextWpn;
          soundEngine.playCraft();
          showToast(`Removed ${def.name} from ${weapon.name}.`);
          return { ...prev, inventory: nextInv };
        }

        const profKey = weapon.weaponStats.crafterSkill;
        const profName = prev.skills[profKey]?.displayName ?? profKey;
        const profTenths = prev.skills[profKey]?.valueTenths ?? 0;
        const imbuingTenths = prev.skills.imbuing?.valueTenths ?? 0;

        const hasRunicTool =
          profKey === 'blacksmithing'
            ? prev.inventory.some((i) => i.templateId === 'runic_smith_hammer' && i.quantity > 0)
            : profKey === 'bowcraft_fletching'
              ? prev.inventory.some((i) => i.templateId === 'runic_fletcher_tools' && i.quantity > 0)
              : prev.inventory.some((i) => i.templateId === 'runic_saw' && i.quantity > 0);
        const hasTool =
          hasRunicTool ||
          (profKey === 'blacksmithing'
            ? prev.inventory.some((i) => (i.templateId === 'smith_hammer' || i.templateId === 'tongs') && i.quantity > 0)
            : profKey === 'bowcraft_fletching'
              ? prev.inventory.some((i) => i.templateId === 'fletcher_tools' && i.quantity > 0)
              : prev.inventory.some((i) => i.templateId === 'saw' && i.quantity > 0));
        if (!hasTool) {
          showToast(`Need a ${profName} tool in your pack to mod ${weapon.name}.`);
          return prev;
        }
        if (profKey === 'blacksmithing' && (zoneRef.current !== 'TOWN' || distForge > 5.5)) {
          showToast(`Stand near the Forge & Anvil in ${getTownDef(townIdRef.current).name} to reforge metal weapons.`);
          return prev;
        }
        if (profTenths < def.minCraftSkillTenths && imbuingTenths < def.minCraftSkillTenths) {
          showToast(`Need ${formatTenths(def.minCraftSkillTenths)} ${profName} or Imbuing.`);
          return prev;
        }
        const essenceHave = prev.inventory
          .filter((i) => i.templateId === 'arcane_essence')
          .reduce((s, i) => s + i.quantity, 0);
        if (essenceHave < def.essenceCost) {
          showToast(`Need ${def.essenceCost} Arcane Essence.`);
          return prev;
        }

        const existingIdx = existingMods.findIndex((m) => m.modId === modId);
        if (existingIdx < 0 && existingMods.length >= MAX_WEAPON_MOD_SLOTS) {
          showToast(`Weapon already has ${MAX_WEAPON_MOD_SLOTS}/${MAX_WEAPON_MOD_SLOTS} mods. Remove one first.`);
          return prev;
        }

        const hasCrystal = prev.inventory.some((i) => i.templateId === 'mod_imbuing_crystal' && i.quantity > 0);
        const runicTier = (hasRunicTool ? 1.5 : 0) + (hasCrystal ? 0.75 : 0);
        const rolledVal = computeCraftModIntensity(
          def,
          profTenths,
          imbuingTenths,
          runicTier,
          weapon.weaponStats.swingSpeedSec,
        );
        const newEntry: ItemModEntry = {
          modId,
          value: rolledVal,
          ...(modId === 'slayer' ? { detail: slayerType || 'Undead Slayer' } : {}),
        };

        const updatedMods = [...existingMods];
        if (existingIdx >= 0) {
          updatedMods[existingIdx] = newEntry;
        } else {
          updatedMods.push(newEntry);
        }

        let inv = consumeTemplate(prev.inventory, 'arcane_essence', def.essenceCost);
        if (hasCrystal) inv = consumeTemplate(inv, 'mod_imbuing_crystal', 1);

        const nextRarity =
          updatedMods.length >= 4
            ? 'EPIC'
            : updatedMods.length >= 2
              ? 'RARE'
              : weapon.rarity === 'COMMON'
                ? 'MAGIC'
                : weapon.rarity;
        const durMod = updatedMods.find((m) => m.modId === 'durability')?.value ?? 0;
        const targetIdx = inv.findIndex((i) => i.id === weaponId);
        if (targetIdx >= 0) {
          inv = [...inv];
          inv[targetIdx] = {
            ...weapon,
            mods: updatedMods,
            rarity: nextRarity,
            maxDurability: Math.min(255, Math.max(weapon.maxDurability ?? 100, durMod)),
            goldValue: weapon.goldValue + (existingIdx >= 0 ? 12 : 36),
            craftedBy: profTenths >= SINGLE_SKILL_CAP ? prev.name : weapon.craftedBy,
          };
        }

        soundEngine.playCraft();
        showToast(`${existingIdx >= 0 ? 'Reforged' : 'Imbued'} ${formatModValue(newEntry)} onto ${weapon.name}!`);
        let next = { ...prev, inventory: inv };
        next = applySkillRoll(next, profKey, { guaranteedBonus: true });
        next = applySkillRoll(next, 'imbuing', { guaranteedBonus: true });
        return next;
      });
    },
    [applySkillRoll, mutateProfile, showToast],
  );

  const handleBuyVendor = useCallback(
    (stock: (typeof VENDOR_STOCK)[number]) => {
      soundEngine.unlock();
      mutateProfile((prev) => {
        if (prev.gold < stock.price) {
          showToast(`Need ${stock.price}g.`);
          return prev;
        }
        const tpl = ITEM_TEMPLATES[stock.templateId];
        if (!tpl) return prev;
        const cap = prev.packCapacity ?? BASE_PACK_CAPACITY;
        const inv = addItemToInventory(prev.inventory, createItemInstance(stock.templateId, stock.qty), prev.equipment, cap);
        if (inv === prev.inventory) {
          showToast(`Backpack is full (${cap}/${cap}). Expand or sell items.`);
          return prev;
        }
        soundEngine.playLoot();
        showToast(`Purchased ${tpl.name}${stock.qty > 1 ? ` ×${stock.qty}` : ''}.`);
        return { ...prev, gold: prev.gold - stock.price, inventory: inv };
      });
    },
    [mutateProfile, showToast],
  );

  const handleWalkToStation = useCallback(
    (kind: 'FORGE' | 'HEARTH') => {
      const pos = engineRef.current?.getPlayerPosition() || { x: 0, z: 0 };
      const nearest = nearestStationDist(pos, kind === 'FORGE' ? ALL_FORGES : ALL_HEARTHS).station;
      if (!nearest) return;
      engineRef.current?.walkToPoint(nearest.x, nearest.z - 2.0);
      showToast(`Walking to ${kind === 'FORGE' ? 'Forge & Anvil' : 'Cooking Hearth'}...`);
    },
    [showToast],
  );

  // Chapter 3: Homestead & Marketplace Handlers
  const updateHomestead = useCallback(
    (updater: (prev: HomesteadState) => HomesteadState) => {
      setHomestead((prev) => {
        const next = updater(prev);
        homesteadRef.current = next;
        saveHomesteadState(profileRef.current.name, next);
        engineRef.current?.syncHomestead(next);
        scheduleCloudSave(profileRef.current);
        return next;
      });
    },
    [scheduleCloudSave],
  );

  const handleToggleHomesteadZone = useCallback(() => {
    soundEngine.unlock();
    if (zoneRef.current === 'HOMESTEAD') {
      const ret = overworldReturnPosRef.current;
      const near = nearestTownForWorldCoords(ret.x, ret.z);
      setZone('TOWN');
      engineRef.current?.setZone('TOWN', near.town.id, ret);
      showToast(`Returned to Britannia near ${near.town.name}.`);
    } else {
      if (zoneRef.current === 'TOWN') {
        const curPos = engineRef.current?.getPlayerPosition();
        if (curPos) overworldReturnPosRef.current = { x: curPos.x, z: curPos.z };
      }
      engineRef.current?.syncHomestead(homesteadRef.current);
      setZone('HOMESTEAD');
      engineRef.current?.setZone('HOMESTEAD', townIdRef.current);
      setDrawer('HOMESTEAD');
      showToast(`Entered ${homesteadRef.current.name}.`);
    }
  }, [showToast]);

  const handleBuySeed = useCallback(
    (cropId: CropId) => {
      const def = CROPS[cropId];
      if (!def) return;
      mutateProfile((prev) => {
        if (prev.gold < def.seedPrice) {
          showToast(`Need ${def.seedPrice}g for ${def.name} seeds.`);
          return prev;
        }
        const cap = prev.packCapacity ?? BASE_PACK_CAPACITY;
        const nextInv = addItemToInventory(prev.inventory, createItemInstance(def.seedTemplateId, 1), prev.equipment, cap);
        if (nextInv === prev.inventory) {
          showToast(`Pack full (${cap}/${cap}).`);
          return prev;
        }
        soundEngine.playLoot();
        showToast(`Purchased ${def.name} Seeds.`);
        return { ...prev, gold: prev.gold - def.seedPrice, inventory: nextInv };
      });
    },
    [mutateProfile, showToast],
  );

  const handlePlantCrop = useCallback(
    (plotIndex: number, cropId: CropId, buySeedIfMissing: boolean) => {
      soundEngine.unlock();
      const def = CROPS[cropId];
      if (!def) return;
      const activeLimit = HOMESTEAD_TIERS[homesteadRef.current.tier - 1].plotCount;
      if (plotIndex < 0 || plotIndex >= activeLimit) {
        return showToast('Upgrade your Homestead to unlock this garden plot.');
      }
      if (homesteadRef.current.plots[plotIndex]?.cropId) {
        return showToast('Plot already has a crop growing.');
      }

      const p = profileRef.current;
      const hasSeed = p.inventory.some((i) => i.templateId === def.seedTemplateId && i.quantity > 0);
      if (!hasSeed) {
        if (!buySeedIfMissing) return showToast(`No ${def.name} seeds in pack.`);
        if (p.gold < def.seedPrice) return showToast(`Need ${def.seedPrice}g for ${def.name} seeds.`);
        mutateProfile((prev) => ({ ...prev, gold: prev.gold - def.seedPrice }));
      } else {
        mutateProfile((prev) => ({ ...prev, inventory: consumeTemplate(prev.inventory, def.seedTemplateId, 1) }));
      }

      const rainNow = weatherRef.current.kind === 'RAIN' || weatherRef.current.kind === 'STORM';
      updateHomestead((prev) => {
        const nextPlots = [...prev.plots];
        nextPlots[plotIndex] = {
          plotIndex,
          cropId,
          plantedAt: Date.now(),
          watered: rainNow,
          progressSec: 0,
          stage: 'SEEDLING',
        };
        return { ...prev, plots: nextPlots, lastUpdatedAt: Date.now() };
      });
      soundEngine.playHomesteadWater();
      showToast(`Planted ${def.name} in Plot ${plotIndex + 1}${rainNow ? ' (Rain-watered!)' : ''}.`);
    },
    [mutateProfile, showToast, updateHomestead],
  );

  const handleWaterPlot = useCallback(
    (plotIndex: number) => {
      soundEngine.unlock();
      const target = homesteadRef.current.plots[plotIndex];
      if (!target || !target.cropId) return;
      if (target.watered) return showToast('Plot is already watered.');
      updateHomestead((prev) => {
        const nextPlots = [...prev.plots];
        nextPlots[plotIndex] = { ...nextPlots[plotIndex], watered: true };
        return { ...prev, plots: nextPlots, lastUpdatedAt: Date.now() };
      });
      soundEngine.playHomesteadWater();
      showToast(`Watered Plot ${plotIndex + 1}.`);
    },
    [showToast, updateHomestead],
  );

  const handleWaterAll = useCallback(() => {
    soundEngine.unlock();
    const limit = HOMESTEAD_TIERS[homesteadRef.current.tier - 1].plotCount;
    let wateredAny = false;
    updateHomestead((prev) => {
      const nextPlots = prev.plots.map((p, idx) => {
        if (idx < limit && p.cropId && !p.watered) {
          wateredAny = true;
          return { ...p, watered: true };
        }
        return p;
      });
      return wateredAny ? { ...prev, plots: nextPlots, lastUpdatedAt: Date.now() } : prev;
    });
    if (wateredAny) {
      soundEngine.playHomesteadWater();
      showToast('Watered all planted plots.');
    }
  }, [showToast, updateHomestead]);

  const handleHarvestPlot = useCallback(
    (plotIndex: number) => {
      soundEngine.unlock();
      const target = homesteadRef.current.plots[plotIndex];
      if (!target || !target.cropId || target.stage !== 'RIPE') return;
      const def = CROPS[target.cropId];
      const bonusSeed = Math.random() < 0.25;
      let added = false;
      mutateProfile((prev) => {
        const cap = prev.packCapacity ?? BASE_PACK_CAPACITY;
        let inv = addItemToInventory(prev.inventory, createItemInstance(def.harvestTemplateId, def.yieldQty), prev.equipment, cap);
        if (inv === prev.inventory) {
          showToast(`Pack full (${cap}/${cap})! Free a slot before harvesting.`);
          return prev;
        }
        added = true;
        if (bonusSeed) {
          inv = addItemToInventory(inv, createItemInstance(def.seedTemplateId, 1), prev.equipment, cap);
        }
        return applySkillRoll({ ...prev, inventory: inv }, def.id === 'wheat' ? 'cooking' : 'alchemy', {
          guaranteedBonus: true,
        });
      });
      if (!added) return;
      updateHomestead((prev) => {
        const nextPlots = [...prev.plots];
        nextPlots[plotIndex] = {
          plotIndex,
          cropId: null,
          plantedAt: 0,
          watered: false,
          progressSec: 0,
          stage: 'EMPTY',
        };
        return { ...prev, plots: nextPlots, totalHarvested: prev.totalHarvested + 1, lastUpdatedAt: Date.now() };
      });
      soundEngine.playHomesteadHarvest();
      advanceInnQuestCategory(['GATHER']);
      showToast(`Harvested ${def.yieldQty}× ${def.name}${bonusSeed ? ' + bonus Seed!' : '!'}`);
    },
    [advanceInnQuestCategory, applySkillRoll, mutateProfile, showToast, updateHomestead],
  );

  const handleHarvestAll = useCallback(() => {
    soundEngine.unlock();
    const limit = HOMESTEAD_TIERS[homesteadRef.current.tier - 1].plotCount;
    const ripeIndices = homesteadRef.current.plots
      .slice(0, limit)
      .filter((p) => p.cropId && p.stage === 'RIPE')
      .map((p) => p.plotIndex);
    if (ripeIndices.length === 0) return;
    for (const idx of ripeIndices) {
      handleHarvestPlot(idx);
    }
  }, [handleHarvestPlot]);

  const handleUpgradeHomestead = useCallback(() => {
    const h = homesteadRef.current;
    if (h.tier >= 3) return;
    const nextTier = HOMESTEAD_TIERS[h.tier];
    const p = profileRef.current;
    const timber = p.inventory.filter((i) => i.templateId === 'oak_wood').reduce((a, i) => a + i.quantity, 0);
    const ore = p.inventory.filter((i) => i.templateId === 'iron_ore').reduce((a, i) => a + i.quantity, 0);
    if (p.gold < nextTier.upgradeGold || timber < nextTier.upgradeTimber || ore < nextTier.upgradeOre) {
      return showToast(
        `Need ${nextTier.upgradeGold}g, ${nextTier.upgradeTimber} Oak Timber, ${nextTier.upgradeOre} Iron Ore.`,
      );
    }
    mutateProfile((prev) => {
      let inv = consumeTemplate(prev.inventory, 'oak_wood', nextTier.upgradeTimber);
      inv = consumeTemplate(inv, 'iron_ore', nextTier.upgradeOre);
      return { ...prev, gold: prev.gold - nextTier.upgradeGold, inventory: inv };
    });
    updateHomestead((prev) => ({
      ...prev,
      tier: nextTier.tier,
      lastUpdatedAt: Date.now(),
    }));
    soundEngine.playBossDefeated();
    showToast(`Upgraded to Tier ${nextTier.tier} ${nextTier.name}!`);
  }, [mutateProfile, showToast, updateHomestead]);

  const handleBuildFurniture = useCallback(
    (furnitureId: string) => {
      const entry = HOMESTEAD_FURNITURE_CATALOG.find((f) => f.id === furnitureId);
      if (!entry) return;
      const p = profileRef.current;
      const timber = p.inventory.filter((i) => i.templateId === 'oak_wood').reduce((a, i) => a + i.quantity, 0);
      const ore = p.inventory.filter((i) => i.templateId === 'iron_ore').reduce((a, i) => a + i.quantity, 0);
      if (p.gold < entry.goldCost || timber < entry.timberCost || ore < entry.oreCost) {
        return showToast(`Need ${entry.goldCost}g, ${entry.timberCost} Timber, ${entry.oreCost} Ore.`);
      }
      mutateProfile((prev) => {
        let inv = prev.inventory;
        if (entry.timberCost > 0) inv = consumeTemplate(inv, 'oak_wood', entry.timberCost);
        if (entry.oreCost > 0) inv = consumeTemplate(inv, 'iron_ore', entry.oreCost);
        return applySkillRoll({ ...prev, gold: prev.gold - entry.goldCost, inventory: inv }, 'carpentry', {
          guaranteedBonus: true,
        });
      });
      updateHomestead((prev) => {
        const countSame = prev.furniture.filter((f) => f.templateId === entry.templateId).length;
        const offsetX = (countSame % 3) * 0.9;
        const offsetZ = Math.floor(countSame / 3) * 0.8;
        return {
          ...prev,
          furniture: [
            ...prev.furniture,
            {
              id: `furn_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
              templateId: entry.templateId,
              name: entry.name,
              x: entry.defaultX + offsetX,
              z: entry.defaultZ + offsetZ,
              rotY: countSame * 0.5,
            },
          ],
          lastUpdatedAt: Date.now(),
        };
      });
      soundEngine.playCraft();
      showToast(`Built & placed ${entry.name} in Homestead!`);
    },
    [applySkillRoll, mutateProfile, showToast, updateHomestead],
  );

  const handleSelectHouseStyle = useCallback(
    (houseStyle: HomesteadHouseStyle) => {
      updateHomestead((prev) => ({
        ...prev,
        houseStyle,
        lastUpdatedAt: Date.now(),
      }));
      soundEngine.playCraft();
      showToast('Homestead architecture updated.');
    },
    [showToast, updateHomestead],
  );

  const handleMoveFurniture = useCallback(
    (furnitureId: string, dx: number, dz: number, dRot: number) => {
      updateHomestead((prev) => ({
        ...prev,
        furniture: prev.furniture.map((f) =>
          f.id === furnitureId
            ? {
                ...f,
                x: Number(Math.max(-8.5, Math.min(8.5, f.x + dx)).toFixed(2)),
                z: Number(Math.max(-5.5, Math.min(8.5, f.z + dz)).toFixed(2)),
                rotY: (f.rotY + dRot) % (Math.PI * 2),
              }
            : f,
        ),
        lastUpdatedAt: Date.now(),
      }));
    },
    [updateHomestead],
  );

  const handleStashDeposit = useCallback(
    (itemId: string) => {
      const h = homesteadRef.current;
      const cap = HOMESTEAD_TIERS[h.tier - 1].stashCapacity;
      if (h.stash.length >= cap) return showToast(`Homestead Vault is full (${cap}/${cap}).`);
      const p = profileRef.current;
      const item = p.inventory.find((i) => i.id === itemId);
      if (!item) return;
      if (Object.values(p.equipment).includes(item.id)) return showToast('Unequip item before stashing.');
      mutateProfile((prev) => ({ ...prev, inventory: prev.inventory.filter((i) => i.id !== itemId) }));
      updateHomestead((prev) => ({ ...prev, stash: [...prev.stash, item], lastUpdatedAt: Date.now() }));
      soundEngine.playLoot();
      showToast(`Stored ${item.name} in Homestead Vault.`);
    },
    [mutateProfile, showToast, updateHomestead],
  );

  const handleStashWithdraw = useCallback(
    (itemId: string) => {
      const h = homesteadRef.current;
      const item = h.stash.find((i) => i.id === itemId);
      if (!item) return;
      let withdrew = false;
      mutateProfile((prev) => {
        const cap = prev.packCapacity ?? BASE_PACK_CAPACITY;
        const nextInv = addItemToInventory(prev.inventory, item, prev.equipment, cap);
        if (nextInv === prev.inventory) {
          showToast(`Backpack full (${cap}/${cap}).`);
          return prev;
        }
        withdrew = true;
        return { ...prev, inventory: nextInv };
      });
      if (!withdrew) return;
      updateHomestead((prev) => ({
        ...prev,
        stash: prev.stash.filter((i) => i.id !== itemId),
        lastUpdatedAt: Date.now(),
      }));
      soundEngine.playLoot();
      showToast(`Withdrew ${item.name} to pack.`);
    },
    [mutateProfile, showToast, updateHomestead],
  );

  const handleMarketListItem = useCallback(
    (item: InventoryItem, price: number) => {
      if (Object.values(profileRef.current.equipment).includes(item.id)) {
        return showToast('Unequip item before listing.');
      }
      if (wsConnected) {
        sendWs({ type: 'market:list', item, price });
        return;
      }
      const currentUser = auth.currentUser;
      if (!currentUser) {
        return showToast('Sign in with Google to post Cloud Marketplace listings.');
      }
      createCloudMarketListing({
        uid: currentUser.uid,
        sellerName: profileRef.current.name,
        item,
        priceGold: price,
        roomId: roomIdRef.current,
      })
        .then(() => {
          soundEngine.playCraft();
          mutateProfile((prev) => ({
            ...prev,
            inventory: prev.inventory
              .map((i) => (i.id === item.id ? { ...i, quantity: i.quantity - item.quantity } : i))
              .filter((i) => i.quantity > 0),
          }));
          showToast('Item listed on Cloud Marketplace.');
        })
        .catch(() => showToast('Could not post listing right now.'));
    },
    [mutateProfile, sendWs, showToast, wsConnected],
  );

  const handleMarketBuyListing = useCallback(
    (listingId: string) => {
      if (wsConnected) {
        sendWs({ type: 'market:buy', listingId, buyerGold: profileRef.current.gold });
        return;
      }
      const currentUser = auth.currentUser;
      if (!currentUser) {
        return showToast('Sign in with Google to buy from Cloud Marketplace.');
      }
      const target = marketListings.find((l) => l.id === listingId);
      if (!target) return showToast('Listing unavailable.');
      if (profileRef.current.gold < target.unitPrice) {
        return showToast('Not enough gold for that listing.');
      }
      buyCloudMarketListing({
        listingId,
        buyerUid: currentUser.uid,
        buyerName: profileRef.current.name,
      })
        .then(({ item, priceGold, sellerName }) => {
          soundEngine.playLoot();
          mutateProfile((prev) => {
            const cap = prev.packCapacity ?? BASE_PACK_CAPACITY;
            return {
              ...prev,
              gold: Math.max(0, prev.gold - priceGold),
              inventory: addItemToInventory(prev.inventory, item, prev.equipment, cap),
            };
          });
          showToast(`Bought ${item.name} from ${sellerName}!`);
        })
        .catch(() => showToast('Listing could not be purchased.'));
    },
    [marketListings, mutateProfile, sendWs, showToast, wsConnected],
  );

  const handleMarketCancelListing = useCallback(
    (listingId: string) => {
      if (wsConnected) {
        sendWs({ type: 'market:cancel', listingId });
        return;
      }
      if (!auth.currentUser) {
        return showToast('Sign in with Google to manage listings.');
      }
      cancelCloudMarketListing(listingId)
        .then((item) => {
          soundEngine.playLoot();
          mutateProfile((prev) => {
            const cap = prev.packCapacity ?? BASE_PACK_CAPACITY;
            return {
              ...prev,
              inventory: addItemToInventory(prev.inventory, item, prev.equipment, cap),
            };
          });
          showToast(`Cancelled listing: ${item.name} returned to pack.`);
        })
        .catch(() => showToast('Could not cancel listing.'));
    },
    [mutateProfile, sendWs, showToast, wsConnected],
  );

  const handleMarketClaimEscrow = useCallback(() => {
    if (wsConnected) {
      sendWs({ type: 'market:claim' });
      return;
    }
    if (!auth.currentUser) {
      return showToast('Sign in with Google to claim escrow gold.');
    }
    const ids = cloudClaimableMarketIdsRef.current;
    if (ids.length === 0) return;
    claimCloudMarketEscrow(ids)
      .then((gold) => {
        if (gold <= 0) return;
        soundEngine.playLoot();
        setMarketEscrowGold(0);
        mutateProfile((prev) => ({ ...prev, gold: prev.gold + gold }));
        showToast(`Claimed ${gold.toLocaleString()}g from Cloud Marketplace Escrow!`);
      })
      .catch(() => showToast('Could not claim escrow right now.'));
  }, [mutateProfile, sendWs, showToast, wsConnected]);

  const handleTownInteract = useCallback(
    (item: TownInteractable) => {
      soundEngine.unlock();
      if (item.kind === 'DUMMY') return handleTrainDummy(item.id);
      if (item.kind === 'OBELISK') return handleTrainSpell();
      if (item.kind === 'FORGE') {
        setActiveTrade('blacksmithing');
        setDrawer('CRAFT');
        return;
      }
      if (item.kind === 'HEARTH') {
        setActiveTrade('cooking');
        setDrawer('CRAFT');
        return;
      }
      if (item.kind === 'ALCHEMY') {
        setActiveTrade('alchemy');
        setDrawer('CRAFT');
        return;
      }
      if (item.kind === 'VENDOR') {
        setDrawer('VENDOR');
        return;
      }
      if (item.kind === 'BANK') {
        setDrawer('INVENTORY');
        return;
      }
      if (item.kind === 'PORTAL' || item.kind === 'DUNGEON_GATE') {
        if (profileRef.current.ghostMode) {
          showToast('Resurrect at a Virtue Shrine or Priest before entering the dungeon.');
          return;
        }
        const curPos = engineRef.current?.getPlayerPosition();
        if (curPos) overworldReturnPosRef.current = { x: curPos.x, z: curPos.z };
        const sites = dungeonSitesRef.current;
        let closest = item.dungeonId
          ? sites.find((s) => s.id === item.dungeonId)
          : undefined;
        if (!closest) {
          const town = getTownDef(townIdRef.current);
          closest = sites.find((s) => s.id === town.nearestDungeonId) ?? sites[0];
          let bestDist = Infinity;
          for (const s of sites) {
            const d = Math.hypot(s.mapX - town.mapX, s.mapY - town.mapY);
            if (d < bestDist) {
              bestDist = d;
              closest = s;
            }
          }
        }
        const targetId = item.dungeonId ?? closest?.id ?? DEFAULT_DUNGEON_ID;
        if (remotePlayersRef.current.some((p) => p.id !== selfIdRef.current)) {
          const partyKey = `${roomIdRef.current}:${targetId}`;
          setPartyEnteredDungeons((prev) => {
            if (prev[partyKey]) return prev;
            const next = { ...prev, [partyKey]: true };
            try {
              window.localStorage.setItem(PARTY_DUNGEONS_KEY, JSON.stringify(next));
            } catch {
              // ignore quota
            }
            return next;
          });
        }
        dungeonFloorStartRef.current = Date.now();
        setActiveDungeonId(targetId);
        sendWs({ type: 'dungeon:select', dungeonId: targetId });
        setZone('DUNGEON');
        engineRef.current?.setZone('DUNGEON', townIdRef.current);
        showToast(`Entered ${closest?.name || 'Dungeon'} · Floor ${closest?.floor ?? floor}.`);
        return;
      }
      if (item.kind === 'AUCTIONEER') {
        setMarketplaceOpen(true);
        return;
      }
      if (item.kind === 'PROFESSION_TRAINER') {
        setGuideTab('OVERVIEW');
        setDrawer('GUIDE');
        return;
      }
      if (item.kind === 'REPAIR') {
        setDrawer('CHARACTER');
        showToast('Opened character sheet repair console.');
        return;
      }
      if (item.kind === 'BALANCE_PILLAR') {
        setGuideTab('FACTIONS');
        setDrawer('GUIDE');
        showToast('Inspected Global Balance Pillar & Karma Ledger.');
        return;
      }
      if (item.kind === 'HERB_PLANT') {
        soundEngine.playGather('WOOD');
        engineRef.current?.spawnBurst(item.x, 1.0, item.z, 0x5dc489, 14, 3.8);
        advanceInnQuestCategory(['GATHER']);
        showToast('Harvested 1x Wild Basil Herb via Herb Shears.');
        return;
      }
      if (item.kind === 'PRIEST') {
        soundEngine.playHeal();
        engineRef.current?.spawnBurst(item.x, 1.5, item.z, 0x38bdf8, 20, 4.2);
        mutateProfile((prev) => ({
          ...prev,
          ghostMode: false,
          hp: prev.maxHp,
          mana: prev.maxMana,
          stamina: prev.maxStamina,
        }));
        showToast('The Priest has resurrected you and restored your vitals!');
        return;
      }
      if (item.kind === 'ORE') {
        soundEngine.playGather('ORE');
        engineRef.current?.triggerSwingAnim(false, 'MELEE');
        engineRef.current?.spawnBurst(item.x, 1.0, item.z, 0xcbd5e1, 10, 3.4);
        mutateProfile((prev) => {
          const cap = prev.packCapacity ?? BASE_PACK_CAPACITY;
          const inv = addItemToInventory(prev.inventory, createItemInstance('iron_ore', 2), prev.equipment, cap);
          if (inv === prev.inventory) showToast(`Pack full (${cap}/${cap}) — cannot carry Iron Ore.`);
          else showToast('Mined 2x Iron Ore.');
          return applySkillRoll({ ...prev, inventory: inv }, 'mining', { guaranteedBonus: true });
        });
        advanceInnQuestCategory(['GATHER']);
        return;
      }
      if (item.kind === 'TREE') {
        soundEngine.playGather('WOOD');
        engineRef.current?.triggerSwingAnim(false, 'MELEE');
        engineRef.current?.spawnBurst(item.x, 1.2, item.z, 0x8d6e4a, 10, 3.2);
        mutateProfile((prev) => {
          const cap = prev.packCapacity ?? BASE_PACK_CAPACITY;
          const inv = addItemToInventory(prev.inventory, createItemInstance('oak_wood', 2), prev.equipment, cap);
          if (inv === prev.inventory) showToast(`Pack full (${cap}/${cap}) — cannot carry Oak Timber.`);
          else showToast('Chopped 2x Oak Timber.');
          return applySkillRoll({ ...prev, inventory: inv }, 'lumberjacking', { guaranteedBonus: true });
        });
        advanceInnQuestCategory(['GATHER']);
        return;
      }
      if (item.kind === 'FISH') {
        soundEngine.playGather('FISH');
        engineRef.current?.spawnBurst(item.x, 0.3, item.z, 0x7dd3fc, 10, 3.0);
        mutateProfile((prev) => {
          const cap = prev.packCapacity ?? BASE_PACK_CAPACITY;
          const inv = addItemToInventory(prev.inventory, createItemInstance('shoal_fish', 1), prev.equipment, cap);
          if (inv === prev.inventory) showToast(`Pack full (${cap}/${cap}) — cannot carry Silver Shoal Trout.`);
          else showToast('Caught Silver Shoal Trout.');
          return applySkillRoll({ ...prev, inventory: inv }, 'fishing', { guaranteedBonus: true });
        });
        advanceInnQuestCategory(['GATHER']);
        return;
      }
      if (item.kind === 'CREATURE_STAG')
        return handleTameCreature('Britain Hart', item.difficultyTenths ?? 280, true);
      if (item.kind === 'CREATURE_WOLF')
        return handleTameCreature('Timber Wolf', item.difficultyTenths ?? 420, true);
      if (item.kind === 'CREATURE_BOAR')
        return handleTameCreature('Wild Boar', item.difficultyTenths ?? 370, true);
      if (item.kind === 'CREATURE_BEAR')
        return handleTameCreature('Briar Bear', item.difficultyTenths ?? 590, true);
      if (item.kind === 'CAMP_WAYFARER') {
        const now = Date.now();
        const readyAt = campCooldownRef.current[item.id] ?? 0;
        if (now < readyAt) {
          showToast(`Already warmed at ${item.label} (${Math.ceil((readyAt - now) / 1000)}s).`);
          return;
        }
        campCooldownRef.current[item.id] = now + 8000;
        soundEngine.playHeal();
        engineRef.current?.spawnBurst(item.x, 1.1, item.z, 0xf59e0b, 14, 3.4);
        mutateProfile((prev) => {
          if (prev.ghostMode) {
            showToast('Resurrect at a Virtue Shrine first.');
            return prev;
          }
          return {
            ...prev,
            hp: Math.min(prev.maxHp, prev.hp + Math.ceil(prev.maxHp * 0.45)),
            mana: Math.min(prev.maxMana, prev.mana + Math.ceil(prev.maxMana * 0.45)),
            stamina: Math.min(prev.maxStamina, prev.stamina + Math.ceil(prev.maxStamina * 0.5)),
          };
        });
        mutateUa((prev) => ({
          ...prev,
          hunger: Math.min(100, prev.hunger + 20),
          thirst: Math.min(100, prev.thirst + 20),
        }));
        showToast(`Rested at ${item.label} — vitals & warmth restored!`);
        return;
      }
      if (item.kind === 'CAMP_BANDIT') {
        const now = Date.now();
        const readyAt = campCooldownRef.current[item.id] ?? 0;
        if (now < readyAt) {
          showToast(`Bandit cache ransacked — restocks in ${Math.ceil((readyAt - now) / 1000)}s.`);
          return;
        }
        campCooldownRef.current[item.id] = now + 25000;
        const goldGain = 14 + Math.floor(Math.random() * 18);
        soundEngine.playLoot();
        engineRef.current?.spawnBurst(item.x, 1.0, item.z, 0xdc2626, 14, 3.6);
        mutateProfile((prev) => ({ ...prev, gold: prev.gold + goldGain }));
        showToast(`Scavenged ${item.label}: +${goldGain}g!`);
        return;
      }
      if (item.kind === 'SHRINE_COMPASSION') return handlePrayShrine('COMPASSION');
      if (item.kind === 'SHRINE_HONESTY') return handlePrayShrine('HONESTY');
      if (item.kind === 'SHRINE_VALOR') return handlePrayShrine('VALOR');
      if (item.kind === 'SHRINE_SACRIFICE') return handlePrayShrine('SACRIFICE');
    },
    [
      applySkillRoll,
      floor,
      handlePrayShrine,
      handleTameCreature,
      handleTrainDummy,
      handleTrainSpell,
      mutateProfile,
      showToast,
    ],
  );

  // UI cooldown ticker (faster while a cast/channel bar is active)
  useEffect(() => {
    const ms = activeCooldownBar ? 50 : 200;
    const id = window.setInterval(() => setClockTick(Date.now()), ms);
    return () => window.clearInterval(id);
  }, [activeCooldownBar]);

  // Passive Meditation & Focus regen tick (HP + Mana + Stamina with UO mod regens)
  useEffect(() => {
    if (phase !== 'PLAYING') return;
    const medId = window.setInterval(() => {
      setProfile((prev) => {
        if (prev.ghostMode) return prev;
        const paper = computePaperdollStats(prev);
        if (prev.hp >= prev.maxHp && prev.mana >= prev.maxMana && prev.stamina >= prev.maxStamina) return prev;
        const regen = calcPassiveMeditation(
          prev.skills.magery_eval_med.valueTenths,
          prev.skills.focus.valueTenths,
          paper.mods,
        );
        return {
          ...prev,
          hp: Math.min(prev.maxHp, prev.hp + regen.hp),
          mana: Math.min(prev.maxMana, prev.mana + regen.mana),
          stamina: Math.min(prev.maxStamina, prev.stamina + regen.stamina),
        };
      });
    }, PASSIVE_MEDITATION_INTERVAL * 1000);
    return () => window.clearInterval(medId);
  }, [phase]);

  // Mount isolated Three.js engine ONCE
  useEffect(() => {
    if (!canvasMountRef.current) return;
    const engine = new WaypointEngine(canvasMountRef.current, floatLayerRef.current, {
      onInteractTown: (item) => handleTownInteract(item),
      onInteractNpc: (npc) => {
        soundEngine.unlock();
        setActiveNpc(npc);
      },
      onInteractHomestead: (ev) => {
        soundEngine.unlock();
        if (ev.kind === 'EXIT') {
          handleToggleHomesteadZone();
          return;
        }
        if (ev.kind === 'HEARTH') {
          setWarmth(100);
          setActiveTrade('cooking');
          setDrawer('CRAFT');
          showToast('Warmed by your Homestead Hearth.');
          return;
        }
        if (ev.kind === 'BENCH') {
          setActiveTrade('carpentry');
          setDrawer('CRAFT');
          return;
        }
        if (ev.kind === 'STASH') {
          setDrawer('HOMESTEAD');
          return;
        }
        if (ev.kind === 'PLOT' && typeof ev.plotIndex === 'number') {
          const plot = homesteadRef.current.plots[ev.plotIndex];
          if (plot?.cropId && plot.stage === 'RIPE') {
            handleHarvestPlot(ev.plotIndex);
          } else if (plot?.cropId && !plot.watered) {
            handleWaterPlot(ev.plotIndex);
          } else {
            setDrawer('HOMESTEAD');
          }
        }
      },
      onWeatherLightning: (intensity) => soundEngine.playThunder(intensity),
      onFootstep: (surface) => soundEngine.playFootstep(surface),
      onSelectEnemy: (id) => setSelectedEnemyId(id),
      onPickupLoot: (lootId) => {
        if (profileRef.current.ghostMode) {
          showToast('Spirits cannot pick up items.');
          return;
        }
        const drop = lootDropsRef.current.find((d) => d.id === lootId);
        if (drop?.item && !canAcceptLootItem(profileRef.current, drop.item)) {
          const cap = profileRef.current.packCapacity ?? BASE_PACK_CAPACITY;
          showToast(`Pack full (${cap}/${cap})! Drop or sell an item before looting.`);
          return;
        }
        sendWs({ type: 'loot:pickup', lootId });
      },
      onClickChest: (chestId) => {
        const chest = dungeonChestsRef.current.find((c) => c.id === chestId);
        if (!chest || chest.opened) return;
        const p = profileRef.current;
        if (chest.isTrapped && !chest.disarmed) {
          sendWs({
            type: 'chest:disarm',
            chestId,
            skillTenths: p.skills.remove_trap.valueTenths,
          });
        } else {
          sendWs({
            type: 'chest:open',
            chestId,
            useLockpick: chest.isLocked,
            skillTenths: p.skills.lockpicking.valueTenths,
          });
        }
      },
      onClickTrap: (trapId) => {
        sendWs({
          type: 'trap:disarm',
          trapId,
          skillTenths: profileRef.current.skills.remove_trap.valueTenths,
        });
      },
      onClickSwitch: (switchId) => {
        sendWs({ type: 'switch:activate', switchId });
      },
      onClickAltar: (altarId) => {
        sendWs({ type: 'altar:use', altarId });
      },
      onClickUrn: (urnId) => {
        engineRef.current?.triggerSwingAnim(false, 'MELEE');
        sendWs({ type: 'urn:smash', urnId });
      },
      onTrapStepped: (trapId) => {
        sendWs({ type: 'trap:trigger', trapId });
      },
      onCompanionAttack: (enemyId, species) => {
        const p = profileRef.current;
        const isWolf = species.toUpperCase().includes('WOLF');
        const loreBonus = Math.round(p.skills.animal_lore.valueTenths / 75);
        const vetBonus = Math.round(p.skills.veterinary.valueTenths / 140);
        const crit = rollCriticalStrike({
          primaryTenths: p.skills.animal_lore.valueTenths,
          focusTenths: p.skills.focus.valueTenths,
          masteriesTenths: p.skills.skill_masteries.valueTenths,
        });
        const dmg = Math.max(4, Math.round(((isWolf ? 11 : 7) + loreBonus + vetBonus) * crit.multiplier));
        const epos = engineRef.current?.getEnemyPosition(enemyId);
        if (epos) {
          engineRef.current?.spawnFloatingText(epos.x, 1.9, epos.z, `-${dmg}`, {
            damageType: 'PHYSICAL',
            isCrit: crit.isCrit,
          });
        }
        sendWs({ type: 'enemy:hit', enemyId, damage: dmg, source: 'COMPANION' });
        if (Math.random() <= 0.16) {
          mutateProfile((prev) => applySkillRoll(prev, 'animal_lore', { guaranteedBonus: false }));
        }
      },
      onClickRemotePlayer: (pid) => sendWs({ type: 'player:revive', targetPlayerId: pid }),
      onReturnPortal: () => {
        const ret = overworldReturnPosRef.current;
        const near = nearestTownForWorldCoords(ret.x, ret.z);
        setZone('TOWN');
        engine.setZone('TOWN', near.town.id, ret);
        showToast(
          near.distance <= 32
            ? `Emerged at ${near.town.name}.`
            : `Emerged in ${near.town.region} wilds near ${near.town.name}.`,
        );
      },
      onDescendPortal: () => sendWs({ type: 'dungeon:descend' }),
      onAutoSwing: (enemyId) => executeAbility(profileRef.current.hotbar.lmb, undefined, undefined, enemyId),
      onRightClick: (worldX, worldZ, enemyId) =>
        executeAbility(profileRef.current.hotbar.rmb, worldX, worldZ, enemyId),
      onPositionTick: (x, z, rotY) => {
        setPlayerPos({ x, z });
        setPlayerRotY(rotY);
        if (zoneRef.current === 'TOWN') {
          overworldReturnPosRef.current = { x, z };
          const near = nearestTownForWorldCoords(x, z);
          if (near.town.id !== townIdRef.current) {
            townIdRef.current = near.town.id;
            setCurrentTownId(near.town.id);
          }
        }
        const p = profileRef.current;
        const t = computeCharacterTitle(p.skills);
        sendWs({
          type: 'player:sync',
          name: p.name,
          title: t.title,
          zone: zoneRef.current,
          townId: townIdRef.current,
          dungeonId: dungeonIdRef.current,
          x,
          z,
          rotY,
          hp: p.hp,
          maxHp: p.maxHp,
          ghostMode: p.ghostMode,
          notoriety: deriveNotoriety(p),
          cloakColor: p.cloakColor || '#2b4f8c',
          gearVisual: computeGearVisual(p, appearanceRef.current),
        });
      },
      onHoverLabel: (label, x, y) => {
        if (label) setHoverInfo({ label, x, y });
        else setHoverInfo(null);
      },
    });
    engineRef.current = engine;
    engine.setTown(townIdRef.current, true);
    engine.setSelfGearVisual(computeGearVisual(profileRef.current, appearanceRef.current));
    engine.setMovementAndCameraConfig({
      moveStyle: hudConfig.moveStyle || appearanceRef.current.moveStyle,
      cameraPreset: hudConfig.cameraPreset,
      cameraSmooth: hudConfig.cameraSmooth,
    });
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
    // Intentionally mount once so React HUD updates never tear down WebGL
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync React state into engine
  useEffect(() => {
    engineRef.current?.setTitleMode(phase === 'TITLE');
  }, [phase]);
  useEffect(() => {
    engineRef.current?.setGhostMode(profile.ghostMode);
  }, [profile.ghostMode]);
  useEffect(() => {
    engineRef.current?.setSelfGearVisual(computeGearVisual(profile, appearance));
  }, [profile.equipment, profile.inventory, profile.cloakColor, appearance]);
  useEffect(() => {
    engineRef.current?.setMovementAndCameraConfig({
      moveStyle: hudConfig.moveStyle || appearance.moveStyle,
      cameraPreset: hudConfig.cameraPreset,
      cameraSmooth: hudConfig.cameraSmooth,
    });
  }, [hudConfig.moveStyle, hudConfig.cameraPreset, hudConfig.cameraSmooth, appearance.moveStyle]);
  useEffect(() => {
    engineRef.current?.setTimeMode(timeMode);
  }, [timeMode]);
  useEffect(() => {
    engineRef.current?.setCompanions(
      profile.companions.length,
      profile.companions.map((c) => c.species),
    );
  }, [profile.companions]);
  useEffect(() => {
    engineRef.current?.syncEnemies(enemies);
  }, [enemies]);
  useEffect(() => {
    engineRef.current?.syncDungeonFeatures(
      dungeonChests,
      dungeonTraps,
      secretRevealed,
      dungeonSwitches,
      dungeonAltars,
      dungeonUrns,
      sanctumUnlocked,
    );
  }, [dungeonChests, dungeonTraps, secretRevealed, dungeonSwitches, dungeonAltars, dungeonUrns, sanctumUnlocked]);
  useEffect(() => {
    const q = uaState.innQuest;
    const status = !q ? 'NONE' : q.progress >= q.targetCount ? 'COMPLETE' : 'ACTIVE';
    engineRef.current?.setQuestStatus(status);
  }, [uaState.innQuest]);
  useEffect(() => {
    engineRef.current?.syncLoot(lootDrops);
  }, [lootDrops]);
  useEffect(() => {
    engineRef.current?.syncRemotePlayers(remotePlayers, selfId);
  }, [remotePlayers, selfId]);
  useEffect(() => {
    engineRef.current?.syncDungeonSites(dungeonSites);
  }, [dungeonSites]);
  useEffect(() => {
    engineRef.current?.syncHomestead(homestead);
  }, [homestead]);
  useEffect(() => {
    engineRef.current?.setWeather(weatherState);
  }, [weatherState]);
  useEffect(() => {
    soundEngine.ambientEnabled = ambientEnabled;
  }, [ambientEnabled]);
  useEffect(() => {
    soundEngine.musicEnabled = musicEnabled;
  }, [musicEnabled]);
  useEffect(() => {
    soundEngine.voiceEnabled = voiceEnabled;
  }, [voiceEnabled]);
  useEffect(() => {
    if (zone !== 'DUNGEON') return;
    if (!remotePlayers.some((p) => p.id !== selfId)) return;
    const key = `${roomId}:${activeDungeonId}`;
    setPartyEnteredDungeons((prev) => {
      if (prev[key]) return prev;
      const next = { ...prev, [key]: true };
      try {
        window.localStorage.setItem(PARTY_DUNGEONS_KEY, JSON.stringify(next));
      } catch {
        // ignore quota
      }
      return next;
    });
  }, [zone, activeDungeonId, roomId, remotePlayers, selfId]);

  // WebSocket room connection with auto-reconnect (uses VITE_WS_URL on external static hosts)
  useEffect(() => {
    let closedByUnmount = false;
    const configuredWsUrl = (import.meta.env.VITE_WS_URL as string | undefined)?.trim() || '';
    const isStaticGithubHost =
      typeof window !== 'undefined' &&
      (window.location.hostname.endsWith('.github.io') ||
        window.location.hostname.endsWith('.githubusercontent.com'));

    if (isStaticGithubHost && !configuredWsUrl) {
      soloModeRef.current = true;
      setWsConnected(false);
      soloDispatchRef.current?.({ type: 'dungeon:select', dungeonId: dungeonIdRef.current });
      return () => {
        closedByUnmount = true;
      };
    }

    const connect = () => {
      if (closedByUnmount) return;
      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const targetUrl = configuredWsUrl || `${proto}//${window.location.host}/ws`;
      const ws = new WebSocket(targetUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        soloModeRef.current = false;
        setWsConnected(true);
        const p = profileRef.current;
        const pos = engineRef.current?.getPlayerPosition() || { ...getTownWorldSpawnPos(townIdRef.current), rotY: Math.PI };
        ws.send(
          JSON.stringify({
            type: 'room:join',
            roomId: roomIdRef.current,
            sellerToken: getOrCreateSellerToken(),
            player: {
              name: p.name,
              title: computeCharacterTitle(p.skills).title,
              zone: zoneRef.current,
              townId: townIdRef.current,
              dungeonId: dungeonIdRef.current,
              x: pos.x,
              z: pos.z,
              rotY: pos.rotY,
              hp: p.hp,
              maxHp: p.maxHp,
              ghostMode: p.ghostMode,
              notoriety: deriveNotoriety(p),
              cloakColor: p.cloakColor || '#2b4f8c',
              gearVisual: computeGearVisual(p, appearanceRef.current),
            },
          } satisfies ClientToServerMsg),
        );
      };

      ws.onmessage = (ev) => {
        let msg: ServerToClientMsg;
        try {
          msg = JSON.parse(String(ev.data)) as ServerToClientMsg;
        } catch {
          return;
        }
        if (msg.type === 'world:snapshot') {
          const s = msg.snapshot;
          setSelfId(s.selfId);
          setActiveDungeonId(s.activeDungeonId);
          setDungeonSites(s.dungeonSites);
          setWorldSpawns(s.worldSpawns);
          setFloor(s.floor);
          setBossDefeated(s.bossDefeated);
          setRemotePlayers(s.players);
          setEnemies(s.enemies);
          setLootDrops(s.lootDrops);
          setDungeonLayoutState(s.dungeon);
          setDungeonChests(s.chests || []);
          setDungeonTraps(s.traps || []);
          setDungeonSwitches(s.switches || []);
          setDungeonAltars(s.altars || []);
          setDungeonUrns(s.urns || []);
          setSecretRevealed(Boolean(s.secretRevealed));
          setSanctumUnlocked(Boolean(s.sanctumUnlocked));
          setChat(s.chat);
          if (s.weather) {
            setWeatherState(s.weather);
            engineRef.current?.setWeather(s.weather);
          }
          if (Array.isArray(s.marketListings)) setMarketListings(s.marketListings);
          if (Array.isArray(s.marketHistory)) setMarketHistory(s.marketHistory);
          if (typeof s.marketEscrowGold === 'number') setMarketEscrowGold(s.marketEscrowGold);
          engineRef.current?.setTown(townIdRef.current, false);
          engineRef.current?.loadDungeonLayout(s.dungeon, s.bossDefeated);
          engineRef.current?.syncDungeonFeatures(
            s.chests || [],
            s.traps || [],
            Boolean(s.secretRevealed),
            s.switches || [],
            s.altars || [],
            s.urns || [],
            Boolean(s.sanctumUnlocked),
          );
          engineRef.current?.syncEnemies(s.enemies);
          engineRef.current?.syncLoot(s.lootDrops);
          engineRef.current?.syncRemotePlayers(s.players, s.selfId);
        } else if (msg.type === 'world:atlas_updated') {
          setDungeonSites(msg.dungeonSites);
          setWorldSpawns(msg.worldSpawns);
        } else if (msg.type === 'player:updated') {
          setRemotePlayers((prev) => {
            const idx = prev.findIndex((p) => p.id === msg.player.id);
            if (idx >= 0) {
              const next = [...prev];
              next[idx] = msg.player;
              return next;
            }
            return [...prev, msg.player];
          });
        } else if (msg.type === 'player:left') {
          setRemotePlayers((prev) => prev.filter((p) => p.id !== msg.playerId));
        } else if (msg.type === 'player:action_fx') {
          engineRef.current?.triggerRemotePlayerAction(msg.playerId, msg.action, msg.targetX, msg.targetZ);
        } else if (msg.type === 'enemies:tick') {
          setEnemies(msg.enemies);
        } else if (msg.type === 'enemy:attack') {
          if (msg.targetPlayerId !== selfIdRef.current) return;
          const now = Date.now();
          const dodged = now < dodgeUntilRef.current;
          if (dodged) setDodgeUntil(0);
          mutateProfile((prev) => {
            if (prev.ghostMode) return prev;
            const paper = computePaperdollStats(prev);
            const buffs = uaStateRef.current.buffs;
            let dmg = calcIncomingDamage({
              enemyBaseDamage: msg.baseDamage,
              armorPower: paper.totalArmorRating,
              armorDurability: prev.armorDurability,
              parryingTenths: prev.skills.parry.valueTenths,
              resistSpellsTenths: prev.skills.resisting_spells.valueTenths,
              isMagicalEnemy: msg.isMagical,
              dodged,
              mods: paper.mods,
              attackKind: msg.attackKind,
            });
            // Reactive Armour (+15% physical resist, weakens magic slightly)
            if (buffs.reactiveArmor && dmg > 0) {
              dmg = msg.isMagical ? Math.round(dmg * 1.08) : Math.max(2, Math.round(dmg * 0.85));
            }
            const pos = engineRef.current?.getPlayerPosition() || { x: 0, z: 0 };
            if (dodged) {
              soundEngine.playDodge();
              engineRef.current?.spawnFloatingText(pos.x, 2.2, pos.z, 'PARRIED!', { damageType: 'STATUS' });
              return applySkillRoll(prev, 'parry', { guaranteedBonus: true });
            }
            if (!msg.isMagical && paper.mods.reflectPhysicalDamage > 0 && msg.enemyId) {
              const reflected = Math.max(1, Math.round(dmg * (paper.mods.reflectPhysicalDamage / 100)));
              sendWs({ type: 'enemy:hit', enemyId: msg.enemyId, damage: reflected, source: 'mod_reflect' });
            }
            soundEngine.playPlayerHit();
            soundEngine.playCombatVoice('HURT');
            setDmgFlash(true);
            if (dmgFlashTimerRef.current) window.clearTimeout(dmgFlashTimerRef.current);
            dmgFlashTimerRef.current = window.setTimeout(() => setDmgFlash(false), 180);
            engineRef.current?.triggerPlayerHitFlinch();
            engineRef.current?.triggerScreenShake(msg.isBossSlam ? 0.5 : 0.22);
            if (msg.isBossSlam || msg.attackKind === 'BOSS_METEOR') {
              engineRef.current?.spawnScreenShockwave(pos.x, 1.0, pos.z, {
                color: msg.attackKind === 'BOSS_METEOR' ? '#fb923c' : '#f87171',
                radiusPx: 210,
                intensity: 1.15,
                duration: 0.52,
              });
            }
            engineRef.current?.spawnFloatingText(pos.x, 2.1, pos.z, `-${dmg}`, {
              damageType: msg.attackKind === 'BOSS_METEOR' ? 'FIRE' : msg.isMagical ? 'ARCANE' : 'PHYSICAL',
            });
            const newHp = Math.max(0, prev.hp - dmg);
            let next: AdventurerProfile = {
              ...prev,
              hp: newHp,
              ghostMode: newHp <= 0,
              weaponDurability: Math.max(0, prev.weaponDurability - 1),
              armorDurability: Math.max(0, prev.armorDurability - 1),
            };
            if (msg.isMagical) {
              next = applySkillRoll(next, 'resisting_spells', { guaranteedBonus: false });
            }
            if (newHp <= 0) {
              showToast('You entered Spirit form. Use a Shrine or Auto-Rez after 30s.');
            }
            return next;
          });
        } else if (msg.type === 'enemy:killed') {
          engineRef.current?.spawnBurst(msg.x, 1.2, msg.z, msg.isBoss ? 0xfacc15 : 0x94a3b8, msg.isBoss ? 28 : 14, 5.2);
          engineRef.current?.spawnScreenShockwave(msg.x, 1.15, msg.z, {
            color: msg.isBoss ? '#facc15' : '#cbd5e1',
            radiusPx: msg.isBoss ? 245 : 108,
            intensity: msg.isBoss ? 1.25 : 0.65,
            duration: msg.isBoss ? 0.64 : 0.34,
          });
          if (msg.isBoss) {
            setBossDefeated(true);
            engineRef.current?.setBossDefeated(true);
            soundEngine.playBossDefeated();
            showToast(`${msg.name} defeated! Green portal unlocked at the north sanctum.`);
            const clearTimeMs = Math.max(1000, Date.now() - dungeonFloorStartRef.current);
            const activeSite = dungeonSitesRef.current.find((d) => d.id === dungeonIdRef.current);
            const dungeonName = activeSite?.name || 'Istria Crypts';
            const currentHero = profileRef.current;
            const partyList = [
              { name: currentHero.name, title: computeCharacterTitle(currentHero.skills).title },
              ...remotePlayersRef.current
                .filter((rp) => rp.id !== selfIdRef.current && rp.zone === 'DUNGEON')
                .map((rp) => ({ name: rp.name, title: rp.title })),
            ];
            const killer =
              msg.killerId === selfIdRef.current
                ? currentHero.name
                : remotePlayersRef.current.find((rp) => rp.id === msg.killerId)?.name || currentHero.name;
            saveSpeedrunRecord({
              id: `sr-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
              dungeonId: dungeonIdRef.current,
              dungeonName,
              floor: floorRef.current,
              timeMs: clearTimeMs,
              partyMembers: partyList,
              roomId: roomIdRef.current,
              timestamp: Date.now(),
              isPlayerRecord: true,
            });
            saveBossKillRecord({
              id: `bk-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
              bossName: msg.name,
              dungeonName,
              floor: floorRef.current,
              killTimeMs: clearTimeMs,
              killerName: killer,
              partyMembers: partyList.map((m) => m.name),
              roomId: roomIdRef.current,
              timestamp: Date.now(),
              isPlayerRecord: true,
            });
            if (auth.currentUser && msg.killerId === selfIdRef.current) {
              submitCloudLeaderboardEntry({
                kind: 'SPEEDRUN',
                dungeonId: dungeonIdRef.current,
                dungeonName,
                floor: floorRef.current,
                timeMs: clearTimeMs,
                playerName: currentHero.name,
                partyMembers: partyList.map((m) => m.name),
                roomId: roomIdRef.current,
              }).catch(() => {});
              submitCloudLeaderboardEntry({
                kind: 'BOSS_KILL',
                dungeonId: dungeonIdRef.current,
                dungeonName,
                bossName: msg.name,
                floor: floorRef.current,
                timeMs: clearTimeMs,
                playerName: killer,
                partyMembers: partyList.map((m) => m.name),
                roomId: roomIdRef.current,
              }).catch(() => {});
            }
          }
          if (msg.killerId === selfIdRef.current) {
            const vampDrain = uaStateRef.current.buffs.vampiricForm;
            mutateUa((prevUa) => {
              const q = prevUa.innQuest;
              const qCat = q?.category ?? 'SLAY';
              const matchesKillQuest =
                qCat === 'SLAY' ||
                (qCat === 'DUNGEON' && zoneRef.current === 'DUNGEON') ||
                (qCat === 'BOSS' && msg.isBoss);
              const nextQuest =
                q && q.progress < q.targetCount && matchesKillQuest
                  ? { ...q, progress: Math.min(q.targetCount, q.progress + 1) }
                  : q;
              const karmaGain = vampDrain ? -40 : msg.isBoss ? 120 : 30;
              const nextKarma =
                prevUa.balancePledge === 'GOOD'
                  ? Math.max(0, prevUa.karma + karmaGain)
                  : prevUa.balancePledge === 'EVIL'
                    ? Math.min(0, prevUa.karma + karmaGain)
                    : Math.max(-15000, Math.min(15000, prevUa.karma + karmaGain));
              return {
                ...prevUa,
                karma: nextKarma,
                fame: Math.min(15000, prevUa.fame + (msg.isBoss ? 150 : 18)),
                balancePoints:
                  prevUa.balancePledge !== 'NONE' ? prevUa.balancePoints + (msg.isBoss ? 25 : 4) : prevUa.balancePoints,
                innQuest: nextQuest,
              };
            });
            mutateProfile((prev) => {
              let next = applySkillRoll(prev, 'melee_fighting', { guaranteedBonus: true });
              next = applySkillRoll(next, 'armslore', { guaranteedBonus: false });
              next = applySkillRoll(next, 'magery_eval_med', { guaranteedBonus: false });
              next.hp = Math.min(next.maxHp, next.hp + (vampDrain ? 16 : 8));
              next.stamina = Math.min(next.maxStamina, next.stamina + 15);
              if (msg.isBoss) next.highestFloor = Math.max(next.highestFloor, floorRef.current);
              return next;
            });
          }
        } else if (msg.type === 'loot:spawned') {
          setLootDrops((prev) => (prev.some((d) => d.id === msg.drop.id) ? prev : [...prev, msg.drop]));
        } else if (msg.type === 'loot:removed') {
          setLootDrops((prev) => prev.filter((d) => d.id !== msg.lootId));
        } else if (msg.type === 'loot:granted') {
          soundEngine.playLoot();
          mutateProfile((prev) => {
            if (msg.drop.gold) {
              const honestyMult = 1 + (prev.virtues.HONESTY.rank - 1) * 0.1;
              const bonusGold = Math.round(msg.drop.gold * honestyMult);
              showToast(`Looted ${bonusGold} Gold.`);
              return { ...prev, gold: prev.gold + bonusGold };
            }
            if (msg.drop.item) {
              const cap = prev.packCapacity ?? BASE_PACK_CAPACITY;
              const nextInv = addItemToInventory(prev.inventory, msg.drop.item, prev.equipment, cap);
              if (nextInv === prev.inventory) {
                showToast(`Pack full (${cap}/${cap})! Drop or sell an item to make room.`);
                return prev;
              }
              showToast(`Looted ${msg.drop.label}.`);
              return { ...prev, inventory: nextInv };
            }
            return prev;
          });
        } else if (msg.type === 'boss:phase') {
          const text =
            msg.phase === 2
              ? `${msg.name} enters Phase 2 — Arcane Nova & Reinforcements!`
              : `${msg.name} ENRAGES (Phase 3) — Meteor Volley!`;
          setBossBanner(text);
          if (bossBannerTimerRef.current) window.clearTimeout(bossBannerTimerRef.current);
          bossBannerTimerRef.current = window.setTimeout(() => setBossBanner(null), 4000);
          engineRef.current?.triggerScreenShake(0.45);
          soundEngine.playFlameStrike();
          soundEngine.playCombatVoice('BOSS_ROAR');
          showToast(text);
        } else if (msg.type === 'dungeon:features') {
          setDungeonChests(msg.chests);
          setDungeonTraps(msg.traps);
          setDungeonSwitches(msg.switches || []);
          setDungeonAltars(msg.altars || []);
          setDungeonUrns(msg.urns || []);
          setSecretRevealed(msg.secretRevealed);
          setSanctumUnlocked(Boolean(msg.sanctumUnlocked));
          engineRef.current?.syncDungeonFeatures(
            msg.chests,
            msg.traps,
            msg.secretRevealed,
            msg.switches || [],
            msg.altars || [],
            msg.urns || [],
            Boolean(msg.sanctumUnlocked),
          );
        } else if (msg.type === 'dungeon:feature_event') {
          showToast(msg.message);
          if (msg.kind === 'GOOD') {
            engineRef.current?.spawnBurst(msg.x, 1.2, msg.z, 0xfacc15, 14, 3.8);
          } else {
            const trapColor =
              msg.trapKind === 'FROST_RUNE' ? 0x38bdf8 : msg.trapKind === 'POISON_VENT' ? 0x4ade80 : 0xef4444;
            engineRef.current?.spawnBurst(msg.x, 1.0, msg.z, trapColor, 14, 3.8);
          }
          if (msg.healHp || msg.healMana || msg.healStam) {
            soundEngine.playHeal();
            engineRef.current?.spawnBurst(msg.x, 1.3, msg.z, 0x34d399, 18, 4.0);
            mutateProfile((prev) => {
              if (prev.ghostMode) return prev;
              return {
                ...prev,
                hp: Math.min(prev.maxHp, prev.hp + (msg.healHp ?? 0)),
                mana: Math.min(prev.maxMana, prev.mana + (msg.healMana ?? 0)),
                stamina: Math.min(prev.maxStamina, prev.stamina + (msg.healStam ?? 0)),
              };
            });
            const pos = engineRef.current?.getPlayerPosition();
            if (pos) {
              engineRef.current?.spawnFloatingText(pos.x, 2.2, pos.z, `+${msg.healHp ?? 0} HP`, {
                damageType: 'HEAL',
              });
            }
          }
          if (msg.skillKey || (msg.damage && msg.damage > 0)) {
            const untrapActive = uaStateRef.current.buffs.magicUntrap && msg.kind !== 'GOOD';
            const actualTrapDmg =
              msg.damage && msg.damage > 0 ? (untrapActive ? 0 : msg.damage) : 0;
            if (untrapActive && msg.damage && msg.damage > 0) {
              showToast('Magic Untrap Orb absorbed the dungeon trap!');
            }
            mutateProfile((prev) => {
              let next = prev;
              if (actualTrapDmg > 0 && !prev.ghostMode) {
                const newHp = Math.max(0, prev.hp - actualTrapDmg);
                const chillDrain = msg.trapKind === 'FROST_RUNE' ? 16 : 0;
                soundEngine.playPlayerHit();
                engineRef.current?.triggerPlayerHitFlinch();
                engineRef.current?.triggerScreenShake(0.28);
                engineRef.current?.spawnFloatingText(msg.x, 2.0, msg.z, `-${actualTrapDmg}`, {
                  damageType:
                    msg.trapKind === 'FROST_RUNE'
                      ? 'ARCANE'
                      : msg.trapKind === 'POISON_VENT'
                        ? 'POISON'
                        : 'PHYSICAL',
                });
                if (msg.trapKind === 'FROST_RUNE') {
                  engineRef.current?.spawnFloatingText(msg.x, 2.45, msg.z, 'Chill!', {
                    damageType: 'STATUS',
                  });
                } else if (msg.trapKind === 'POISON_VENT') {
                  engineRef.current?.spawnFloatingText(msg.x, 2.45, msg.z, 'Poison!', {
                    damageType: 'POISON',
                  });
                }
                next = {
                  ...next,
                  hp: newHp,
                  stamina: Math.max(0, next.stamina - chillDrain),
                  ghostMode: newHp <= 0,
                };
              }
              if (msg.skillKey && msg.skillKey in next.skills) {
                next = applySkillRoll(next, msg.skillKey as SkillKey, { guaranteedBonus: msg.kind === 'GOOD' });
              }
              return next;
            });
          }
        } else if (msg.type === 'dungeon:changed') {
          setActiveDungeonId(msg.dungeonId);
          setFloor(msg.floor);
          setBossDefeated(msg.bossDefeated);
          setEnemies(msg.enemies);
          setDungeonLayoutState(msg.dungeon);
          setDungeonChests(msg.chests || []);
          setDungeonTraps(msg.traps || []);
          setDungeonSwitches(msg.switches || []);
          setDungeonAltars(msg.altars || []);
          setDungeonUrns(msg.urns || []);
          setSecretRevealed(Boolean(msg.secretRevealed));
          setSanctumUnlocked(Boolean(msg.sanctumUnlocked));
          setLootDrops([]);
          dungeonFloorStartRef.current = Date.now();
          engineRef.current?.loadDungeonLayout(msg.dungeon, msg.bossDefeated);
          engineRef.current?.syncDungeonFeatures(
            msg.chests || [],
            msg.traps || [],
            Boolean(msg.secretRevealed),
            msg.switches || [],
            msg.altars || [],
            msg.urns || [],
            Boolean(msg.sanctumUnlocked),
          );
          if (zoneRef.current === 'DUNGEON') {
            engineRef.current?.setZone('DUNGEON', townIdRef.current);
          }
          showToast(`${msg.dungeon.name} · Floor ${msg.floor}`);
        } else if (msg.type === 'player:revived') {
          if (msg.targetPlayerId === selfIdRef.current) {
            soundEngine.playHeal();
            mutateProfile((prev) => ({ ...prev, ghostMode: false, hp: prev.maxHp }));
            showToast(`Resurrected by ${msg.byName}!`);
          }
        } else if (msg.type === 'trade:incoming') {
          setIncomingTrade({ fromPlayerId: msg.fromPlayerId, fromName: msg.fromName });
          showToast(`${msg.fromName} invited you to trade.`);
        } else if (msg.type === 'trade:state') {
          setIncomingTrade(null);
          setActiveTradeSession(msg.trade);
        } else if (msg.type === 'trade:complete') {
          setActiveTradeSession(null);
          soundEngine.playCraft();
          mutateProfile((prev) => {
            const removed = new Set(msg.sentItemIds);
            let inv = prev.inventory.filter((i) => !removed.has(i.id));
            for (const rec of msg.receivedItems) {
              inv = addItemToInventory(inv, rec);
            }
            return {
              ...prev,
              gold: Math.max(0, prev.gold - msg.sentGold + msg.receivedGold),
              inventory: inv,
            };
          });
          showToast(`Trade completed with ${msg.partnerName}!`);
        } else if (msg.type === 'trade:closed') {
          setActiveTradeSession(null);
          showToast(msg.reason || 'Trade closed.');
        } else if (msg.type === 'weather:updated') {
          setWeatherState(msg.weather);
          engineRef.current?.setWeather(msg.weather);
          showToast(`Weather shifted to ${WEATHER_META[msg.weather.kind].label}.`);
        } else if (msg.type === 'market:updated') {
          setMarketListings(msg.listings);
          setMarketHistory(msg.history);
        } else if (msg.type === 'market:listed') {
          soundEngine.playCraft();
          mutateProfile((prev) => ({
            ...prev,
            inventory: prev.inventory
              .map((i) => (i.id === msg.consumedItemId ? { ...i, quantity: i.quantity - msg.consumedQty } : i))
              .filter((i) => i.quantity > 0),
          }));
          showToast('Item listed on Shard Marketplace.');
        } else if (msg.type === 'market:bought') {
          soundEngine.playLoot();
          mutateProfile((prev) => {
            const cap = prev.packCapacity ?? BASE_PACK_CAPACITY;
            const nextInv = addItemToInventory(prev.inventory, msg.item, prev.equipment, cap);
            return {
              ...prev,
              gold: Math.max(0, prev.gold - msg.paidGold),
              inventory: nextInv,
            };
          });
          showToast(`Bought ${msg.item.name} from ${msg.sellerName}!`);
        } else if (msg.type === 'market:cancelled') {
          soundEngine.playLoot();
          mutateProfile((prev) => {
            const cap = prev.packCapacity ?? BASE_PACK_CAPACITY;
            return {
              ...prev,
              inventory: addItemToInventory(prev.inventory, msg.item, prev.equipment, cap),
            };
          });
          showToast(`Cancelled listing: ${msg.item.name} returned to pack.`);
        } else if (msg.type === 'market:escrow') {
          setMarketEscrowGold(msg.escrowGold);
          if (msg.escrowGold > 0) {
            showToast(`Marketplace sale! ${msg.escrowGold.toLocaleString()}g ready in Escrow.`);
          }
        } else if (msg.type === 'market:claimed') {
          soundEngine.playLoot();
          setMarketEscrowGold(0);
          mutateProfile((prev) => ({ ...prev, gold: prev.gold + msg.gold }));
          showToast(`Claimed ${msg.gold.toLocaleString()}g from Marketplace Escrow!`);
        } else if (msg.type === 'market:error') {
          showToast(msg.message);
        } else if (msg.type === 'chat:msg') {
          setChat((prev) => [...prev.slice(-39), msg.message]);
        }
      };

      ws.onclose = () => {
        setWsConnected(false);
        if (!closedByUnmount) {
          if (!soloModeRef.current) {
            soloModeRef.current = true;
            soloDispatchRef.current?.({ type: 'dungeon:select', dungeonId: dungeonIdRef.current });
          }
          reconnectTimerRef.current = window.setTimeout(connect, 4500);
        }
      };
    };

    connect();
    return () => {
      closedByUnmount = true;
      if (reconnectTimerRef.current) window.clearTimeout(reconnectTimerRef.current);
      wsRef.current?.close();
    };
  }, [applySkillRoll, mutateProfile, mutateUa, roomId, sendWs, showToast]);

  // Client-side Solo Realm dispatcher for static GitHub Pages hosting (when no WS server is attached)
  useEffect(() => {
    const loadLocalDungeonFloor = (
      targetDungeonId: DungeonSiteId,
      targetFloor: number,
      sitesOverride?: DungeonSiteState[],
    ) => {
      const sites = sitesOverride ?? dungeonSitesRef.current;
      const site = sites.find((s) => s.id === targetDungeonId) ?? sites[0];
      const seed = Math.floor(Date.now() % 100000) + targetFloor * 7919;
      const layout = generateProceduralDungeon(targetFloor, seed, {
        dungeonId: site.id,
        name: site.name,
        tier: site.tier,
        biome: site.biome,
        preferredBoss: site.preferredBoss,
        themeColors: site.themeColors,
        customSpawns: worldSpawns,
      });
      const dungeonEnemies: LiveEnemyState[] = layout.enemySpawns.map((sp) => ({
        ...sp,
        zone: 'DUNGEON',
        locationId: site.id,
        alive: true,
        targetPlayerId: null,
        windupUntil: 0,
        windupKind: 'NONE',
        bossPhase: sp.isBoss ? 1 : undefined,
        attackCooldownUntil: 0,
        rotY: 0,
        lastHitAt: 0,
      }));
      const overworldEnemies: LiveEnemyState[] = generateOverworldWildernessSpawns(sites, worldSpawns).map((sp) => ({
        ...sp,
        zone: 'TOWN',
        locationId: 'overworld',
        alive: true,
        targetPlayerId: null,
        windupUntil: 0,
        windupKind: 'NONE',
        attackCooldownUntil: 0,
        rotY: 0,
        lastHitAt: 0,
      }));
      const combined = [...dungeonEnemies, ...overworldEnemies];
      setActiveDungeonId(site.id);
      setFloor(targetFloor);
      setBossDefeated(false);
      setSecretRevealed(false);
      setSanctumUnlocked(false);
      setDungeonLayoutState(layout);
      setDungeonChests(layout.chests);
      setDungeonTraps(layout.traps);
      setDungeonSwitches(layout.switches);
      setDungeonAltars(layout.altars);
      setDungeonUrns(layout.urns);
      setEnemies(combined);
      setLootDrops([]);
      dungeonFloorStartRef.current = Date.now();
      engineRef.current?.loadDungeonLayout(layout, false);
      engineRef.current?.syncDungeonFeatures(
        layout.chests,
        layout.traps,
        false,
        layout.switches,
        layout.altars,
        layout.urns,
        false,
      );
      engineRef.current?.syncEnemies(combined);
      engineRef.current?.syncLoot([]);
    };

    soloDispatchRef.current = (msg: ClientToServerMsg) => {
      if (msg.type === 'dungeon:select') {
        const site = dungeonSitesRef.current.find((s) => s.id === msg.dungeonId) ?? dungeonSitesRef.current[0];
        loadLocalDungeonFloor(site.id, site.floor);
      } else if (msg.type === 'dungeon:descend') {
        const nextFloor = floorRef.current + 1;
        loadLocalDungeonFloor(dungeonIdRef.current, nextFloor);
        showToast(`Descended to Floor ${nextFloor}!`);
      } else if (msg.type === 'dungeon:reset') {
        loadLocalDungeonFloor(dungeonIdRef.current, 1);
        showToast('Dungeon floor reset.');
      } else if (msg.type === 'dungeon:move') {
        setDungeonSites((prev) =>
          prev.map((d) => (d.id === msg.dungeonId ? { ...d, mapX: msg.mapX, mapY: msg.mapY } : d)),
        );
      } else if (msg.type === 'dungeon:scatter') {
        setDungeonSites((prev) =>
          prev.map((d) => ({
            ...d,
            mapX: Number((14 + Math.random() * 72).toFixed(1)),
            mapY: Number((14 + Math.random() * 72).toFixed(1)),
          })),
        );
      } else if (msg.type === 'spawn:create') {
        const pos = engineRef.current?.getPlayerPosition() || { x: 0, z: 0 };
        setWorldSpawns((prev) => [
          ...prev,
          {
            id: `sp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            label: msg.label || `${msg.archetype} Spawn`,
            scope: msg.scope,
            locationId: msg.locationId,
            archetype: msg.archetype,
            mapX: msg.mapX,
            mapY: msg.mapY,
            worldX: pos.x,
            worldZ: pos.z,
            respawnSec: 25,
          },
        ]);
      } else if (msg.type === 'spawn:remove') {
        setWorldSpawns((prev) => prev.filter((s) => s.id !== msg.spawnId));
      } else if (msg.type === 'enemy:hit') {
        const now = Date.now();
        let killed: LiveEnemyState | null = null;
        setEnemies((prev) =>
          prev.map((e) => {
            if (e.id !== msg.enemyId || !e.alive) return e;
            const nextHp = Math.max(0, e.hp - msg.damage);
            if (nextHp <= 0) {
              killed = e;
              return { ...e, hp: 0, alive: false, lastHitAt: now };
            }
            return { ...e, hp: nextHp, lastHitAt: now };
          }),
        );
        if (killed) {
          const k = killed as LiveEnemyState;
          engineRef.current?.spawnBurst(k.x, 1.2, k.z, k.isBoss ? 0xfacc15 : 0x94a3b8, k.isBoss ? 28 : 14, 5.2);
          const goldAmt = k.isBoss ? 140 + floorRef.current * 45 : 18 + Math.floor(Math.random() * 24);
          const drops: WorldLootDrop[] = [
            {
              id: `solo_g_${now}_${Math.random().toString(36).slice(2, 6)}`,
              zone: k.zone,
              locationId: k.locationId,
              x: k.x + (Math.random() - 0.5) * 1.2,
              z: k.z + (Math.random() - 0.5) * 1.2,
              gold: goldAmt,
              label: `${goldAmt} Gold`,
              rarity: 'GOLD',
              createdAt: now,
            },
          ];
          if (k.isBoss || Math.random() < 0.45) {
            const pool = k.isBoss
              ? (['runic_longsword', 'arcane_battlestaff', 'windwhisper_warbow', 'shadowfang_kris'] as const)
              : (['arcane_essence', 'heal_potion', 'mana_potion', 'bandages'] as const);
            const item = createItemInstance(pool[Math.floor(Math.random() * pool.length)], 1, undefined, {
              rollMods: k.isBoss,
              luck: k.isBoss ? 180 : 40,
            });
            drops.push({
              id: `solo_i_${now}_${Math.random().toString(36).slice(2, 6)}`,
              zone: k.zone,
              locationId: k.locationId,
              x: k.x + (Math.random() - 0.5) * 1.4,
              z: k.z + (Math.random() - 0.5) * 1.4,
              item,
              label: item.name,
              rarity: item.rarity,
              createdAt: now,
            });
          }
          setLootDrops((prev) => [...prev, ...drops]);
          if (k.isBoss) {
            setBossDefeated(true);
            engineRef.current?.setBossDefeated(true);
            soundEngine.playBossDefeated();
            const clearTimeMs = Math.max(1000, Date.now() - dungeonFloorStartRef.current);
            const activeSite = dungeonSitesRef.current.find((d) => d.id === dungeonIdRef.current);
            const dungeonName = activeSite?.name || 'Istria Crypts';
            const heroName = profileRef.current.name;
            saveSpeedrunRecord({
              id: `sr-${now}`,
              dungeonId: dungeonIdRef.current,
              dungeonName,
              floor: floorRef.current,
              timeMs: clearTimeMs,
              partyMembers: [{ name: heroName, title: computeCharacterTitle(profileRef.current.skills).title }],
              roomId: roomIdRef.current,
              timestamp: now,
              isPlayerRecord: true,
            });
            saveBossKillRecord({
              id: `bk-${now}`,
              bossName: k.name,
              dungeonName,
              floor: floorRef.current,
              killTimeMs: clearTimeMs,
              killerName: heroName,
              partyMembers: [heroName],
              roomId: roomIdRef.current,
              timestamp: now,
              isPlayerRecord: true,
            });
            if (auth.currentUser) {
              submitCloudLeaderboardEntry({
                kind: 'SPEEDRUN',
                dungeonId: dungeonIdRef.current,
                dungeonName,
                floor: floorRef.current,
                timeMs: clearTimeMs,
                playerName: heroName,
                partyMembers: [heroName],
                roomId: roomIdRef.current,
              }).catch(() => {});
              submitCloudLeaderboardEntry({
                kind: 'BOSS_KILL',
                dungeonId: dungeonIdRef.current,
                dungeonName,
                bossName: k.name,
                floor: floorRef.current,
                timeMs: clearTimeMs,
                playerName: heroName,
                partyMembers: [heroName],
                roomId: roomIdRef.current,
              }).catch(() => {});
            }
            showToast(`${k.name} defeated! Green portal unlocked at the north sanctum.`);
          }
          mutateProfile((prev) => {
            let next = applySkillRoll(prev, 'melee_fighting', { guaranteedBonus: true });
            next = applySkillRoll(next, 'armslore', { guaranteedBonus: false });
            if (k.isBoss) next.highestFloor = Math.max(next.highestFloor, floorRef.current);
            return next;
          });
        }
      } else if (msg.type === 'loot:pickup') {
        const drop = lootDropsRef.current.find((d) => d.id === msg.lootId);
        if (!drop) return;
        setLootDrops((prev) => prev.filter((d) => d.id !== msg.lootId));
        soundEngine.playLoot();
        mutateProfile((prev) => {
          if (drop.gold) {
            showToast(`Looted ${drop.gold} Gold.`);
            return { ...prev, gold: prev.gold + drop.gold };
          }
          if (drop.item) {
            const cap = prev.packCapacity ?? BASE_PACK_CAPACITY;
            const nextInv = addItemToInventory(prev.inventory, drop.item, prev.equipment, cap);
            showToast(`Looted ${drop.label}.`);
            return { ...prev, inventory: nextInv };
          }
          return prev;
        });
      } else if (msg.type === 'chest:disarm') {
        setDungeonChests((prev) => prev.map((c) => (c.id === msg.chestId ? { ...c, disarmed: true } : c)));
        showToast('Chest trap disarmed!');
      } else if (msg.type === 'chest:open') {
        const chest = dungeonChestsRef.current.find((c) => c.id === msg.chestId);
        if (!chest || chest.opened) return;
        setDungeonChests((prev) => prev.map((c) => (c.id === msg.chestId ? { ...c, opened: true } : c)));
        soundEngine.playLoot();
        const gold = 35 + Math.floor(Math.random() * 50);
        mutateProfile((prev) => ({ ...prev, gold: prev.gold + gold }));
        showToast(`Opened chest: +${gold} Gold!`);
      } else if (msg.type === 'trap:disarm') {
        setDungeonTraps((prev) => prev.map((t) => (t.id === msg.trapId ? { ...t, disarmed: true } : t)));
        showToast('Trap disarmed!');
      } else if (msg.type === 'trap:trigger') {
        mutateProfile((prev) => {
          if (prev.ghostMode) return prev;
          const nextHp = Math.max(0, prev.hp - 12);
          return { ...prev, hp: nextHp, ghostMode: nextHp <= 0 };
        });
        showToast('Triggered dungeon trap (-12 HP)!');
      } else if (msg.type === 'secret:detect') {
        setSecretRevealed(true);
        setDungeonTraps((prev) => prev.map((t) => ({ ...t, revealed: true })));
        showToast('Revealed hidden traps and secret passages!');
      } else if (msg.type === 'switch:activate') {
        setDungeonSwitches((prev) => {
          const next = prev.map((s) => (s.id === msg.switchId ? { ...s, activated: true } : s));
          if (next.every((s) => s.activated)) {
            setSanctumUnlocked(true);
            showToast('All seals activated! Boss sanctum unlocked.');
          } else {
            showToast('Sanctum seal activated.');
          }
          return next;
        });
      } else if (msg.type === 'altar:use') {
        setDungeonAltars((prev) => prev.map((a) => (a.id === msg.altarId ? { ...a, used: true } : a)));
        soundEngine.playHeal();
        mutateProfile((prev) => ({ ...prev, hp: prev.maxHp, mana: prev.maxMana, stamina: prev.maxStamina }));
        showToast('Altar restored HP, Mana, and Stamina!');
      } else if (msg.type === 'urn:smash') {
        setDungeonUrns((prev) => prev.map((u) => (u.id === msg.urnId ? { ...u, smashed: true } : u)));
        mutateProfile((prev) => ({ ...prev, gold: prev.gold + 10 }));
        showToast('Smashed urn (+10 Gold).');
      } else if (msg.type === 'weather:shift') {
        const order: WeatherState['kind'][] = ['CLEAR', 'OVERCAST', 'RAIN', 'STORM', 'SNOW'];
        setWeatherState((prev) => ({ ...prev, kind: order[(order.indexOf(prev.kind) + 1) % order.length] }));
      }
    };

    if (soloModeRef.current && !soloInitializedRef.current) {
      soloInitializedRef.current = true;
      loadLocalDungeonFloor(dungeonIdRef.current, floorRef.current);
    }
  }, [applySkillRoll, mutateProfile, showToast, worldSpawns]);

  // UA Offline Training Manual check on mount + volume sync + ghost timer + hunger/thirst tick
  useEffect(() => {
    soundEngine.volumeScale = uaState.settings.soundVolume / 100;
  }, [uaState.settings.soundVolume]);

  useEffect(() => {
    setGhostAt((prev) => (profile.ghostMode ? prev ?? Date.now() : null));
  }, [profile.ghostMode]);

  useEffect(() => {
    const ua = uaStateRef.current;
    const elapsedMin = Math.floor((Date.now() - ua.lastSavedAt) / 60000);
    if (elapsedMin >= 2 && ua.activeManualSkill) {
      const targetKey = ua.activeManualSkill;
      const curVal = profileRef.current.skills[targetKey]?.valueTenths ?? 0;
      if (curVal < ua.activeManualCapTenths) {
        const gainTenths = Math.min(ua.activeManualCapTenths - curVal, Math.max(5, Math.min(120, elapsedMin * 3)));
        mutateProfile((prev) => {
          const entry = prev.skills[targetKey];
          if (!entry) return prev;
          const nextSkills = {
            ...prev.skills,
            [targetKey]: { ...entry, valueTenths: entry.valueTenths + gainTenths },
          };
          return { ...prev, skills: nextSkills };
        });
        const skillLabel = profileRef.current.skills[targetKey]?.displayName ?? targetKey;
        const summary = `Offline Training Manual granted +${formatTenths(gainTenths)} ${skillLabel} (${elapsedMin}m away).`;
        mutateUa((prevUa) => ({ ...prevUa, offlineTrainingSummary: summary }));
        showToast(summary);
      }
    }
    // run once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (phase !== 'PLAYING') return;
    const id = window.setInterval(() => {
      const campVal = profileRef.current.skills.camping?.valueTenths ?? 0;
      const drainMult = Math.max(0.35, 1 - campVal / 1500);
      mutateUa((prev) => {
        const hunger = Math.max(0, prev.hunger - 1.5 * drainMult);
        const thirst = Math.max(0, prev.thirst - 2.0 * drainMult);
        if (hunger < 12 || thirst < 12) {
          mutateProfile((p) =>
            p.ghostMode
              ? p
              : {
                  ...p,
                  stamina: Math.max(0, p.stamina - 3),
                  hp: Math.max(1, p.hp - 1),
                },
          );
          showToast('Hungry or thirsty! Eat or drink water to stop stamina/HP drain.');
        }
        return { ...prev, hunger, thirst };
      });
    }, 45000);
    return () => window.clearInterval(id);
  }, [mutateProfile, mutateUa, phase, showToast]);

  // Chapter 3: 1s Weather/DayPhase, Homestead crop growth, Warmth survival & Ambient audio sync
  useEffect(() => {
    if (phase !== 'PLAYING') return;
    const id = window.setInterval(() => {
      const w = weatherRef.current;
      const isRaining = w.kind === 'RAIN' || w.kind === 'STORM';
      const dp = engineRef.current?.getDayPhase() ?? 'DAY';
      setDayPhase(dp);

      // Tick homestead crops & sync when stage/progress changes
      setHomestead((prev) => {
        const res = tickHomesteadGrowth(prev, 1, isRaining);
        if (!res.changed) return prev;
        saveHomesteadState(profileRef.current.name, res.next);
        engineRef.current?.syncHomestead(res.next);
        return res.next;
      });

      // Warmth simulation
      const pos = engineRef.current?.getPlayerPosition() || { x: 0, z: 0 };
      const p = profileRef.current;
      const nearHearth = zoneRef.current === 'TOWN' && nearestStationDist(pos, ALL_HEARTHS).dist <= 6.5;
      const armorRating = computePaperdollStats(p).totalArmorRating;
      const hasCloak = Boolean(p.cloakColor);
      const insulation = Math.min(1, (hasCloak ? 0.28 : 0) + Math.min(0.65, armorRating / 85));
      const inHighlands = zoneRef.current === 'TOWN' && biomeFromWorldCoords(pos.x, pos.z).biome === 'HIGHLAND';
      const nearFire = uaStateRef.current.inCampTent || nearHearth || zoneRef.current === 'HOMESTEAD';

      const wRate = computeWarmthTargetAndRate({
        zone: zoneRef.current,
        weather: w.kind,
        dayPhase: dp,
        nearFire,
        nearTownHearth: nearHearth,
        insulationScore: insulation,
        inHighlands,
      });
      setWarmthStatus(wRate.statusLabel);
      setWarmth((prevWarmth) => {
        const nextW = Math.max(0, Math.min(100, prevWarmth + wRate.ratePerSec));
        if (nextW < 15 && !p.ghostMode && zoneRef.current !== 'HOMESTEAD') {
          mutateProfile((cur) =>
            cur.ghostMode ? cur : { ...cur, stamina: Math.max(0, cur.stamina - 2) },
          );
        }
        return nextW;
      });

      // Gentle Homestead hearth rest regen
      if (zoneRef.current === 'HOMESTEAD' && !p.ghostMode && (p.hp < p.maxHp || p.mana < p.maxMana)) {
        const bonus = homesteadRef.current.tier === 3 ? 2 : 1;
        mutateProfile((cur) =>
          cur.ghostMode
            ? cur
            : {
                ...cur,
                hp: Math.min(cur.maxHp, cur.hp + bonus),
                mana: Math.min(cur.maxMana, cur.mana + bonus),
              },
        );
      }

      soundEngine.updateAmbience({
        zone: zoneRef.current,
        weather: w.kind,
        dayPhase: dp,
        nearFire,
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [mutateProfile, phase]);

  // Diablo-style keyboard hotkeys (customizable via KeybindMap, Spacebar Dodge strictly locked) + Ctrl+Shift UA label toggle
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey && e.shiftKey && (e.key === 'Shift' || e.key === 'Control')) || (e.ctrlKey && e.shiftKey && e.code === 'Space')) {
        mutateUa((prev) => {
          const nextShow = !prev.settings.showItemLabels;
          showToast(nextShow ? 'Usable Item Labels ON (Ctrl+Shift)' : 'Usable Item Labels OFF');
          return { ...prev, settings: { ...prev.settings, showItemLabels: nextShow } };
        });
        return;
      }
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLSelectElement) return;
      if (phase === 'TITLE') {
        if (!isCustomizingRef.current && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          soundEngine.unlock();
          setPhase('PLAYING');
        }
        return;
      }
      if (hudCustomizerOpenRef.current) {
        if (e.key === 'Escape') setHudCustomizerOpen(false);
        return;
      }
      if (marketplaceOpenRef.current) {
        if (e.key === 'Escape') setMarketplaceOpen(false);
        return;
      }

      // Space is strictly locked & non-changeable
      if (e.code === DODGE_LOCKED_KEY) {
        e.preventDefault();
        handleDodgeRoll();
        return;
      }

      const kb = keybindsRef.current;
      const code = e.code;

      if (code === kb.slot1) executeAbility(profileRef.current.hotbar.slots[0]);
      else if (code === kb.slot2) executeAbility(profileRef.current.hotbar.slots[1]);
      else if (code === kb.slot3) executeAbility(profileRef.current.hotbar.slots[2]);
      else if (code === kb.slot4) executeAbility(profileRef.current.hotbar.slots[3]);
      else if (code === kb.slot5) executeAbility(profileRef.current.hotbar.slots[4]);
      else if (code === kb.focus) handleMeditate();
      else if (code === kb.bandage) handleApplyBandage();
      else if (code === kb.detectHidden && zoneRef.current === 'DUNGEON') {
        sendWs({
          type: 'secret:detect',
          skillTenths: profileRef.current.skills.detect_hidden.valueTenths,
        });
      } else if (code === kb.character) setDrawer((d) => (d === 'CHARACTER' ? null : 'CHARACTER'));
      else if (code === kb.skills) setDrawer((d) => (d === 'SKILLS' ? null : 'SKILLS'));
      else if (code === kb.inventory) setDrawer((d) => (d === 'INVENTORY' ? null : 'INVENTORY'));
      else if (code === kb.craft) setDrawer((d) => (d === 'CRAFT' ? null : 'CRAFT'));
      else if (code === kb.homestead) setDrawer((d) => (d === 'HOMESTEAD' ? null : 'HOMESTEAD'));
      else if (code === kb.marketplace) setMarketplaceOpen((open) => !open);
      else if (code === kb.party) setDrawer((d) => (d === 'PARTY' ? null : 'PARTY'));
      else if (code === kb.atlas) setDrawer((d) => (d === 'ATLAS' ? null : 'ATLAS'));
      else if (code === kb.guide) setDrawer((d) => (d === 'GUIDE' ? null : 'GUIDE'));
      else if (code === kb.leaderboard) setShowLeaderboardModal((open) => !open);
      else if (e.key === 'Escape') {
        if (showLeaderboardModal) setShowLeaderboardModal(false);
        else if (bindTarget !== null) setBindTarget(null);
        else setDrawer(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [bindTarget, executeAbility, handleApplyBandage, handleDodgeRoll, handleMeditate, mutateUa, phase, sendWs, showLeaderboardModal, showToast]);

  const assignBinding = (target: BindSlotTarget, abilityId: AbilityId) => {
    if (target === null) return;
    mutateProfile((prev) => {
      const nextHotbar: HotbarBindings = {
        ...prev.hotbar,
        slots: [...prev.hotbar.slots] as HotbarBindings['slots'],
      };
      if (target === 'LMB') nextHotbar.lmb = abilityId;
      else if (target === 'RMB') nextHotbar.rmb = abilityId;
      else nextHotbar.slots[target] = abilityId;
      return { ...prev, hotbar: nextHotbar };
    });
    setBindTarget(null);
  };

  const titleInfo = computeCharacterTitle(profile.skills);
  const notoriety = deriveNotoriety(profile);
  const paperStats = computePaperdollStats(profile);
  const medCdLeft = Math.max(0, (medCdUntil - clockTick) / 1000);
  const dodgeCdLeft = Math.max(0, (dodgeCdUntil - clockTick) / 1000);
  const nearForge = zone === 'TOWN' && nearestStationDist(playerPos, ALL_FORGES).dist <= 5.5;
  const nearHearth = zone === 'TOWN' && nearestStationDist(playerPos, ALL_HEARTHS).dist <= 5.5;
  const overworldLoc = nearestTownForWorldCoords(playerPos.x, playerPos.z);
  const overworldMapPos = worldToMapCoords(playerPos.x, playerPos.z);
  const overworldRegion = regionFromWorldCoords(playerPos.x, playerPos.z);

  const craftTab: CraftDrawerTab = drawer === 'VENDOR' ? 'VENDOR' : drawer === 'VIRTUES' ? 'VIRTUES' : 'CRAFT';
  const currentTownDef = getTownDef(currentTownId);
  const homeTownDef = getTownDef(profile.homeTownId);
  const activeDungeonSite = dungeonSites.find((d) => d.id === activeDungeonId) ?? dungeonSites[0];
  const inParty = remotePlayers.some((p) => p.id !== selfId);
  const canReenterDungeonWithParty =
    inParty && Boolean(partyEnteredDungeons[`${roomId}:${activeDungeonId}`]);
  const activeBoss =
    zone === 'DUNGEON'
      ? enemies.find((e) => e.isBoss && e.alive && e.zone === 'DUNGEON' && e.locationId === activeDungeonId) ?? null
      : null;
  const selectedTarget =
    selectedEnemyId
      ? enemies.find(
          (e) =>
            e.id === selectedEnemyId &&
            e.alive &&
            !e.isBoss &&
            e.zone === zone &&
            (zone === 'TOWN' || e.locationId === activeDungeonId),
        ) ?? null
      : null;
  const equippedIds = new Set(Object.values(profile.equipment).filter(Boolean) as string[]);
  const packCap = profile.packCapacity ?? BASE_PACK_CAPACITY;
  const packUsed = getPackUsedSlots(profile);
  const packFull = packUsed >= packCap;
  const packNearFull = packUsed >= Math.max(1, packCap - 2);
  const lowHp = !profile.ghostMode && profile.hp / Math.max(1, profile.maxHp) <= 0.3;

  const handleUnequipToPack = (slot: EquipSlot) => {
    if (profileRef.current.ghostMode) {
      showToast('Spirits cannot modify equipment or inventory.');
      return;
    }
    mutateProfile((prev) => {
      if (!prev.equipment[slot]) return prev;
      const cap = prev.packCapacity ?? BASE_PACK_CAPACITY;
      if (getPackUsedSlots(prev) >= cap) {
        showToast(`Pack full (${cap}/${cap}). Free a slot or expand your pack to unequip.`);
        return prev;
      }
      const nextEq = { ...prev.equipment };
      delete nextEq[slot];
      return { ...prev, equipment: nextEq };
    });
  };

  const handleExpandPack = () => {
    mutateProfile((prev) => {
      const cap = prev.packCapacity ?? BASE_PACK_CAPACITY;
      const cost = getPackUpgradeCost(cap);
      if (cost === null) return prev;
      if (prev.gold < cost) {
        showToast(`Need ${cost}g to expand pack.`);
        return prev;
      }
      soundEngine.playCraft();
      showToast(`Pack expanded to ${cap + PACK_UPGRADE_STEP} slots!`);
      return { ...prev, gold: prev.gold - cost, packCapacity: cap + PACK_UPGRADE_STEP };
    });
  };

  const cycleTimeMode = () => {
    const order: ('AUTO' | 'DAY' | 'DUSK' | 'NIGHT')[] = ['AUTO', 'DAY', 'DUSK', 'NIGHT'];
    const next = order[(order.indexOf(timeMode) + 1) % order.length];
    setTimeMode(next);
    showToast(`Town lighting: ${next}`);
  };

  const handleDetectHidden = () => {
    soundEngine.unlock();
    if (zoneRef.current !== 'DUNGEON') return;
    sendWs({
      type: 'secret:detect',
      skillTenths: profileRef.current.skills.detect_hidden.valueTenths,
    });
  };

  // Ultima Adventures Macro & System Handlers
  const handleRunMacro = (cmd: UaMacroCommand) => {
    soundEngine.unlock();
    if (cmd === 'VENDOR' || cmd === 'BUY' || cmd === 'SELL') {
      if (zoneRef.current !== 'TOWN') return showToast('Visit a town vendor first.');
      setDrawer('VENDOR');
      showToast(cmd === 'SELL' ? 'Vendor Buy/Sell menu opened.' : 'Britain Provisioner opened.');
      return;
    }
    if (cmd === 'BANK') {
      setDrawer('INVENTORY');
      showToast(`Bank Box opened (${profileRef.current.bankGold}g stored).`);
      return;
    }
    if (cmd === 'GUARDS') {
      if (uaStateRef.current.karma <= UA_EVIL_KARMA_THRESHOLD || profileRef.current.murderCounts >= 3) {
        return showToast('Beware! Blue guards attack Outlaws & Murderers on sight!');
      }
      return showToast('Town Guards patrol the safezone perimeter.');
    }
    if (cmd === 'ALL_GUARD' || cmd === 'ALL_FOLLOW' || cmd === 'ALL_KILL' || cmd === 'ALL_STAY') {
      const stance =
        cmd === 'ALL_GUARD' ? 'GUARD' : cmd === 'ALL_FOLLOW' ? 'FOLLOW' : cmd === 'ALL_KILL' ? 'KILL' : 'STAY';
      mutateUa((prev) => ({
        ...prev,
        petStance: stance,
        followers: prev.followers.map((f) => ({ ...f, loyalty: Math.max(20, f.loyalty - 2) })),
      }));
      showToast(`Macro: "All ${stance.toLowerCase()}" issued to ${uaStateRef.current.followers.length} follower(s).`);
      return;
    }
    if (cmd === 'BANDAGE_SELF') {
      handleApplyBandage();
      return;
    }
    if (cmd === 'DETECT_HIDDEN') {
      if (zoneRef.current === 'DUNGEON') {
        handleDetectHidden();
      } else {
        mutateProfile((prev) => applySkillRoll(prev, 'detect_hidden', { guaranteedBonus: true }));
        showToast('Scanned surroundings for hidden traps.');
      }
      return;
    }
    if (cmd === 'USE_KINDLING') {
      const now = Date.now();
      let gainedList: string[] = [];
      mutateUa((prev) => {
        const r1 = rollStatGain(prev, 'STR', now);
        const r2 = rollStatGain({ ...prev, stats: r1.nextStats }, 'DEX', now);
        const r3 = rollStatGain({ ...prev, stats: r2.nextStats }, 'INT', now);
        if (r1.gained) gainedList.push('STR');
        if (r2.gained) gainedList.push('DEX');
        if (r3.gained) gainedList.push('INT');
        const nextMaxHp = calcMaxHpFromStr(r3.nextStats.str);
        mutateProfile((p) => {
          let nextP = applySkillRoll({ ...p, maxHp: Math.max(p.maxHp, nextMaxHp) }, 'camping', {
            guaranteedBonus: true,
          });
          nextP.inventory = consumeTemplate(nextP.inventory, 'kindling', 1);
          return nextP;
        });
        return { ...prev, stats: r3.nextStats };
      });
      if (gainedList.length > 0) {
        soundEngine.playSkillGain();
        showToast(`Kindling warmed the camp! Gained +1 ${gainedList.join(', ')} & Camping.`);
      } else {
        showToast('Practiced Camping (15-min stat cooldown still ticking).');
      }
      return;
    }
    if (cmd === 'CAMP_TENT') {
      const campSkill = profileRef.current.skills.camping?.valueTenths ?? 0;
      if (zoneRef.current === 'DUNGEON' && campSkill < 900) {
        return showToast('Need 90.0 Camping to Camp Tent inside a dungeon!');
      }
      mutateUa((prev) => ({ ...prev, inCampTent: !prev.inCampTent }));
      soundEngine.playMeditate();
      showToast(
        uaStateRef.current.inCampTent
          ? 'Packed up the Shared Camp Tent.'
          : 'Rested in Safe Camp Tent (shared vendors & bank!).',
      );
    }
  };

  const handleApplyStartupBuild = (buildId: (typeof UA_STARTUP_BUILDS)[number]['id']) => {
    const b = UA_STARTUP_BUILDS.find((x) => x.id === buildId);
    if (!b) return;
    mutateUa((prev) => ({
      ...prev,
      stats: { ...prev.stats, str: b.str, dex: b.dex, int: b.int },
    }));
    mutateProfile((prev) => {
      const nextSkills = { ...prev.skills };
      for (const [k, val] of Object.entries(b.primarySkills)) {
        const sk = nextSkills[k as SkillKey];
        if (sk && typeof val === 'number') {
          nextSkills[k as SkillKey] = { ...sk, valueTenths: Math.max(sk.valueTenths, val) };
        }
      }
      const nextMaxHp = calcMaxHpFromStr(b.str);
      return {
        ...prev,
        maxHp: nextMaxHp,
        hp: Math.min(nextMaxHp, prev.hp),
        skills: nextSkills,
      };
    });
    soundEngine.playCraft();
    showToast(`Applied UA ${b.name} startup (${b.str} STR / ${b.dex} DEX / ${b.int} INT).`);
  };

  const handleThrowExplosionPotion = () => {
    const hasPot = profileRef.current.inventory.some((i) => i.templateId === 'explosion_potion' && i.quantity > 0);
    if (!hasPot) return showToast('Craft or buy Explosion Potions first!');
    soundEngine.playFlameStrike();
    const pos = engineRef.current?.getPlayerPosition() || { x: 0, z: 0 };
    const cursor = engineRef.current?.getCursorWorld() || { x: pos.x, z: pos.z - 4 };
    engineRef.current?.spawnGroundBlast(cursor.x, cursor.z, 3.8, 0xf97316, 0.55);
    engineRef.current?.spawnBurst(cursor.x, 1.2, cursor.z, 0xfb923c, 18, 4.8);
    const currentLocId = zoneRef.current === 'TOWN' ? townIdRef.current : dungeonIdRef.current;
    const hits = enemiesRef.current.filter(
      (e) => e.alive && e.zone === zoneRef.current && e.locationId === currentLocId && Math.hypot(e.x - cursor.x, e.z - cursor.z) <= 4.2,
    );
    for (const e of hits) {
      const dmg = Math.round(28 + (profileRef.current.skills.alchemy?.valueTenths ?? 0) / 35);
      engineRef.current?.spawnFloatingText(e.x, 2.2, e.z, `-${dmg}`, { damageType: 'FIRE', isCrit: true });
      sendWs({ type: 'enemy:hit', enemyId: e.id, damage: dmg, source: 'explosion_potion' });
    }
    const selfDist = Math.hypot(pos.x - cursor.x, pos.z - cursor.z);
    mutateProfile((prev) => {
      let next = { ...prev, inventory: consumeTemplate(prev.inventory, 'explosion_potion', 1) };
      if (selfDist < 2.2 && !prev.ghostMode) {
        const selfDmg = 10;
        next.hp = Math.max(1, next.hp - selfDmg);
        showToast('Boom! Careful — stood too close to your Explosion Potion (-10 HP).');
      } else {
        showToast(`Explosion Potion blasted ${hits.length} enemy(s)!`);
      }
      return applySkillRoll(next, 'alchemy', { guaranteedBonus: true });
    });
  };

  const handleAutoRez = () => {
    const now = Date.now();
    if (!ghostAt || now - ghostAt < AUTO_REZ_WAIT_SEC * 1000) return;
    if (now < uaStateRef.current.autoRezCooldownUntil) {
      const minsLeft = Math.ceil((uaStateRef.current.autoRezCooldownUntil - now) / 60000);
      return showToast(`Auto-Rez cooling down (${minsLeft}m left). Visit a Shrine instead.`);
    }
    const hadFree = uaStateRef.current.freeAutoRezLeft > 0;
    mutateUa((prev) => ({
      ...prev,
      freeAutoRezLeft: Math.max(0, prev.freeAutoRezLeft - 1),
      autoRezCooldownUntil: now + AUTO_REZ_COOLDOWN_MS,
      fame: hadFree ? prev.fame : Math.max(0, prev.fame - 80),
      karma: hadFree ? prev.karma : Math.max(-15000, prev.karma - 120),
    }));
    mutateProfile((prev) => ({
      ...prev,
      ghostMode: false,
      hp: Math.round(prev.maxHp * 0.65),
      mana: Math.round(prev.maxMana * 0.5),
      stamina: Math.round(prev.maxStamina * 0.5),
    }));
    soundEngine.playHeal();
    showToast(hadFree ? 'Auto-Resurrected loss-free!' : 'Auto-Resurrected with Fame/Karma penalty (30m cooldown).');
  };

  const handleJoyStart = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    const rect = e.currentTarget.getBoundingClientRect();
    joyPointerRef.current = e.pointerId;
    joyCenterRef.current = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    handleJoyMove(e);
  };
  const handleJoyMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (joyPointerRef.current !== e.pointerId) return;
    const maxR = 38;
    const dx = e.clientX - joyCenterRef.current.x;
    const dy = e.clientY - joyCenterRef.current.y;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(maxR, dist);
    const ang = Math.atan2(dy, dx);
    const kx = Math.cos(ang) * clamped;
    const ky = Math.sin(ang) * clamped;
    setJoyKnob({ x: kx, y: ky });
    engineRef.current?.setJoystickVector(kx / maxR, ky / maxR);
  };
  const handleJoyEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (joyPointerRef.current !== e.pointerId) return;
    joyPointerRef.current = null;
    setJoyKnob({ x: 0, y: 0 });
    engineRef.current?.setJoystickVector(0, 0);
  };

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#111318]">
      {/* Isolated Full-Viewport WebGL Container */}
      <div ref={canvasMountRef} className="absolute inset-0 h-full w-full" />

      {/* Floating world-to-screen damage/skill text layer */}
      <div ref={floatLayerRef} className="pointer-events-none absolute inset-0 overflow-hidden" />

      {/* Hover Tooltip */}
      {phase === 'PLAYING' && hoverInfo && (
        <div
          className="pointer-events-none fixed z-30 rounded bg-[#14171f]/95 px-2 py-1 text-[11px] font-medium text-[#F4EFE2] border border-[#b08e52]/40 whitespace-nowrap"
          style={{ left: hoverInfo.x + 14, top: hoverInfo.y + 14 }}
        >
          {hoverInfo.label}
        </div>
      )}

      {/* CHARACTER CREATOR OR RETURNING HERO TITLE SCREEN */}
      {phase === 'TITLE' && isCustomizing && (
        <CharacterCreatorScreen
          initialTownId={currentTownId}
          canCancel={hasLocalSave}
          showSignIn={authReady && !user}
          onTownPreviewChange={(tid) => {
            setCurrentTownId(tid);
            engineRef.current?.setTown(tid, true);
          }}
          onSignIn={handleSignIn}
          onCancel={() => setIsCustomizing(false)}
          onComplete={handleCreateCharacterComplete}
        />
      )}

      {phase === 'TITLE' && !isCustomizing && (
        <div className="pointer-events-none fixed inset-0 z-20 flex flex-col items-center justify-between bg-gradient-to-b from-[#090c12]/80 via-[#0b0e14]/20 to-[#090c12]/88 p-6 sm:p-10">
          <div className="flex flex-col items-center pt-4 text-center">
            <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl border border-[#e5b24c]/30 bg-[#121722]/90 shadow-[0_8px_28px_rgba(0,0,0,0.55)]">
              <svg viewBox="0 0 64 64" className="h-8 w-8 text-[#E5B24C]" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M32 6 L54 20 L48 48 L32 58 L16 48 L10 20 Z" strokeOpacity="0.85" fill="rgba(18,23,34,0.85)" />
                <path d="M32 14 L32 48 M22 28 L42 28" strokeLinecap="round" strokeWidth="2.5" />
                <circle cx="32" cy="22" r="3" fill="#E5B24C" />
              </svg>
            </div>
            <h1 className="font-display text-4xl sm:text-6xl font-bold tracking-[0.14em] text-[#F4EFE2] drop-shadow-[0_6px_22px_rgba(0,0,0,0.9)]">
              WAYPOINT
            </h1>
            <div className="mt-1.5 font-display text-xs sm:text-sm tracking-[0.3em] text-[#E5B24C] drop-shadow">
              BRITANNIA · OPEN REALM · 46 SKILLS
            </div>
          </div>

          <div
            className={`pointer-events-auto flex w-full flex-col pb-2 ${
              hasLocalSave ? 'max-w-[380px] items-start gap-2 self-start' : 'max-w-[580px] items-center gap-3.5'
            }`}
          >
            <div
              className={`hud-panel grid w-full items-center ${
                hasLocalSave
                  ? 'grid-cols-[88px_1fr] gap-3 rounded-xl p-3'
                  : 'grid-cols-[136px_1fr] gap-5 rounded-2xl p-4 sm:p-5'
              }`}
            >
              <div
                className={`overflow-hidden border border-white/10 bg-[#0c1017]/90 ${
                  hasLocalSave ? 'h-[108px] rounded-lg' : 'h-[164px] rounded-xl'
                }`}
              >
                <HeroPreview3D gearVisual={computeGearVisual(profile, appearance)} ghostMode={profile.ghostMode} />
              </div>
              <div className={`min-w-0 ${hasLocalSave ? 'space-y-2' : 'space-y-2.5'}`}>
                <div>
                  <div
                    className={`truncate font-display font-bold tracking-wide text-[#F4EFE2] ${
                      hasLocalSave ? 'text-lg leading-tight' : 'text-2xl'
                    }`}
                  >
                    {profile.name}
                  </div>
                  <div className={`truncate font-medium text-[#E5B24C] ${hasLocalSave ? 'text-[11px]' : 'text-xs'}`}>
                    {titleInfo.title} · <span className="font-mono tabular-nums">{formatTenths(profile.totalSkillTenths)}/700.0</span>
                  </div>
                  <div
                    className={`flex flex-wrap items-center gap-y-0.5 font-mono text-[#9FA7B5] tabular-nums ${
                      hasLocalSave ? 'mt-0.5 gap-x-2.5 text-[10px]' : 'mt-1 gap-x-3 text-[11px]'
                    }`}
                  >
                    <span className="font-sans text-[#cbd5e1]">{getTownDef(currentTownId).name}</span>
                    <span>STR {uaState.stats.str}</span>
                    <span>DEX {uaState.stats.dex}</span>
                    <span>INT {uaState.stats.int}</span>
                  </div>
                </div>
                <div className={`flex flex-wrap items-center ${hasLocalSave ? 'gap-1.5 pt-0.5' : 'gap-2 pt-1.5'}`}>
                  <button
                    onClick={() => {
                      soundEngine.unlock();
                      setPhase('PLAYING');
                    }}
                    className={`border border-[#f0c76b] bg-gradient-to-b from-[#efc05a] to-[#d9a237] font-display font-bold tracking-wide text-[#11141a] shadow-[0_6px_20px_rgba(229,178,76,0.28)] transition-transform hover:scale-[1.02] active:scale-[0.98] whitespace-nowrap shrink-0 ${
                      hasLocalSave ? 'rounded-lg px-3.5 py-1.5 text-xs' : 'rounded-xl px-5 py-2.5 text-sm'
                    }`}
                  >
                    Enter Realm
                  </button>
                  <button
                    onClick={() => setIsCustomizing(true)}
                    className={`hud-btn flex items-center font-semibold whitespace-nowrap shrink-0 ${
                      hasLocalSave ? 'gap-1 rounded-lg px-2.5 py-1.5 text-[11px]' : 'gap-1.5 rounded-xl px-3.5 py-2.5 text-xs'
                    }`}
                  >
                    <UserPlus className={`${hasLocalSave ? 'h-3 w-3' : 'h-3.5 w-3.5'} text-[#E5B24C]`} />
                    New Character
                  </button>
                  {authReady && !user && (
                    <button
                      onClick={handleSignIn}
                      className={`hud-btn flex items-center font-semibold whitespace-nowrap shrink-0 ${
                        hasLocalSave ? 'gap-1 rounded-lg px-2.5 py-1.5 text-[11px]' : 'gap-1.5 rounded-xl px-3.5 py-2.5 text-xs'
                      }`}
                    >
                      <LogIn className={`${hasLocalSave ? 'h-3 w-3' : 'h-3.5 w-3.5'} text-[#E5B24C]`} />
                      Sign In
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ACTIVE GAME HUD */}
      {phase === 'PLAYING' && (
        <div
          className={`pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-2.5 sm:p-4 transition-shadow duration-150 ${
            dmgFlash ? 'dmg-flash' : lowHp ? 'low-hp-vignette' : ''
          }`}
        >
          {/* Top Perimeter Clusters */}
          <div
            className={`flex items-start justify-between gap-2 sm:gap-3 ${hudConfig.swapSides ? 'flex-row-reverse' : ''}`}
            style={{
              transform: `scale(${hudConfig.scale})`,
              transformOrigin: hudConfig.swapSides ? 'top right' : 'top left',
            }}
          >
            {/* Top-Left Vitals & Identity */}
            {hudConfig.showVitals ? (
              <div className="hud-panel-subtle pointer-events-auto w-[206px] sm:w-[244px] rounded-2xl px-3.5 py-3">
              <button
                type="button"
                onClick={() => setDrawer((d) => (d === 'CHARACTER' ? null : 'CHARACTER'))}
                className="w-full text-left group"
                title="Open Character Sheet (H)"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate font-display text-xs sm:text-sm font-bold tracking-wide text-[#F4EFE2] group-hover:text-[#E5B24C] transition-colors">
                    {profile.name}
                  </span>
                  <span
                    className={`font-mono text-[9.5px] font-semibold uppercase tracking-wider ${
                      notoriety === 'SPIRIT'
                        ? 'text-[#7AB3F5]'
                        : notoriety === 'MURDERER'
                          ? 'text-[#EB7C75]'
                          : notoriety === 'CRIMINAL'
                            ? 'text-[#EAB354]'
                            : 'text-[#6CC490]'
                    }`}
                  >
                    {notoriety}
                  </span>
                </div>
                <div className="mb-2 truncate text-[10.5px] text-[#9FA7B5]">
                  {titleInfo.title} · <span className="font-mono tabular-nums">{formatTenths(profile.totalSkillTenths)}/700</span>
                </div>
              </button>

              <div className="flex flex-col gap-1.5 font-mono text-[10px] tabular-nums">
                <div className="relative h-4 w-full overflow-hidden rounded-md bg-black/45 border border-white/6">
                  <div
                    className={`h-full transition-all duration-150 ${
                      lowHp
                        ? 'bg-gradient-to-r from-[#dc2626] to-[#ef4444]'
                        : 'bg-gradient-to-r from-[#993635] to-[#cc524e]'
                    }`}
                    style={{ width: `${(profile.hp / Math.max(1, profile.maxHp)) * 100}%` }}
                  />
                  <span className="absolute inset-0 flex items-center justify-between px-2 text-[#F8FAFC] drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
                    <span className="text-[9px] font-semibold text-white/75">HP</span>
                    <span className="font-semibold">
                      {profile.hp}/{profile.maxHp}
                    </span>
                  </span>
                </div>
                <div className="relative h-3.5 w-full overflow-hidden rounded-md bg-black/45 border border-white/6">
                  <div
                    className="h-full bg-gradient-to-r from-[#2c5aa0] to-[#4f86d6] transition-all duration-150"
                    style={{ width: `${(profile.mana / Math.max(1, profile.maxMana)) * 100}%` }}
                  />
                  <span className="absolute inset-0 flex items-center justify-between px-2 text-[#F8FAFC] drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
                    <span className="text-[9px] font-semibold text-white/75">MP</span>
                    <span>
                      {profile.mana}/{profile.maxMana}
                    </span>
                  </span>
                </div>
                <div className="relative h-3 w-full overflow-hidden rounded-md bg-black/45 border border-white/6">
                  <div
                    className="h-full bg-gradient-to-r from-[#2c7a56] to-[#4cb37d] transition-all duration-150"
                    style={{ width: `${(profile.stamina / Math.max(1, profile.maxStamina)) * 100}%` }}
                  />
                  <span className="absolute inset-0 flex items-center justify-between px-2 text-[9px] text-[#F8FAFC] drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
                    <span className="text-[8.5px] font-semibold text-white/75">ST</span>
                    <span>
                      {profile.stamina}/{profile.maxStamina}
                    </span>
                  </span>
                </div>
              </div>

              <div className="mt-2.5 flex items-center justify-between border-t border-white/8 pt-2 text-[10px] text-[#9FA7B5] font-mono tabular-nums">
                <span className="font-semibold text-[#E5B24C]">{profile.gold.toLocaleString()}g</span>
                <span>AR {paperStats.totalArmorRating}</span>
                <span className={packFull ? 'text-[#EB7C75] font-semibold' : packNearFull ? 'text-[#EAB354]' : ''}>
                  {packUsed}/{packCap}
                </span>
              </div>
              <div className="mt-1 flex items-center justify-between text-[9.5px] font-mono text-[#9FA7B5] tabular-nums">
                <span>
                  Food {Math.round(uaState.hunger)}% · H₂O {Math.round(uaState.thirst)}%
                </span>
                <button
                  type="button"
                  onClick={() => setDrawer('GUIDE')}
                  className="text-[#5DC489] hover:text-[#86efac] transition-colors"
                  title="Open Ultima Adventures Codex & Macros (J)"
                >
                  Pets {getUsedFollowerSlots(uaState.followers)}/
                  {calcMaxFollowerSlots({
                    intVal: uaState.stats.int,
                    herdingTenths: profile.skills.herding?.valueTenths ?? 0,
                    animalLoreTenths: profile.skills.animal_lore?.valueTenths ?? 0,
                    animalTamingTenths: profile.skills.animal_taming?.valueTenths ?? 0,
                    veterinaryTenths: profile.skills.veterinary?.valueTenths ?? 0,
                    extraDeeds: uaState.extraPetSlotDeeds,
                  })}
                </button>
              </div>
                  {(profile.weaponDurability <= 12 || profile.armorDurability <= 12 || packFull) && (
                <div className="mt-2 flex flex-wrap gap-1.5 text-[10px]">
                  {(profile.weaponDurability <= 12 || profile.armorDurability <= 12) && (
                    <button
                      type="button"
                      onClick={() => setDrawer('CHARACTER')}
                      className="rounded-md border border-[#EB7C75]/35 bg-[#381d1d]/90 px-2 py-0.5 text-[#EB7C75] hover:bg-[#4c2424]"
                    >
                      Gear Worn
                    </button>
                  )}
                  {packFull && (
                    <button
                      type="button"
                      onClick={() => setDrawer('INVENTORY')}
                      className="rounded-md border border-[#EAB354]/35 bg-[#382a16]/90 px-2 py-0.5 text-[#EAB354] hover:bg-[#4b381d]"
                    >
                      Pack Full
                    </button>
                  )}
                </div>
              )}
              <div className="mt-1.5 flex items-center justify-between text-[9.5px] font-mono tabular-nums">
                <span className="flex items-center gap-1 text-[#9FA7B5]">
                  <Thermometer
                    className={`h-3 w-3 ${
                      warmth < 30 ? 'text-[#38BDF8]' : warmth > 75 ? 'text-[#F59E0B]' : 'text-[#9FA7B5]'
                    }`}
                  />
                  Warmth {Math.round(warmth)}%
                </span>
                <span
                  className={
                    warmth < 30
                      ? 'font-semibold text-[#7DD3FC]'
                      : warmthStatus.includes('Hearth') || warmthStatus.includes('Shelter')
                        ? 'text-[#F59E0B]'
                        : 'text-[#9FA7B5]'
                  }
                >
                  {warmthStatus}
                </span>
              </div>
            </div>
            ) : (
              <div />
            )}

            {/* Top-Center Boss Bar, Selected Target & Incoming Trade Invite */}
            <div className="pointer-events-none hidden flex-1 flex-col items-center gap-2 px-2 md:flex">
              {activeBoss && (
                <div className="hud-panel-subtle w-full max-w-[380px] rounded-2xl px-4 py-2.5">
                  <div className="mb-1.5 flex items-center justify-between text-xs">
                    <span className="font-display font-bold tracking-wide text-[#F4EFE2] truncate">{activeBoss.name}</span>
                    <span
                      className={`font-mono text-[10px] font-bold tracking-wider ${
                        activeBoss.bossPhase === 3
                          ? 'text-[#EB7C75]'
                          : activeBoss.bossPhase === 2
                            ? 'text-[#C084FC]'
                            : 'text-[#E5B24C]'
                      }`}
                    >
                      PHASE {activeBoss.bossPhase ?? 1}
                    </span>
                  </div>
                  <div className="relative h-3.5 w-full overflow-hidden rounded-md bg-black/50 border border-white/10">
                    <div
                      className="h-full transition-all duration-150"
                      style={{
                        width: `${Math.max(0, (activeBoss.hp / Math.max(1, activeBoss.maxHp)) * 100)}%`,
                        background:
                          activeBoss.bossPhase === 3
                            ? 'linear-gradient(90deg, #b91c1c, #ef4444)'
                            : activeBoss.bossPhase === 2
                              ? 'linear-gradient(90deg, #7e22ce, #c084fc)'
                              : 'linear-gradient(90deg, #b45309, #e5b24c)',
                      }}
                    />
                    <span className="absolute inset-0 flex items-center justify-center font-mono text-[9.5px] font-semibold text-[#F8FAFC] tabular-nums drop-shadow">
                      {activeBoss.hp} / {activeBoss.maxHp}
                    </span>
                  </div>
                </div>
              )}
              {selectedTarget && (
                <div className="hud-panel-subtle pointer-events-auto w-full max-w-[290px] rounded-xl px-3 py-2">
                  <div className="mb-1 flex items-center justify-between gap-2 text-[11px]">
                    <span className="truncate font-semibold text-[#F4EFE2]">{selectedTarget.name}</span>
                    <div className="flex items-center gap-1.5 font-mono text-[10px] text-[#9FA7B5]">
                      <span>{selectedTarget.isMagical ? 'Arcane' : 'Melee'}</span>
                      <button
                        type="button"
                        onClick={() => setSelectedEnemyId(null)}
                        aria-label="Clear target"
                        className="rounded px-1 text-[#9FA7B5] hover:bg-white/10 hover:text-[#F4EFE2]"
                      >
                        ×
                      </button>
                    </div>
                  </div>
                  <div className="relative h-2.5 w-full overflow-hidden rounded bg-black/50 border border-white/10">
                    <div
                      className="h-full bg-gradient-to-r from-[#b91c1c] to-[#ef4444] transition-all duration-150"
                      style={{ width: `${Math.max(0, (selectedTarget.hp / Math.max(1, selectedTarget.maxHp)) * 100)}%` }}
                    />
                    <span className="absolute inset-0 flex items-center justify-center font-mono text-[8.5px] font-semibold text-white tabular-nums drop-shadow">
                      {selectedTarget.hp}/{selectedTarget.maxHp}
                    </span>
                  </div>
                </div>
              )}
              {bossBanner && (
                <div className="hud-panel-subtle rounded-xl px-4 py-1.5 text-xs font-display font-bold tracking-wide text-[#E5B24C]">
                  {bossBanner}
                </div>
              )}
              {incomingTrade && (
                <div className="hud-panel pointer-events-auto flex items-center gap-3 rounded-2xl px-4 py-2 text-xs">
                  <Handshake className="h-4 w-4 text-[#E0BA68]" />
                  <span>{incomingTrade.fromName} wants to trade</span>
                  <button
                    onClick={() => {
                      sendWs({ type: 'trade:respond', fromPlayerId: incomingTrade.fromPlayerId, accept: true });
                      setIncomingTrade(null);
                    }}
                    className="hud-btn rounded-lg px-2.5 py-1 text-[#6CC490]"
                  >
                    Accept
                  </button>
                  <button
                    onClick={() => {
                      sendWs({ type: 'trade:respond', fromPlayerId: incomingTrade.fromPlayerId, accept: false });
                      setIncomingTrade(null);
                    }}
                    className="hud-btn rounded-lg px-2.5 py-1 text-[#9FA7B5]"
                  >
                    Decline
                  </button>
                </div>
              )}
            </div>

            {/* Top-Right Zone & Minimap Radar */}
            <div className={`pointer-events-auto relative flex flex-col gap-2 ${hudConfig.swapSides ? 'items-start' : 'items-end'}`}>
              <div className="hud-panel-subtle flex items-center gap-2.5 rounded-2xl px-3.5 py-2 text-xs">
                {zone === 'HOMESTEAD' ? (
                  <Home className="h-3.5 w-3.5 shrink-0 text-[#34d399]" />
                ) : (
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-[#E5B24C]" />
                )}
                <span className="font-medium text-[#F4EFE2]">
                  {zone === 'HOMESTEAD'
                    ? `${homestead.name} · Tier ${homestead.tier}`
                    : zone === 'TOWN'
                      ? overworldLoc.distance <= 28
                        ? `${overworldLoc.town.name} · ${overworldLoc.town.region} `
                        : `${overworldRegion} Wilds · Near ${overworldLoc.town.name} `
                      : `${activeDungeonSite?.name || 'Dungeon'} · Fl ${floor}`}
                  {zone === 'TOWN' && (
                    <span className="font-mono text-[10.5px] text-[#9FA7B5] tabular-nums">
                      ({Math.round(overworldMapPos.mapX)},{Math.round(overworldMapPos.mapY)})
                    </span>
                  )}
                </span>
                {zone !== 'DUNGEON' && (
                  <>
                    <span className="h-3.5 w-px bg-white/10" />
                    <button
                      type="button"
                      onClick={handleToggleHomesteadZone}
                      className="font-semibold text-[#34d399] hover:text-[#6ee7b7] transition-colors whitespace-nowrap shrink-0"
                    >
                      {zone === 'HOMESTEAD' ? 'Exit Estate' : 'Homestead'}
                    </button>
                  </>
                )}
                {zone === 'DUNGEON' && dungeonSwitches.length > 0 && (
                  <>
                    <span className="h-3.5 w-px bg-white/10" />
                    <span
                      className={`font-mono text-[10.5px] font-semibold whitespace-nowrap ${
                        sanctumUnlocked ? 'text-[#34d399]' : 'text-[#E5B24C]'
                      }`}
                    >
                      {sanctumUnlocked
                        ? 'Sanctum Open'
                        : `Seals ${dungeonSwitches.filter((s) => s.activated).length}/${dungeonSwitches.length}`}
                    </span>
                  </>
                )}
                {(zone === 'DUNGEON' || canReenterDungeonWithParty) && zone !== 'HOMESTEAD' && (
                  <>
                    <span className="h-3.5 w-px bg-white/10" />
                    <button
                      onClick={() => {
                        const next = zone === 'TOWN' ? 'DUNGEON' : 'TOWN';
                        if (next === 'DUNGEON') {
                          if (profile.ghostMode) {
                            showToast('Resurrect at a Virtue Shrine first.');
                            return;
                          }
                          const curPos = engineRef.current?.getPlayerPosition();
                          if (curPos) overworldReturnPosRef.current = { x: curPos.x, z: curPos.z };
                          dungeonFloorStartRef.current = Date.now();
                          sendWs({ type: 'dungeon:select', dungeonId: activeDungeonId });
                          setZone('DUNGEON');
                          engineRef.current?.setZone('DUNGEON', currentTownId);
                        } else {
                          const ret = overworldReturnPosRef.current;
                          const near = nearestTownForWorldCoords(ret.x, ret.z);
                          setZone('TOWN');
                          engineRef.current?.setZone('TOWN', near.town.id, ret);
                        }
                      }}
                      className="font-semibold text-[#38BDF8] hover:text-[#7dd3fc] transition-colors whitespace-nowrap"
                    >
                      {zone === 'TOWN' ? 'Enter Dungeon' : 'To Overworld'}
                    </button>
                  </>
                )}
              </div>

              {hudConfig.showWeatherChip && zone !== 'DUNGEON' && (
                <button
                  type="button"
                  onClick={() => {
                    if (wsConnected) {
                      sendWs({ type: 'weather:shift' });
                    } else {
                      const order: WeatherState['kind'][] = ['CLEAR', 'OVERCAST', 'RAIN', 'STORM', 'SNOW'];
                      const nextKind = order[(order.indexOf(weatherState.kind) + 1) % order.length];
                      setWeatherState((prev) => ({ ...prev, kind: nextKind }));
                    }
                  }}
                  title={`${WEATHER_META[weatherState.kind].summary} — Click to shift weather`}
                  className="hud-panel-subtle flex items-center gap-2 rounded-xl px-3 py-1 text-[11px] hover:border-[#E5B24C]/45 transition-colors"
                >
                  {weatherState.kind === 'STORM' ? (
                    <CloudLightning className="h-3.5 w-3.5 text-[#818CF8]" />
                  ) : weatherState.kind === 'RAIN' ? (
                    <CloudRain className="h-3.5 w-3.5 text-[#38BDF8]" />
                  ) : weatherState.kind === 'SNOW' ? (
                    <Snowflake className="h-3.5 w-3.5 text-[#BAE6FD]" />
                  ) : weatherState.kind === 'OVERCAST' ? (
                    <Cloud className="h-3.5 w-3.5 text-[#9BA3B4]" />
                  ) : dayPhase === 'NIGHT' ? (
                    <Moon className="h-3.5 w-3.5 text-[#93C5FD]" />
                  ) : dayPhase === 'DUSK' || dayPhase === 'DAWN' ? (
                    <Sunset className="h-3.5 w-3.5 text-[#F59E0B]" />
                  ) : (
                    <Sun className="h-3.5 w-3.5 text-[#E5B24C]" />
                  )}
                  <span className="font-medium text-[#F4EFE2]">{WEATHER_META[weatherState.kind].label}</span>
                  <span className="font-mono text-[10px] text-[#9FA7B5]">· {dayPhase}</span>
                </button>
              )}

              {zone === 'DUNGEON' && (
                <button
                  onClick={handleDetectHidden}
                  title={`Detect Hidden traps & secret doors (${formatKeyCode(keybinds.detectHidden)})`}
                  className="hud-btn flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium text-[#C4A0F0]"
                >
                  <Eye className="h-3.5 w-3.5" />
                  <span>Detect Hidden</span>
                </button>
              )}

              {hudConfig.showMinimap && zone !== 'HOMESTEAD' && (
                <MinimapHUD
                  zone={zone}
                  townName={getTownDef(currentTownId).name}
                  regionName={overworldRegion}
                  playerPos={{ x: playerPos.x, z: playerPos.z, rotY: playerRotY }}
                  dungeonLayout={dungeonLayoutState}
                  activeDungeonId={activeDungeonId}
                  dungeonFloor={floor}
                  dungeonSites={dungeonSites}
                  enemies={enemies}
                  remotePlayers={remotePlayers}
                  lootDrops={lootDrops}
                  chests={dungeonChests}
                  traps={dungeonTraps}
                  switches={dungeonSwitches}
                  altars={dungeonAltars}
                  urns={dungeonUrns}
                  secretRevealed={secretRevealed}
                  sanctumUnlocked={sanctumUnlocked}
                  bossDefeated={bossDefeated}
                  onWalkToCoords={(wx, wz) => {
                    engineRef.current?.walkToPoint(wx, wz);
                  }}
                  onOpenAtlas={() => setDrawer('ATLAS')}
                />
              )}
            </div>
          </div>

          {/* Center-Right Slide-Over Drawer */}
          {drawer && (
            <div className="pointer-events-none flex min-h-0 flex-1 justify-end py-3">
              {drawer === 'CHARACTER' && (
                <CharacterSheetDrawer
                  profile={profile}
                  gearVisual={computeGearVisual(profile, appearance)}
                  uaState={uaState}
                  onUpdateName={(name) => mutateProfile((prev) => ({ ...prev, name }))}
                  onSelectCloak={(hex) => mutateProfile((prev) => ({ ...prev, cloakColor: hex }))}
                  onUnequipSlot={handleUnequipToPack}
                  onRepairGear={() => {
                    mutateProfile((prev) => {
                      const cost = Math.max(
                        0,
                        Math.round((100 - prev.weaponDurability + (100 - prev.armorDurability)) * 0.4),
                      );
                      if (prev.gold < cost) return prev;
                      soundEngine.playCraft();
                      showToast('Gear repaired to 100% durability.');
                      return { ...prev, gold: prev.gold - cost, weaponDurability: 100, armorDurability: 100 };
                    });
                  }}
                  onOpenPack={() => setDrawer('INVENTORY')}
                  onOpenSkills={() => setDrawer('SKILLS')}
                  onClose={() => setDrawer(null)}
                />
              )}
              {drawer === 'SKILLS' && (
                <SkillsDrawer
                  skills={profile.skills}
                  mana={profile.mana}
                  meditationCooldownLeft={medCdLeft}
                  uaState={uaState}
                  inDungeon={zone === 'DUNGEON'}
                  onCycleLock={(k) => {
                    mutateProfile((prev) => ({
                      ...prev,
                      skills: {
                        ...prev.skills,
                        [k]: { ...prev.skills[k], lockMode: cycleLockMode(prev.skills[k].lockMode) },
                      },
                    }));
                  }}
                  onTrainDummy={handleTrainDummy}
                  onTrainSpell={handleTrainSpell}
                  onMeditate={handleMeditate}
                  onClose={() => setDrawer(null)}
                />
              )}
              {drawer === 'INVENTORY' && (
                <PaperdollInventoryDrawer
                  profile={profile}
                  onEquipItem={(itemId) => {
                    mutateProfile((prev) => {
                      const item = prev.inventory.find((i) => i.id === itemId);
                      if (!item || !item.slot) return prev;
                      return { ...prev, equipment: { ...prev.equipment, [item.slot]: item.id } };
                    });
                  }}
                  onUseConsumable={(itemId) => {
                    const targetItem = profileRef.current.inventory.find((i) => i.id === itemId);
                    if (!targetItem) return;
                    if (targetItem.templateId === 'bandages') {
                      handleApplyBandage();
                      return;
                    }
                    mutateProfile((prev) => {
                      const item = prev.inventory.find((i) => i.id === itemId);
                      if (!item) return prev;
                      const mods = computePaperdollStats(prev).mods;
                      const isPotion = item.templateId.includes('potion');
                      const potMult = isPotion ? 1 + mods.enhancePotions / 100 : 1;
                      soundEngine.playHeal();
                      return {
                        ...prev,
                        hp: Math.min(prev.maxHp, prev.hp + Math.round((item.healAmount ?? 0) * potMult)),
                        mana: Math.min(prev.maxMana, prev.mana + Math.round((item.manaAmount ?? 0) * potMult)),
                        stamina: Math.min(prev.maxStamina, prev.stamina + Math.round((item.staminaAmount ?? 0) * potMult)),
                        inventory: consumeTemplate(prev.inventory, item.templateId, 1),
                      };
                    });
                  }}
                  onUseTool={(tradeSkill) => {
                    setActiveTrade(tradeSkill);
                    setDrawer('CRAFT');
                  }}
                  onSellItem={(itemId) => {
                    mutateProfile((prev) => {
                      const item = prev.inventory.find((i) => i.id === itemId);
                      if (!item) return prev;
                      return {
                        ...prev,
                        gold: prev.gold + item.goldValue,
                        inventory: consumeTemplate(prev.inventory, item.templateId, 1),
                      };
                    });
                  }}
                  onDropItem={(itemId) => {
                    mutateProfile((prev) => {
                      const item = prev.inventory.find((i) => i.id === itemId);
                      if (!item) return prev;
                      showToast(`Dropped ${item.name}.`);
                      return { ...prev, inventory: prev.inventory.filter((i) => i.id !== itemId) };
                    });
                  }}
                  onExpandPack={handleExpandPack}
                  onDepositGold={(amt) => {
                    mutateProfile((prev) => {
                      const take = Math.min(amt, prev.gold);
                      return { ...prev, gold: prev.gold - take, bankGold: prev.bankGold + take };
                    });
                  }}
                  onWithdrawGold={(amt) => {
                    mutateProfile((prev) => {
                      const take = Math.min(amt, prev.bankGold);
                      return { ...prev, gold: prev.gold + take, bankGold: prev.bankGold - take };
                    });
                  }}
                  onOpenCharacter={() => setDrawer('CHARACTER')}
                  onClose={() => setDrawer(null)}
                />
              )}
              {(drawer === 'CRAFT' || drawer === 'VENDOR' || drawer === 'VIRTUES') && (
                <CraftingVirtuesDrawer
                  key={drawer}
                  profile={profile}
                  initialTab={craftTab}
                  activeTrade={activeTrade}
                  zone={zone}
                  nearForge={nearForge}
                  nearHearth={nearHearth}
                  onSelectTrade={setActiveTrade}
                  onWalkToStation={handleWalkToStation}
                  onBuyVendor={handleBuyVendor}
                  onCraft={handleCraft}
                  onModWeapon={handleModWeapon}
                  onPrayShrine={handlePrayShrine}
                  onTameCreature={handleTameCreature}
                  onToggleFelucca={() => {
                    mutateProfile((prev) => ({ ...prev, feluccaPvp: !prev.feluccaPvp }));
                  }}
                  onClose={() => setDrawer(null)}
                />
              )}
              {drawer === 'PARTY' && (
                <PartyDrawer
                  roomId={roomId}
                  selfId={selfId}
                  connected={wsConnected}
                  floor={floor}
                  bossDefeated={bossDefeated}
                  players={remotePlayers}
                  chat={chat}
                  onSwitchRoom={(newRoom) => {
                    const cleaned = newRoom.replace(/[^a-zA-Z0-9\-_]/g, '').slice(0, 28) || 'britannia-1';
                    setRoomId(cleaned);
                    const url = new URL(window.location.href);
                    url.searchParams.set('room', cleaned);
                    window.history.replaceState({}, '', url.toString());
                  }}
                  onSendChat={(text) => sendWs({ type: 'chat:say', text })}
                  onReviveAlly={(pid) => sendWs({ type: 'player:revive', targetPlayerId: pid })}
                  onRequestTrade={(pid) => {
                    sendWs({ type: 'trade:request', targetPlayerId: pid });
                    showToast('Trade invite sent.');
                  }}
                  onResetDungeon={() => {
                    dungeonFloorStartRef.current = Date.now();
                    sendWs({ type: 'dungeon:reset' });
                  }}
                  onOpenLeaderboard={() => setShowLeaderboardModal(true)}
                  onClose={() => setDrawer(null)}
                />
              )}
              {drawer === 'GUIDE' && (
                <AdventuresGuideDrawer
                  profile={profile}
                  uaState={uaState}
                  inDungeon={zone === 'DUNGEON'}
                  dungeonTier={activeDungeonSite?.tier ?? 1}
                  dungeonFloor={floor}
                  initialTab={guideTab}
                  onSelectMode={(mode: CharacterMode) => {
                    mutateUa((prev) => ({
                      ...prev,
                      mode,
                    }));
                    showToast(`Ruleset switched to ${mode} (Stat Cap ${getStatCap(mode)}).`);
                  }}
                  onApplyStartupBuild={handleApplyStartupBuild}
                  onToggleChecklist={(id) => {
                    mutateUa((prev) => ({
                      ...prev,
                      checklistDone: prev.checklistDone.includes(id)
                        ? prev.checklistDone.filter((x) => x !== id)
                        : [...prev.checklistDone, id],
                    }));
                  }}
                  onCycleStatLock={(stat) => {
                    const cycle = (m: 'UP' | 'DOWN' | 'LOCKED') => (m === 'UP' ? 'DOWN' : m === 'DOWN' ? 'LOCKED' : 'UP');
                    mutateUa((prev) => ({
                      ...prev,
                      stats: {
                        ...prev.stats,
                        strLock: stat === 'STR' ? cycle(prev.stats.strLock) : prev.stats.strLock,
                        dexLock: stat === 'DEX' ? cycle(prev.stats.dexLock) : prev.stats.dexLock,
                        intLock: stat === 'INT' ? cycle(prev.stats.intLock) : prev.stats.intLock,
                      },
                    }));
                  }}
                  onRunMacro={handleRunMacro}
                  onThrowExplosionPotion={handleThrowExplosionPotion}
                  onEatFood={() => {
                    soundEngine.playHeal();
                    mutateUa((prev) => ({ ...prev, hunger: Math.min(100, prev.hunger + 38) }));
                    mutateProfile((prev) => applySkillRoll(prev, 'cooking', { guaranteedBonus: true }));
                    showToast('Ate fresh rations (+38% Hunger, Cooking practiced).');
                  }}
                  onDrinkWater={() => {
                    soundEngine.playHeal();
                    mutateUa((prev) => ({ ...prev, thirst: Math.min(100, prev.thirst + 42) }));
                    mutateProfile((prev) => ({
                      ...prev,
                      stamina: Math.min(prev.maxStamina, prev.stamina + 18),
                      inventory: consumeTemplate(prev.inventory, 'water_flask', 1),
                    }));
                    showToast('Drank fresh water (+42% Thirst, +18 Stamina).');
                  }}
                  onToggleBuff={(key: keyof UaBuffs) => {
                    mutateUa((prev) => {
                      const nextVal = !prev.buffs[key];
                      if (key === 'vampiricForm' && nextVal) {
                        showToast('Vampiric Form ON — drains life on kills but lowers Karma!');
                      } else if (key === 'magicUntrap' && nextVal) {
                        showToast('Magic Untrap Orb conjured into backpack.');
                      }
                      return { ...prev, buffs: { ...prev.buffs, [key]: nextVal } };
                    });
                  }}
                  onSetManualSkill={(skillKey, capTenths) => {
                    mutateUa((prev) => ({
                      ...prev,
                      activeManualSkill: skillKey,
                      activeManualCapTenths: capTenths,
                    }));
                    showToast(`Offline Manual set to ${profile.skills[skillKey]?.displayName ?? skillKey} (up to ${formatTenths(capTenths)}).`);
                  }}
                  onTitheGold={(amount) => {
                    if (profile.gold < amount) return showToast(`Need ${amount}g to tithe.`);
                    mutateProfile((prev) => ({ ...prev, gold: prev.gold - amount }));
                    mutateUa((prev) => ({ ...prev, tithingPoints: prev.tithingPoints + amount }));
                    soundEngine.playHeal();
                    showToast(`Tithed ${amount}g for Chivalry points.`);
                  }}
                  onCleanseMurder={() => {
                    if (profile.murderCounts <= 0) return;
                    if (profile.gold < MURDER_COUNT_CLEANSE_GOLD) {
                      return showToast(`Need ${MURDER_COUNT_CLEANSE_GOLD.toLocaleString()}g to cleanse 1 murder count.`);
                    }
                    mutateProfile((prev) => ({
                      ...prev,
                      gold: prev.gold - MURDER_COUNT_CLEANSE_GOLD,
                      murderCounts: Math.max(0, prev.murderCounts - 1),
                    }));
                    soundEngine.playHeal();
                    showToast('Paid penance (-1 Murder Count).');
                  }}
                  onPledgeBalance={(align: Exclude<BalanceAlignment, 'NONE'>) => {
                    mutateUa((prev) => ({
                      ...prev,
                      balancePledge: align,
                      karma: align === 'GOOD' ? Math.max(100, prev.karma) : Math.min(-4200, prev.karma),
                    }));
                    soundEngine.playBossDefeated();
                    showToast(`Pledged permanently to ${align} at the Lord of Time!`);
                  }}
                  onJoinGuild={(guildId: Exclude<GuildId, 'NONE'>) => {
                    const gDef = UA_GUILDS.find((g) => g.id === guildId);
                    if (!gDef) return;
                    const cost = getGuildJoinCost(uaState);
                    if (profile.gold < cost) return showToast(`Need ${cost.toLocaleString()}g to join ${gDef.name}.`);
                    if (gDef.requiresKarmaBelow !== undefined && uaState.karma > gDef.requiresKarmaBelow) {
                      return showToast(`Need ${gDef.requiresKarmaBelow} Karma for Thieves Guild.`);
                    }
                    mutateProfile((prev) => ({ ...prev, gold: prev.gold - cost }));
                    mutateUa((prev) => ({
                      ...prev,
                      guild: guildId,
                      guildSwitchedOnce: prev.guild !== 'NONE' || prev.guildSwitchedOnce,
                    }));
                    soundEngine.playCraft();
                    showToast(`Joined ${gDef.name}! Received ${gDef.ringName}.`);
                  }}
                  onTameSpecies={(species) => {
                    const sp = ANIMAL_BROKER_SPECIES.find((s) => s.species === species);
                    if (!sp) return;
                    const taming = profile.skills.animal_taming?.valueTenths ?? 0;
                    if (taming + 50 < sp.minTamingTenths) {
                      return showToast(`Need ~${formatTenths(sp.minTamingTenths)} Animal Taming for ${sp.species}.`);
                    }
                    const capSlots = calcMaxFollowerSlots({
                      intVal: uaState.stats.int,
                      herdingTenths: profile.skills.herding?.valueTenths ?? 0,
                      animalLoreTenths: profile.skills.animal_lore?.valueTenths ?? 0,
                      animalTamingTenths: taming,
                      veterinaryTenths: profile.skills.veterinary?.valueTenths ?? 0,
                      extraDeeds: uaState.extraPetSlotDeeds,
                    });
                    if (getUsedFollowerSlots(uaState.followers) + sp.slots > capSlots) {
                      return showToast(`Not enough follower slots (${getUsedFollowerSlots(uaState.followers)}/${capSlots}).`);
                    }
                    mutateUa((prev) => ({
                      ...prev,
                      followers: [
                        ...prev.followers,
                        {
                          id: `ua_pet_${Date.now()}`,
                          name: sp.species,
                          species: sp.species,
                          kind: 'PET',
                          slots: sp.slots,
                          loyalty: 95,
                          sellValue: sp.sellGold,
                          powerBonus: sp.powerBonus,
                          level: 1,
                        },
                      ],
                    }));
                    mutateProfile((prev) => applySkillRoll(prev, 'animal_taming', { guaranteedBonus: true }));
                    soundEngine.playSkillGain();
                    showToast(`Tamed ${sp.species} (${sp.slots} slot${sp.slots > 1 ? 's' : ''})!`);
                  }}
                  onFeedPet={(fid) => {
                    mutateUa((prev) => ({
                      ...prev,
                      followers: prev.followers.map((f) => (f.id === fid ? { ...f, loyalty: Math.min(100, f.loyalty + 20) } : f)),
                    }));
                    showToast('Fed follower (+20 Loyalty).');
                  }}
                  onStablePet={(fid) => {
                    mutateUa((prev) => ({
                      ...prev,
                      followers: prev.followers.map((f) => (f.id === fid ? { ...f, loyalty: 100 } : f)),
                    }));
                    showToast('Stabled follower — Loyalty restored to 100%!');
                  }}
                  onSellPetToBroker={(fid) => {
                    const pet = uaState.followers.find((f) => f.id === fid);
                    if (!pet) return;
                    const sp = ANIMAL_BROKER_SPECIES.find((s) => s.species === pet.species);
                    const wonDeed = Math.random() < (sp?.deedChance ?? 0.05) && uaState.extraPetSlotDeeds < 5;
                    mutateProfile((prev) => ({ ...prev, gold: prev.gold + pet.sellValue }));
                    mutateUa((prev) => ({
                      ...prev,
                      followers: prev.followers.filter((f) => f.id !== fid),
                      extraPetSlotDeeds: wonDeed ? prev.extraPetSlotDeeds + 1 : prev.extraPetSlotDeeds,
                    }));
                    soundEngine.playLoot();
                    showToast(
                      wonDeed
                        ? `Sold ${pet.species} for ${pet.sellValue}g + RARE Extra Pet Slot Deed!`
                        : `Sold ${pet.species} to Animal Broker for ${pet.sellValue}g.`,
                    );
                  }}
                  onHireHenchman={() => {
                    const henchCount = uaState.followers.filter((f) => f.kind === 'HENCHMAN').length;
                    if (henchCount >= 2) return showToast('Henchmen limit is 2 at a time.');
                    if (profile.gold < 5000) return showToast('Hiring a Henchman at the inn costs 5,000g.');
                    mutateProfile((prev) => ({ ...prev, gold: prev.gold - 5000 }));
                    mutateUa((prev) => ({
                      ...prev,
                      followers: [
                        ...prev.followers,
                        {
                          id: `hench_${Date.now()}`,
                          name: henchCount === 0 ? 'Ophidian Caster' : 'Orc Bruiser',
                          species: 'Henchman',
                          kind: 'HENCHMAN',
                          slots: 1,
                          loyalty: 100,
                          sellValue: 0,
                          powerBonus: 12,
                          level: 1,
                        },
                      ],
                    }));
                    soundEngine.playCraft();
                    showToast('Hired Inn Henchman (1 slot).');
                  }}
                  onRecruitSquire={() => {
                    mutateUa((prev) => ({
                      ...prev,
                      followers: [
                        ...prev.followers,
                        {
                          id: `squire_${Date.now()}`,
                          name: 'Chivalric Squire',
                          species: 'Squire (Tavern)',
                          kind: 'SQUIRE',
                          slots: 3,
                          loyalty: 100,
                          sellValue: 0,
                          powerBonus: 18,
                          level: 1,
                        },
                      ],
                    }));
                    soundEngine.playSkillGain();
                    showToast('Recruited Tavern Squire (3 slots, heals & carries loot).');
                  }}
                  onAcceptInnQuest={() => {
                    const q = createRandomInnQuest();
                    mutateUa((prev) => ({ ...prev, innQuest: q }));
                    showToast(`Accepted Inn Quest: ${q.title}`);
                  }}
                  onCompleteOrProgressInnQuest={() => {
                    const q = uaState.innQuest;
                    if (!q) return;
                    if (q.progress >= q.targetCount) {
                      mutateProfile((prev) => ({ ...prev, gold: prev.gold + q.rewardGold }));
                      mutateUa((prev) => ({ ...prev, innQuest: null, fame: prev.fame + q.rewardFame }));
                      soundEngine.playLoot();
                      showToast(`Completed ${q.title}! +${q.rewardGold}g & +${q.rewardFame} Fame.`);
                    } else {
                      mutateUa((prev) =>
                        prev.innQuest ? { ...prev, innQuest: { ...prev.innQuest, progress: prev.innQuest.progress + 1 } } : prev,
                      );
                      showToast(`Quest progress updated (${q.progress + 1}/${q.targetCount}).`);
                    }
                  }}
                  onAbandonInnQuest={() => {
                    const q = uaState.innQuest;
                    if (!q) return;
                    if (profile.gold < q.rewardGold) {
                      return showToast(`Drop ${q.rewardGold}g on the board to abandon this quest.`);
                    }
                    mutateProfile((prev) => ({ ...prev, gold: prev.gold - q.rewardGold }));
                    mutateUa((prev) => ({ ...prev, innQuest: createRandomInnQuest() }));
                    showToast(`Abandoned quest (-${q.rewardGold}g) and drew a fresh commission.`);
                  }}
                  onReadLore={(loreId) => {
                    const entry = LIBRARY_LORE_ENTRIES.find((x) => x.id === loreId);
                    mutateUa((prev) => ({
                      ...prev,
                      loreNotesRead: prev.loreNotesRead.includes(loreId) ? prev.loreNotesRead : [...prev.loreNotesRead, loreId],
                    }));
                    mutateProfile((prev) => applySkillRoll(prev, 'inscription', { guaranteedBonus: true }));
                    if (entry?.fakeNews) {
                      showToast('Wait a moment... that book smells like FAKE NEWS!');
                    }
                  }}
                  onBuyResearchPouch={() => {
                    if (!uaState.researchPouchUnlocked) {
                      if (profile.gold < 500) return showToast('Librarian charges 500g for the Spell Research Pouch.');
                      mutateProfile((prev) => ({ ...prev, gold: prev.gold - 500 }));
                      mutateUa((prev) => ({ ...prev, researchPouchUnlocked: true, researchSpellsFound: 1 }));
                      soundEngine.playCraft();
                      showToast('Unlocked Archmage Spell Research Pouch (1/64 spells)!');
                    } else {
                      mutateUa((prev) => ({ ...prev, researchSpellsFound: Math.min(64, prev.researchSpellsFound + 1) }));
                      mutateProfile((prev) => applySkillRoll(prev, 'magery_eval_med', { guaranteedBonus: true }));
                      showToast('Researched another Archmage spell!');
                    }
                  }}
                  onUnlockSpellPath={(path) => {
                    if (path === 'MONK') {
                      mutateUa((prev) => ({ ...prev, monkUnlocked: true }));
                      showToast('Joined Monk Path — customize your Monk Robe!');
                    } else if (path === 'JESTER') {
                      mutateUa((prev) => ({ ...prev, jesterUnlocked: true }));
                      showToast('Joined Jester Path — threw Jolly Jape Cards!');
                    } else if (path === 'PRIEST') {
                      mutateUa((prev) => ({ ...prev, priestVampiresStaked: prev.priestVampiresStaked + 1 }));
                      showToast('Staked a Vampire corpse toward Priest honors!');
                    } else {
                      mutateUa((prev) => ({ ...prev, bardSongsCollected: prev.bardSongsCollected + 1 }));
                      mutateProfile((prev) => applySkillRoll(prev, 'bardic_skills', { guaranteedBonus: true }));
                      showToast('Learned a rare Bardic group buff!');
                    }
                  }}
                  onSeekSageRumor={(goldPaid) => {
                    if (profile.gold < goldPaid) return showToast(`Need ${goldPaid.toLocaleString()}g for Sage rumor.`);
                    const site = dungeonSites[Math.floor(Math.random() * dungeonSites.length)];
                    mutateProfile((prev) => ({ ...prev, gold: prev.gold - goldPaid }));
                    mutateUa((prev) => ({
                      ...prev,
                      sageRumor: {
                        dungeon: site?.name || 'Istria Ruins',
                        paidGold: goldPaid,
                        text: `Artifact chest perched on stone pedestal (${goldPaid >= 15000 ? 'Exact' : 'Rough'} clue)`,
                      },
                    }));
                    showToast(`Sage whispered a rumor in ${site?.name || 'Istria Ruins'}!`);
                  }}
                  onClaimLegendaryItem={() => {
                    if (profile.gold < 20000 || uaState.fame < 1000) {
                      return showToast('Need 20,000g & 1,000 Fame for Hall of Legends!');
                    }
                    mutateProfile((prev) => ({ ...prev, gold: prev.gold - 20000 }));
                    mutateUa((prev) => ({ ...prev, legendaryClaimed: true }));
                    soundEngine.playBossDefeated();
                    showToast('Claimed a levelable Legendary Artifact from the Hall of Legends!');
                  }}
                  onOperateShoppee={() => {
                    mutateUa((prev) => ({
                      ...prev,
                      shoppeesOwned: Math.max(1, prev.shoppeesOwned),
                      shoppeePotGold: prev.shoppeePotGold + 180,
                      fame: prev.fame + 20,
                    }));
                    showToast('Shoppee mini-quest succeeded (+180g into cheque pot & +20 Fame)!');
                  }}
                  onCompleteBod={() => {
                    mutateUa((prev) => ({ ...prev, bodsCompleted: prev.bodsCompleted + 1 }));
                    mutateProfile((prev) => {
                      const nextInv = addItemToInventory(prev.inventory, createItemInstance('bulk_order_deed', 1), prev.equipment, prev.packCapacity ?? BASE_PACK_CAPACITY);
                      return { ...prev, inventory: nextInv };
                    });
                    soundEngine.playCraft();
                    showToast('Completed Bulk Order Deed (earned BOD reward credit)!');
                  }}
                  onUpdateSetting={(key: keyof UaGameSettings, value) => {
                    mutateUa((prev) => ({ ...prev, settings: { ...prev.settings, [key]: value } }));
                  }}
                  onStashDisasterBackup={(amt) => {
                    if (profile.gold < amt) return showToast(`Need ${amt}g.`);
                    mutateProfile((prev) => ({ ...prev, gold: prev.gold - amt, bankGold: prev.bankGold + amt }));
                    mutateUa((prev) => ({ ...prev, disasterBackupGold: prev.disasterBackupGold + amt }));
                    showToast(`Stashed ${amt}g into Bank Disaster Recovery Backup.`);
                  }}
                  onSpendGold={(amount, reason) => {
                    if (profileRef.current.gold < amount) {
                      showToast(`Not enough gold (${amount.toLocaleString()}g needed).`);
                      return false;
                    }
                    mutateProfile((prev) => ({ ...prev, gold: prev.gold - amount }));
                    showToast(reason || `Spent ${amount.toLocaleString()}g.`);
                    return true;
                  }}
                  onOpenMarketplace={() => setMarketplaceOpen(true)}
                  onClose={() => setDrawer(null)}
                />
              )}
              {drawer === 'HOMESTEAD' && (
                <HomesteadDrawer
                  profile={profile}
                  homestead={homestead}
                  inHomesteadZone={zone === 'HOMESTEAD'}
                  weatherKind={weatherState.kind}
                  onClose={() => setDrawer(null)}
                  onToggleZone={handleToggleHomesteadZone}
                  onPlantCrop={handlePlantCrop}
                  onWaterPlot={handleWaterPlot}
                  onWaterAll={handleWaterAll}
                  onHarvestPlot={handleHarvestPlot}
                  onHarvestAll={handleHarvestAll}
                  onBuySeed={handleBuySeed}
                  onUpgradeHomestead={handleUpgradeHomestead}
                  onBuildFurniture={handleBuildFurniture}
                  onSelectHouseStyle={handleSelectHouseStyle}
                  onMoveFurniture={handleMoveFurniture}
                  onStashDeposit={handleStashDeposit}
                  onStashWithdraw={handleStashWithdraw}
                />
              )}
            </div>
          )}

          {/* World Atlas Modal */}
          {drawer === 'ATLAS' && (
            <WorldAtlasDrawer
              zone={zone}
              playerPos={playerPos}
              currentTownId={currentTownId}
              homeTownId={homeTownDef.id}
              activeDungeonId={activeDungeonId}
              dungeonSites={dungeonSites}
              worldSpawns={worldSpawns}
              onTravelTown={(tid) => {
                const spawn = getTownWorldSpawnPos(tid);
                overworldReturnPosRef.current = spawn;
                setPlayerPos(spawn);
                setCurrentTownId(tid);
                setZone('TOWN');
                engineRef.current?.setZone('TOWN', tid, spawn);
                setDrawer(null);
                showToast(`Fast-traveled to ${getTownDef(tid).name}.`);
              }}
              onWalkToCoords={(wx, wz) => {
                if (zoneRef.current !== 'TOWN') {
                  const ret = overworldReturnPosRef.current;
                  setZone('TOWN');
                  engineRef.current?.setZone('TOWN', townIdRef.current, ret);
                }
                engineRef.current?.walkToPoint(wx, wz);
                setDrawer(null);
                const near = nearestTownForWorldCoords(wx, wz);
                showToast(`Heading into ${regionFromWorldCoords(wx, wz)} near ${near.town.name}...`);
              }}
              onSetHomeTown={(tid) => {
                mutateProfile((prev) => ({ ...prev, homeTownId: tid }));
                showToast(`Home spawn set to ${getTownDef(tid).name}.`);
              }}
              onEnterDungeon={(did) => {
                if (profile.ghostMode) {
                  showToast('Resurrect at a Virtue Shrine first.');
                  return;
                }
                const curPos = engineRef.current?.getPlayerPosition();
                if (curPos && zoneRef.current === 'TOWN') {
                  overworldReturnPosRef.current = { x: curPos.x, z: curPos.z };
                }
                if (inParty) {
                  const partyKey = `${roomId}:${did}`;
                  setPartyEnteredDungeons((prev) => {
                    if (prev[partyKey]) return prev;
                    const next = { ...prev, [partyKey]: true };
                    try {
                      window.localStorage.setItem(PARTY_DUNGEONS_KEY, JSON.stringify(next));
                    } catch {
                      // ignore quota
                    }
                    return next;
                  });
                }
                dungeonFloorStartRef.current = Date.now();
                setActiveDungeonId(did);
                sendWs({ type: 'dungeon:select', dungeonId: did });
                setZone('DUNGEON');
                engineRef.current?.setZone('DUNGEON', currentTownId);
                setDrawer(null);
              }}
              onMoveDungeon={(did, mapX, mapY) => {
                sendWs({ type: 'dungeon:move', dungeonId: did, mapX, mapY });
                showToast('Dungeon relocated on the Watershed Atlas.');
              }}
              onScatterDungeons={() => {
                sendWs({ type: 'dungeon:scatter' });
                showToast('Scattered all 6 dungeons across Britannia!');
              }}
              onCreateSpawn={(payload) => {
                sendWs({ type: 'spawn:create', ...payload });
                showToast(`Added ${payload.label} spawn.`);
              }}
              onRemoveSpawn={(spawnId) => {
                sendWs({ type: 'spawn:remove', spawnId });
                showToast('Removed world spawn.');
              }}
              onOpenLeaderboard={() => setShowLeaderboardModal(true)}
              onClose={() => setDrawer(null)}
            />
          )}

          {/* Bottom-Center Toast, Ability Rebind Popover & Calm Action Hotbar */}
          <div className="flex flex-col items-center gap-2">
            {uaState.settings.showItemLabels && (
              <div className="rounded-md border border-[#E5B24C]/40 bg-[#13161d]/90 px-3 py-1 text-[10.5px] text-[#E5B24C]">
                Ctrl+Shift Labels Active · {lootDrops.length} Loot Drop(s) · {dungeonChests.length} Chest(s) Nearby
              </div>
            )}
            {toast && (
              <div className="hud-panel-subtle rounded-xl px-4 py-1.5 text-xs font-medium text-[#F1ECE0]">
                {toast}
              </div>
            )}

            {profile.ghostMode && (() => {
              const waitLeft = ghostAt ? Math.max(0, AUTO_REZ_WAIT_SEC - Math.floor((clockTick - ghostAt) / 1000)) : 0;
              return (
                <div className="hud-panel pointer-events-auto flex flex-wrap items-center gap-2.5 rounded-xl px-4 py-2 text-xs">
                  <span className="text-[#93C5FD]">Spirit Form — Shrine or Auto-Rez ({uaState.freeAutoRezLeft} free)</span>
                  <button
                    onClick={() => handlePrayShrine('SACRIFICE')}
                    className="hud-btn rounded-lg px-2.5 py-1 text-xs font-medium text-[#7AB3F5]"
                  >
                    Shrine Rez
                  </button>
                  <button
                    onClick={handleAutoRez}
                    disabled={waitLeft > 0}
                    className="hud-btn rounded-lg px-2.5 py-1 text-xs font-medium text-[#5DC489]"
                  >
                    {waitLeft > 0 ? `Auto-Rez (${waitLeft}s)` : 'Auto-Rez'}
                  </button>
                </div>
              );
            })()}

            {bindTarget !== null && (
              <div className="hud-panel pointer-events-auto w-full max-w-[540px] rounded-2xl p-3.5">
                <div className="mb-2.5 flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#E5B24C]">
                    Assign {bindTarget === 'LMB' ? 'Mouse Left Click (LMB)' : bindTarget === 'RMB' ? 'Mouse Right Click (RMB)' : `Hotkey ${bindTarget + 1}`}
                  </span>
                  <button
                    onClick={() => setBindTarget(null)}
                    className="rounded-lg px-2 py-0.5 text-[#9FA7B5] hover:bg-white/10 hover:text-[#F4EFE2] transition-colors"
                  >
                    Done
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                  {ABILITY_LIST.map((ab) => (
                    <button
                      key={ab.id}
                      onClick={() => assignBinding(bindTarget, ab.id)}
                      className="hud-btn flex items-center gap-2 rounded-xl px-2.5 py-2 text-left"
                    >
                      <AbilityIcon ability={ab} className="h-3.5 w-3.5 shrink-0" />
                      <div className="min-w-0">
                        <div className="truncate text-[11px] font-medium text-[#F1ECE0]">{ab.label}</div>
                        <div className="truncate font-mono text-[9.5px] text-[#9FA7B5]">
                          {ab.manaCost > 0 ? `${ab.manaCost} MP` : ab.staminaCost > 0 ? `${ab.staminaCost} ST` : 'Free'} · {ab.cooldownSec}s
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="pointer-events-auto flex flex-col items-center gap-2">
              {activeCooldownBar && (() => {
                const elapsed = Math.max(0, clockTick - activeCooldownBar.startedAt);
                const remainingMs = Math.max(0, activeCooldownBar.endsAt - clockTick);
                const pct = Math.min(100, (elapsed / activeCooldownBar.totalMs) * 100);
                return (
                  <div
                    role="progressbar"
                    aria-label={activeCooldownBar.label}
                    aria-valuenow={Math.round(pct)}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    className="w-[290px] sm:w-[340px] rounded-2xl border border-[#34d399]/50 bg-[#0d141b]/95 px-3.5 py-2.5 shadow-lg"
                    style={{ boxShadow: `0 10px 26px rgba(0,0,0,0.72), 0 0 18px ${activeCooldownBar.glow}` }}
                  >
                    <div className="mb-1.5 flex items-center justify-between gap-2 text-[11px]">
                      <div className="flex items-center gap-1.5 font-semibold text-[#ECFDF5]">
                        <Heart className="h-3.5 w-3.5 text-[#34d399] animate-pulse" />
                        <span>{activeCooldownBar.label}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-[#6EE7B7] tabular-nums">
                          {(remainingMs / 1000).toFixed(1)}s
                        </span>
                        <button
                          type="button"
                          onClick={() => cancelCooldownBar(false)}
                          title="Cancel"
                          aria-label="Cancel action"
                          className="rounded px-1 text-[#9FA7B5] hover:bg-white/10 hover:text-[#F4EFE2] leading-none"
                        >
                          ×
                        </button>
                      </div>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-black/60 border border-white/10">
                      <div
                        className="h-full rounded-full transition-[width] duration-75 ease-linear"
                        style={{
                          width: `${pct}%`,
                          background: activeCooldownBar.color,
                          boxShadow: `0 0 12px ${activeCooldownBar.glow}`,
                        }}
                      />
                    </div>
                  </div>
                );
              })()}
              {(hoveredSlotHint || editingHotbar) && !dockCollapsed && (
                <div className="rounded-xl bg-[#0e131c]/95 px-3 py-1 text-[11px] text-[#D7D1C3] border border-white/10 shadow-md">
                  {editingHotbar
                    ? 'Customize mode — click LMB, RMB, or Keys 1–5 to rebind (6, 7 & Space are fixed)'
                    : hoveredSlotHint}
                </div>
              )}

              {!hudConfig.showHotbar ? null : dockCollapsed ? (
                <button
                  onClick={() => setDockCollapsed(false)}
                  className="hud-panel-subtle flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-[11px] font-medium text-[#9FA7B5] hover:text-[#F4EFE2] transition-colors"
                >
                  <ChevronUp className="h-3.5 w-3.5" />
                  <span>Show Controls</span>
                </button>
              ) : (
                <div
                  className="flex max-w-[97vw] flex-wrap sm:flex-nowrap items-end justify-center gap-2.5"
                  style={{ transform: `scale(${hudConfig.compactHotbar ? 0.92 : hudConfig.scale})`, transformOrigin: 'bottom center' }}
                >
                  {/* Detached Mouse Action Pod (Broken off from number hotkeys) */}
                  <div className="mouse-dock flex items-center gap-1.5 rounded-2xl px-2.5 py-2">
                    <div
                      className="hidden sm:flex flex-col items-center justify-center px-1 text-[#38BDF8]/80"
                      title="Mouse Primary & Secondary Actions (detached from keyboard bar)"
                    >
                      <Mouse className="h-3.5 w-3.5" />
                      <span className="mt-0.5 font-mono text-[8px] font-semibold tracking-widest uppercase">Mouse</span>
                    </div>
                    {(['LMB', 'RMB'] as const).map((mouseKey) => {
                      const abId = mouseKey === 'LMB' ? profile.hotbar.lmb : profile.hotbar.rmb;
                      const ab = ABILITIES[abId] ?? ABILITIES.basic_strike;
                      const cdLeft = Math.max(0, ((abilityCds[ab.id] ?? 0) - clockTick) / 1000);
                      const cdPct = ab.cooldownSec > 0 ? Math.min(100, (cdLeft / ab.cooldownSec) * 100) : 0;
                      const lowRes =
                        (ab.manaCost > 0 && profile.mana < ab.manaCost) ||
                        (ab.staminaCost > 0 && profile.stamina < ab.staminaCost);
                      const costLabel = ab.manaCost > 0 ? `${ab.manaCost} MP` : ab.staminaCost > 0 ? `${ab.staminaCost} ST` : 'Free';
                      return (
                        <button
                          key={mouseKey}
                          type="button"
                          onClick={() => {
                            if (editingHotbar) {
                              setBindTarget(bindTarget === mouseKey ? null : mouseKey);
                            } else {
                              executeAbility(ab.id);
                            }
                          }}
                          onContextMenu={(e) => {
                            e.preventDefault();
                            setBindTarget(bindTarget === mouseKey ? null : mouseKey);
                          }}
                          onMouseEnter={() =>
                            setHoveredSlotHint(`${mouseKey} · ${ab.label} (${costLabel}, ${ab.cooldownSec}s) — ${ab.description}`)
                          }
                          onMouseLeave={() => setHoveredSlotHint(null)}
                          disabled={!editingHotbar && cdLeft > 0}
                          className={`hotbar-tile relative flex h-[54px] w-[58px] shrink-0 flex-col items-center justify-center overflow-hidden rounded-xl px-1 pt-2.5 pb-1 ${
                            editingHotbar || bindTarget === mouseKey
                              ? 'border-[#38BDF8]/70 bg-[#162334]/90'
                              : lowRes && cdLeft <= 0
                                ? 'opacity-50'
                                : ''
                          }`}
                        >
                          {cdPct > 0 && (
                            <div
                              className="pointer-events-none absolute inset-x-0 bottom-0 bg-[#0b0d12]/75 transition-all duration-100"
                              style={{ height: `${cdPct}%` }}
                            />
                          )}
                          <span className="pointer-events-none absolute left-1.5 top-1 flex items-center gap-0.5 font-mono text-[8px] font-bold text-[#7DD3FC]">
                            {mouseKey}
                          </span>
                          <span className="relative opacity-95">
                            <AbilityIcon ability={ab} className="h-4 w-4" />
                          </span>
                          <span className="relative mt-0.5 max-w-[50px] truncate text-[9.5px] font-medium text-[#E8E2D5]">
                            {ab.shortLabel}
                          </span>
                          {cdLeft > 0 && (
                            <span className="pointer-events-none absolute inset-0 flex items-center justify-center bg-[#0d1017]/60 font-mono text-[11px] font-semibold text-[#F1ECE0] tabular-nums">
                              {cdLeft.toFixed(1)}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {/* Keyboard Number Hotkeys (1–7) & Locked Spacebar Dodge */}
                  <div className="hotbar-dock hud-scroll flex max-w-[95vw] flex-nowrap items-center gap-1.5 overflow-x-auto rounded-2xl px-2.5 py-2">
                    {/* 1-5 Rebindable Number Hotkeys */}
                    {profile.hotbar.slots.map((abId, idx) => {
                      const ab = ABILITIES[abId] ?? ABILITIES.parry_bash;
                      const slotBindKeys = [keybinds.slot1, keybinds.slot2, keybinds.slot3, keybinds.slot4, keybinds.slot5];
                      const slotKeyLabel = formatKeyCode(slotBindKeys[idx]);
                      const cdLeft = Math.max(0, ((abilityCds[ab.id] ?? 0) - clockTick) / 1000);
                      const cdPct = ab.cooldownSec > 0 ? Math.min(100, (cdLeft / ab.cooldownSec) * 100) : 0;
                      const lowRes =
                        (ab.manaCost > 0 && profile.mana < ab.manaCost) ||
                        (ab.staminaCost > 0 && profile.stamina < ab.staminaCost);
                      const costLabel = ab.manaCost > 0 ? `${ab.manaCost} MP` : ab.staminaCost > 0 ? `${ab.staminaCost} ST` : 'Free';
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => {
                            if (editingHotbar) {
                              setBindTarget(bindTarget === idx ? null : (idx as 0 | 1 | 2 | 3 | 4));
                            } else {
                              executeAbility(ab.id);
                            }
                          }}
                          onContextMenu={(e) => {
                            e.preventDefault();
                            setBindTarget(bindTarget === idx ? null : (idx as 0 | 1 | 2 | 3 | 4));
                          }}
                          onMouseEnter={() =>
                            setHoveredSlotHint(`Key ${slotKeyLabel} · ${ab.label} (${costLabel}, ${ab.cooldownSec}s) — ${ab.description}`)
                          }
                          onMouseLeave={() => setHoveredSlotHint(null)}
                          disabled={!editingHotbar && cdLeft > 0}
                          className={`hotbar-tile relative flex h-[54px] w-[54px] shrink-0 flex-col items-center justify-center overflow-hidden rounded-xl px-1 pt-2 pb-1 ${
                            editingHotbar || bindTarget === idx
                              ? 'border-[#e5b24c]/70 bg-[#282319]/90'
                              : lowRes && cdLeft <= 0
                                ? 'opacity-50'
                                : ''
                          }`}
                        >
                          {cdPct > 0 && (
                            <div
                              className="pointer-events-none absolute inset-x-0 bottom-0 bg-[#0b0d12]/75 transition-all duration-100"
                              style={{ height: `${cdPct}%` }}
                            />
                          )}
                          <span className="pointer-events-none absolute left-1.5 top-1 font-mono text-[8.5px] font-semibold text-[#9FA7B5]">
                            {slotKeyLabel}
                          </span>
                          <span className="relative opacity-95">
                            <AbilityIcon ability={ab} className="h-4 w-4" />
                          </span>
                          <span className="relative mt-0.5 max-w-[46px] truncate text-[9.5px] font-medium text-[#E8E2D5]">
                            {ab.shortLabel}
                          </span>
                          {cdLeft > 0 && (
                            <span className="pointer-events-none absolute inset-0 flex items-center justify-center bg-[#0d1017]/60 font-mono text-[11px] font-semibold text-[#F1ECE0] tabular-nums">
                              {cdLeft.toFixed(1)}
                            </span>
                          )}
                        </button>
                      );
                    })}

                    <div className="mx-0.5 h-8 w-px shrink-0 bg-white/10" />

                    {/* Focus / Meditate */}
                    <button
                      type="button"
                      onClick={() => {
                        if (editingHotbar) {
                          setHudCustomizerOpen(true);
                          return;
                        }
                        handleMeditate();
                      }}
                      onContextMenu={(e) => {
                        e.preventDefault();
                        setHudCustomizerOpen(true);
                      }}
                      disabled={!editingHotbar && medCdLeft > 0}
                      onMouseEnter={() =>
                        setHoveredSlotHint(`Key ${formatKeyCode(keybinds.focus)} · Meditate / Focus — Restore Mana & Stamina`)
                      }
                      onMouseLeave={() => setHoveredSlotHint(null)}
                      className="hotbar-tile relative flex h-[54px] w-[54px] shrink-0 flex-col items-center justify-center overflow-hidden rounded-xl px-1 pt-2 pb-1"
                    >
                      <span className="pointer-events-none absolute left-1.5 top-1 font-mono text-[8.5px] font-semibold text-[#9FA7B5]">
                        {formatKeyCode(keybinds.focus)}
                      </span>
                      <Wind className="h-4 w-4 text-[#78BEE8]" />
                      <span className="mt-0.5 text-[9.5px] font-medium text-[#E8E2D5]">Focus</span>
                      {medCdLeft > 0 && (
                        <span className="pointer-events-none absolute inset-0 flex items-center justify-center bg-[#0d1017]/60 font-mono text-[11px] font-semibold text-[#F1ECE0] tabular-nums">
                          {Math.ceil(medCdLeft)}
                        </span>
                      )}
                    </button>

                    {/* Key 7: Apply Bandage */}
                    {(() => {
                      const bandageCount = profile.inventory.reduce(
                        (sum, i) => (i.templateId === 'bandages' ? sum + i.quantity : sum),
                        0,
                      );
                      const bandaging = activeCooldownBar?.id === 'bandage_self';
                      const bandageRem = bandaging ? Math.max(0, (activeCooldownBar.endsAt - clockTick) / 1000) : 0;
                      const bandagePct = bandaging
                        ? Math.min(100, (bandageRem / (activeCooldownBar.totalMs / 1000)) * 100)
                        : 0;
                      return (
                        <button
                          type="button"
                          onClick={() => {
                            if (editingHotbar) {
                              setHudCustomizerOpen(true);
                              return;
                            }
                            handleApplyBandage();
                          }}
                          onContextMenu={(e) => {
                            e.preventDefault();
                            setHudCustomizerOpen(true);
                          }}
                          disabled={!editingHotbar && (bandaging || profile.ghostMode || bandageCount <= 0)}
                          onMouseEnter={() =>
                            setHoveredSlotHint(`Key ${formatKeyCode(keybinds.bandage)} · Apply Bandage (${bandageCount} left) — Timed heal scaled by Dexterity`)
                          }
                          onMouseLeave={() => setHoveredSlotHint(null)}
                          className={`hotbar-tile relative flex h-[54px] w-[54px] shrink-0 flex-col items-center justify-center overflow-hidden rounded-xl px-1 pt-2 pb-1 ${
                            bandageCount <= 0 && !bandaging ? 'opacity-45' : ''
                          } ${bandaging ? 'border-[#34d399]/75' : ''}`}
                        >
                          {bandagePct > 0 && (
                            <div
                              className="pointer-events-none absolute inset-x-0 bottom-0 bg-[#065f46]/70 transition-all duration-75"
                              style={{ height: `${bandagePct}%` }}
                            />
                          )}
                          <span className="pointer-events-none absolute left-1.5 top-1 font-mono text-[8.5px] font-semibold text-[#9FA7B5]">
                            {formatKeyCode(keybinds.bandage)}
                          </span>
                          <span className="pointer-events-none absolute right-1.5 top-1 font-mono text-[8.5px] font-semibold text-[#6EE7B7] tabular-nums">
                            {bandageCount}
                          </span>
                          <Heart className="relative h-4 w-4 text-[#34d399]" />
                          <span className="relative mt-0.5 text-[9.5px] font-medium text-[#E8E2D5]">Bandage</span>
                          {bandaging && (
                            <span className="pointer-events-none absolute inset-0 flex items-center justify-center bg-[#0d1017]/60 font-mono text-[11px] font-semibold text-[#6EE7B7] tabular-nums">
                              {bandageRem.toFixed(1)}
                            </span>
                          )}
                        </button>
                      );
                    })()}

                    <div className="mx-0.5 h-8 w-px shrink-0 bg-white/10" />

                    {/* Locked Spacebar Dodge Roll (Non-Changeable) */}
                    <button
                      type="button"
                      onClick={() => {
                        if (editingHotbar) {
                          showToast('Space (Dodge Roll) is locked and cannot be changed.');
                          return;
                        }
                        handleDodgeRoll();
                      }}
                      onContextMenu={(e) => {
                        e.preventDefault();
                        showToast('Space (Dodge Roll) is locked and cannot be changed.');
                      }}
                      disabled={!editingHotbar && dodgeCdLeft > 0}
                      onMouseEnter={() => setHoveredSlotHint('Space (Locked) · Dodge Roll (18 ST) — Evade incoming blows')}
                      onMouseLeave={() => setHoveredSlotHint(null)}
                      className={`hotbar-tile relative flex h-[54px] w-[62px] shrink-0 flex-col items-center justify-center overflow-hidden rounded-xl px-1 pt-2 pb-1 border-white/15 ${
                        profile.stamina < 18 && dodgeCdLeft <= 0 ? 'opacity-50' : ''
                      }`}
                    >
                      <span className="pointer-events-none absolute left-1.5 top-1 font-mono text-[8px] font-semibold text-[#9FA7B5]">
                        SPC
                      </span>
                      <Lock className="pointer-events-none absolute right-1.5 top-1 h-2.5 w-2.5 text-[#E5B24C]/80" />
                      <Shield className="h-4 w-4 text-[#7AB3F5]" />
                      <span className="mt-0.5 text-[9.5px] font-medium text-[#E8E2D5]">Dodge</span>
                      {dodgeCdLeft > 0 && (
                        <span className="pointer-events-none absolute inset-0 flex items-center justify-center bg-[#0d1017]/60 font-mono text-[11px] font-semibold text-[#F1ECE0] tabular-nums">
                          {dodgeCdLeft.toFixed(1)}
                        </span>
                      )}
                    </button>

                    {/* Customize & Hide Controls */}
                    <div className="ml-0.5 flex flex-col gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingHotbar((prev) => {
                            if (prev) setBindTarget(null);
                            return !prev;
                          });
                        }}
                        title={editingHotbar ? 'Finish customizing' : 'Customize Mouse (LMB/RMB) & Keys 1–5 (or right-click)'}
                        aria-label="Customize hotbar"
                        className={`flex h-6 w-6 items-center justify-center rounded-lg border transition-colors ${
                          editingHotbar
                            ? 'border-[#e5b24c]/75 bg-[#2a2419] text-[#E5B24C]'
                            : 'border-white/10 bg-white/5 text-[#9FA7B5] hover:text-[#F4EFE2]'
                        }`}
                      >
                        <Pencil className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDockCollapsed(true)}
                        title="Minimize controls"
                        aria-label="Minimize controls"
                        className="flex h-6 w-6 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-[#9FA7B5] hover:text-[#F4EFE2] transition-colors"
                      >
                        <ChevronDown className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Hybrid Mobile & Tablet Touch Controls (Thumbstick + Right-Hand Action Arc) */}
          {showJoystick && (
            <>
              <div
                onPointerDown={handleJoyStart}
                onPointerMove={handleJoyMove}
                onPointerUp={handleJoyEnd}
                onPointerCancel={handleJoyEnd}
                aria-label="Movement thumbstick"
                className="pointer-events-auto fixed z-20 flex h-28 w-28 touch-none items-center justify-center rounded-full border border-[#b08e52]/50 bg-[#14171f]/65 backdrop-blur-sm shadow-lg"
                style={{
                  left: 'max(16px, env(safe-area-inset-left, 16px))',
                  bottom: 'max(92px, calc(env(safe-area-inset-bottom, 0px) + 84px))',
                }}
              >
                <div
                  className="h-11 w-11 rounded-full border border-[#E5B24C]/85 bg-[#E5B24C]/35 shadow-inner"
                  style={{ transform: `translate(${joyKnob.x}px, ${joyKnob.y}px)` }}
                />
              </div>

              {/* Right-hand thumb action arc (Attack, Interact, Dodge, Bandage) */}
              <div
                className="pointer-events-none fixed z-20 h-44 w-44"
                style={{
                  right: 'max(14px, env(safe-area-inset-right, 14px))',
                  bottom: 'max(86px, calc(env(safe-area-inset-bottom, 0px) + 78px))',
                }}
              >
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    soundEngine.unlock();
                    engineRef.current?.triggerMobileAttack();
                  }}
                  aria-label="Attack nearest target"
                  className="pointer-events-auto absolute right-1 bottom-1 flex h-14 w-14 touch-none items-center justify-center rounded-full border-2 border-[#E5B24C]/80 bg-[#2a2216]/85 text-[#F4EFE2] shadow-lg backdrop-blur-sm active:scale-95 transition-transform"
                >
                  <Swords className="h-6 w-6 text-[#E5B24C]" />
                </button>
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    soundEngine.unlock();
                    engineRef.current?.triggerMobileInteract();
                  }}
                  aria-label="Interact"
                  className="pointer-events-auto absolute right-[72px] bottom-2 flex h-12 w-12 touch-none items-center justify-center rounded-full border border-[#b08e52]/65 bg-[#14171f]/80 text-[#F4EFE2] shadow-lg backdrop-blur-sm active:scale-95 transition-transform"
                >
                  <Hand className="h-5 w-5 text-[#F4EFE2]" />
                </button>
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    handleDodgeRoll();
                  }}
                  aria-label="Dodge roll"
                  className="pointer-events-auto absolute right-[60px] bottom-[68px] flex h-12 w-12 touch-none items-center justify-center rounded-full border border-sky-400/55 bg-[#14171f]/80 text-sky-200 shadow-lg backdrop-blur-sm active:scale-95 transition-transform"
                >
                  <Wind className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    handleApplyBandage();
                  }}
                  aria-label="Apply bandage"
                  className="pointer-events-auto absolute right-2 bottom-[74px] flex h-12 w-12 touch-none items-center justify-center rounded-full border border-emerald-400/55 bg-[#14171f]/80 text-emerald-200 shadow-lg backdrop-blur-sm active:scale-95 transition-transform"
                >
                  <Heart className="h-5 w-5" />
                </button>
              </div>

              {/* Compact camera zoom controls for one-handed phone/tablet play */}
              <div
                className="pointer-events-auto fixed z-20 flex flex-col gap-1.5"
                style={{
                  right: 'max(14px, env(safe-area-inset-right, 14px))',
                  bottom: 'max(276px, calc(env(safe-area-inset-bottom, 0px) + 268px))',
                }}
              >
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    engineRef.current?.zoomBy(-3.2);
                  }}
                  aria-label="Zoom in"
                  className="flex h-11 w-11 touch-none items-center justify-center rounded-full border border-white/15 bg-[#14171f]/75 text-[#F4EFE2] backdrop-blur-sm active:scale-95 transition-transform"
                >
                  <ZoomIn className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    engineRef.current?.zoomBy(3.2);
                  }}
                  aria-label="Zoom out"
                  className="flex h-11 w-11 touch-none items-center justify-center rounded-full border border-white/15 bg-[#14171f]/75 text-[#F4EFE2] backdrop-blur-sm active:scale-95 transition-transform"
                >
                  <ZoomOut className="h-4 w-4" />
                </button>
              </div>
            </>
          )}

          {/* Player-to-Player Trade Modal */}
          {activeTradeSession && (
            <TradeModal
              trade={activeTradeSession}
              selfGold={profile.gold}
              inventory={profile.inventory}
              equippedIds={equippedIds}
              onUpdateOffer={(gold, items) =>
                sendWs({ type: 'trade:update', tradeId: activeTradeSession.id, gold, items })
              }
              onToggleReady={(ready) =>
                sendWs({ type: 'trade:ready', tradeId: activeTradeSession.id, ready })
              }
              onCancel={() => sendWs({ type: 'trade:cancel', tradeId: activeTradeSession.id })}
            />
          )}

          {activeNpc && (
            <NpcDialogueModal
              npc={activeNpc}
              innQuest={uaState.innQuest}
              ghostMode={profile.ghostMode}
              playerName={profile.name}
              nearestDungeonName={activeDungeonSite?.name || 'Istria Ruins'}
              onClose={() => setActiveNpc(null)}
              onTakeQuest={() => {
                const q = createRandomInnQuest();
                mutateUa((prev) => ({ ...prev, innQuest: q }));
                soundEngine.playSkillGain();
                showToast(`Accepted Quest: ${q.title}`);
              }}
              onClaimQuest={() => {
                const q = uaState.innQuest;
                if (!q || q.progress < q.targetCount) return;
                mutateProfile((prev) => ({ ...prev, gold: prev.gold + q.rewardGold }));
                mutateUa((prev) => ({ ...prev, innQuest: null, fame: prev.fame + q.rewardFame }));
                soundEngine.playLoot();
                showToast(`Completed ${q.title}! +${q.rewardGold}g & +${q.rewardFame} Fame.`);
              }}
              onAbandonQuest={() => {
                const q = uaState.innQuest;
                if (!q) return;
                if (profile.gold < q.rewardGold) {
                  showToast(`Drop ${q.rewardGold}g on the board to abandon this quest.`);
                  return;
                }
                mutateProfile((prev) => ({ ...prev, gold: prev.gold - q.rewardGold }));
                mutateUa((prev) => ({ ...prev, innQuest: createRandomInnQuest() }));
                showToast(`Abandoned quest (-${q.rewardGold}g) and drew a fresh contract.`);
              }}
              onOpenStation={(kind) => {
                const npcSnapshot = activeNpc;
                setActiveNpc(null);
                const mappedKind: TownInteractable['kind'] =
                  kind === ('REPAIR_BENCH' as unknown as TownInteractable['kind'])
                    ? 'REPAIR'
                    : kind === ('MERCHANT' as unknown as TownInteractable['kind'])
                      ? 'VENDOR'
                      : kind;
                handleTownInteract({
                  id: `npc-station-${mappedKind}`,
                  kind: mappedKind,
                  label: mappedKind,
                  x: npcSnapshot?.x ?? playerPos.x,
                  z: npcSnapshot?.z ?? playerPos.z,
                  townId: (npcSnapshot?.townId as TownId) ?? currentTownId,
                  radius: 1.0,
                });
              }}
              onOpenCodexTab={(tab) => {
                setActiveNpc(null);
                setGuideTab(tab);
                setDrawer('GUIDE');
              }}
              onOpenAtlas={() => {
                setActiveNpc(null);
                setDrawer('ATLAS');
              }}
            />
          )}

          {/* Bottom-Right Floating Game Menu */}
          <div className="pointer-events-auto fixed bottom-4 right-4 z-30 flex flex-col items-end gap-2">
            {menuOpen && (
              <div className="hud-panel mb-1 flex w-56 flex-col gap-1 rounded-2xl p-2.5 text-xs shadow-2xl">
                <div className="flex items-center justify-between px-2 py-1.5 border-b border-white/10 text-[11px] font-['Cinzel'] font-bold text-amber-200">
                  <span>Game Menu</span>
                  <span className="font-mono text-[10px] text-[#E0BA68]">{roomId}</span>
                </div>
                <button
                  onClick={() => { setMenuOpen(false); setDrawer('ATLAS'); }}
                  className="flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-[#EBE5D8] hover:bg-white/8 transition-colors"
                >
                  <MapIcon className="h-3.5 w-3.5 text-[#E5B24C]" />
                  <span>World Atlas (G)</span>
                </button>
                <button
                  onClick={() => { setMenuOpen(false); setDrawer('CHARACTER'); }}
                  className="flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-[#EBE5D8] hover:bg-white/8 transition-colors"
                >
                  <UserCheck className="h-3.5 w-3.5 text-[#E5B24C]" />
                  <span>Character Sheet (H)</span>
                </button>
                <button
                  onClick={() => { setMenuOpen(false); setDrawer('SKILLS'); }}
                  className="flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-[#EBE5D8] hover:bg-white/8 transition-colors"
                >
                  <BookOpen className="h-3.5 w-3.5 text-[#E5B24C]" />
                  <span>Skills &amp; Magic (K)</span>
                </button>
                <button
                  onClick={() => { setMenuOpen(false); setDrawer('INVENTORY'); }}
                  className="flex items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-[#EBE5D8] hover:bg-white/8 transition-colors"
                >
                  <span className="flex items-center gap-2">
                    <Backpack className="h-3.5 w-3.5 text-[#E5B24C]" />
                    <span>Backpack (I)</span>
                  </span>
                  <span className="font-mono text-[10px] text-[#9FA7B5]">{packUsed}/{packCap}</span>
                </button>
                <button
                  onClick={() => { setMenuOpen(false); setDrawer('CRAFT'); }}
                  className="flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-[#EBE5D8] hover:bg-white/8 transition-colors"
                >
                  <Hammer className="h-3.5 w-3.5 text-[#E5B24C]" />
                  <span>Crafting &amp; Vendor (C)</span>
                </button>
                <button
                  onClick={() => { setMenuOpen(false); setDrawer('HOMESTEAD'); }}
                  className="flex items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-[#EBE5D8] hover:bg-white/8 transition-colors"
                >
                  <span className="flex items-center gap-2">
                    <Home className="h-3.5 w-3.5 text-[#34d399]" />
                    <span>Homestead ({formatKeyCode(keybinds.homestead)})</span>
                  </span>
                  <span className="font-mono text-[10px] text-[#34d399]">T{homestead.tier}</span>
                </button>
                <button
                  onClick={() => { setMenuOpen(false); setMarketplaceOpen(true); }}
                  className="flex items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-[#EBE5D8] hover:bg-white/8 transition-colors"
                >
                  <span className="flex items-center gap-2">
                    <ShoppingBag className="h-3.5 w-3.5 text-[#E5B24C]" />
                    <span>Marketplace ({formatKeyCode(keybinds.marketplace)})</span>
                  </span>
                  {marketEscrowGold > 0 ? (
                    <span className="font-mono text-[10px] font-bold text-[#34d399]">+{marketEscrowGold}g</span>
                  ) : (
                    <span className="font-mono text-[10px] text-[#9FA7B5]">{marketListings.length}</span>
                  )}
                </button>
                <button
                  onClick={() => { setMenuOpen(false); setDrawer('PARTY'); }}
                  className="flex items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-[#EBE5D8] hover:bg-white/8 transition-colors"
                >
                  <span className="flex items-center gap-2">
                    <Users className="h-3.5 w-3.5 text-[#E5B24C]" />
                    <span>Party &amp; Shards (P)</span>
                  </span>
                  <span className="font-mono text-[10px] text-[#38BDF8]">{remotePlayers.length || 1} online</span>
                </button>
                <button
                  onClick={() => { setMenuOpen(false); setDrawer('GUIDE'); }}
                  className="flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-[#EBE5D8] hover:bg-white/8 transition-colors"
                >
                  <Compass className="h-3.5 w-3.5 text-[#E5B24C]" />
                  <span>Adventures Codex (J)</span>
                </button>
                <button
                  onClick={() => { setMenuOpen(false); setHudCustomizerOpen(true); }}
                  className="flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-[#EBE5D8] hover:bg-white/8 transition-colors"
                >
                  <Sliders className="h-3.5 w-3.5 text-[#7DD3FC]" />
                  <span>HUD, 3D &amp; Keybinds</span>
                </button>
                <div className="my-1 h-px bg-white/10" />
                {zone === 'TOWN' && (
                  <button
                    onClick={cycleTimeMode}
                    className="flex items-center justify-between rounded-lg px-2.5 py-1.5 text-left hover:bg-white/8 transition-colors"
                  >
                    <span className="flex items-center gap-2 text-[#EBE5D8]">
                      {timeMode === 'NIGHT' ? <Moon className="h-3.5 w-3.5 text-[#E0BA68]" /> : <Sun className="h-3.5 w-3.5 text-[#E0BA68]" />}
                      Lighting
                    </span>
                    <span className="font-mono text-[10.5px] text-[#9FA7B5]">{timeMode}</span>
                  </button>
                )}
                <button
                  onClick={() => setShowJoystick((s) => !s)}
                  className="flex items-center justify-between rounded-lg px-2.5 py-1.5 text-left hover:bg-white/8 transition-colors"
                >
                  <span className="flex items-center gap-2 text-[#EBE5D8]">
                    <Gamepad2 className="h-3.5 w-3.5 text-[#9FA7B5]" />
                    Touch Joystick
                  </span>
                  <span className={`font-mono text-[10.5px] ${showJoystick ? 'text-[#6CC490]' : 'text-[#9FA7B5]'}`}>
                    {showJoystick ? 'On' : 'Off'}
                  </span>
                </button>
                <button
                  onClick={() => { soundEngine.muted = !muted; setMuted(!muted); }}
                  className="flex items-center justify-between rounded-lg px-2.5 py-1.5 text-left hover:bg-white/8 transition-colors"
                >
                  <span className="flex items-center gap-2 text-[#EBE5D8]">
                    {muted ? <VolumeX className="h-3.5 w-3.5 text-[#9FA7B5]" /> : <Volume2 className="h-3.5 w-3.5 text-[#9FA7B5]" />}
                    Master Audio
                  </span>
                  <span className="font-mono text-[10.5px] text-[#9FA7B5]">{muted ? 'Muted' : 'On'}</span>
                </button>
                <button
                  onClick={() => setAmbientEnabled((a) => !a)}
                  className="flex items-center justify-between rounded-lg px-2.5 py-1.5 text-left hover:bg-white/8 transition-colors"
                >
                  <span className="flex items-center gap-2 text-[#EBE5D8]">
                    <Wind className="h-3.5 w-3.5 text-[#9FA7B5]" />
                    Ambient Sound
                  </span>
                  <span className={`font-mono text-[10.5px] ${ambientEnabled ? 'text-[#6CC490]' : 'text-[#9FA7B5]'}`}>
                    {ambientEnabled ? 'On' : 'Off'}
                  </span>
                </button>
                <button
                  onClick={() => setMusicEnabled((m) => !m)}
                  className="flex items-center justify-between rounded-lg px-2.5 py-1.5 text-left hover:bg-white/8 transition-colors"
                >
                  <span className="flex items-center gap-2 text-[#EBE5D8]">
                    <Music className="h-3.5 w-3.5 text-[#9FA7B5]" />
                    Lute Music
                  </span>
                  <span className={`font-mono text-[10.5px] ${musicEnabled ? 'text-[#6CC490]' : 'text-[#9FA7B5]'}`}>
                    {musicEnabled ? 'On' : 'Off'}
                  </span>
                </button>
                <button
                  onClick={() => setVoiceEnabled((v) => !v)}
                  className="flex items-center justify-between rounded-lg px-2.5 py-1.5 text-left hover:bg-white/8 transition-colors"
                >
                  <span className="flex items-center gap-2 text-[#EBE5D8]">
                    <Mic className="h-3.5 w-3.5 text-[#9FA7B5]" />
                    Combat Voices
                  </span>
                  <span className={`font-mono text-[10.5px] ${voiceEnabled ? 'text-[#6CC490]' : 'text-[#9FA7B5]'}`}>
                    {voiceEnabled ? 'On' : 'Off'}
                  </span>
                </button>
                <button
                  onClick={() => { setMenuOpen(false); setDrawer(null); setIsCustomizing(true); setPhase('TITLE'); }}
                  className="flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-[#EBE5D8] hover:bg-white/8 transition-colors"
                >
                  <UserPlus className="h-3.5 w-3.5 text-[#E0BA68]" />
                  <span>New Character</span>
                </button>
                <div className="my-0.5 h-px bg-white/8" />
                {user ? (
                  <button
                    onClick={() => { setMenuOpen(false); signOutUser().catch(() => {}); }}
                    className="flex items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-[#6CC490] hover:bg-white/8 transition-colors"
                  >
                    <span className="flex items-center gap-2 truncate">
                      <LogOut className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">{user.email || 'Cloud Saved'}</span>
                    </span>
                    <span className="text-[10.5px] text-[#9FA7B5]">Sign out</span>
                  </button>
                ) : (
                  <button
                    onClick={() => { setMenuOpen(false); handleSignIn(); }}
                    className="flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-[#E0BA68] hover:bg-white/8 transition-colors"
                  >
                    <LogIn className="h-3.5 w-3.5" />
                    <span>Sign in for Cloud Save</span>
                  </button>
                )}
              </div>
            )}
            <button
              onClick={() => setMenuOpen((o) => !o)}
              title="Game Menu"
              aria-label="Game Menu"
              className="hud-btn flex items-center gap-2 rounded-2xl px-4 py-2.5 font-['Cinzel'] text-xs font-bold text-amber-200 shadow-2xl border border-amber-500/50 bg-[#0e131d]/95 hover:border-amber-400"
            >
              <MoreHorizontal className="h-4 w-4 text-amber-400" />
              <span>Menu</span>
            </button>
          </div>

          {showLeaderboardModal && (
            <LeaderboardModal
              currentFloor={floor}
              highestFloor={profile.highestFloor}
              playerName={profile.name}
              roomId={roomId}
              dungeonSites={dungeonSites}
              remotePlayers={remotePlayers}
              onClose={() => setShowLeaderboardModal(false)}
            />
          )}

          {marketplaceOpen && (
            <MarketplaceModal
              profile={profile}
              listings={marketListings}
              history={marketHistory}
              escrowGold={marketEscrowGold}
              onlinePlayers={remotePlayers}
              selfId={wsConnected ? selfId : (user?.uid ?? null)}
              connected={wsConnected || Boolean(user)}
              onClose={() => setMarketplaceOpen(false)}
              onListItem={handleMarketListItem}
              onBuyListing={handleMarketBuyListing}
              onCancelListing={handleMarketCancelListing}
              onClaimEscrow={handleMarketClaimEscrow}
              onRequestDirectTrade={(pid) => {
                sendWs({ type: 'trade:request', targetPlayerId: pid });
                setMarketplaceOpen(false);
                showToast('Direct trade invite sent.');
              }}
            />
          )}

          {hudCustomizerOpen && (
            <HudCustomizerModal
              hudConfig={hudConfig}
              keybinds={keybinds}
              appearance={appearance}
              cloakColor={profile.cloakColor}
              onUpdateHudConfig={(next) => {
                setHudConfig(next);
                saveHudConfig(next);
              }}
              onUpdateKeybinds={(next) => {
                setKeybinds(next);
                saveKeybinds(next);
              }}
              onUpdateAppearance={(next) => {
                setAppearance(next);
                appearanceRef.current = next;
                saveHeroAppearance(next);
                scheduleCloudSave(profileRef.current);
              }}
              onUpdateCloakColor={(hex) => {
                mutateProfile((prev) => ({ ...prev, cloakColor: hex }));
              }}
              onClose={() => setHudCustomizerOpen(false)}
            />
          )}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <GameApp />
    </ErrorBoundary>
  );
}
