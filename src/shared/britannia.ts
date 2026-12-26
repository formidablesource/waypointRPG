import type { HeroHairStyle } from './protocol.ts';
import type {
  HeroBackStyle,
  HeroBeardStyle,
  HeroBuildStyle,
  HeroHeadwearStyle,
  HeroMoveStyle,
} from './assetPlaces.ts';
import {
  aggregateEquipmentMods,
  computeEffectiveWeaponStats,
  rollRandomItemMods,
  type AggregatedModTotals,
  type ItemModEntry,
  type WeaponBaseStats,
} from './itemMods.ts';

export * from './itemMods.ts';

export const SINGLE_SKILL_CAP = 1000;
export const COMBINED_SKILL_CAP = 7000;
export const PRACTICE_DRILL_CAP = 600;
export const STARTING_TEMPLATE_CAP = 2000;
export const STARTING_SKILL_MAX_EACH = 500;
export const AUTO_SWING_INTERVAL = 1.65;
export const PASSIVE_MEDITATION_INTERVAL = 3.2;
export const ACTIVE_MEDITATION_COOLDOWN = 4.0;
export const BASE_PACK_CAPACITY = 30;
export const MAX_PACK_CAPACITY = 50;
export const PACK_UPGRADE_STEP = 5;

export function getPackUpgradeCost(currentCap: number): number | null {
  if (currentCap >= MAX_PACK_CAPACITY) return null;
  if (currentCap < 35) return 200;
  if (currentCap < 40) return 350;
  if (currentCap < 45) return 550;
  return 800;
}

export function getPackUsedSlots(profile: Pick<AdventurerProfile, 'inventory' | 'equipment'>): number {
  const eqIds = new Set(Object.values(profile.equipment).filter(Boolean));
  return profile.inventory.reduce((n, item) => (eqIds.has(item.id) ? n : n + 1), 0);
}

export type SkillCategory = 'COMBAT' | 'MAGIC' | 'COMPANIONS' | 'WILDERNESS' | 'TRADE' | 'THIEVERY';
export type SkillLockMode = 'UP' | 'DOWN' | 'LOCKED';
export type EquipSlot =
  | 'HELM'
  | 'NECK'
  | 'CLOAK'
  | 'CHEST'
  | 'MAIN_HAND'
  | 'OFF_HAND'
  | 'HANDS'
  | 'FEET';
export type Notoriety = 'SPIRIT' | 'MURDERER' | 'CRIMINAL' | 'INNOCENT';
export type VirtueKey = 'COMPASSION' | 'HONESTY' | 'VALOR' | 'SACRIFICE';

export type SkillKey =
  | 'alchemy'
  | 'animal_lore'
  | 'animal_taming'
  | 'archery'
  | 'armslore'
  | 'bardic_skills'
  | 'begging'
  | 'blacksmithing'
  | 'bowcraft_fletching'
  | 'bushido'
  | 'camping'
  | 'carpentry'
  | 'cartography'
  | 'chivalry'
  | 'cooking'
  | 'detect_hidden'
  | 'fishing'
  | 'focus'
  | 'forensic_evaluation'
  | 'healing'
  | 'herding'
  | 'hiding'
  | 'imbuing'
  | 'inscription'
  | 'lockpicking'
  | 'lumberjacking'
  | 'magery_eval_med'
  | 'melee_fighting'
  | 'mining'
  | 'mysticism'
  | 'necromancy_spirit_speak'
  | 'ninjitsu'
  | 'parry'
  | 'poisoning'
  | 'remove_trap'
  | 'resisting_spells'
  | 'skill_masteries'
  | 'snooping'
  | 'spellweaving'
  | 'stealing'
  | 'stealth'
  | 'tailoring'
  | 'throwing'
  | 'tinkering'
  | 'tracking'
  | 'veterinary';

export type TradeCraftSkillKey =
  | 'blacksmithing'
  | 'tailoring'
  | 'carpentry'
  | 'alchemy'
  | 'cooking'
  | 'bowcraft_fletching'
  | 'inscription'
  | 'tinkering';

export type StationKind = 'NONE' | 'FORGE' | 'HEARTH';

export type AbilityId =
  | 'basic_strike'
  | 'parry_bash'
  | 'vas_flam'
  | 'flame_strike'
  | 'greater_heal'
  | 'bushido_cleave'
  | 'chivalry_strike'
  | 'necromancy_wither'
  | 'ninjitsu_dash'
  | 'archery_volley'
  | 'throwing_glaive'
  | 'bardic_provoke'
  | 'spellweaving_burst'
  | 'poison_strike';

export type DamageType = 'PHYSICAL' | 'FIRE' | 'ARCANE' | 'NECRO' | 'POISON' | 'HOLY' | 'HEAL';

export interface AbilityDef {
  id: AbilityId;
  label: string;
  shortLabel: string;
  skillKey: SkillKey;
  secondarySkillKey?: SkillKey;
  manaCost: number;
  staminaCost: number;
  cooldownSec: number;
  range: number;
  basePower: number;
  kind: 'MELEE' | 'AOE_SELF' | 'PROJECTILE' | 'AOE_CURSOR' | 'HEAL' | 'DASH' | 'BUFF';
  damageType: DamageType;
  colorHex: string;
  description: string;
}

export const ABILITIES: Record<AbilityId, AbilityDef> = {
  basic_strike: {
    id: 'basic_strike',
    label: 'Basic Strike',
    shortLabel: 'Strike',
    skillKey: 'melee_fighting',
    secondarySkillKey: 'armslore',
    manaCost: 0,
    staminaCost: 0,
    cooldownSec: 0.45,
    range: 2.8,
    basePower: 10,
    kind: 'MELEE',
    damageType: 'PHYSICAL',
    colorHex: '#F4EFE2',
    description: 'Primary weapon swing aimed at targeted enemy.',
  },
  parry_bash: {
    id: 'parry_bash',
    label: 'Parry Bash',
    shortLabel: 'Bash',
    skillKey: 'melee_fighting',
    secondarySkillKey: 'parry',
    manaCost: 0,
    staminaCost: 10,
    cooldownSec: 2.8,
    range: 3.1,
    basePower: 18,
    kind: 'MELEE',
    damageType: 'PHYSICAL',
    colorHex: '#E5B24C',
    description: 'Heavy shield-assisted melee blow. Trains Melee Fighting & Parry.',
  },
  vas_flam: {
    id: 'vas_flam',
    label: 'Vas Flam',
    shortLabel: 'Vas Flam',
    skillKey: 'magery_eval_med',
    secondarySkillKey: 'focus',
    manaCost: 10,
    staminaCost: 0,
    cooldownSec: 1.4,
    range: 13.0,
    basePower: 17,
    kind: 'PROJECTILE',
    damageType: 'FIRE',
    colorHex: '#FB923C',
    description: 'Launch a blazing fireball directly toward the cursor.',
  },
  flame_strike: {
    id: 'flame_strike',
    label: 'Flame Strike',
    shortLabel: 'F. Strike',
    skillKey: 'magery_eval_med',
    secondarySkillKey: 'inscription',
    manaCost: 18,
    staminaCost: 0,
    cooldownSec: 4.8,
    range: 12.0,
    basePower: 34,
    kind: 'AOE_CURSOR',
    damageType: 'FIRE',
    colorHex: '#F97316',
    description: 'Call down a scorching pillar of fire at the cursor.',
  },
  greater_heal: {
    id: 'greater_heal',
    label: 'Greater Heal',
    shortLabel: 'Heal',
    skillKey: 'healing',
    secondarySkillKey: 'magery_eval_med',
    manaCost: 12,
    staminaCost: 0,
    cooldownSec: 3.2,
    range: 0,
    basePower: 26,
    kind: 'HEAL',
    damageType: 'HEAL',
    colorHex: '#4ADE80',
    description: 'Restore health scaled by Healing and Magery.',
  },
  bushido_cleave: {
    id: 'bushido_cleave',
    label: 'Bushido Cleave',
    shortLabel: 'Cleave',
    skillKey: 'bushido',
    secondarySkillKey: 'melee_fighting',
    manaCost: 4,
    staminaCost: 14,
    cooldownSec: 3.6,
    range: 3.8,
    basePower: 24,
    kind: 'AOE_SELF',
    damageType: 'PHYSICAL',
    colorHex: '#FACC15',
    description: 'Whirling 360° blade sweep hitting all nearby enemies.',
  },
  chivalry_strike: {
    id: 'chivalry_strike',
    label: 'Sacred Strike',
    shortLabel: 'Sacred',
    skillKey: 'chivalry',
    secondarySkillKey: 'melee_fighting',
    manaCost: 10,
    staminaCost: 8,
    cooldownSec: 4.2,
    range: 4.5,
    basePower: 28,
    kind: 'AOE_SELF',
    damageType: 'HOLY',
    colorHex: '#FEF08A',
    description: 'Radiant consecrated wave striking foes and restoring 8 HP.',
  },
  necromancy_wither: {
    id: 'necromancy_wither',
    label: 'Wither',
    shortLabel: 'Wither',
    skillKey: 'necromancy_spirit_speak',
    secondarySkillKey: 'resisting_spells',
    manaCost: 14,
    staminaCost: 0,
    cooldownSec: 4.5,
    range: 10.5,
    basePower: 29,
    kind: 'AOE_CURSOR',
    damageType: 'NECRO',
    colorHex: '#A78BFA',
    description: 'Necromantic frost ring blasting enemies at the cursor.',
  },
  ninjitsu_dash: {
    id: 'ninjitsu_dash',
    label: 'Shadow Dash',
    shortLabel: 'Dash',
    skillKey: 'ninjitsu',
    secondarySkillKey: 'stealth',
    manaCost: 6,
    staminaCost: 14,
    cooldownSec: 2.6,
    range: 6.5,
    basePower: 18,
    kind: 'DASH',
    damageType: 'PHYSICAL',
    colorHex: '#818CF8',
    description: 'Shadow-step toward the cursor with brief invulnerability.',
  },
  archery_volley: {
    id: 'archery_volley',
    label: 'Archery Volley',
    shortLabel: 'Volley',
    skillKey: 'archery',
    secondarySkillKey: 'bowcraft_fletching',
    manaCost: 0,
    staminaCost: 8,
    cooldownSec: 1.5,
    range: 14.0,
    basePower: 19,
    kind: 'PROJECTILE',
    damageType: 'PHYSICAL',
    colorHex: '#86EFAC',
    description: 'Fire a swift arrow straight toward the cursor.',
  },
  throwing_glaive: {
    id: 'throwing_glaive',
    label: 'Throwing Glaive',
    shortLabel: 'Glaive',
    skillKey: 'throwing',
    secondarySkillKey: 'armslore',
    manaCost: 0,
    staminaCost: 7,
    cooldownSec: 1.6,
    range: 12.5,
    basePower: 18,
    kind: 'PROJECTILE',
    damageType: 'PHYSICAL',
    colorHex: '#CBD5E1',
    description: 'Hurl a spinning steel blade at the cursor.',
  },
  bardic_provoke: {
    id: 'bardic_provoke',
    label: 'Discordant Chord',
    shortLabel: 'Chord',
    skillKey: 'bardic_skills',
    secondarySkillKey: 'focus',
    manaCost: 9,
    staminaCost: 0,
    cooldownSec: 4.0,
    range: 10.0,
    basePower: 21,
    kind: 'AOE_CURSOR',
    damageType: 'ARCANE',
    colorHex: '#F472B6',
    description: 'Resonant chord disrupting and damaging clustered enemies.',
  },
  spellweaving_burst: {
    id: 'spellweaving_burst',
    label: 'Arcane Burst',
    shortLabel: 'Arcane',
    skillKey: 'spellweaving',
    secondarySkillKey: 'magery_eval_med',
    manaCost: 14,
    staminaCost: 0,
    cooldownSec: 3.4,
    range: 12.0,
    basePower: 26,
    kind: 'PROJECTILE',
    damageType: 'ARCANE',
    colorHex: '#38BDF8',
    description: 'Woven arcane lance darting toward the cursor.',
  },
  poison_strike: {
    id: 'poison_strike',
    label: 'Venom Strike',
    shortLabel: 'Venom',
    skillKey: 'poisoning',
    secondarySkillKey: 'melee_fighting',
    manaCost: 6,
    staminaCost: 8,
    cooldownSec: 3.2,
    range: 3.2,
    basePower: 22,
    kind: 'MELEE',
    damageType: 'POISON',
    colorHex: '#84CC16',
    description: 'Envenomed blow piercing enemy armor.',
  },
};

export const ABILITY_LIST: AbilityDef[] = Object.values(ABILITIES);

export interface SkillDefinition {
  skillKey: SkillKey;
  displayName: string;
  category: SkillCategory;
  titleNoun: string;
  coreHighlight?: boolean;
  role: string;
}

export interface SkillEntry {
  skillKey: SkillKey;
  displayName: string;
  category: SkillCategory;
  valueTenths: number;
  lockMode: SkillLockMode;
  uses: number;
  titleNoun: string;
  coreHighlight?: boolean;
}

export type ItemRarity = 'COMMON' | 'MAGIC' | 'RARE' | 'EPIC';
export type ItemKind =
  | 'WEAPON'
  | 'ARMOR'
  | 'CLOAK'
  | 'CONSUMABLE'
  | 'MATERIAL'
  | 'TREAT'
  | 'TOOL'
  | 'FURNITURE'
  | 'SCROLL';

export interface InventoryItem {
  id: string;
  templateId: string;
  name: string;
  kind: ItemKind;
  rarity: ItemRarity;
  slot?: EquipSlot;
  powerBonus: number;
  wardBonus?: number;
  healAmount?: number;
  manaAmount?: number;
  staminaAmount?: number;
  quantity: number;
  goldValue: number;
  description: string;
  toolForSkill?: TradeCraftSkillKey;
  isExceptional?: boolean;
  craftedBy?: string;
  maxDurability?: number;
  scrollAbility?: AbilityId;
  weaponStats?: WeaponBaseStats;
  mods?: ItemModEntry[];
}

export interface PaperdollStats {
  totalArmorRating: number;
  weaponAttack: number;
  cloakWard: number;
  equippedCount: number;
  avgDurability: number;
  mods: AggregatedModTotals;
}

export interface VirtueQuest {
  key: VirtueKey;
  name: string;
  rank: number;
  progress: number;
  target: number;
  shrineCooldownUntil: number;
  bonusLabel: string;
}

export interface TamedCompanion {
  id: string;
  species: string;
  name: string;
  powerBonus: number;
  colorHex: string;
}

export interface HotbarBindings {
  lmb: AbilityId;
  rmb: AbilityId;
  slots: [AbilityId, AbilityId, AbilityId, AbilityId, AbilityId];
}

export interface AdventurerProfile {
  name: string;
  templateId?: string;
  homeTownId?: string;
  cloakColor?: string;
  hp: number;
  maxHp: number;
  mana: number;
  maxMana: number;
  stamina: number;
  maxStamina: number;
  gold: number;
  bankGold: number;
  ghostMode: boolean;
  feluccaPvp: boolean;
  murderCounts: number;
  totalSkillTenths: number;
  highestFloor: number;
  weaponDurability: number;
  armorDurability: number;
  skills: Record<SkillKey, SkillEntry>;
  equipment: Partial<Record<EquipSlot, string>>;
  inventory: InventoryItem[];
  virtues: Record<VirtueKey, VirtueQuest>;
  companions: TamedCompanion[];
  hotbar: HotbarBindings;
  packCapacity?: number;
}

export interface SkillAdvanceResult {
  skillKey: SkillKey;
  displayName: string;
  gainedTenths: number;
  newValueTenths: number;
  swappedFromKey?: SkillKey;
  swappedFromName?: string;
  blockedByCap: boolean;
  lockedOrCapped: boolean;
}

export interface CraftingRecipe {
  id: string;
  name: string;
  tradeSkill: TradeCraftSkillKey;
  requiredStation: StationKind;
  minSkillTenths: number;
  ingredients: { templateId: string; label: string; qty: number }[];
  output: Omit<InventoryItem, 'id' | 'quantity'>;
  outputQty?: number;
  canBeExceptional?: boolean;
}

export interface BuildTemplate {
  id: string;
  name: string;
  tagline: string;
  skills: Partial<Record<SkillKey, number>>; // tenths summing to EXACTLY 2000
  hotbar: HotbarBindings;
  starterTools: string[];
}

export const EQUIP_SLOTS: EquipSlot[] = [
  'HELM',
  'NECK',
  'CLOAK',
  'CHEST',
  'MAIN_HAND',
  'OFF_HAND',
  'HANDS',
  'FEET',
];

/** Exact verbatim 46-skill catalog matching user specification. */
export const BRITANNIA_SKILLS: SkillDefinition[] = [
  { skillKey: 'alchemy', displayName: 'Alchemy', category: 'TRADE', titleNoun: 'Alchemist', role: 'Potions, elixirs & reagents (Mortar and pestle)' },
  { skillKey: 'animal_lore', displayName: 'Animal Lore', category: 'COMPANIONS', titleNoun: 'Druid', role: 'Companion strength & care knowledge' },
  { skillKey: 'animal_taming', displayName: 'Animal Taming', category: 'COMPANIONS', titleNoun: 'Tamer', coreHighlight: true, role: 'Tame wild creatures into loyal allies' },
  { skillKey: 'archery', displayName: 'Archery', category: 'COMBAT', titleNoun: 'Archer', role: 'Bow volleys & ranged precision' },
  { skillKey: 'armslore', displayName: 'Armslore', category: 'COMBAT', titleNoun: 'Arms Master', role: 'Weapon/armor inspection & durability insight' },
  { skillKey: 'bardic_skills', displayName: 'Bardic Skills', category: 'WILDERNESS', titleNoun: 'Bard', role: 'Discordant Chord & crowd disruption' },
  { skillKey: 'begging', displayName: 'Begging', category: 'THIEVERY', titleNoun: 'Mendicant', role: 'Charming townsfolk for coin' },
  { skillKey: 'blacksmithing', displayName: 'Blacksmithing', category: 'TRADE', titleNoun: 'Blacksmith', role: 'Metal weapons & armor (Smith’s hammer/tongs + Forge)' },
  { skillKey: 'bowcraft_fletching', displayName: 'Bowcraft and Fletching', category: 'TRADE', titleNoun: 'Fletcher', role: 'Bows, arrows & bolts (Fletcher’s tools)' },
  { skillKey: 'bushido', displayName: 'Bushido', category: 'COMBAT', titleNoun: 'Samurai', role: 'Bushido Cleave & disciplined strikes' },
  { skillKey: 'camping', displayName: 'Camping', category: 'WILDERNESS', titleNoun: 'Scout', role: 'Safe rests & overland recovery' },
  { skillKey: 'carpentry', displayName: 'Carpentry', category: 'TRADE', titleNoun: 'Carpenter', role: 'Furniture & wooden shields (Saw)' },
  { skillKey: 'cartography', displayName: 'Cartography', category: 'WILDERNESS', titleNoun: 'Cartographer', role: 'Dungeon charting & treasure maps' },
  { skillKey: 'chivalry', displayName: 'Chivalry', category: 'COMBAT', titleNoun: 'Paladin', role: 'Sacred Strike & radiant healing' },
  { skillKey: 'cooking', displayName: 'Cooking', category: 'TRADE', titleNoun: 'Chef', role: 'Hearty food rations (Cooking tools + Hearth)' },
  { skillKey: 'detect_hidden', displayName: 'Detect Hidden', category: 'WILDERNESS', titleNoun: 'Seeker', role: 'Reveal concealed traps & foes' },
  { skillKey: 'fishing', displayName: 'Fishing', category: 'WILDERNESS', titleNoun: 'Fisher', role: 'Coastal shoal harvesting' },
  { skillKey: 'focus', displayName: 'Focus', category: 'MAGIC', titleNoun: 'Focused', coreHighlight: true, role: 'Passive stamina & mana regeneration' },
  { skillKey: 'forensic_evaluation', displayName: 'Forensic Evaluation', category: 'WILDERNESS', titleNoun: 'Investigator', role: 'Analyze corpses & poison trails' },
  { skillKey: 'healing', displayName: 'Healing', category: 'COMPANIONS', titleNoun: 'Healer', role: 'Greater Heal potency & recovery' },
  { skillKey: 'herding', displayName: 'Herding', category: 'COMPANIONS', titleNoun: 'Shepherd', role: 'Guide wild herds & pack animals' },
  { skillKey: 'hiding', displayName: 'Hiding', category: 'THIEVERY', titleNoun: 'Shadow', role: 'Slip from enemy sightlines' },
  { skillKey: 'imbuing', displayName: 'Imbuing', category: 'MAGIC', titleNoun: 'Artificer', role: 'Infuse gear with magical properties' },
  { skillKey: 'inscription', displayName: 'Inscription', category: 'MAGIC', titleNoun: 'Scribe', role: 'Spell scrolls & runebooks (Scribe’s pen)' },
  { skillKey: 'lockpicking', displayName: 'Lockpicking', category: 'THIEVERY', titleNoun: 'Lockpick', role: 'Open locked dungeon chests' },
  { skillKey: 'lumberjacking', displayName: 'Lumberjacking', category: 'WILDERNESS', titleNoun: 'Lumberjack', role: 'Harvest oak timber logs' },
  { skillKey: 'magery_eval_med', displayName: 'Magery, Evaluate Intelligence and Meditation', category: 'MAGIC', titleNoun: 'Mage', coreHighlight: true, role: 'Spell power, arcane drills & mana focus' },
  { skillKey: 'melee_fighting', displayName: 'Melee Fighting', category: 'COMBAT', titleNoun: 'Warrior', coreHighlight: true, role: 'Primary weapon strikes & Parry Bash' },
  { skillKey: 'mining', displayName: 'Mining', category: 'WILDERNESS', titleNoun: 'Miner', role: 'Extract iron ore from veins' },
  { skillKey: 'mysticism', displayName: 'Mysticism', category: 'MAGIC', titleNoun: 'Mystic', role: 'Primordial arcane forces' },
  { skillKey: 'necromancy_spirit_speak', displayName: 'Necromancy and Spirit Speak', category: 'MAGIC', titleNoun: 'Necromancer', role: 'Wither blasts & spirit communion' },
  { skillKey: 'ninjitsu', displayName: 'Ninjitsu', category: 'COMBAT', titleNoun: 'Ninja', role: 'Shadow Dash & swift evasions' },
  { skillKey: 'parry', displayName: 'Parry', category: 'COMBAT', titleNoun: 'Shieldbearer', coreHighlight: true, role: 'Physical damage mitigation & dodge timing' },
  { skillKey: 'poisoning', displayName: 'Poisoning', category: 'COMBAT', titleNoun: 'Assassin', role: 'Venom Strike & toxic blades' },
  { skillKey: 'remove_trap', displayName: 'Remove Trap', category: 'THIEVERY', titleNoun: 'Disarmer', role: 'Disarm dungeon snare chests' },
  { skillKey: 'resisting_spells', displayName: 'Resisting Spells', category: 'MAGIC', titleNoun: 'Warder', coreHighlight: true, role: 'Reduce incoming magic & boss-slam damage' },
  { skillKey: 'skill_masteries', displayName: 'Skill Masteries', category: 'MAGIC', titleNoun: 'Master', role: 'Apex passive bonuses at Grandmaster' },
  { skillKey: 'snooping', displayName: 'Snooping', category: 'THIEVERY', titleNoun: 'Pickpocket', role: 'Peek into secured packs' },
  { skillKey: 'spellweaving', displayName: 'Spellweaving', category: 'MAGIC', titleNoun: 'Spellweaver', role: 'Arcane Burst & woven enchantments' },
  { skillKey: 'stealing', displayName: 'Stealing', category: 'THIEVERY', titleNoun: 'Thief', role: 'Acquire rare unattended goods' },
  { skillKey: 'stealth', displayName: 'Stealth', category: 'THIEVERY', titleNoun: 'Stalker', role: 'Move unseen across chambers' },
  { skillKey: 'tailoring', displayName: 'Tailoring', category: 'TRADE', titleNoun: 'Tailor', role: 'Clothing & leather armor (Sewing kit)' },
  { skillKey: 'throwing', displayName: 'Throwing', category: 'COMBAT', titleNoun: 'Skirmisher', role: 'Throwing Glaive ranged strikes' },
  { skillKey: 'tinkering', displayName: 'Tinkering', category: 'TRADE', titleNoun: 'Tinker', role: 'Tools, jewelry & devices (Tinker’s tools)' },
  { skillKey: 'tracking', displayName: 'Tracking', category: 'WILDERNESS', titleNoun: 'Ranger', role: 'Sense distant foes & beasts' },
  { skillKey: 'veterinary', displayName: 'Veterinary', category: 'COMPANIONS', titleNoun: 'Vet', role: 'Mend & strengthen tamed companions' },
];

export const CRAFT_TRADES: {
  skillKey: TradeCraftSkillKey;
  label: string;
  toolNames: string[];
  toolTemplateIds: string[];
  station: StationKind;
  stationLabel: string;
  products: string;
}[] = [
  { skillKey: 'blacksmithing', label: 'Blacksmithing', toolNames: ["Smith’s hammer", 'Tongs'], toolTemplateIds: ['smith_hammer', 'tongs'], station: 'FORGE', stationLabel: 'Forge & Anvil', products: 'Metal weapons & armor' },
  { skillKey: 'tailoring', label: 'Tailoring', toolNames: ['Sewing kit'], toolTemplateIds: ['sewing_kit'], station: 'NONE', stationLabel: 'No station required', products: 'Clothing & leather armor' },
  { skillKey: 'carpentry', label: 'Carpentry', toolNames: ['Saw'], toolTemplateIds: ['saw'], station: 'NONE', stationLabel: 'No station required', products: 'Furniture & wooden items' },
  { skillKey: 'alchemy', label: 'Alchemy', toolNames: ['Mortar and pestle'], toolTemplateIds: ['mortar_pestle'], station: 'NONE', stationLabel: 'No station required', products: 'Potions & elixirs' },
  { skillKey: 'cooking', label: 'Cooking', toolNames: ['Cooking tools'], toolTemplateIds: ['cooking_tools'], station: 'HEARTH', stationLabel: 'Cooking Hearth', products: 'Food & rations' },
  { skillKey: 'bowcraft_fletching', label: 'Bowcraft and Fletching', toolNames: ["Fletcher’s tools"], toolTemplateIds: ['fletcher_tools'], station: 'NONE', stationLabel: 'No station required', products: 'Bows, arrows & bolts' },
  { skillKey: 'inscription', label: 'Inscription', toolNames: ["Scribe’s pen"], toolTemplateIds: ['scribe_pen'], station: 'NONE', stationLabel: 'No station required', products: 'Spell scrolls & runebooks' },
  { skillKey: 'tinkering', label: 'Tinkering', toolNames: ["Tinker’s tools"], toolTemplateIds: ['tinker_tools'], station: 'NONE', stationLabel: 'No station required', products: 'Tools, jewelry & devices' },
];

export const ITEM_TEMPLATES: Record<string, Omit<InventoryItem, 'id' | 'quantity'>> = {
  // Trade Tools
  smith_hammer: { templateId: 'smith_hammer', name: "Smith’s hammer", kind: 'TOOL', rarity: 'COMMON', powerBonus: 0, goldValue: 22, toolForSkill: 'blacksmithing', description: 'Use to open Blacksmithing menu (requires Forge & Anvil).' },
  tongs: { templateId: 'tongs', name: 'Tongs', kind: 'TOOL', rarity: 'COMMON', powerBonus: 0, goldValue: 18, toolForSkill: 'blacksmithing', description: 'Use to open Blacksmithing menu (requires Forge & Anvil).' },
  sewing_kit: { templateId: 'sewing_kit', name: 'Sewing kit', kind: 'TOOL', rarity: 'COMMON', powerBonus: 0, goldValue: 18, toolForSkill: 'tailoring', description: 'Use to open Tailoring menu anywhere.' },
  saw: { templateId: 'saw', name: 'Saw', kind: 'TOOL', rarity: 'COMMON', powerBonus: 0, goldValue: 20, toolForSkill: 'carpentry', description: 'Use to open Carpentry menu anywhere.' },
  mortar_pestle: { templateId: 'mortar_pestle', name: 'Mortar and pestle', kind: 'TOOL', rarity: 'COMMON', powerBonus: 0, goldValue: 20, toolForSkill: 'alchemy', description: 'Use to open Alchemy menu anywhere.' },
  cooking_tools: { templateId: 'cooking_tools', name: 'Cooking tools', kind: 'TOOL', rarity: 'COMMON', powerBonus: 0, goldValue: 16, toolForSkill: 'cooking', description: 'Use to open Cooking menu (requires Cooking Hearth).' },
  fletcher_tools: { templateId: 'fletcher_tools', name: "Fletcher’s tools", kind: 'TOOL', rarity: 'COMMON', powerBonus: 0, goldValue: 18, toolForSkill: 'bowcraft_fletching', description: 'Use to open Bowcraft and Fletching menu.' },
  scribe_pen: { templateId: 'scribe_pen', name: "Scribe’s pen", kind: 'TOOL', rarity: 'COMMON', powerBonus: 0, goldValue: 22, toolForSkill: 'inscription', description: 'Use to open Inscription menu.' },
  tinker_tools: { templateId: 'tinker_tools', name: "Tinker’s tools", kind: 'TOOL', rarity: 'COMMON', powerBonus: 0, goldValue: 24, toolForSkill: 'tinkering', description: 'Use to open Tinkering menu to craft tools & jewelry.' },

  // Runic & Imbuing Tools for Profession Weapon Modding
  runic_smith_hammer: { templateId: 'runic_smith_hammer', name: "Runic Smith’s Hammer", kind: 'TOOL', rarity: 'RARE', powerBonus: 0, goldValue: 260, toolForSkill: 'blacksmithing', description: 'Runic forging hammer boosting Blacksmith weapon mod rolls (+15% intensity).' },
  runic_fletcher_tools: { templateId: 'runic_fletcher_tools', name: 'Runic Fletcher’s Kit', kind: 'TOOL', rarity: 'RARE', powerBonus: 0, goldValue: 250, toolForSkill: 'bowcraft_fletching', description: 'Runic bowyer tools boosting Bowcraft ranged weapon mod rolls (+15% intensity).' },
  runic_saw: { templateId: 'runic_saw', name: 'Runic Woodcarver’s Saw', kind: 'TOOL', rarity: 'RARE', powerBonus: 0, goldValue: 245, toolForSkill: 'carpentry', description: 'Runic carpenter saw boosting staff weapon mod rolls (+15% intensity).' },
  mod_imbuing_crystal: { templateId: 'mod_imbuing_crystal', name: 'Artificer Imbuing Crystal', kind: 'MATERIAL', rarity: 'RARE', powerBonus: 0, goldValue: 85, description: 'Crystalline catalyst enabling higher-tier UO weapon mod reforging.' },

  // Weapons: Swords, Daggers, Bows & Staves (with explicit UO Base Damage, Weapon Speed & Range)
  iron_broadsword: { templateId: 'iron_broadsword', name: 'Iron Broadsword', kind: 'WEAPON', rarity: 'COMMON', slot: 'MAIN_HAND', powerBonus: 10, goldValue: 45, maxDurability: 100, weaponStats: { baseDamageMin: 12, baseDamageMax: 16, swingSpeedSec: 2.75, range: 2.9, isRanged: false, crafterSkill: 'blacksmithing', weaponClass: 'SWORD', strReq: 30 }, description: 'Balanced forged blade for frontline dueling.' },
  steel_scimitar: { templateId: 'steel_scimitar', name: 'Steel Scimitar', kind: 'WEAPON', rarity: 'COMMON', slot: 'MAIN_HAND', powerBonus: 14, goldValue: 78, maxDurability: 100, weaponStats: { baseDamageMin: 14, baseDamageMax: 20, swingSpeedSec: 2.5, range: 2.8, isRanged: false, crafterSkill: 'blacksmithing', weaponClass: 'SWORD', strReq: 35 }, description: 'Curved steel blade weighted for brisk slashes.' },
  knightly_bastard_sword: { templateId: 'knightly_bastard_sword', name: 'Knightly Bastard Sword', kind: 'WEAPON', rarity: 'MAGIC', slot: 'MAIN_HAND', powerBonus: 18, goldValue: 135, maxDurability: 100, weaponStats: { baseDamageMin: 16, baseDamageMax: 24, swingSpeedSec: 3.0, range: 3.1, isRanged: false, crafterSkill: 'blacksmithing', weaponClass: 'SWORD', strReq: 45 }, description: 'Hand-and-a-half knight’s blade of tempered steel.' },
  runic_longsword: { templateId: 'runic_longsword', name: 'Runic Longsword', kind: 'WEAPON', rarity: 'RARE', slot: 'MAIN_HAND', powerBonus: 20, goldValue: 180, maxDurability: 100, weaponStats: { baseDamageMin: 18, baseDamageMax: 26, swingSpeedSec: 2.75, range: 3.1, isRanged: false, crafterSkill: 'blacksmithing', weaponClass: 'SWORD', strReq: 45 }, description: 'Etched blade humming with britannic steel.' },
  vanquishing_claymore: { templateId: 'vanquishing_claymore', name: 'Vanquishing Claymore', kind: 'WEAPON', rarity: 'EPIC', slot: 'MAIN_HAND', powerBonus: 32, goldValue: 420, maxDurability: 100, weaponStats: { baseDamageMin: 24, baseDamageMax: 38, swingSpeedSec: 3.75, range: 3.4, isRanged: false, crafterSkill: 'blacksmithing', weaponClass: 'SWORD', strReq: 70 }, description: 'Masterwork greatsword claimed from dungeon lords.' },

  iron_dagger: { templateId: 'iron_dagger', name: 'Iron Kryss Dagger', kind: 'WEAPON', rarity: 'COMMON', slot: 'MAIN_HAND', powerBonus: 9, goldValue: 38, maxDurability: 100, weaponStats: { baseDamageMin: 9, baseDamageMax: 13, swingSpeedSec: 2.0, range: 2.4, isRanged: false, crafterSkill: 'blacksmithing', weaponClass: 'DAGGER', strReq: 15 }, description: 'Lightweight thrusting dagger built for quick strikes.' },
  assassin_stiletto: { templateId: 'assassin_stiletto', name: 'Assassin’s Stiletto', kind: 'WEAPON', rarity: 'MAGIC', slot: 'MAIN_HAND', powerBonus: 15, wardBonus: 2, goldValue: 112, maxDurability: 100, weaponStats: { baseDamageMin: 12, baseDamageMax: 18, swingSpeedSec: 2.0, range: 2.5, isRanged: false, crafterSkill: 'blacksmithing', weaponClass: 'DAGGER', strReq: 20 }, description: 'Needle-point dagger favoring precision and stealth.' },
  shadowfang_kris: { templateId: 'shadowfang_kris', name: 'Shadowfang Kris', kind: 'WEAPON', rarity: 'RARE', slot: 'MAIN_HAND', powerBonus: 22, wardBonus: 3, goldValue: 225, maxDurability: 100, weaponStats: { baseDamageMin: 15, baseDamageMax: 22, swingSpeedSec: 2.0, range: 2.6, isRanged: false, crafterSkill: 'blacksmithing', weaponClass: 'DAGGER', strReq: 25 }, description: 'Wavy-bladed kris tempered for shadow stalkers.' },

  yew_shortbow: { templateId: 'yew_shortbow', name: 'Yew Shortbow', kind: 'WEAPON', rarity: 'COMMON', slot: 'MAIN_HAND', powerBonus: 10, goldValue: 44, maxDurability: 100, weaponStats: { baseDamageMin: 11, baseDamageMax: 16, swingSpeedSec: 2.5, range: 12.5, isRanged: true, crafterSkill: 'bowcraft_fletching', weaponClass: 'BOW', strReq: 25 }, description: 'Nimble yew recurve suited for swift scouting.' },
  ash_longbow: { templateId: 'ash_longbow', name: 'Ash Longbow', kind: 'WEAPON', rarity: 'COMMON', slot: 'MAIN_HAND', powerBonus: 12, goldValue: 58, maxDurability: 100, weaponStats: { baseDamageMin: 14, baseDamageMax: 21, swingSpeedSec: 3.0, range: 14.5, isRanged: true, crafterSkill: 'bowcraft_fletching', weaponClass: 'BOW', strReq: 35 }, description: 'Supple bow crafted for swift volleys.' },
  elven_composite_bow: { templateId: 'elven_composite_bow', name: 'Elven Composite Bow', kind: 'WEAPON', rarity: 'MAGIC', slot: 'MAIN_HAND', powerBonus: 19, goldValue: 145, maxDurability: 100, weaponStats: { baseDamageMin: 17, baseDamageMax: 26, swingSpeedSec: 3.0, range: 15.0, isRanged: true, crafterSkill: 'bowcraft_fletching', weaponClass: 'BOW', strReq: 45 }, description: 'Horn-laminated bow with crisp arrow velocity.' },
  windwhisper_warbow: { templateId: 'windwhisper_warbow', name: 'Windwhisper Warbow', kind: 'WEAPON', rarity: 'RARE', slot: 'MAIN_HAND', powerBonus: 27, wardBonus: 3, goldValue: 295, maxDurability: 100, weaponStats: { baseDamageMin: 21, baseDamageMax: 33, swingSpeedSec: 3.25, range: 16.5, isRanged: true, crafterSkill: 'bowcraft_fletching', weaponClass: 'BOW', strReq: 55 }, description: 'Masterwork warbow favored by veteran rangers.' },

  ash_quarterstaff: { templateId: 'ash_quarterstaff', name: 'Ash Quarterstaff', kind: 'WEAPON', rarity: 'COMMON', slot: 'MAIN_HAND', powerBonus: 9, wardBonus: 3, goldValue: 42, maxDurability: 100, weaponStats: { baseDamageMin: 10, baseDamageMax: 15, swingSpeedSec: 2.5, range: 3.1, isRanged: false, crafterSkill: 'carpentry', weaponClass: 'STAFF', strReq: 20 }, description: 'Balanced ash staff for initiates of the arcane.' },
  elderwood_staff: { templateId: 'elderwood_staff', name: 'Elderwood Rune Staff', kind: 'WEAPON', rarity: 'MAGIC', slot: 'MAIN_HAND', powerBonus: 15, wardBonus: 6, goldValue: 130, maxDurability: 100, weaponStats: { baseDamageMin: 13, baseDamageMax: 20, swingSpeedSec: 2.75, range: 3.2, isRanged: false, crafterSkill: 'carpentry', weaponClass: 'STAFF', strReq: 25 }, description: 'Carved elderwood staff topped with an arcane focus.' },
  arcane_battlestaff: { templateId: 'arcane_battlestaff', name: 'Arcane Battlestaff', kind: 'WEAPON', rarity: 'RARE', slot: 'MAIN_HAND', powerBonus: 21, wardBonus: 8, goldValue: 240, maxDurability: 100, weaponStats: { baseDamageMin: 16, baseDamageMax: 25, swingSpeedSec: 2.75, range: 3.3, isRanged: false, crafterSkill: 'carpentry', weaponClass: 'STAFF', strReq: 30 }, description: 'Runed battlestaff channeling high-circle magery.' },
  runed_archmage_staff: { templateId: 'runed_archmage_staff', name: 'Runed Archmage Staff', kind: 'WEAPON', rarity: 'EPIC', slot: 'MAIN_HAND', powerBonus: 28, wardBonus: 12, goldValue: 410, maxDurability: 100, weaponStats: { baseDamageMin: 20, baseDamageMax: 30, swingSpeedSec: 2.5, range: 3.4, isRanged: false, crafterSkill: 'carpentry', weaponClass: 'STAFF', strReq: 35 }, description: 'Starlight-bound archmage spire humming with mana.' },

  // Shields
  oak_kite_shield: { templateId: 'oak_kite_shield', name: 'Oak Kite Shield', kind: 'ARMOR', rarity: 'COMMON', slot: 'OFF_HAND', powerBonus: 6, goldValue: 35, maxDurability: 100, description: 'Iron-rimmed shield strengthening Parry.' },
  heater_steel_shield: { templateId: 'heater_steel_shield', name: 'Tempered Heater Shield', kind: 'ARMOR', rarity: 'MAGIC', slot: 'OFF_HAND', powerBonus: 9, goldValue: 92, maxDurability: 100, description: 'Crested steel shield shaped to deflect heavy blows.' },
  aegis_tower_shield: { templateId: 'aegis_tower_shield', name: 'Aegis Tower Shield', kind: 'ARMOR', rarity: 'RARE', slot: 'OFF_HAND', powerBonus: 14, wardBonus: 4, goldValue: 210, maxDurability: 100, description: 'Bulwark shield guarding against steel and sorcery.' },

  // Robes & Cloth Gear (lightweight, high spell warding)
  mage_hood: { templateId: 'mage_hood', name: 'Woven Cloth Cowl', kind: 'ARMOR', rarity: 'COMMON', slot: 'HELM', powerBonus: 3, wardBonus: 4, goldValue: 32, maxDurability: 100, description: 'Soft woven cowl preserving full spell focus.' },
  novice_linen_robe: { templateId: 'novice_linen_robe', name: 'Novice Linen Robe', kind: 'ARMOR', rarity: 'COMMON', slot: 'CHEST', powerBonus: 4, wardBonus: 4, goldValue: 36, maxDurability: 100, description: 'Flowing linen mage robe keeping meditation unhindered.' },
  scholar_silk_robe: { templateId: 'scholar_silk_robe', name: 'Scholar’s Silk Robe', kind: 'ARMOR', rarity: 'MAGIC', slot: 'CHEST', powerBonus: 7, wardBonus: 7, goldValue: 115, maxDurability: 100, description: 'Embroidered silk robe woven with warding thread.' },
  archmage_velvet_robe: { templateId: 'archmage_velvet_robe', name: 'Archmage Velvet Robe', kind: 'ARMOR', rarity: 'RARE', slot: 'CHEST', powerBonus: 11, wardBonus: 11, goldValue: 245, maxDurability: 100, description: 'Regal star-trimmed robe prized by Britannic mages.' },
  silk_gloves: { templateId: 'silk_gloves', name: 'Starweave Silk Gloves', kind: 'ARMOR', rarity: 'MAGIC', slot: 'HANDS', powerBonus: 3, wardBonus: 4, goldValue: 64, maxDurability: 100, description: 'Fine silk gloves steadying spell gestures.' },
  cloth_sandals: { templateId: 'cloth_sandals', name: 'Arcane Cloth Sandals', kind: 'ARMOR', rarity: 'COMMON', slot: 'FEET', powerBonus: 2, wardBonus: 3, goldValue: 26, maxDurability: 100, description: 'Featherlight cloth sandals for effortless footwork.' },

  // Leather Gear (agile medium-light armor)
  leather_cap: { templateId: 'leather_cap', name: 'Ranger Leather Cap', kind: 'ARMOR', rarity: 'COMMON', slot: 'HELM', powerBonus: 5, wardBonus: 1, goldValue: 34, maxDurability: 100, description: 'Boiled leather cap offering nimble protection.' },
  leather_tunic: { templateId: 'leather_tunic', name: 'Ranger Leather Tunic', kind: 'ARMOR', rarity: 'COMMON', slot: 'CHEST', powerBonus: 9, goldValue: 40, maxDurability: 100, description: 'Light chest armor keeping meditation focused.' },
  studded_leather_jerkin: { templateId: 'studded_leather_jerkin', name: 'Studded Leather Jerkin', kind: 'ARMOR', rarity: 'MAGIC', slot: 'CHEST', powerBonus: 13, wardBonus: 2, goldValue: 108, maxDurability: 100, description: 'Riveted hide jerkin balancing agility and defense.' },
  shadow_leather_armor: { templateId: 'shadow_leather_armor', name: 'Shadowscale Leather Armor', kind: 'ARMOR', rarity: 'RARE', slot: 'CHEST', powerBonus: 17, wardBonus: 4, goldValue: 220, maxDurability: 100, description: 'Darkened supple leather tailored for scouts and assassins.' },
  leather_gloves: { templateId: 'leather_gloves', name: 'Supple Leather Gloves', kind: 'ARMOR', rarity: 'COMMON', slot: 'HANDS', powerBonus: 4, wardBonus: 1, goldValue: 30, maxDurability: 100, description: 'Grip-lined leather gloves for bows and daggers.' },
  leather_boots: { templateId: 'leather_boots', name: 'Traveler Boots', kind: 'ARMOR', rarity: 'COMMON', slot: 'FEET', powerBonus: 4, goldValue: 28, maxDurability: 100, description: 'Supple boots made for long marches.' },
  ranger_greaves: { templateId: 'ranger_greaves', name: 'Reinforced Leather Greaves', kind: 'ARMOR', rarity: 'MAGIC', slot: 'FEET', powerBonus: 6, wardBonus: 2, goldValue: 76, maxDurability: 100, description: 'Buckled leather greaves built for rugged terrain.' },

  // Heavy Plate & Mail Armours
  plate_helm: { templateId: 'plate_helm', name: 'Valor Plate Helm', kind: 'ARMOR', rarity: 'COMMON', slot: 'HELM', powerBonus: 7, goldValue: 55, maxDurability: 100, description: 'Forged visor protecting the crown.' },
  royal_plate_helm: { templateId: 'royal_plate_helm', name: 'Royal Bascinet Helm', kind: 'ARMOR', rarity: 'MAGIC', slot: 'HELM', powerBonus: 11, wardBonus: 2, goldValue: 130, maxDurability: 100, description: 'Fluted knight’s helm forged for citadel champions.' },
  chainmail_hauberk: { templateId: 'chainmail_hauberk', name: 'Chainmail Hauberk', kind: 'ARMOR', rarity: 'COMMON', slot: 'CHEST', powerBonus: 14, goldValue: 88, maxDurability: 100, description: 'Interlocking iron rings turning aside slashes.' },
  plate_cuirass: { templateId: 'plate_cuirass', name: 'Britannian Plate Cuirass', kind: 'ARMOR', rarity: 'MAGIC', slot: 'CHEST', powerBonus: 18, goldValue: 165, maxDurability: 100, description: 'Heavy steel breastplate; hampers focus at 30+ AR.' },
  steel_gauntlets: { templateId: 'steel_gauntlets', name: 'Steel Gauntlets', kind: 'ARMOR', rarity: 'COMMON', slot: 'HANDS', powerBonus: 5, goldValue: 35, maxDurability: 100, description: 'Articulated handguards for swordwork.' },
  valor_plate_greaves: { templateId: 'valor_plate_greaves', name: 'Valor Plate Greaves', kind: 'ARMOR', rarity: 'MAGIC', slot: 'FEET', powerBonus: 8, goldValue: 96, maxDurability: 100, description: 'Forged steel sabatons and greaves for heavy infantry.' },

  // Jewelry & Cloaks
  amber_amulet: { templateId: 'amber_amulet', name: 'Amber Virtue Amulet', kind: 'ARMOR', rarity: 'MAGIC', slot: 'NECK', powerBonus: 4, wardBonus: 3, goldValue: 95, maxDurability: 100, description: 'Warm amber pendant tuned to spell warding.' },
  mage_cloak: { templateId: 'mage_cloak', name: 'Woven Starlight Cloak', kind: 'CLOAK', rarity: 'MAGIC', slot: 'CLOAK', powerBonus: 4, wardBonus: 6, goldValue: 120, maxDurability: 100, description: 'Tailored cloak resisting dark magic.' },
  silver_ring: { templateId: 'silver_ring', name: 'Tinkered Signet Pendant', kind: 'ARMOR', rarity: 'MAGIC', slot: 'NECK', powerBonus: 3, wardBonus: 4, goldValue: 82, maxDurability: 100, description: 'Fine tinkered jewelry sharpening focus.' },

  // Furniture, Scrolls & Food
  oak_chest: { templateId: 'oak_chest', name: 'Carved Oak Chest', kind: 'FURNITURE', rarity: 'COMMON', powerBonus: 0, goldValue: 54, description: 'Sturdy handcrafted wooden chest for home storage.' },
  wooden_chair: { templateId: 'wooden_chair', name: 'Britain Oak Chair', kind: 'FURNITURE', rarity: 'COMMON', powerBonus: 0, goldValue: 30, description: 'Classic carved wooden tavern chair.' },
  arrow_bundle: { templateId: 'arrow_bundle', name: 'Feathered Arrows', kind: 'MATERIAL', rarity: 'COMMON', powerBonus: 0, goldValue: 3, description: 'Balanced arrows for Archery Volley.' },
  bolt_bundle: { templateId: 'bolt_bundle', name: 'Steel Bolts', kind: 'MATERIAL', rarity: 'COMMON', powerBonus: 0, goldValue: 4, description: 'Heavy crossbow bolts.' },
  grilled_trout: { templateId: 'grilled_trout', name: 'Grilled Shoal Trout', kind: 'CONSUMABLE', rarity: 'COMMON', powerBonus: 0, healAmount: 38, staminaAmount: 25, goldValue: 20, description: 'Restores 38 HP and 25 Stamina.' },
  hearth_bread: { templateId: 'hearth_bread', name: 'Spiced Hearth Loaf', kind: 'CONSUMABLE', rarity: 'COMMON', powerBonus: 0, healAmount: 24, manaAmount: 22, staminaAmount: 20, goldValue: 18, description: 'Restores HP, Mana, and Stamina.' },
  scroll_flame_strike: { templateId: 'scroll_flame_strike', name: 'Scroll: Flame Strike', kind: 'SCROLL', rarity: 'MAGIC', powerBonus: 0, goldValue: 45, scrollAbility: 'flame_strike', description: 'Inscribed scroll carrying Flame Strike.' },
  scroll_greater_heal: { templateId: 'scroll_greater_heal', name: 'Scroll: Greater Heal', kind: 'SCROLL', rarity: 'MAGIC', powerBonus: 0, goldValue: 38, scrollAbility: 'greater_heal', description: 'Inscribed scroll carrying Greater Heal.' },
  runebook: { templateId: 'runebook', name: 'Britain Runebook', kind: 'SCROLL', rarity: 'RARE', powerBonus: 0, goldValue: 110, description: 'Bound tome for recording sacred waystones.' },
  lockpick: { templateId: 'lockpick', name: 'Lockpick', kind: 'MATERIAL', rarity: 'COMMON', powerBonus: 0, goldValue: 6, description: 'Fine steel pick for locked dungeon chests.' },

  // Raw Materials & Consumables
  iron_ore: { templateId: 'iron_ore', name: 'Iron Ore', kind: 'MATERIAL', rarity: 'COMMON', powerBonus: 0, goldValue: 8, description: 'Raw iron mined along Britain ridge.' },
  oak_wood: { templateId: 'oak_wood', name: 'Oak Timber', kind: 'MATERIAL', rarity: 'COMMON', powerBonus: 0, goldValue: 6, description: 'Seasoned oak logs for carpentry & fletching.' },
  cloth: { templateId: 'cloth', name: 'Cut Cloth', kind: 'MATERIAL', rarity: 'COMMON', powerBonus: 0, goldValue: 5, description: 'Woven bolts of linen for Tailoring.' },
  leather: { templateId: 'leather', name: 'Tanned Leather', kind: 'MATERIAL', rarity: 'COMMON', powerBonus: 0, goldValue: 7, description: 'Supple hides for light armor & boots.' },
  flour: { templateId: 'flour', name: 'Sack of Flour', kind: 'MATERIAL', rarity: 'COMMON', powerBonus: 0, goldValue: 4, description: 'Milled wheat for baking at the hearth.' },
  blank_scroll: { templateId: 'blank_scroll', name: 'Blank Scroll', kind: 'MATERIAL', rarity: 'COMMON', powerBonus: 0, goldValue: 6, description: 'Smooth parchment ready for Inscription.' },
  shoal_fish: { templateId: 'shoal_fish', name: 'Silver Shoal Trout', kind: 'CONSUMABLE', rarity: 'COMMON', powerBonus: 0, healAmount: 25, manaAmount: 10, goldValue: 12, description: 'Fresh catch restoring 25 HP and 10 Mana.' },
  arcane_essence: { templateId: 'arcane_essence', name: 'Arcane Essence', kind: 'MATERIAL', rarity: 'MAGIC', powerBonus: 0, goldValue: 24, description: 'Concentrated reagent dropped by dungeon foes.' },
  heal_potion: { templateId: 'heal_potion', name: 'Greater Cure Draft', kind: 'CONSUMABLE', rarity: 'COMMON', powerBonus: 0, healAmount: 48, goldValue: 25, description: 'Restores 48 HP immediately.' },
  mana_potion: { templateId: 'mana_potion', name: 'Sapphire Mana Elixir', kind: 'CONSUMABLE', rarity: 'COMMON', powerBonus: 0, manaAmount: 38, goldValue: 30, description: 'Restores 38 Mana immediately.' },
  taming_treat: { templateId: 'taming_treat', name: 'Honeyed Taming Treat', kind: 'TREAT', rarity: 'COMMON', powerBonus: 0, goldValue: 18, description: 'Boosts Animal Taming roll by +15.0 skill.' },

  // Ultima Adventures Quick-Start Guide Essential Kit & Relics
  scissors: { templateId: 'scissors', name: 'Tailor’s Scissors', kind: 'TOOL', rarity: 'COMMON', powerBonus: 0, goldValue: 14, toolForSkill: 'tailoring', description: 'Cut bolts of cloth into bandages.' },
  bandages: { templateId: 'bandages', name: 'Clean Bandages', kind: 'CONSUMABLE', rarity: 'COMMON', powerBonus: 0, healAmount: 18, goldValue: 4, description: 'Apply whenever missing even 1 HP for Healing/Anatomy gains.' },
  glass_bottle: { templateId: 'glass_bottle', name: 'Empty Glass Bottle', kind: 'MATERIAL', rarity: 'COMMON', powerBonus: 0, goldValue: 5, description: 'Alchemy vessel for Lesser Cure, Heal, and Explosion potions.' },
  lesser_cure_potion: { templateId: 'lesser_cure_potion', name: 'Lesser Cure Potion', kind: 'CONSUMABLE', rarity: 'COMMON', powerBonus: 0, healAmount: 12, goldValue: 14, description: 'Clears poison faster than casting in emergencies.' },
  lesser_heal_potion: { templateId: 'lesser_heal_potion', name: 'Lesser Heal Potion', kind: 'CONSUMABLE', rarity: 'COMMON', powerBonus: 0, healAmount: 24, goldValue: 14, description: 'Emergency potion backup alongside bandages.' },
  explosion_potion: { templateId: 'explosion_potion', name: 'Explosion Potion', kind: 'CONSUMABLE', rarity: 'MAGIC', powerBonus: 26, goldValue: 26, description: 'Ranged AoE blast — handle with care!' },
  reagent_bag: { templateId: 'reagent_bag', name: 'Prepacked Reagent Bag (50 ea)', kind: 'MATERIAL', rarity: 'COMMON', powerBonus: 0, manaAmount: 30, goldValue: 195, description: '50 of each mage reagent (~200g at Mage Vendor).' },
  mage_spellbook: { templateId: 'mage_spellbook', name: 'Mage Spellbook', kind: 'SCROLL', rarity: 'MAGIC', powerBonus: 0, wardBonus: 2, goldValue: 120, description: 'Holds Reactive Armour, Protection, Magic Untrap, Fireball & Wall of Stone.' },
  monocle: { templateId: 'monocle', name: 'Scholar’s Monocle', kind: 'TOOL', rarity: 'COMMON', powerBonus: 0, goldValue: 35, toolForSkill: 'inscription', description: 'Inspect dungeon bookcases for lore books, free scrolls & Inscription gains.' },
  gardening_scissors: { templateId: 'gardening_scissors', name: 'Gardening Scissors', kind: 'TOOL', rarity: 'COMMON', powerBonus: 0, goldValue: 22, toolForSkill: 'cooking', description: 'Harvest wildlife & plants for Cooking gains and nourishment.' },
  ten_foot_pole: { templateId: 'ten_foot_pole', name: '10-Foot Trap Pole', kind: 'TOOL', rarity: 'COMMON', powerBonus: 0, goldValue: 32, description: 'Probe dungeon chests and floor tiles for hidden traps.' },
  kindling: { templateId: 'kindling', name: 'Tree Kindling', kind: 'MATERIAL', rarity: 'COMMON', powerBonus: 0, goldValue: 2, description: 'Use every 15 mins to raise STR/DEX/INT & Camping without paying 300g.' },
  drum: { templateId: 'drum', name: 'Bard’s Drum', kind: 'TOOL', rarity: 'COMMON', powerBonus: 0, goldValue: 25, description: 'Musicianship instrument for Discordance & Peacemaking.' },
  pickaxe: { templateId: 'pickaxe', name: 'Miner’s Pickaxe', kind: 'TOOL', rarity: 'COMMON', powerBonus: 0, goldValue: 18, description: 'Mine iron & colored ore safely near cave entrances.' },
  water_flask: { templateId: 'water_flask', name: 'Fresh Water Flask', kind: 'CONSUMABLE', rarity: 'COMMON', powerBonus: 0, staminaAmount: 25, goldValue: 8, description: 'Quenches thirst to prevent HP/stamina loss & slower skill gains.' },
  training_manual_70: { templateId: 'training_manual_70', name: 'Offline Training Manual (70.0)', kind: 'SCROLL', rarity: 'MAGIC', powerBonus: 0, goldValue: 180, description: 'Set active before logout to gain skill up to 70.0 while offline.' },
  training_manual_100: { templateId: 'training_manual_100', name: 'Advanced Training Manual (100.0)', kind: 'SCROLL', rarity: 'RARE', powerBonus: 0, goldValue: 850, description: 'Rare scribe manual training chosen skill toward 100.0.' },
  magic_untrap_orb: { templateId: 'magic_untrap_orb', name: 'Magic Untrap Orb', kind: 'SCROLL', rarity: 'MAGIC', powerBonus: 0, wardBonus: 3, goldValue: 45, description: 'Conjured protection orb guarding your pack against dungeon traps.' },
  fur_kilt: { templateId: 'fur_kilt', name: 'Frozen Fur Sarong', kind: 'ARMOR', rarity: 'MAGIC', slot: 'FEET', powerBonus: 6, wardBonus: 4, goldValue: 140, maxDurability: 110, description: 'Warm fur legwear crafted from Frozen Isle hunts for extra resists.' },
  unidentified_relic: { templateId: 'unidentified_relic', name: 'Unidentified Relic Gear', kind: 'WEAPON', rarity: 'MAGIC', powerBonus: 14, goldValue: 85, description: '20–30% of loot drops unidentified. Identify with Item ID or sell.' },
  unidentified_bottle: { templateId: 'unidentified_bottle', name: 'Unidentified Bottle', kind: 'CONSUMABLE', rarity: 'RARE', powerBonus: 0, healAmount: 20, goldValue: 90, description: 'May yield rare upgrade oils or heavy poison — keep Cure handy!' },
  unidentified_scroll: { templateId: 'unidentified_scroll', name: 'Unidentified Scroll', kind: 'SCROLL', rarity: 'MAGIC', powerBonus: 0, goldValue: 55, description: 'Read carefully — could unlock a rare spell or trigger a blast.' },
  story_lore_book: { templateId: 'story_lore_book', name: 'Sarth Lore Volume', kind: 'SCROLL', rarity: 'COMMON', powerBonus: 0, goldValue: 15, description: 'Shared library tome; beware of Fake News rumors!' },
  power_scroll_105: { templateId: 'power_scroll_105', name: 'Power Scroll (105.0)', kind: 'SCROLL', rarity: 'RARE', powerBonus: 0, goldValue: 650, description: 'Raises single-skill cap to 105.0.' },
  power_scroll_110: { templateId: 'power_scroll_110', name: 'Power Scroll (110.0)', kind: 'SCROLL', rarity: 'RARE', powerBonus: 0, goldValue: 1200, description: 'Raises single-skill cap to 110.0.' },
  power_scroll_120: { templateId: 'power_scroll_120', name: 'Power Scroll (120.0)', kind: 'SCROLL', rarity: 'EPIC', powerBonus: 0, goldValue: 2600, description: 'Raises single-skill cap to 120.0 (max train; 125 via gear).' },
  extra_pet_slot_deed: { templateId: 'extra_pet_slot_deed', name: 'Extra Pet Slot Deed', kind: 'SCROLL', rarity: 'EPIC', powerBonus: 0, goldValue: 1500, description: 'Rare Animal Broker reward adding +1 permanent follower slot (up to 16).' },
  bulk_order_deed: { templateId: 'bulk_order_deed', name: 'Bulk Order Deed (BOD)', kind: 'SCROLL', rarity: 'RARE', powerBonus: 0, goldValue: 240, description: 'Crafter commission yielding runic tools, pickaxes & Craft Power Scrolls.' },

  // Chapter 3: Homestead Seeds & Botanical Harvests
  seed_wheat: { templateId: 'seed_wheat', name: 'Wheat Seed Pouch', kind: 'MATERIAL', rarity: 'COMMON', powerBonus: 0, goldValue: 12, description: 'Plant in a Homestead farm plot to harvest Sack of Flour.' },
  seed_sun_basil: { templateId: 'seed_sun_basil', name: 'Sun-Basil Seeds', kind: 'MATERIAL', rarity: 'COMMON', powerBonus: 0, goldValue: 18, description: 'Plant in a Homestead farm plot for warming Sun-Basil herbs.' },
  seed_silverleaf: { templateId: 'seed_silverleaf', name: 'Silverleaf Spores', kind: 'MATERIAL', rarity: 'MAGIC', powerBonus: 0, goldValue: 28, description: 'Plant in a Homestead farm plot for healing Silverleaf Sage.' },
  seed_moonbell: { templateId: 'seed_moonbell', name: 'Moonbell Bulbs', kind: 'MATERIAL', rarity: 'MAGIC', powerBonus: 0, goldValue: 40, description: 'Plant in a Homestead farm plot for arcane Moonbell Blossoms.' },
  seed_mandrake: { templateId: 'seed_mandrake', name: 'Mandrake Shoot', kind: 'MATERIAL', rarity: 'RARE', powerBonus: 0, goldValue: 65, description: 'Plant in a Homestead farm plot for prized Mandrake Root.' },
  seed_frostberry: { templateId: 'seed_frostberry', name: 'Frostberry Cuttings', kind: 'MATERIAL', rarity: 'RARE', powerBonus: 0, goldValue: 52, description: 'Plant in a Homestead farm plot for winter-hardy Frostberries.' },
  herb_sun_basil: { templateId: 'herb_sun_basil', name: 'Sun-Basil Leaf', kind: 'CONSUMABLE', rarity: 'COMMON', powerBonus: 0, healAmount: 18, staminaAmount: 20, goldValue: 16, description: 'Fragrant warming leaf restoring stamina and calming chills.' },
  herb_silverleaf: { templateId: 'herb_silverleaf', name: 'Silverleaf Sage', kind: 'MATERIAL', rarity: 'MAGIC', powerBonus: 0, goldValue: 24, description: 'Curative homestead herb steeped into Greater Cure Drafts.' },
  herb_moonbell: { templateId: 'herb_moonbell', name: 'Moonbell Blossom', kind: 'MATERIAL', rarity: 'MAGIC', powerBonus: 0, goldValue: 34, description: 'Mana-charged bloom distilled into Sapphire Mana Elixirs.' },
  herb_mandrake: { templateId: 'herb_mandrake', name: 'Mandrake Root', kind: 'MATERIAL', rarity: 'RARE', powerBonus: 0, goldValue: 55, description: 'Potent arcane tuber transmuted into Arcane Essence.' },
  herb_frostberry: { templateId: 'herb_frostberry', name: 'Spiced Frostberries', kind: 'CONSUMABLE', rarity: 'RARE', powerBonus: 0, healAmount: 26, manaAmount: 24, staminaAmount: 28, goldValue: 30, description: 'Bright winter berries restoring HP, Mana, Stamina & Warmth.' },
};

export const VENDOR_STOCK: { templateId: string; price: number; qty: number; group: 'TOOL' | 'MATERIAL' | 'GEAR' }[] = [
  { templateId: 'smith_hammer', price: 28, qty: 1, group: 'TOOL' },
  { templateId: 'tongs', price: 24, qty: 1, group: 'TOOL' },
  { templateId: 'sewing_kit', price: 24, qty: 1, group: 'TOOL' },
  { templateId: 'saw', price: 26, qty: 1, group: 'TOOL' },
  { templateId: 'mortar_pestle', price: 26, qty: 1, group: 'TOOL' },
  { templateId: 'cooking_tools', price: 22, qty: 1, group: 'TOOL' },
  { templateId: 'fletcher_tools', price: 24, qty: 1, group: 'TOOL' },
  { templateId: 'scribe_pen', price: 28, qty: 1, group: 'TOOL' },
  { templateId: 'tinker_tools', price: 30, qty: 1, group: 'TOOL' },
  { templateId: 'iron_ore', price: 10, qty: 3, group: 'MATERIAL' },
  { templateId: 'oak_wood', price: 8, qty: 3, group: 'MATERIAL' },
  { templateId: 'cloth', price: 7, qty: 4, group: 'MATERIAL' },
  { templateId: 'leather', price: 10, qty: 3, group: 'MATERIAL' },
  { templateId: 'flour', price: 6, qty: 3, group: 'MATERIAL' },
  { templateId: 'blank_scroll', price: 9, qty: 3, group: 'MATERIAL' },
  { templateId: 'arcane_essence', price: 28, qty: 2, group: 'MATERIAL' },
  { templateId: 'iron_broadsword', price: 60, qty: 1, group: 'GEAR' },
  { templateId: 'iron_dagger', price: 52, qty: 1, group: 'GEAR' },
  { templateId: 'yew_shortbow', price: 58, qty: 1, group: 'GEAR' },
  { templateId: 'ash_quarterstaff', price: 55, qty: 1, group: 'GEAR' },
  { templateId: 'novice_linen_robe', price: 48, qty: 1, group: 'GEAR' },
  { templateId: 'mage_hood', price: 42, qty: 1, group: 'GEAR' },
  { templateId: 'leather_tunic', price: 54, qty: 1, group: 'GEAR' },
  { templateId: 'leather_cap', price: 44, qty: 1, group: 'GEAR' },
  { templateId: 'chainmail_hauberk', price: 110, qty: 1, group: 'GEAR' },
  { templateId: 'oak_kite_shield', price: 48, qty: 1, group: 'GEAR' },
  // Ultima Adventures Quick-Start Guide Vendor Essentials
  { templateId: 'scissors', price: 18, qty: 1, group: 'TOOL' },
  { templateId: 'monocle', price: 40, qty: 1, group: 'TOOL' },
  { templateId: 'gardening_scissors', price: 25, qty: 1, group: 'TOOL' },
  { templateId: 'ten_foot_pole', price: 36, qty: 1, group: 'TOOL' },
  { templateId: 'drum', price: 30, qty: 1, group: 'TOOL' },
  { templateId: 'pickaxe', price: 20, qty: 1, group: 'TOOL' },
  { templateId: 'glass_bottle', price: 6, qty: 5, group: 'MATERIAL' },
  { templateId: 'reagent_bag', price: 200, qty: 1, group: 'MATERIAL' },
  { templateId: 'water_flask', price: 10, qty: 2, group: 'MATERIAL' },
  { templateId: 'mage_spellbook', price: 140, qty: 1, group: 'GEAR' },
  { templateId: 'training_manual_70', price: 220, qty: 1, group: 'GEAR' },
  { templateId: 'mod_imbuing_crystal', price: 95, qty: 1, group: 'MATERIAL' },
];

export const CRAFTING_RECIPES: CraftingRecipe[] = [
  // Blacksmithing (Forge & Anvil)
  { id: 'bs_dagger', name: 'Iron Kryss Dagger', tradeSkill: 'blacksmithing', requiredStation: 'FORGE', minSkillTenths: 50, ingredients: [{ templateId: 'iron_ore', label: 'Iron Ore', qty: 2 }], output: ITEM_TEMPLATES.iron_dagger, canBeExceptional: true },
  { id: 'bs_broadsword', name: 'Iron Broadsword', tradeSkill: 'blacksmithing', requiredStation: 'FORGE', minSkillTenths: 150, ingredients: [{ templateId: 'iron_ore', label: 'Iron Ore', qty: 3 }, { templateId: 'oak_wood', label: 'Oak Timber', qty: 1 }], output: ITEM_TEMPLATES.iron_broadsword, canBeExceptional: true },
  { id: 'bs_scimitar', name: 'Steel Scimitar', tradeSkill: 'blacksmithing', requiredStation: 'FORGE', minSkillTenths: 220, ingredients: [{ templateId: 'iron_ore', label: 'Iron Ore', qty: 4 }, { templateId: 'leather', label: 'Tanned Leather', qty: 1 }], output: ITEM_TEMPLATES.steel_scimitar, canBeExceptional: true },
  { id: 'bs_plate_helm', name: 'Valor Plate Helm', tradeSkill: 'blacksmithing', requiredStation: 'FORGE', minSkillTenths: 250, ingredients: [{ templateId: 'iron_ore', label: 'Iron Ore', qty: 3 }], output: ITEM_TEMPLATES.plate_helm, canBeExceptional: true },
  { id: 'bs_gauntlets', name: 'Steel Gauntlets', tradeSkill: 'blacksmithing', requiredStation: 'FORGE', minSkillTenths: 200, ingredients: [{ templateId: 'iron_ore', label: 'Iron Ore', qty: 2 }, { templateId: 'leather', label: 'Tanned Leather', qty: 1 }], output: ITEM_TEMPLATES.steel_gauntlets, canBeExceptional: true },
  { id: 'bs_chainmail', name: 'Chainmail Hauberk', tradeSkill: 'blacksmithing', requiredStation: 'FORGE', minSkillTenths: 280, ingredients: [{ templateId: 'iron_ore', label: 'Iron Ore', qty: 4 }, { templateId: 'leather', label: 'Tanned Leather', qty: 1 }], output: ITEM_TEMPLATES.chainmail_hauberk, canBeExceptional: true },
  { id: 'bs_heater_shield', name: 'Tempered Heater Shield', tradeSkill: 'blacksmithing', requiredStation: 'FORGE', minSkillTenths: 320, ingredients: [{ templateId: 'iron_ore', label: 'Iron Ore', qty: 4 }, { templateId: 'oak_wood', label: 'Oak Timber', qty: 1 }], output: ITEM_TEMPLATES.heater_steel_shield, canBeExceptional: true },
  { id: 'bs_stiletto', name: 'Assassin’s Stiletto', tradeSkill: 'blacksmithing', requiredStation: 'FORGE', minSkillTenths: 340, ingredients: [{ templateId: 'iron_ore', label: 'Iron Ore', qty: 3 }, { templateId: 'arcane_essence', label: 'Arcane Essence', qty: 1 }], output: ITEM_TEMPLATES.assassin_stiletto, canBeExceptional: true },
  { id: 'bs_plate_cuirass', name: 'Britannian Plate Cuirass', tradeSkill: 'blacksmithing', requiredStation: 'FORGE', minSkillTenths: 350, ingredients: [{ templateId: 'iron_ore', label: 'Iron Ore', qty: 5 }], output: ITEM_TEMPLATES.plate_cuirass, canBeExceptional: true },
  { id: 'bs_bastard_sword', name: 'Knightly Bastard Sword', tradeSkill: 'blacksmithing', requiredStation: 'FORGE', minSkillTenths: 400, ingredients: [{ templateId: 'iron_ore', label: 'Iron Ore', qty: 5 }, { templateId: 'arcane_essence', label: 'Arcane Essence', qty: 1 }], output: ITEM_TEMPLATES.knightly_bastard_sword, canBeExceptional: true },
  { id: 'bs_royal_helm', name: 'Royal Bascinet Helm', tradeSkill: 'blacksmithing', requiredStation: 'FORGE', minSkillTenths: 420, ingredients: [{ templateId: 'iron_ore', label: 'Iron Ore', qty: 4 }, { templateId: 'arcane_essence', label: 'Arcane Essence', qty: 1 }], output: ITEM_TEMPLATES.royal_plate_helm, canBeExceptional: true },
  { id: 'bs_plate_greaves', name: 'Valor Plate Greaves', tradeSkill: 'blacksmithing', requiredStation: 'FORGE', minSkillTenths: 380, ingredients: [{ templateId: 'iron_ore', label: 'Iron Ore', qty: 4 }], output: ITEM_TEMPLATES.valor_plate_greaves, canBeExceptional: true },
  { id: 'bs_runic_sword', name: 'Runic Longsword', tradeSkill: 'blacksmithing', requiredStation: 'FORGE', minSkillTenths: 500, ingredients: [{ templateId: 'iron_ore', label: 'Iron Ore', qty: 4 }, { templateId: 'arcane_essence', label: 'Arcane Essence', qty: 2 }], output: ITEM_TEMPLATES.runic_longsword, canBeExceptional: true },

  // Tailoring (Cloth Robes, Hats, Gloves, Sandals & Leather Gear)
  { id: 'tl_sandals', name: 'Arcane Cloth Sandals', tradeSkill: 'tailoring', requiredStation: 'NONE', minSkillTenths: 0, ingredients: [{ templateId: 'cloth', label: 'Cut Cloth', qty: 2 }], output: ITEM_TEMPLATES.cloth_sandals, canBeExceptional: true },
  { id: 'tl_hood', name: 'Woven Cloth Cowl', tradeSkill: 'tailoring', requiredStation: 'NONE', minSkillTenths: 50, ingredients: [{ templateId: 'cloth', label: 'Cut Cloth', qty: 2 }], output: ITEM_TEMPLATES.mage_hood, canBeExceptional: true },
  { id: 'tl_linen_robe', name: 'Novice Linen Robe', tradeSkill: 'tailoring', requiredStation: 'NONE', minSkillTenths: 80, ingredients: [{ templateId: 'cloth', label: 'Cut Cloth', qty: 4 }], output: ITEM_TEMPLATES.novice_linen_robe, canBeExceptional: true },
  { id: 'tl_boots', name: 'Traveler Boots', tradeSkill: 'tailoring', requiredStation: 'NONE', minSkillTenths: 50, ingredients: [{ templateId: 'leather', label: 'Tanned Leather', qty: 2 }], output: ITEM_TEMPLATES.leather_boots, canBeExceptional: true },
  { id: 'tl_leather_cap', name: 'Ranger Leather Cap', tradeSkill: 'tailoring', requiredStation: 'NONE', minSkillTenths: 80, ingredients: [{ templateId: 'leather', label: 'Tanned Leather', qty: 2 }], output: ITEM_TEMPLATES.leather_cap, canBeExceptional: true },
  { id: 'tl_leather_gloves', name: 'Supple Leather Gloves', tradeSkill: 'tailoring', requiredStation: 'NONE', minSkillTenths: 90, ingredients: [{ templateId: 'leather', label: 'Tanned Leather', qty: 2 }], output: ITEM_TEMPLATES.leather_gloves, canBeExceptional: true },
  { id: 'tl_tunic', name: 'Ranger Leather Tunic', tradeSkill: 'tailoring', requiredStation: 'NONE', minSkillTenths: 100, ingredients: [{ templateId: 'leather', label: 'Tanned Leather', qty: 3 }, { templateId: 'cloth', label: 'Cut Cloth', qty: 2 }], output: ITEM_TEMPLATES.leather_tunic, canBeExceptional: true },
  { id: 'tl_silk_gloves', name: 'Starweave Silk Gloves', tradeSkill: 'tailoring', requiredStation: 'NONE', minSkillTenths: 180, ingredients: [{ templateId: 'cloth', label: 'Cut Cloth', qty: 3 }, { templateId: 'arcane_essence', label: 'Arcane Essence', qty: 1 }], output: ITEM_TEMPLATES.silk_gloves, canBeExceptional: true },
  { id: 'tl_silk_robe', name: 'Scholar’s Silk Robe', tradeSkill: 'tailoring', requiredStation: 'NONE', minSkillTenths: 240, ingredients: [{ templateId: 'cloth', label: 'Cut Cloth', qty: 5 }, { templateId: 'arcane_essence', label: 'Arcane Essence', qty: 1 }], output: ITEM_TEMPLATES.scholar_silk_robe, canBeExceptional: true },
  { id: 'tl_studded_jerkin', name: 'Studded Leather Jerkin', tradeSkill: 'tailoring', requiredStation: 'NONE', minSkillTenths: 260, ingredients: [{ templateId: 'leather', label: 'Tanned Leather', qty: 4 }, { templateId: 'iron_ore', label: 'Iron Ore', qty: 1 }], output: ITEM_TEMPLATES.studded_leather_jerkin, canBeExceptional: true },
  { id: 'tl_ranger_greaves', name: 'Reinforced Leather Greaves', tradeSkill: 'tailoring', requiredStation: 'NONE', minSkillTenths: 220, ingredients: [{ templateId: 'leather', label: 'Tanned Leather', qty: 3 }, { templateId: 'iron_ore', label: 'Iron Ore', qty: 1 }], output: ITEM_TEMPLATES.ranger_greaves, canBeExceptional: true },
  { id: 'tl_cloak', name: 'Woven Starlight Cloak', tradeSkill: 'tailoring', requiredStation: 'NONE', minSkillTenths: 300, ingredients: [{ templateId: 'cloth', label: 'Cut Cloth', qty: 4 }, { templateId: 'arcane_essence', label: 'Arcane Essence', qty: 1 }], output: ITEM_TEMPLATES.mage_cloak, canBeExceptional: true },
  { id: 'tl_archmage_robe', name: 'Archmage Velvet Robe', tradeSkill: 'tailoring', requiredStation: 'NONE', minSkillTenths: 440, ingredients: [{ templateId: 'cloth', label: 'Cut Cloth', qty: 6 }, { templateId: 'arcane_essence', label: 'Arcane Essence', qty: 2 }], output: ITEM_TEMPLATES.archmage_velvet_robe, canBeExceptional: true },

  // Carpentry (Furniture, Wooden Shields & Staves)
  { id: 'cp_chair', name: 'Britain Oak Chair', tradeSkill: 'carpentry', requiredStation: 'NONE', minSkillTenths: 0, ingredients: [{ templateId: 'oak_wood', label: 'Oak Timber', qty: 2 }], output: ITEM_TEMPLATES.wooden_chair, canBeExceptional: true },
  { id: 'cp_quarterstaff', name: 'Ash Quarterstaff', tradeSkill: 'carpentry', requiredStation: 'NONE', minSkillTenths: 80, ingredients: [{ templateId: 'oak_wood', label: 'Oak Timber', qty: 3 }], output: ITEM_TEMPLATES.ash_quarterstaff, canBeExceptional: true },
  { id: 'cp_shield', name: 'Oak Kite Shield', tradeSkill: 'carpentry', requiredStation: 'NONE', minSkillTenths: 150, ingredients: [{ templateId: 'oak_wood', label: 'Oak Timber', qty: 3 }, { templateId: 'iron_ore', label: 'Iron Ore', qty: 1 }], output: ITEM_TEMPLATES.oak_kite_shield, canBeExceptional: true },
  { id: 'cp_chest', name: 'Carved Oak Chest', tradeSkill: 'carpentry', requiredStation: 'NONE', minSkillTenths: 200, ingredients: [{ templateId: 'oak_wood', label: 'Oak Timber', qty: 4 }, { templateId: 'iron_ore', label: 'Iron Ore', qty: 1 }], output: ITEM_TEMPLATES.oak_chest, canBeExceptional: true },
  { id: 'cp_elderstaff', name: 'Elderwood Rune Staff', tradeSkill: 'carpentry', requiredStation: 'NONE', minSkillTenths: 280, ingredients: [{ templateId: 'oak_wood', label: 'Oak Timber', qty: 4 }, { templateId: 'arcane_essence', label: 'Arcane Essence', qty: 1 }], output: ITEM_TEMPLATES.elderwood_staff, canBeExceptional: true },
  { id: 'cp_battlestaff', name: 'Arcane Battlestaff', tradeSkill: 'carpentry', requiredStation: 'NONE', minSkillTenths: 440, ingredients: [{ templateId: 'oak_wood', label: 'Oak Timber', qty: 5 }, { templateId: 'arcane_essence', label: 'Arcane Essence', qty: 2 }], output: ITEM_TEMPLATES.arcane_battlestaff, canBeExceptional: true },

  // Tailoring extras
  { id: 'tl_bandages', name: 'Cut Cloth → Bandages (×10)', tradeSkill: 'tailoring', requiredStation: 'NONE', minSkillTenths: 0, ingredients: [{ templateId: 'cloth', label: 'Cut Cloth', qty: 1 }], output: ITEM_TEMPLATES.bandages, outputQty: 10, canBeExceptional: false },
  { id: 'tl_fur_kilt', name: 'Frozen Fur Sarong', tradeSkill: 'tailoring', requiredStation: 'NONE', minSkillTenths: 320, ingredients: [{ templateId: 'leather', label: 'Tanned Leather', qty: 3 }, { templateId: 'cloth', label: 'Cut Cloth', qty: 2 }], output: ITEM_TEMPLATES.fur_kilt, canBeExceptional: true },

  // Alchemy
  { id: 'al_cure', name: 'Lesser Cure Potion (×2)', tradeSkill: 'alchemy', requiredStation: 'NONE', minSkillTenths: 0, ingredients: [{ templateId: 'glass_bottle', label: 'Glass Bottle', qty: 2 }], output: ITEM_TEMPLATES.lesser_cure_potion, outputQty: 2, canBeExceptional: false },
  { id: 'al_lesser_heal', name: 'Lesser Heal Potion (×2)', tradeSkill: 'alchemy', requiredStation: 'NONE', minSkillTenths: 0, ingredients: [{ templateId: 'glass_bottle', label: 'Glass Bottle', qty: 2 }], output: ITEM_TEMPLATES.lesser_heal_potion, outputQty: 2, canBeExceptional: false },
  { id: 'al_explosion', name: 'Explosion Potion (×2)', tradeSkill: 'alchemy', requiredStation: 'NONE', minSkillTenths: 100, ingredients: [{ templateId: 'glass_bottle', label: 'Glass Bottle', qty: 2 }, { templateId: 'arcane_essence', label: 'Arcane Essence', qty: 1 }], output: ITEM_TEMPLATES.explosion_potion, outputQty: 2, canBeExceptional: false },
  { id: 'al_heal', name: 'Greater Cure Draft', tradeSkill: 'alchemy', requiredStation: 'NONE', minSkillTenths: 0, ingredients: [{ templateId: 'shoal_fish', label: 'Silver Shoal Trout', qty: 1 }], output: ITEM_TEMPLATES.heal_potion, canBeExceptional: false },
  { id: 'al_mana', name: 'Sapphire Mana Elixir', tradeSkill: 'alchemy', requiredStation: 'NONE', minSkillTenths: 150, ingredients: [{ templateId: 'arcane_essence', label: 'Arcane Essence', qty: 1 }], output: ITEM_TEMPLATES.mana_potion, canBeExceptional: false },
  { id: 'al_treat', name: 'Honeyed Taming Treat', tradeSkill: 'alchemy', requiredStation: 'NONE', minSkillTenths: 50, ingredients: [{ templateId: 'flour', label: 'Sack of Flour', qty: 1 }, { templateId: 'shoal_fish', label: 'Silver Shoal Trout', qty: 1 }], output: ITEM_TEMPLATES.taming_treat, canBeExceptional: false },
  { id: 'al_herb_heal', name: 'Silverleaf Cure Draft', tradeSkill: 'alchemy', requiredStation: 'NONE', minSkillTenths: 80, ingredients: [{ templateId: 'herb_silverleaf', label: 'Silverleaf Sage', qty: 2 }, { templateId: 'glass_bottle', label: 'Glass Bottle', qty: 1 }], output: ITEM_TEMPLATES.heal_potion, outputQty: 2, canBeExceptional: false },
  { id: 'al_herb_mana', name: 'Moonbell Mana Elixir', tradeSkill: 'alchemy', requiredStation: 'NONE', minSkillTenths: 140, ingredients: [{ templateId: 'herb_moonbell', label: 'Moonbell Blossom', qty: 2 }, { templateId: 'glass_bottle', label: 'Glass Bottle', qty: 1 }], output: ITEM_TEMPLATES.mana_potion, outputQty: 2, canBeExceptional: false },
  { id: 'al_mandrake_essence', name: 'Refine Arcane Essence', tradeSkill: 'alchemy', requiredStation: 'NONE', minSkillTenths: 180, ingredients: [{ templateId: 'herb_mandrake', label: 'Mandrake Root', qty: 2 }], output: ITEM_TEMPLATES.arcane_essence, outputQty: 2, canBeExceptional: false },

  // Cooking (Cooking Hearth)
  { id: 'ck_trout', name: 'Grilled Shoal Trout', tradeSkill: 'cooking', requiredStation: 'HEARTH', minSkillTenths: 0, ingredients: [{ templateId: 'shoal_fish', label: 'Silver Shoal Trout', qty: 1 }], output: ITEM_TEMPLATES.grilled_trout, canBeExceptional: true },
  { id: 'ck_bread', name: 'Spiced Hearth Loaf', tradeSkill: 'cooking', requiredStation: 'HEARTH', minSkillTenths: 100, ingredients: [{ templateId: 'flour', label: 'Sack of Flour', qty: 2 }], output: ITEM_TEMPLATES.hearth_bread, canBeExceptional: true },
  { id: 'ck_basil_loaf', name: 'Sun-Basil Hearth Loaf (×2)', tradeSkill: 'cooking', requiredStation: 'HEARTH', minSkillTenths: 120, ingredients: [{ templateId: 'flour', label: 'Sack of Flour', qty: 1 }, { templateId: 'herb_sun_basil', label: 'Sun-Basil Leaf', qty: 2 }], output: ITEM_TEMPLATES.hearth_bread, outputQty: 2, canBeExceptional: true },

  // Bowcraft and Fletching
  { id: 'fl_arrows', name: 'Feathered Arrows (×10)', tradeSkill: 'bowcraft_fletching', requiredStation: 'NONE', minSkillTenths: 0, ingredients: [{ templateId: 'oak_wood', label: 'Oak Timber', qty: 1 }], output: ITEM_TEMPLATES.arrow_bundle, outputQty: 10, canBeExceptional: false },
  { id: 'fl_bolts', name: 'Steel Bolts (×10)', tradeSkill: 'bowcraft_fletching', requiredStation: 'NONE', minSkillTenths: 100, ingredients: [{ templateId: 'oak_wood', label: 'Oak Timber', qty: 1 }, { templateId: 'iron_ore', label: 'Iron Ore', qty: 1 }], output: ITEM_TEMPLATES.bolt_bundle, outputQty: 10, canBeExceptional: false },
  { id: 'fl_shortbow', name: 'Yew Shortbow', tradeSkill: 'bowcraft_fletching', requiredStation: 'NONE', minSkillTenths: 80, ingredients: [{ templateId: 'oak_wood', label: 'Oak Timber', qty: 3 }], output: ITEM_TEMPLATES.yew_shortbow, canBeExceptional: true },
  { id: 'fl_bow', name: 'Ash Longbow', tradeSkill: 'bowcraft_fletching', requiredStation: 'NONE', minSkillTenths: 200, ingredients: [{ templateId: 'oak_wood', label: 'Oak Timber', qty: 4 }], output: ITEM_TEMPLATES.ash_longbow, canBeExceptional: true },
  { id: 'fl_compbow', name: 'Elven Composite Bow', tradeSkill: 'bowcraft_fletching', requiredStation: 'NONE', minSkillTenths: 320, ingredients: [{ templateId: 'oak_wood', label: 'Oak Timber', qty: 4 }, { templateId: 'leather', label: 'Tanned Leather', qty: 2 }], output: ITEM_TEMPLATES.elven_composite_bow, canBeExceptional: true },
  { id: 'fl_warbow', name: 'Windwhisper Warbow', tradeSkill: 'bowcraft_fletching', requiredStation: 'NONE', minSkillTenths: 480, ingredients: [{ templateId: 'oak_wood', label: 'Oak Timber', qty: 5 }, { templateId: 'arcane_essence', label: 'Arcane Essence', qty: 2 }], output: ITEM_TEMPLATES.windwhisper_warbow, canBeExceptional: true },

  // Inscription
  { id: 'in_heal', name: 'Scroll: Greater Heal', tradeSkill: 'inscription', requiredStation: 'NONE', minSkillTenths: 100, ingredients: [{ templateId: 'blank_scroll', label: 'Blank Scroll', qty: 1 }, { templateId: 'arcane_essence', label: 'Arcane Essence', qty: 1 }], output: ITEM_TEMPLATES.scroll_greater_heal, canBeExceptional: false },
  { id: 'in_fs', name: 'Scroll: Flame Strike', tradeSkill: 'inscription', requiredStation: 'NONE', minSkillTenths: 300, ingredients: [{ templateId: 'blank_scroll', label: 'Blank Scroll', qty: 1 }, { templateId: 'arcane_essence', label: 'Arcane Essence', qty: 2 }], output: ITEM_TEMPLATES.scroll_flame_strike, canBeExceptional: false },
  { id: 'in_manual_70', name: 'Offline Training Manual (70.0)', tradeSkill: 'inscription', requiredStation: 'NONE', minSkillTenths: 250, ingredients: [{ templateId: 'blank_scroll', label: 'Blank Scroll', qty: 4 }, { templateId: 'arcane_essence', label: 'Arcane Essence', qty: 1 }], output: ITEM_TEMPLATES.training_manual_70, canBeExceptional: false },
  { id: 'in_book', name: 'Britain Runebook', tradeSkill: 'inscription', requiredStation: 'NONE', minSkillTenths: 400, ingredients: [{ templateId: 'blank_scroll', label: 'Blank Scroll', qty: 4 }, { templateId: 'leather', label: 'Tanned Leather', qty: 1 }], output: ITEM_TEMPLATES.runebook, canBeExceptional: true },

  // Tinkering
  { id: 'tk_hammer', name: "Smith’s hammer", tradeSkill: 'tinkering', requiredStation: 'NONE', minSkillTenths: 0, ingredients: [{ templateId: 'iron_ore', label: 'Iron Ore', qty: 2 }, { templateId: 'oak_wood', label: 'Oak Timber', qty: 1 }], output: ITEM_TEMPLATES.smith_hammer, canBeExceptional: false },
  { id: 'tk_picks', name: 'Lockpicks (×3)', tradeSkill: 'tinkering', requiredStation: 'NONE', minSkillTenths: 50, ingredients: [{ templateId: 'iron_ore', label: 'Iron Ore', qty: 1 }], output: ITEM_TEMPLATES.lockpick, outputQty: 3, canBeExceptional: false },
  { id: 'tk_sewing', name: 'Sewing kit', tradeSkill: 'tinkering', requiredStation: 'NONE', minSkillTenths: 0, ingredients: [{ templateId: 'iron_ore', label: 'Iron Ore', qty: 1 }], output: ITEM_TEMPLATES.sewing_kit, canBeExceptional: false },
  { id: 'tk_ring', name: 'Tinkered Signet Pendant', tradeSkill: 'tinkering', requiredStation: 'NONE', minSkillTenths: 250, ingredients: [{ templateId: 'iron_ore', label: 'Iron Ore', qty: 2 }, { templateId: 'arcane_essence', label: 'Arcane Essence', qty: 1 }], output: ITEM_TEMPLATES.silver_ring, canBeExceptional: true },
  { id: 'tk_imbuing_crystal', name: 'Artificer Imbuing Crystal', tradeSkill: 'tinkering', requiredStation: 'NONE', minSkillTenths: 320, ingredients: [{ templateId: 'iron_ore', label: 'Iron Ore', qty: 1 }, { templateId: 'arcane_essence', label: 'Arcane Essence', qty: 2 }], output: ITEM_TEMPLATES.mod_imbuing_crystal, canBeExceptional: false },

  // Runic Crafter Tools (for forging modded weapons!)
  { id: 'bs_runic_hammer', name: "Runic Smith’s Hammer", tradeSkill: 'blacksmithing', requiredStation: 'FORGE', minSkillTenths: 450, ingredients: [{ templateId: 'iron_ore', label: 'Iron Ore', qty: 4 }, { templateId: 'arcane_essence', label: 'Arcane Essence', qty: 3 }], output: ITEM_TEMPLATES.runic_smith_hammer, canBeExceptional: false },
  { id: 'fl_runic_kit', name: 'Runic Fletcher’s Kit', tradeSkill: 'bowcraft_fletching', requiredStation: 'NONE', minSkillTenths: 450, ingredients: [{ templateId: 'oak_wood', label: 'Oak Timber', qty: 4 }, { templateId: 'arcane_essence', label: 'Arcane Essence', qty: 3 }], output: ITEM_TEMPLATES.runic_fletcher_tools, canBeExceptional: false },
  { id: 'cp_runic_saw', name: 'Runic Woodcarver’s Saw', tradeSkill: 'carpentry', requiredStation: 'NONE', minSkillTenths: 450, ingredients: [{ templateId: 'oak_wood', label: 'Oak Timber', qty: 3 }, { templateId: 'iron_ore', label: 'Iron Ore', qty: 2 }, { templateId: 'arcane_essence', label: 'Arcane Essence', qty: 3 }], output: ITEM_TEMPLATES.runic_saw, canBeExceptional: false },
];

/** 6 Starting build templates summing to EXACTLY 200.0 (2000 tenths). */
export const BUILD_TEMPLATES: BuildTemplate[] = [
  {
    id: 'blademaster',
    name: 'Blademaster',
    tagline: 'Frontline steel, parrying, and smithing',
    skills: { melee_fighting: 500, parry: 400, healing: 350, focus: 250, resisting_spells: 250, blacksmithing: 250 },
    hotbar: { lmb: 'basic_strike', rmb: 'parry_bash', slots: ['bushido_cleave', 'greater_heal', 'poison_strike', 'vas_flam', 'throwing_glaive'] },
    starterTools: ['smith_hammer', 'mortar_pestle'],
  },
  {
    id: 'archmage',
    name: 'Archmage',
    tagline: 'Destructive spells, focus, and inscription',
    skills: { magery_eval_med: 600, focus: 300, resisting_spells: 300, inscription: 300, spellweaving: 250, alchemy: 250 },
    hotbar: { lmb: 'basic_strike', rmb: 'vas_flam', slots: ['flame_strike', 'spellweaving_burst', 'greater_heal', 'necromancy_wither', 'parry_bash'] },
    starterTools: ['scribe_pen', 'mortar_pestle'],
  },
  {
    id: 'beastmaster',
    name: 'Beastmaster',
    tagline: 'Wild companions, bowcraft, and archery',
    skills: { animal_taming: 500, animal_lore: 400, veterinary: 350, archery: 300, herding: 250, tracking: 200 },
    hotbar: { lmb: 'basic_strike', rmb: 'archery_volley', slots: ['throwing_glaive', 'parry_bash', 'greater_heal', 'bardic_provoke', 'bushido_cleave'] },
    starterTools: ['fletcher_tools', 'cooking_tools'],
  },
  {
    id: 'shadow_stalker',
    name: 'Shadow Stalker',
    tagline: 'Agility, Ninjitsu dashes, and thievery',
    skills: { ninjitsu: 450, stealth: 350, hiding: 350, lockpicking: 300, stealing: 300, detect_hidden: 250 },
    hotbar: { lmb: 'basic_strike', rmb: 'ninjitsu_dash', slots: ['poison_strike', 'throwing_glaive', 'greater_heal', 'parry_bash', 'bushido_cleave'] },
    starterTools: ['tinker_tools', 'sewing_kit'],
  },
  {
    id: 'paladin',
    name: 'Paladin of Virtue',
    tagline: 'Chivalry, Bushido sweeps, and healing',
    skills: { chivalry: 500, melee_fighting: 400, parry: 350, bushido: 300, healing: 250, focus: 200 },
    hotbar: { lmb: 'basic_strike', rmb: 'chivalry_strike', slots: ['bushido_cleave', 'parry_bash', 'greater_heal', 'vas_flam', 'flame_strike'] },
    starterTools: ['smith_hammer', 'cooking_tools'],
  },
  {
    id: 'grand_artisan',
    name: 'Grand Artisan',
    tagline: 'Mastery across smithing, wood, cloth, and tinkering',
    skills: { blacksmithing: 450, mining: 400, carpentry: 300, tailoring: 300, tinkering: 300, lumberjacking: 250 },
    hotbar: { lmb: 'basic_strike', rmb: 'parry_bash', slots: ['throwing_glaive', 'greater_heal', 'vas_flam', 'bushido_cleave', 'flame_strike'] },
    starterTools: ['smith_hammer', 'saw', 'sewing_kit', 'tinker_tools'],
  },
];

export const DEFAULT_HOTBAR: HotbarBindings = {
  lmb: 'basic_strike',
  rmb: 'vas_flam',
  slots: ['parry_bash', 'flame_strike', 'greater_heal', 'bushido_cleave', 'throwing_glaive'],
};

export function formatTenths(valueTenths: number): string {
  const clamped = Math.max(0, Math.round(valueTenths));
  return `${Math.floor(clamped / 10)}.${clamped % 10}`;
}

export function skillTitleTier(valueTenths: number): string {
  if (valueTenths >= 1000) return 'Grandmaster';
  if (valueTenths >= 900) return 'Master';
  if (valueTenths >= 800) return 'Adept';
  if (valueTenths >= 700) return 'Expert';
  if (valueTenths >= 600) return 'Journeyman';
  if (valueTenths >= 500) return 'Apprentice';
  if (valueTenths >= 400) return 'Novice';
  if (valueTenths >= 300) return 'Neophyte';
  return 'Unskilled';
}

export function computeCharacterTitle(skills: Record<SkillKey, SkillEntry>): {
  title: string;
  tier: string;
  noun: string;
  topSkillKey: SkillKey;
  topTenths: number;
} {
  let top: SkillEntry | null = null;
  for (const key of Object.keys(skills) as SkillKey[]) {
    const entry = skills[key];
    if (!entry) continue;
    if (!top || entry.valueTenths > top.valueTenths) top = entry;
  }
  if (!top) {
    return { title: 'Unskilled Wanderer', tier: 'Unskilled', noun: 'Wanderer', topSkillKey: 'melee_fighting', topTenths: 0 };
  }
  const tier = skillTitleTier(top.valueTenths);
  return { title: `${tier} ${top.titleNoun}`, tier, noun: top.titleNoun, topSkillKey: top.skillKey, topTenths: top.valueTenths };
}

export function computeTotalSkillTenths(skills: Record<SkillKey, SkillEntry>): number {
  let total = 0;
  for (const def of BRITANNIA_SKILLS) {
    const entry = skills[def.skillKey];
    if (!entry) continue;
    total += Math.max(0, Math.min(SINGLE_SKILL_CAP, Math.round(entry.valueTenths)));
  }
  return total;
}

export function deriveNotoriety(profile: Pick<AdventurerProfile, 'ghostMode' | 'feluccaPvp' | 'murderCounts'>): Notoriety {
  if (profile.ghostMode) return 'SPIRIT';
  if (profile.murderCounts >= 3) return 'MURDERER';
  if (profile.feluccaPvp || profile.murderCounts > 0) return 'CRIMINAL';
  return 'INNOCENT';
}

export function computePaperdollStats(profile: AdventurerProfile): PaperdollStats {
  let totalArmorRating = 0;
  let weaponAttack = 0;
  let cloakWard = 0;
  let equippedCount = 0;
  const equippedItems: InventoryItem[] = [];

  for (const slot of EQUIP_SLOTS) {
    const itemId = profile.equipment[slot];
    if (!itemId) continue;
    const item = profile.inventory.find((i) => i.id === itemId);
    if (!item) continue;
    equippedCount += 1;
    equippedItems.push(item);
    if (slot === 'MAIN_HAND') {
      weaponAttack = item.powerBonus;
    } else {
      totalArmorRating += item.powerBonus;
      if (slot === 'CLOAK' || item.wardBonus) cloakWard += item.wardBonus ?? 0;
    }
  }
  const avgDurability = Math.round((profile.weaponDurability + profile.armorDurability) / 2);
  const mods = aggregateEquipmentMods(equippedItems);
  return { totalArmorRating, weaponAttack, cloakWard, equippedCount, avgDurability, mods };
}

export function cycleLockMode(mode: SkillLockMode): SkillLockMode {
  if (mode === 'UP') return 'DOWN';
  if (mode === 'DOWN') return 'LOCKED';
  return 'UP';
}

export function createItemInstance(
  templateId: string,
  quantity = 1,
  customId?: string,
  extra?: Partial<
    Pick<
      InventoryItem,
      | 'isExceptional'
      | 'craftedBy'
      | 'powerBonus'
      | 'wardBonus'
      | 'healAmount'
      | 'manaAmount'
      | 'name'
      | 'maxDurability'
      | 'rarity'
      | 'weaponStats'
      | 'mods'
    >
  > & { rollMods?: boolean; luck?: number; runicTier?: number },
): InventoryItem {
  const tpl = ITEM_TEMPLATES[templateId] ?? ITEM_TEMPLATES.iron_ore;
  const { rollMods, luck, runicTier, ...itemExtra } = extra ?? {};
  const baseRarity = itemExtra.rarity ?? tpl.rarity;
  const weaponStats = itemExtra.weaponStats
    ? { ...itemExtra.weaponStats }
    : tpl.weaponStats
      ? { ...tpl.weaponStats }
      : undefined;

  let mods = itemExtra.mods
    ? itemExtra.mods.map((m) => ({ ...m }))
    : tpl.mods
      ? tpl.mods.map((m) => ({ ...m }))
      : undefined;

  if (!mods && (rollMods || (tpl.slot && baseRarity !== 'COMMON'))) {
    const rolled = rollRandomItemMods(
      { templateId: tpl.templateId, kind: tpl.kind, slot: tpl.slot, rarity: baseRarity, weaponStats },
      { luck, runicTier },
    );
    if (rolled.length > 0) mods = rolled;
  }

  const durMod = mods?.find((m) => m.modId === 'durability')?.value ?? 0;
  const baseMaxDur = itemExtra.maxDurability ?? tpl.maxDurability;
  const resolvedMaxDur = baseMaxDur ? Math.min(255, Math.max(baseMaxDur, durMod)) : undefined;
  const modValueBonus = mods ? mods.length * 18 : 0;

  return {
    ...tpl,
    ...itemExtra,
    rarity: baseRarity,
    weaponStats,
    mods,
    maxDurability: resolvedMaxDur,
    goldValue: tpl.goldValue + modValueBonus,
    id: customId ?? `${templateId}_${Math.random().toString(36).slice(2, 9)}`,
    quantity,
  };
}

export function createEmptySkills(): Record<SkillKey, SkillEntry> {
  const out = {} as Record<SkillKey, SkillEntry>;
  for (const def of BRITANNIA_SKILLS) {
    out[def.skillKey] = {
      skillKey: def.skillKey,
      displayName: def.displayName,
      category: def.category,
      valueTenths: 0,
      lockMode: 'UP',
      uses: 0,
      titleNoun: def.titleNoun,
      ...(def.coreHighlight ? { coreHighlight: true } : {}),
    };
  }
  return out;
}

export function createSkillsFromTemplate(templateId: string): Record<SkillKey, SkillEntry> {
  const tpl = BUILD_TEMPLATES.find((t) => t.id === templateId) ?? BUILD_TEMPLATES[0];
  const skills = createEmptySkills();
  for (const [key, val] of Object.entries(tpl.skills) as [SkillKey, number][]) {
    if (skills[key]) skills[key].valueTenths = Math.max(0, Math.min(SINGLE_SKILL_CAP, Math.round(val)));
  }
  return skills;
}

/** Backfill legacy 18-skill saves safely into the exact 46-skill catalog. */
export function migrateSkillsTo46(rawSkills: Record<string, Partial<SkillEntry>> | undefined): Record<SkillKey, SkillEntry> {
  const base = createEmptySkills();
  if (!rawSkills) return base;
  const legacyMap: Record<string, SkillKey> = {
    swordsmanship: 'melee_fighting',
    magery: 'magery_eval_med',
    meditation: 'focus',
    eval_int: 'magery_eval_med',
    parrying: 'parry',
    resist_spells: 'resisting_spells',
    taming: 'animal_taming',
    fletching: 'bowcraft_fletching',
  };
  for (const [rawKey, entry] of Object.entries(rawSkills)) {
    const mapped = (base[rawKey as SkillKey] ? rawKey : legacyMap[rawKey]) as SkillKey | undefined;
    if (!mapped || !base[mapped] || !entry) continue;
    const val = typeof entry.valueTenths === 'number' ? entry.valueTenths : 0;
    base[mapped] = {
      ...base[mapped],
      valueTenths: Math.max(base[mapped].valueTenths, Math.min(SINGLE_SKILL_CAP, Math.round(val))),
      lockMode: entry.lockMode === 'DOWN' || entry.lockMode === 'LOCKED' ? entry.lockMode : 'UP',
      uses: typeof entry.uses === 'number' ? Math.max(base[mapped].uses, entry.uses) : base[mapped].uses,
    };
  }
  return base;
}

export function createDefaultVirtues(): Record<VirtueKey, VirtueQuest> {
  return {
    COMPASSION: { key: 'COMPASSION', name: 'Compassion', rank: 1, progress: 0, target: 4, shrineCooldownUntil: 0, bonusLabel: 'Restores HP & Mana at shrine' },
    HONESTY: { key: 'HONESTY', name: 'Honesty', rank: 1, progress: 0, target: 4, shrineCooldownUntil: 0, bonusLabel: '+10% vendor & loot gold' },
    VALOR: { key: 'VALOR', name: 'Valor', rank: 1, progress: 0, target: 5, shrineCooldownUntil: 0, bonusLabel: '+2 damage vs Dungeon Bosses' },
    SACRIFICE: { key: 'SACRIFICE', name: 'Sacrifice', rank: 1, progress: 0, target: 3, shrineCooldownUntil: 0, bonusLabel: 'Instant shrine resurrection' },
  };
}

export interface HeroAppearance {
  skinColor: string;
  hairStyle: HeroHairStyle;
  hairColor: string;
  tunicColor: string;
  buildStyle?: HeroBuildStyle;
  beardStyle?: HeroBeardStyle;
  headwearStyle?: HeroHeadwearStyle;
  backStyle?: HeroBackStyle;
  moveStyle?: HeroMoveStyle;
}

export const DEFAULT_HERO_APPEARANCE: HeroAppearance = {
  skinColor: '#e3b996',
  hairStyle: 'SHORT',
  hairColor: '#3b2618',
  tunicColor: '#3b4963',
  buildStyle: 'STANDARD',
  beardStyle: 'NONE',
  headwearStyle: 'NONE',
  backStyle: 'CAPE',
  moveStyle: 'HEROIC_STRIDE',
};

export const SKIN_TONE_SWATCHES = [
  { label: 'Porcelain', hex: '#f5d5be' },
  { label: 'Fair', hex: '#e3b996' },
  { label: 'Warm', hex: '#d19b72' },
  { label: 'Olive', hex: '#b8835a' },
  { label: 'Umber', hex: '#8c5a3c' },
  { label: 'Obsidian', hex: '#593827' },
];

export const HAIR_COLOR_SWATCHES = [
  { label: 'Raven', hex: '#1c1d24' },
  { label: 'Chestnut', hex: '#3b2618' },
  { label: 'Auburn', hex: '#7a3320' },
  { label: 'Honey', hex: '#c89b4b' },
  { label: 'Ash', hex: '#9ca3af' },
  { label: 'Silver', hex: '#e2e8f0' },
];

export const TUNIC_COLOR_SWATCHES = [
  { label: 'Navy', hex: '#3b4963' },
  { label: 'Crimson', hex: '#6e282d' },
  { label: 'Forest', hex: '#28523d' },
  { label: 'Plum', hex: '#493163' },
  { label: 'Ochre', hex: '#785527' },
  { label: 'Charcoal', hex: '#2b303b' },
];

export const CLOAK_COLOR_SWATCHES = [
  { label: 'Royal Blue', hex: '#2b4f8c' },
  { label: 'Scarlet', hex: '#8c2b2b' },
  { label: 'Emerald', hex: '#2b6b45' },
  { label: 'Violet', hex: '#5b3680' },
  { label: 'Amber', hex: '#9b6b2f' },
  { label: 'Slate', hex: '#384152' },
];

export const HAIR_STYLE_OPTIONS: { id: HeroHairStyle; label: string }[] = [
  { id: 'SHORT', label: 'Short' },
  { id: 'LONG', label: 'Long' },
  { id: 'PONYTAIL', label: 'Ponytail' },
  { id: 'TOPKNOT', label: 'Topknot' },
  { id: 'BALD', label: 'Bald' },
];

export const RANDOM_HERO_NAMES = [
  'Aldric',
  'Sera',
  'Kaelen',
  'Lyra',
  'Thorne',
  'Rowan',
  'Vesper',
  'Corvus',
  'Elara',
  'Garrick',
  'Maren',
  'Bram',
];

export type StarterWeaponChoice = 'sword_shield' | 'staff' | 'bow' | 'dagger' | 'unarmed';
export type StarterArmorChoice = 'cloth' | 'leather' | 'robe' | 'plate';

export interface CustomAdventurerOptions {
  name: string;
  homeTownId: string;
  cloakColor: string;
  str: number;
  dex: number;
  int: number;
  starterWeapon: StarterWeaponChoice;
  starterArmor: StarterArmorChoice;
  includeHelm: boolean;
  allocatedSkills: Partial<Record<SkillKey, number>>;
}

function buildStarterSupplies(): InventoryItem[] {
  return [
    createItemInstance('kindling', 5, 'starter_kindling'),
    createItemInstance('scissors', 1, 'starter_scissors'),
    createItemInstance('bandages', 15, 'starter_bandages'),
    createItemInstance('water_flask', 2, 'starter_water'),
    createItemInstance('training_manual_70', 2, 'starter_manual_70'),
    createItemInstance('heal_potion', 3, 'starter_heal_pot'),
    createItemInstance('mana_potion', 2, 'starter_mana_pot'),
    createItemInstance('iron_ore', 5, 'starter_ore'),
    createItemInstance('oak_wood', 4, 'starter_wood'),
    createItemInstance('cloth', 4, 'starter_cloth'),
    createItemInstance('leather', 3, 'starter_leather'),
    createItemInstance('taming_treat', 2, 'starter_treat'),
    createItemInstance('flour', 2, 'starter_flour'),
    createItemInstance('blank_scroll', 2, 'starter_scroll'),
  ];
}

export function createCustomAdventurer(options: CustomAdventurerOptions): AdventurerProfile {
  const skills = createEmptySkills();
  let remainingBudget = STARTING_TEMPLATE_CAP;
  for (const [key, rawTenths] of Object.entries(options.allocatedSkills) as [SkillKey, number | undefined][]) {
    if (!skills[key] || typeof rawTenths !== 'number') continue;
    const clamped = Math.max(0, Math.min(STARTING_SKILL_MAX_EACH, remainingBudget, Math.round(rawTenths)));
    if (clamped > 0) {
      skills[key].valueTenths = clamped;
      remainingBudget -= clamped;
    }
  }

  let starterMain: InventoryItem | null = null;
  let starterOff: InventoryItem | null = null;
  if (options.starterWeapon === 'sword_shield') {
    starterMain = createItemInstance('iron_broadsword', 1, 'starter_main_hand');
    starterOff = createItemInstance('oak_kite_shield', 1, 'starter_shield');
  } else if (options.starterWeapon === 'staff') {
    starterMain = createItemInstance('ash_quarterstaff', 1, 'starter_main_hand');
  } else if (options.starterWeapon === 'bow') {
    starterMain = createItemInstance('yew_shortbow', 1, 'starter_main_hand');
  } else if (options.starterWeapon === 'dagger') {
    starterMain = createItemInstance('iron_dagger', 1, 'starter_main_hand');
  }

  const starterChest =
    options.starterArmor === 'leather'
      ? createItemInstance('leather_tunic', 1, 'starter_chest')
      : options.starterArmor === 'robe'
        ? createItemInstance('novice_linen_robe', 1, 'starter_chest')
        : options.starterArmor === 'plate'
          ? createItemInstance('chainmail_hauberk', 1, 'starter_chest')
          : null;

  const starterHelm = options.includeHelm
    ? createItemInstance(
        options.starterArmor === 'plate'
          ? 'plate_helm'
          : options.starterArmor === 'robe' || options.starterArmor === 'cloth'
            ? 'mage_hood'
            : 'leather_cap',
        1,
        'starter_helm',
      )
    : null;

  const starterFeet = createItemInstance(
    options.starterArmor === 'robe' || options.starterArmor === 'cloth' ? 'cloth_sandals' : 'leather_boots',
    1,
    'starter_feet',
  );
  const starterCloak = createItemInstance('mage_cloak', 1, 'starter_cloak');

  const equippedList = [starterMain, starterOff, starterHelm, starterChest, starterFeet, starterCloak].filter(
    (x): x is InventoryItem => Boolean(x),
  );
  const supplyItems = buildStarterSupplies();
  const unequippedStarter = supplyItems.slice(0, BASE_PACK_CAPACITY - 1);

  const maxHp = Math.max(40, Math.round(55 + options.str * 1.35));
  const maxMana = Math.max(40, Math.round(45 + options.int * 1.1));
  const maxStamina = Math.max(70, Math.round(75 + options.dex * 1.1));

  const rmbAbility: AbilityId =
    options.starterWeapon === 'bow'
      ? 'archery_volley'
      : options.starterWeapon === 'staff' || (skills.magery_eval_med?.valueTenths ?? 0) >= 250
        ? 'vas_flam'
        : options.starterWeapon === 'dagger'
          ? 'ninjitsu_dash'
          : 'parry_bash';

  const customSlots: HotbarBindings['slots'] =
    rmbAbility === 'archery_volley'
      ? ['throwing_glaive', 'parry_bash', 'greater_heal', 'bardic_provoke', 'bushido_cleave']
      : rmbAbility === 'vas_flam'
        ? ['flame_strike', 'spellweaving_burst', 'greater_heal', 'necromancy_wither', 'parry_bash']
        : rmbAbility === 'ninjitsu_dash'
          ? ['poison_strike', 'throwing_glaive', 'greater_heal', 'parry_bash', 'bushido_cleave']
          : ['bushido_cleave', 'greater_heal', 'vas_flam', 'throwing_glaive', 'flame_strike'];

  const hotbar: HotbarBindings = {
    lmb: 'basic_strike',
    rmb: rmbAbility,
    slots: customSlots,
  };

  return {
    name: options.name.trim().slice(0, 24) || 'Wanderer',
    templateId: 'custom',
    homeTownId: options.homeTownId || 'caerstead',
    cloakColor: options.cloakColor || '#2b4f8c',
    packCapacity: BASE_PACK_CAPACITY,
    hp: maxHp,
    maxHp,
    mana: maxMana,
    maxMana,
    stamina: maxStamina,
    maxStamina,
    gold: 5000,
    bankGold: 250,
    ghostMode: false,
    feluccaPvp: false,
    murderCounts: 0,
    totalSkillTenths: computeTotalSkillTenths(skills),
    highestFloor: 0,
    weaponDurability: 100,
    armorDurability: 100,
    skills,
    equipment: {
      ...(starterMain ? { MAIN_HAND: starterMain.id } : {}),
      ...(starterOff ? { OFF_HAND: starterOff.id } : {}),
      ...(starterHelm ? { HELM: starterHelm.id } : {}),
      ...(starterChest ? { CHEST: starterChest.id } : {}),
      FEET: starterFeet.id,
      CLOAK: starterCloak.id,
    },
    inventory: [...equippedList, ...unequippedStarter],
    virtues: createDefaultVirtues(),
    companions: [],
    hotbar,
  };
}

export function createDefaultAdventurer(name = 'Wanderer', templateId = 'custom'): AdventurerProfile {
  const legacyTpl = templateId !== 'custom' ? BUILD_TEMPLATES.find((t) => t.id === templateId) : undefined;
  if (!legacyTpl) {
    return createCustomAdventurer({
      name,
      homeTownId: 'caerstead',
      cloakColor: '#2b4f8c',
      str: 30,
      dex: 25,
      int: 25,
      starterWeapon: 'sword_shield',
      starterArmor: 'cloth',
      includeHelm: false,
      allocatedSkills: {},
    });
  }

  const skills = createSkillsFromTemplate(legacyTpl.id);

  const isMage = legacyTpl.id === 'archmage';
  const isArcher = legacyTpl.id === 'beastmaster';
  const isStalker = legacyTpl.id === 'shadow_stalker';

  const starterMain = createItemInstance(
    isMage ? 'ash_quarterstaff' : isArcher ? 'yew_shortbow' : isStalker ? 'iron_dagger' : 'iron_broadsword',
    1,
    'starter_main_hand',
  );
  const starterOff = !isMage && !isArcher ? createItemInstance('oak_kite_shield', 1, 'starter_shield') : null;
  const starterHelm = createItemInstance(isMage ? 'mage_hood' : 'leather_cap', 1, 'starter_helm');
  const starterChest = createItemInstance(isMage ? 'novice_linen_robe' : 'leather_tunic', 1, 'starter_chest');
  const starterFeet = createItemInstance(isMage ? 'cloth_sandals' : 'leather_boots', 1, 'starter_feet');
  const starterCloak = createItemInstance('mage_cloak', 1, 'starter_cloak');
  const toolItems = legacyTpl.starterTools.map((tid, idx) => createItemInstance(tid, 1, `starter_tool_${idx}`));

  const equippedList = [starterMain, starterOff, starterHelm, starterChest, starterFeet, starterCloak].filter(
    (x): x is InventoryItem => Boolean(x),
  );
  const unequippedStarter = [...toolItems, ...buildStarterSupplies()].slice(0, BASE_PACK_CAPACITY - 1);

  return {
    name,
    templateId: legacyTpl.id,
    homeTownId: 'caerstead',
    packCapacity: BASE_PACK_CAPACITY,
    hp: 100,
    maxHp: 100,
    mana: 60,
    maxMana: 60,
    stamina: 100,
    maxStamina: 100,
    gold: 5000,
    bankGold: 250,
    ghostMode: false,
    feluccaPvp: false,
    murderCounts: 0,
    totalSkillTenths: computeTotalSkillTenths(skills),
    highestFloor: 0,
    weaponDurability: 100,
    armorDurability: 100,
    skills,
    equipment: {
      MAIN_HAND: starterMain.id,
      ...(starterOff ? { OFF_HAND: starterOff.id } : {}),
      HELM: starterHelm.id,
      CHEST: starterChest.id,
      FEET: starterFeet.id,
      CLOAK: starterCloak.id,
    },
    inventory: [...equippedList, ...unequippedStarter],
    virtues: createDefaultVirtues(),
    companions: [],
    hotbar: { ...legacyTpl.hotbar, slots: [...legacyTpl.hotbar.slots] as HotbarBindings['slots'] },
  };
}

export function tryAdvanceSkill(
  skills: Record<SkillKey, SkillEntry>,
  skillKey: SkillKey,
  options: { guaranteedBonus?: boolean; maxCapTenths?: number; rng?: () => number } = {},
): { skills: Record<SkillKey, SkillEntry>; result: SkillAdvanceResult } {
  const rng = options.rng ?? Math.random;
  const maxCap = Math.min(SINGLE_SKILL_CAP, options.maxCapTenths ?? SINGLE_SKILL_CAP);
  const nextSkills = { ...skills };
  const baseEntry = nextSkills[skillKey];
  if (!baseEntry) {
    return {
      skills: nextSkills,
      result: { skillKey, displayName: skillKey, gainedTenths: 0, newValueTenths: 0, blockedByCap: false, lockedOrCapped: true },
    };
  }
  const target = { ...baseEntry, uses: baseEntry.uses + 1 };
  nextSkills[skillKey] = target;

  if (target.lockMode !== 'UP' || target.valueTenths >= maxCap) {
    return {
      skills: nextSkills,
      result: { skillKey, displayName: target.displayName, gainedTenths: 0, newValueTenths: target.valueTenths, blockedByCap: false, lockedOrCapped: true },
    };
  }

  let chance = 1.0;
  if (!options.guaranteedBonus) {
    if (target.valueTenths < 400) chance = 0.9;
    else if (target.valueTenths < 700) chance = 0.65;
    else if (target.valueTenths < 900) chance = 0.4;
    else chance = 0.22;
  }

  if (rng() > chance) {
    return {
      skills: nextSkills,
      result: { skillKey, displayName: target.displayName, gainedTenths: 0, newValueTenths: target.valueTenths, blockedByCap: false, lockedOrCapped: false },
    };
  }

  let step = 1;
  if (target.valueTenths < 500) step = 3;
  else if (target.valueTenths < 800) step = 2;

  const allowedGain = Math.min(step, maxCap - target.valueTenths);
  const totalCurrent = computeTotalSkillTenths(nextSkills);

  if (totalCurrent + allowedGain <= COMBINED_SKILL_CAP) {
    target.valueTenths += allowedGain;
    nextSkills[skillKey] = target;
    return {
      skills: nextSkills,
      result: { skillKey, displayName: target.displayName, gainedTenths: allowedGain, newValueTenths: target.valueTenths, blockedByCap: false, lockedOrCapped: false },
    };
  }

  // 700.0 swap rule
  let dropCandidate: SkillEntry | null = null;
  for (const key of Object.keys(nextSkills) as SkillKey[]) {
    if (key === skillKey) continue;
    const candidate = nextSkills[key];
    if (candidate && candidate.lockMode === 'DOWN' && candidate.valueTenths > 0) {
      if (!dropCandidate || candidate.valueTenths > dropCandidate.valueTenths) dropCandidate = candidate;
    }
  }

  if (!dropCandidate) {
    return {
      skills: nextSkills,
      result: { skillKey, displayName: target.displayName, gainedTenths: 0, newValueTenths: target.valueTenths, blockedByCap: true, lockedOrCapped: false },
    };
  }

  const swapAmount = Math.min(allowedGain, dropCandidate.valueTenths);
  target.valueTenths += swapAmount;
  nextSkills[skillKey] = target;
  nextSkills[dropCandidate.skillKey] = {
    ...dropCandidate,
    valueTenths: dropCandidate.valueTenths - swapAmount,
  };

  return {
    skills: nextSkills,
    result: {
      skillKey,
      displayName: target.displayName,
      gainedTenths: swapAmount,
      newValueTenths: target.valueTenths,
      swappedFromKey: dropCandidate.skillKey,
      swappedFromName: dropCandidate.displayName,
      blockedByCap: false,
      lockedOrCapped: false,
    },
  };
}

export function calcCraftingOdds(skillTenths: number, minSkillTenths: number, canBeExceptional = true): {
  successChance: number;
  exceptionalChance: number;
} {
  if (skillTenths < minSkillTenths) return { successChance: 0, exceptionalChance: 0 };
  const diff = skillTenths - minSkillTenths;
  const successChance = Math.max(0.15, Math.min(0.99, 0.48 + diff / 550.0));
  const exceptionalChance =
    canBeExceptional && skillTenths >= minSkillTenths + 100
      ? Math.max(0.05, Math.min(0.45, diff / 900.0))
      : 0;
  return { successChance, exceptionalChance };
}

export function calcMeleeDamage(params: {
  weaponPower: number;
  weaponStats?: WeaponBaseStats;
  mods?: AggregatedModTotals;
  weaponSkillTenths: number;
  tacticsTenths: number;
  anatomyTenths: number;
  companionBonus: number;
  weaponDurability: number;
  rng?: () => number;
}): number {
  const rng = params.rng ?? Math.random;
  const durabilityFactor = params.weaponDurability <= 10 ? 0.55 : 1.0;
  const effWeapon = params.weaponStats
    ? computeEffectiveWeaponStats({ powerBonus: params.weaponPower, weaponStats: params.weaponStats }, params.mods)
    : null;
  const baseRoll = effWeapon
    ? effWeapon.baseDamageMin + rng() * Math.max(1, effWeapon.baseDamageMax - effWeapon.baseDamageMin)
    : 8 + params.weaponPower * 0.75 + (rng() * 6 - 2);
  const strModBonus = (params.mods?.strBonus ?? 0) * 0.35;
  const diMultiplier = 1 + (params.mods?.damageIncrease ?? 0) / 100;
  const physBoost = params.mods?.elementalWeaponFlags.physical ? 1.06 : 1.0;
  const raw =
    (baseRoll +
      strModBonus +
      (params.weaponSkillTenths / 100) * 1.35 +
      params.tacticsTenths / 120 +
      params.anatomyTenths / 200 +
      params.companionBonus * 0.6) *
    durabilityFactor *
    diMultiplier *
    physBoost;
  return Math.max(6, Math.round(raw));
}

export function calcSpellPower(params: {
  basePower: number;
  mageryTenths: number;
  synergyTenths: number;
  isHeal: boolean;
  mods?: AggregatedModTotals;
}): number {
  const div = params.isHeal ? 150 : 140;
  const intMult = 1 + (params.mods?.intBonus ?? 0) * 0.008;
  const sdiMult = params.isHeal ? 1 : 1 + (params.mods?.spellDamageIncrease ?? 0) / 100;
  return Math.round((params.basePower + (params.mageryTenths / 100) * 2 + (params.synergyTenths / div) * 2) * intMult * sdiMult);
}

export function rollCriticalStrike(params: {
  primaryTenths: number;
  focusTenths: number;
  masteriesTenths: number;
  hitChanceIncrease?: number;
  rng?: () => number;
}): { isCrit: boolean; multiplier: number } {
  const rng = params.rng ?? Math.random;
  const hciBonus = (params.hitChanceIncrease ?? 0) / 300;
  const critChance = Math.min(
    0.5,
    0.1 + params.primaryTenths / 6500 + params.focusTenths / 9000 + params.masteriesTenths / 10000 + hciBonus,
  );
  const isCrit = rng() < critChance;
  return { isCrit, multiplier: isCrit ? 1.65 : 1.0 };
}

export function calcActiveMeditation(params: {
  meditationTenths: number;
  armorRating: number;
  mageArmor?: boolean;
}): { manaRestored: number; hampered: boolean } {
  const base = 8 + params.meditationTenths / 65;
  if (params.armorRating >= 30 && !params.mageArmor) {
    return { manaRestored: Math.max(4, Math.round(base * 0.55)), hampered: true };
  }
  return { manaRestored: Math.round(base), hampered: false };
}

export function calcPassiveMeditation(
  meditationTenths: number,
  focusTenths = 0,
  mods?: AggregatedModTotals,
): { hp: number; mana: number; stamina: number } {
  return {
    hp: Math.max(0, Math.round((mods?.hpRegen ?? 0) * 0.35)),
    mana: Math.max(1, Math.round(1 + meditationTenths / 250 + focusTenths / 320 + (mods?.manaRegen ?? 0) * 0.45)),
    stamina: Math.max(2, Math.round(3 + focusTenths / 160 + (mods?.staminaRegen ?? 0) * 0.5)),
  };
}

export function calcIncomingDamage(params: {
  enemyBaseDamage: number;
  armorPower: number;
  armorDurability: number;
  parryingTenths: number;
  resistSpellsTenths: number;
  isMagicalEnemy: boolean;
  dodged: boolean;
  mods?: AggregatedModTotals;
  attackKind?: string;
}): number {
  if (params.dodged) return 0;
  const armorMit = params.armorDurability > 0 ? params.armorPower / 3 : 0;
  const parryMit = params.parryingTenths / 250;
  const resistMit = params.isMagicalEnemy ? params.resistSpellsTenths / 200 : 0;
  const dciMult = 1 - Math.min(0.45, (params.mods?.defenseChanceIncrease ?? 0) / 150);
  const elemResistPct = !params.mods
    ? 0
    : params.attackKind === 'BOSS_METEOR'
      ? params.mods.fireResist
      : params.isMagicalEnemy
        ? Math.max(params.mods.energyResist, params.mods.coldResist)
        : params.mods.physicalResist;
  const elemMult = 1 - Math.min(0.7, elemResistPct / 100) * 0.45;
  const raw = (params.enemyBaseDamage - armorMit - parryMit - resistMit) * dciMult * elemMult;
  return Math.max(3, Math.round(raw));
}

export function calcTamingChance(params: {
  tamingTenths: number;
  usedTreat: boolean;
  difficultyTenths: number;
}): number {
  const effective = params.tamingTenths + (params.usedTreat ? 150 : 0);
  const raw = 0.5 + (effective - params.difficultyTenths) / 500.0;
  return Math.max(0.15, Math.min(0.95, raw));
}

// Waypoint 3-Channel Armor & DR System constants and formulas
export const MATERIAL_AR_MULTIPLIERS: Record<string, number> = {
  iron: 1.0,
  dull_copper: 1.05,
  shadow_iron: 1.10,
  copper: 1.17,
  bronze: 1.25,
  gold: 1.35,
  agapite: 1.50,
  verite: 1.75,
  valorite: 2.10,
  mystic: 2.50,
};

export const SET_DR_BONUSES: Record<string, number> = {
  leather: 0.02,
  studded: 0.03,
  bone: 0.04,
  ringmail: 0.06,
  chainmail: 0.08,
  plate: 0.10,
};

export function calcWaypointPhysicalDR(params: {
  ar: number;
  armorType?: string;
  parryTenths: number;
  capBonus?: number;
}): { rawDr: number; cappedDr: number; overflow: number; speedBonus: number } {
  const arDr = 0.0043 * params.ar + 0.000007 * params.ar * params.ar;
  const setBonus = params.armorType ? (SET_DR_BONUSES[params.armorType] ?? 0) : 0.05;
  const parryDr = (params.parryTenths / 1000) * 0.15;
  const rawDr = Math.min(1.0, arDr + setBonus + parryDr);

  const cap = 0.70 + (params.capBonus ?? 0);
  const cappedDr = Math.min(cap, rawDr);
  const overflow = Math.max(0, rawDr - cappedDr);
  const speedBonus = overflow * 100;

  return {
    rawDr: Math.round(rawDr * 1000) / 10,
    cappedDr: Math.round(cappedDr * 1000) / 10,
    overflow: Math.round(overflow * 1000) / 10,
    speedBonus: Math.round(speedBonus * 10) / 10,
  };
}

export function calcWaypointSpellDR(params: {
  ar: number;
  magicResistTenths: number;
  meditationTenths: number;
  inscriptionTenths: number;
  evalIntTenths: number;
}): number {
  const armorComponent = Math.min(0.25, (0.0043 * params.ar * 0.5));
  const mrComponent = (params.magicResistTenths / 1000) * 0.20;
  const medComponent = (params.meditationTenths / 1000) * 0.08;
  const insComponent = (params.inscriptionTenths / 1000) * 0.08;
  const evalComponent = (params.evalIntTenths / 1000) * 0.08;
  const total = armorComponent + mrComponent + medComponent + insComponent + evalComponent;
  return Math.min(0.70, Math.round(total * 1000) / 10);
}

export function calcWaypointDotDR(params: {
  anatomyTenths: number;
  healingTenths: number;
  poisoningTenths: number;
  alchemyTenths: number;
}): number {
  const total =
    (params.anatomyTenths / 1000) * 0.20 +
    (params.healingTenths / 1000) * 0.15 +
    (params.poisoningTenths / 1000) * 0.10 +
    (params.alchemyTenths / 1000) * 0.10;
  return Math.min(0.65, Math.round(total * 1000) / 10);
}

export interface WeaponSpecialResult {
  specialName: string;
  damageMultiplier: number;
  extraDamage: number;
  staminaDrain: number;
  armorDebuffPct: number;
  debuffDurationSec: number;
  bleedTicks: number;
  bleedTickDamagePct: number;
  isHarmstring: boolean;
  isDisarm: boolean;
  isGlancing: boolean;
}

export function rollWeaponSpecial(params: {
  weaponSkillKey: 'swords' | 'macing' | 'fencing' | 'archery' | 'wrestling' | 'throwing';
  weaponSkillTenths: number;
  anatomyTenths: number;
  armsLoreTenths: number;
  isMiss: boolean;
  isPvp: boolean;
  baseDamage: number;
  rng?: () => number;
}): WeaponSpecialResult {
  const rng = params.rng ?? Math.random;
  const baseChance = params.weaponSkillTenths / 1000;
  const bonusChance = (params.anatomyTenths / 1000) * 0.05 + (params.armsLoreTenths / 1000) * 0.05;
  const totalChance = Math.min(0.49, baseChance + bonusChance);

  const triggered = rng() < totalChance;
  const result: WeaponSpecialResult = {
    specialName: 'None',
    damageMultiplier: 1.0,
    extraDamage: 0,
    staminaDrain: 0,
    armorDebuffPct: 0,
    debuffDurationSec: 0,
    bleedTicks: 0,
    bleedTickDamagePct: 0,
    isHarmstring: false,
    isDisarm: false,
    isGlancing: false,
  };

  if (params.isMiss && params.weaponSkillTenths >= 1000 && !params.isPvp) {
    const glancingRoll = 0.05 + rng() * 0.25;
    result.isGlancing = true;
    result.specialName = 'Glancing Blow';
    result.extraDamage = Math.round(params.baseDamage * glancingRoll);
    return result;
  }

  if (!triggered) return result;

  switch (params.weaponSkillKey) {
    case 'swords':
      result.specialName = 'Lacerate';
      result.bleedTicks = 3;
      result.bleedTickDamagePct = 33;
      break;
    case 'macing':
      result.specialName = 'Sunder';
      result.damageMultiplier = 1.50;
      result.armorDebuffPct = 25;
      result.debuffDurationSec = 15;
      break;
    case 'fencing':
      result.specialName = 'Nerve Strike';
      result.staminaDrain = 20;
      result.armorDebuffPct = 15;
      result.debuffDurationSec = 15;
      break;
    case 'archery':
    case 'throwing':
      result.specialName = 'Power Shot';
      result.damageMultiplier = 1.50;
      break;
    case 'wrestling':
      if (params.isPvp) {
        result.specialName = 'Harmstring';
        result.staminaDrain = 999;
        result.isHarmstring = true;
      }
      break;
  }

  return result;
}

