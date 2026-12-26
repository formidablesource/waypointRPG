export type ItemModCategory = 'ARMOR' | 'JEWEL' | 'SHIELD' | 'SPELLBOOK' | 'WEAPON';
export type ItemModType = 'PERSISTENT' | 'PERMANENT' | 'ON_HIT';

export type WeaponCrafterSkill = 'blacksmithing' | 'bowcraft_fletching' | 'carpentry';

export interface WeaponBaseStats {
  baseDamageMin: number;
  baseDamageMax: number;
  /** Base swing delay in seconds (UO Demise range 2.0s - 5.0s; lower is faster). */
  swingSpeedSec: number;
  /** Combat reach in meters (melee ~2.4-3.3m; ranged bows ~12.5-16.5m). */
  range: number;
  isRanged: boolean;
  /** Weapon crafting profession responsible for forging/fletching/carving and modding this weapon. */
  crafterSkill: WeaponCrafterSkill;
  weaponClass: 'SWORD' | 'DAGGER' | 'BOW' | 'STAFF';
  strReq?: number;
}

export type ItemModId =
  | 'balanced'
  | 'blessed'
  | 'chaos_damage'
  | 'cold_resist'
  | 'cursed'
  | 'damage_increase'
  | 'defense_chance_increase'
  | 'dexterity_bonus'
  | 'direct_damage'
  | 'durability'
  | 'elves_only'
  | 'energy_damage'
  | 'energy_resist'
  | 'enhance_potions'
  | 'faster_casting'
  | 'faster_cast_recovery'
  | 'fire_damage'
  | 'fire_resist'
  | 'hit_chance_increase'
  | 'hit_cold_area'
  | 'hit_dispel'
  | 'hit_energy_area'
  | 'hit_fireball'
  | 'hit_fire_area'
  | 'hit_harm'
  | 'hit_life_leech'
  | 'hit_lightning'
  | 'hit_lower_attack'
  | 'hit_lower_defense'
  | 'hit_magic_arrow'
  | 'hit_mana_leech'
  | 'hit_physical_area'
  | 'hit_point_increase'
  | 'hit_point_regeneration'
  | 'hit_poison_area'
  | 'hit_stamina_leech'
  | 'insured'
  | 'intelligence_bonus'
  | 'killer'
  | 'lower_ammo_cost'
  | 'lower_mana_cost'
  | 'lower_reagent_cost'
  | 'lower_requirements'
  | 'luck'
  | 'mage_armor'
  | 'mage_weapon'
  | 'mana_increase'
  | 'mana_regeneration'
  | 'night_sight'
  | 'owned_by'
  | 'physical_damage'
  | 'physical_resist'
  | 'poison_damage'
  | 'poison_resist'
  | 'protection'
  | 'reflect_physical_damage'
  | 'self_repair'
  | 'skill_bonus'
  | 'slayer'
  | 'spell_channeling'
  | 'spell_damage_increase'
  | 'stamina_increase'
  | 'stamina_regeneration'
  | 'strength_bonus'
  | 'strength_requirement'
  | 'swing_speed_increase'
  | 'uses_remaining'
  | 'use_best_weapon_skill'
  | 'velocity'
  | 'weapon_speed'
  | 'weight';

export interface ItemModDefinition {
  id: ItemModId;
  name: string;
  intensityLabel: string;
  minIntensity: number | null;
  maxIntensity: number | null;
  unit: '%' | 's' | '';
  /** Character/equipment maximum cap; null when uncapped ('-'). */
  maxCap: number | null;
  maxCapLabel: string;
  type: ItemModType;
  availability: ItemModCategory[];
  /** Categories marked with * in the UODemise guide (artifact/crafted special availability). */
  specialAvailability: ItemModCategory[];
  /** Whether a weapon profession crafter can apply/reforge this mod in the Mod Forge. */
  craftableOnWeapon: boolean;
  /** Minimum profession skill tenths (0 - 1000) to craft this mod onto a weapon. */
  minCraftSkillTenths: number;
  /** Arcane Essence cost when crafting/imbuing onto a weapon. */
  essenceCost: number;
  /** Group tag for the crafting forge filter UI. */
  craftGroup: 'OFFENSE' | 'ON_HIT' | 'DEFENSE' | 'UTILITY';
  description: string;
}

export interface ItemModEntry {
  modId: ItemModId;
  /** Numeric intensity (e.g. 35 for 35%, 2.5 for Weapon Speed 2.5s, 1 for boolean/flag mods). */
  value: number;
  /** Optional flavor label for Slayer, Skill Bonus, or Owned By. */
  detail?: string;
}

export const MAX_WEAPON_MOD_SLOTS = 5;
export const MAX_GEAR_MOD_SLOTS = 5;

export const SLAYER_TYPES = [
  'Undead Slayer',
  'Demon Slayer',
  'Arachnid Slayer',
  'Elemental Slayer',
  'Reptilian Slayer',
  'Repond Slayer',
] as const;

/**
 * Complete 71-mod catalog matching Ultima Online Age of Shadow / UOGamers: Demise
 * Character Item Mods specification.
 */
export const UO_ITEM_MODS: Record<ItemModId, ItemModDefinition> = {
  balanced: {
    id: 'balanced',
    name: 'Balanced',
    intensityLabel: '-',
    minIntensity: null,
    maxIntensity: null,
    unit: '',
    maxCap: null,
    maxCapLabel: '-',
    type: 'PERSISTENT',
    availability: ['WEAPON'],
    specialAvailability: [],
    craftableOnWeapon: true,
    minCraftSkillTenths: 350,
    essenceCost: 2,
    craftGroup: 'UTILITY',
    description: 'Allows two-handed ranged weapons to use potions freely and grants +1.2m combat poise.',
  },
  blessed: {
    id: 'blessed',
    name: 'Blessed',
    intensityLabel: '-',
    minIntensity: null,
    maxIntensity: null,
    unit: '',
    maxCap: null,
    maxCapLabel: '-',
    type: 'PERMANENT',
    availability: ['SPELLBOOK'],
    specialAvailability: ['ARMOR', 'JEWEL', 'SHIELD', 'WEAPON'],
    craftableOnWeapon: false,
    minCraftSkillTenths: 950,
    essenceCost: 5,
    craftGroup: 'UTILITY',
    description: 'Stays bound to your adventurer through death.',
  },
  chaos_damage: {
    id: 'chaos_damage',
    name: 'Chaos Damage',
    intensityLabel: '-',
    minIntensity: null,
    maxIntensity: null,
    unit: '',
    maxCap: null,
    maxCapLabel: '-',
    type: 'ON_HIT',
    availability: [],
    specialAvailability: ['WEAPON'],
    craftableOnWeapon: true,
    minCraftSkillTenths: 600,
    essenceCost: 3,
    craftGroup: 'OFFENSE',
    description: 'Splits hits across random Physical, Fire, Cold, Poison & Energy damage.',
  },
  cold_resist: {
    id: 'cold_resist',
    name: 'Cold Resist',
    intensityLabel: '1 - 15%',
    minIntensity: 1,
    maxIntensity: 15,
    unit: '%',
    maxCap: 70,
    maxCapLabel: '70%',
    type: 'PERSISTENT',
    availability: ['ARMOR', 'JEWEL', 'WEAPON'],
    specialAvailability: ['SHIELD'],
    craftableOnWeapon: true,
    minCraftSkillTenths: 200,
    essenceCost: 1,
    craftGroup: 'DEFENSE',
    description: 'Reduces incoming frost and chill damage (70% cap).',
  },
  cursed: {
    id: 'cursed',
    name: 'Cursed',
    intensityLabel: '-',
    minIntensity: null,
    maxIntensity: null,
    unit: '',
    maxCap: null,
    maxCapLabel: '-',
    type: 'PERMANENT',
    availability: [],
    specialAvailability: [],
    craftableOnWeapon: false,
    minCraftSkillTenths: 1000,
    essenceCost: 0,
    craftGroup: 'UTILITY',
    description: 'Bound relic flag preventing insurance or blessing.',
  },
  damage_increase: {
    id: 'damage_increase',
    name: 'Damage Increase',
    intensityLabel: '1 - 25/50%',
    minIntensity: 1,
    maxIntensity: 50,
    unit: '%',
    maxCap: 100,
    maxCapLabel: '100%',
    type: 'ON_HIT',
    availability: ['JEWEL', 'WEAPON'],
    specialAvailability: ['ARMOR'],
    craftableOnWeapon: true,
    minCraftSkillTenths: 150,
    essenceCost: 2,
    craftGroup: 'OFFENSE',
    description: 'Boosts weapon strike damage up to 50% per weapon (100% character cap).',
  },
  defense_chance_increase: {
    id: 'defense_chance_increase',
    name: 'Defense Chance Increase',
    intensityLabel: '1 - 15%',
    minIntensity: 1,
    maxIntensity: 15,
    unit: '%',
    maxCap: 45,
    maxCapLabel: '45%',
    type: 'PERSISTENT',
    availability: ['JEWEL', 'SHIELD', 'WEAPON'],
    specialAvailability: ['ARMOR'],
    craftableOnWeapon: true,
    minCraftSkillTenths: 200,
    essenceCost: 1,
    craftGroup: 'DEFENSE',
    description: 'Increases melee evasion/deflect mitigation (45% cap).',
  },
  dexterity_bonus: {
    id: 'dexterity_bonus',
    name: 'Dexterity Bonus',
    intensityLabel: '1 - 8',
    minIntensity: 1,
    maxIntensity: 8,
    unit: '',
    maxCap: 25,
    maxCapLabel: '25',
    type: 'PERSISTENT',
    availability: ['JEWEL'],
    specialAvailability: ['ARMOR', 'WEAPON'],
    craftableOnWeapon: true,
    minCraftSkillTenths: 300,
    essenceCost: 2,
    craftGroup: 'UTILITY',
    description: 'Grants +Dexterity bonus to stamina and swing rhythm (25 cap).',
  },
  direct_damage: {
    id: 'direct_damage',
    name: 'Direct Damage',
    intensityLabel: '-',
    minIntensity: null,
    maxIntensity: null,
    unit: '',
    maxCap: null,
    maxCapLabel: '-',
    type: 'ON_HIT',
    availability: [],
    specialAvailability: ['WEAPON'],
    craftableOnWeapon: false,
    minCraftSkillTenths: 900,
    essenceCost: 4,
    craftGroup: 'OFFENSE',
    description: 'Deals unblockable direct damage bypassing standard armor absorption.',
  },
  durability: {
    id: 'durability',
    name: 'Durability',
    intensityLabel: '1 - 255',
    minIntensity: 1,
    maxIntensity: 255,
    unit: '',
    maxCap: 255,
    maxCapLabel: '255',
    type: 'PERMANENT',
    availability: ['ARMOR', 'SHIELD', 'WEAPON'],
    specialAvailability: [],
    craftableOnWeapon: true,
    minCraftSkillTenths: 100,
    essenceCost: 1,
    craftGroup: 'UTILITY',
    description: 'Reinforces maximum weapon durability up to 255.',
  },
  elves_only: {
    id: 'elves_only',
    name: 'Elves Only',
    intensityLabel: '-',
    minIntensity: null,
    maxIntensity: null,
    unit: '',
    maxCap: null,
    maxCapLabel: '-',
    type: 'PERMANENT',
    availability: ['ARMOR'],
    specialAvailability: [],
    craftableOnWeapon: false,
    minCraftSkillTenths: 500,
    essenceCost: 1,
    craftGroup: 'UTILITY',
    description: 'Elven-forged gear lighter on the frame.',
  },
  energy_damage: {
    id: 'energy_damage',
    name: 'Energy Damage',
    intensityLabel: '-',
    minIntensity: null,
    maxIntensity: null,
    unit: '',
    maxCap: null,
    maxCapLabel: '-',
    type: 'ON_HIT',
    availability: ['WEAPON'],
    specialAvailability: [],
    craftableOnWeapon: true,
    minCraftSkillTenths: 300,
    essenceCost: 2,
    craftGroup: 'OFFENSE',
    description: 'Infuses weapon hits with storm-charged Energy damage.',
  },
  energy_resist: {
    id: 'energy_resist',
    name: 'Energy Resist',
    intensityLabel: '1 - 15%',
    minIntensity: 1,
    maxIntensity: 15,
    unit: '%',
    maxCap: 70,
    maxCapLabel: '70%',
    type: 'PERSISTENT',
    availability: ['ARMOR', 'JEWEL', 'WEAPON'],
    specialAvailability: [],
    craftableOnWeapon: true,
    minCraftSkillTenths: 200,
    essenceCost: 1,
    craftGroup: 'DEFENSE',
    description: 'Reduces incoming arcane and lightning damage (70% cap).',
  },
  enhance_potions: {
    id: 'enhance_potions',
    name: 'Enhance Potions',
    intensityLabel: '5 - 25%',
    minIntensity: 5,
    maxIntensity: 25,
    unit: '%',
    maxCap: 50,
    maxCapLabel: '50%',
    type: 'PERSISTENT',
    availability: ['JEWEL'],
    specialAvailability: [],
    craftableOnWeapon: false,
    minCraftSkillTenths: 400,
    essenceCost: 2,
    craftGroup: 'UTILITY',
    description: 'Increases potency of healing, mana, and explosion potions (50% cap).',
  },
  faster_casting: {
    id: 'faster_casting',
    name: 'Faster Casting',
    intensityLabel: '1',
    minIntensity: 1,
    maxIntensity: 1,
    unit: '',
    maxCap: 4,
    maxCapLabel: '4',
    type: 'PERSISTENT',
    availability: ['JEWEL', 'SPELLBOOK'],
    specialAvailability: ['ARMOR', 'SHIELD', 'WEAPON'],
    craftableOnWeapon: true,
    minCraftSkillTenths: 450,
    essenceCost: 2,
    craftGroup: 'UTILITY',
    description: 'Shortens spell cooldowns & windup (FC cap 4).',
  },
  faster_cast_recovery: {
    id: 'faster_cast_recovery',
    name: 'Faster Cast Recovery',
    intensityLabel: '1 - 3',
    minIntensity: 1,
    maxIntensity: 3,
    unit: '',
    maxCap: 6,
    maxCapLabel: '6',
    type: 'PERSISTENT',
    availability: ['JEWEL', 'SPELLBOOK'],
    specialAvailability: ['ARMOR', 'SHIELD', 'WEAPON'],
    craftableOnWeapon: true,
    minCraftSkillTenths: 450,
    essenceCost: 2,
    craftGroup: 'UTILITY',
    description: 'Speeds up recovery between spell casts (FCR cap 6).',
  },
  fire_damage: {
    id: 'fire_damage',
    name: 'Fire Damage',
    intensityLabel: '-',
    minIntensity: null,
    maxIntensity: null,
    unit: '',
    maxCap: null,
    maxCapLabel: '-',
    type: 'ON_HIT',
    availability: ['WEAPON'],
    specialAvailability: [],
    craftableOnWeapon: true,
    minCraftSkillTenths: 300,
    essenceCost: 2,
    craftGroup: 'OFFENSE',
    description: 'Sears foes with Fire damage on every strike.',
  },
  fire_resist: {
    id: 'fire_resist',
    name: 'Fire Resist',
    intensityLabel: '1 - 15%',
    minIntensity: 1,
    maxIntensity: 15,
    unit: '%',
    maxCap: 70,
    maxCapLabel: '70%',
    type: 'PERSISTENT',
    availability: ['ARMOR', 'JEWEL', 'WEAPON'],
    specialAvailability: [],
    craftableOnWeapon: true,
    minCraftSkillTenths: 200,
    essenceCost: 1,
    craftGroup: 'DEFENSE',
    description: 'Reduces incoming fire and meteor damage (70% cap).',
  },
  hit_chance_increase: {
    id: 'hit_chance_increase',
    name: 'Hit Chance Increase',
    intensityLabel: '1 - 15%',
    minIntensity: 1,
    maxIntensity: 15,
    unit: '%',
    maxCap: 45,
    maxCapLabel: '45%',
    type: 'PERSISTENT',
    availability: ['JEWEL', 'WEAPON'],
    specialAvailability: ['ARMOR', 'SHIELD'],
    craftableOnWeapon: true,
    minCraftSkillTenths: 150,
    essenceCost: 1,
    craftGroup: 'OFFENSE',
    description: 'Improves strike accuracy & critical hit chance (45% cap).',
  },
  hit_cold_area: {
    id: 'hit_cold_area',
    name: 'Hit Cold Area',
    intensityLabel: '2 - 50%',
    minIntensity: 2,
    maxIntensity: 50,
    unit: '%',
    maxCap: 100,
    maxCapLabel: '100%',
    type: 'ON_HIT',
    availability: ['WEAPON'],
    specialAvailability: [],
    craftableOnWeapon: true,
    minCraftSkillTenths: 400,
    essenceCost: 2,
    craftGroup: 'ON_HIT',
    description: 'Chance on hit to erupt an icy blast hitting nearby enemies.',
  },
  hit_dispel: {
    id: 'hit_dispel',
    name: 'Hit Dispel',
    intensityLabel: '2 - 50%',
    minIntensity: 2,
    maxIntensity: 50,
    unit: '%',
    maxCap: 100,
    maxCapLabel: '100%',
    type: 'ON_HIT',
    availability: ['WEAPON'],
    specialAvailability: [],
    craftableOnWeapon: true,
    minCraftSkillTenths: 350,
    essenceCost: 2,
    craftGroup: 'ON_HIT',
    description: 'Chance on hit to strip wards & bonus surge off summoned/arcane foes.',
  },
  hit_energy_area: {
    id: 'hit_energy_area',
    name: 'Hit Energy Area',
    intensityLabel: '2 - 50%',
    minIntensity: 2,
    maxIntensity: 50,
    unit: '%',
    maxCap: 100,
    maxCapLabel: '100%',
    type: 'ON_HIT',
    availability: ['WEAPON'],
    specialAvailability: [],
    craftableOnWeapon: true,
    minCraftSkillTenths: 400,
    essenceCost: 2,
    craftGroup: 'ON_HIT',
    description: 'Chance on hit to discharge shockwaves around the target.',
  },
  hit_fireball: {
    id: 'hit_fireball',
    name: 'Hit Fireball',
    intensityLabel: '2 - 50%',
    minIntensity: 2,
    maxIntensity: 50,
    unit: '%',
    maxCap: 100,
    maxCapLabel: '100%',
    type: 'ON_HIT',
    availability: ['WEAPON'],
    specialAvailability: [],
    craftableOnWeapon: true,
    minCraftSkillTenths: 350,
    essenceCost: 2,
    craftGroup: 'ON_HIT',
    description: 'Chance on hit to detonate a Fireball spell on the target.',
  },
  hit_fire_area: {
    id: 'hit_fire_area',
    name: 'Hit Fire Area',
    intensityLabel: '2 - 50%',
    minIntensity: 2,
    maxIntensity: 50,
    unit: '%',
    maxCap: 100,
    maxCapLabel: '100%',
    type: 'ON_HIT',
    availability: ['WEAPON'],
    specialAvailability: [],
    craftableOnWeapon: true,
    minCraftSkillTenths: 400,
    essenceCost: 2,
    craftGroup: 'ON_HIT',
    description: 'Chance on hit to trigger a blazing AoE flame ring.',
  },
  hit_harm: {
    id: 'hit_harm',
    name: 'Hit Harm',
    intensityLabel: '2 - 50%',
    minIntensity: 2,
    maxIntensity: 50,
    unit: '%',
    maxCap: 100,
    maxCapLabel: '100%',
    type: 'ON_HIT',
    availability: ['WEAPON'],
    specialAvailability: [],
    craftableOnWeapon: true,
    minCraftSkillTenths: 280,
    essenceCost: 2,
    craftGroup: 'ON_HIT',
    description: 'Chance on hit to cast Harm dealing bonus close-range cold/necro damage.',
  },
  hit_life_leech: {
    id: 'hit_life_leech',
    name: 'Hit Life Leech',
    intensityLabel: '2 - 50%',
    minIntensity: 2,
    maxIntensity: 50,
    unit: '%',
    maxCap: 100,
    maxCapLabel: '100%',
    type: 'ON_HIT',
    availability: ['WEAPON'],
    specialAvailability: [],
    craftableOnWeapon: true,
    minCraftSkillTenths: 250,
    essenceCost: 2,
    craftGroup: 'ON_HIT',
    description: 'Drains a percentage of damage dealt back into your Hit Points.',
  },
  hit_lightning: {
    id: 'hit_lightning',
    name: 'Hit Lightning',
    intensityLabel: '2 - 50%',
    minIntensity: 2,
    maxIntensity: 50,
    unit: '%',
    maxCap: 100,
    maxCapLabel: '100%',
    type: 'ON_HIT',
    availability: ['WEAPON'],
    specialAvailability: [],
    craftableOnWeapon: true,
    minCraftSkillTenths: 380,
    essenceCost: 2,
    craftGroup: 'ON_HIT',
    description: 'Chance on hit to strike the target with a crackling Lightning bolt.',
  },
  hit_lower_attack: {
    id: 'hit_lower_attack',
    name: 'Hit Lower Attack',
    intensityLabel: '2 - 50%',
    minIntensity: 2,
    maxIntensity: 50,
    unit: '%',
    maxCap: 100,
    maxCapLabel: '100%',
    type: 'ON_HIT',
    availability: ['WEAPON'],
    specialAvailability: [],
    craftableOnWeapon: true,
    minCraftSkillTenths: 260,
    essenceCost: 1,
    craftGroup: 'ON_HIT',
    description: 'Weakens enemy counterattacks on hit.',
  },
  hit_lower_defense: {
    id: 'hit_lower_defense',
    name: 'Hit Lower Defense',
    intensityLabel: '2 - 50%',
    minIntensity: 2,
    maxIntensity: 50,
    unit: '%',
    maxCap: 100,
    maxCapLabel: '100%',
    type: 'ON_HIT',
    availability: ['WEAPON'],
    specialAvailability: [],
    craftableOnWeapon: true,
    minCraftSkillTenths: 260,
    essenceCost: 1,
    craftGroup: 'ON_HIT',
    description: 'Sundering proc that lowers foe armor & raises follow-up hit damage.',
  },
  hit_magic_arrow: {
    id: 'hit_magic_arrow',
    name: 'Hit Magic Arrow',
    intensityLabel: '2 - 50%',
    minIntensity: 2,
    maxIntensity: 50,
    unit: '%',
    maxCap: 100,
    maxCapLabel: '100%',
    type: 'ON_HIT',
    availability: ['WEAPON'],
    specialAvailability: [],
    craftableOnWeapon: true,
    minCraftSkillTenths: 200,
    essenceCost: 1,
    craftGroup: 'ON_HIT',
    description: 'Chance on hit to launch an instant Magic Arrow bolt.',
  },
  hit_mana_leech: {
    id: 'hit_mana_leech',
    name: 'Hit Mana Leech',
    intensityLabel: '2 - 50%',
    minIntensity: 2,
    maxIntensity: 50,
    unit: '%',
    maxCap: 100,
    maxCapLabel: '100%',
    type: 'ON_HIT',
    availability: ['WEAPON'],
    specialAvailability: [],
    craftableOnWeapon: true,
    minCraftSkillTenths: 250,
    essenceCost: 2,
    craftGroup: 'ON_HIT',
    description: 'Siphons Mana back to the wielder on successful hits.',
  },
  hit_physical_area: {
    id: 'hit_physical_area',
    name: 'Hit Physical Area',
    intensityLabel: '2 - 50%',
    minIntensity: 2,
    maxIntensity: 50,
    unit: '%',
    maxCap: 100,
    maxCapLabel: '100%',
    type: 'ON_HIT',
    availability: ['WEAPON'],
    specialAvailability: [],
    craftableOnWeapon: true,
    minCraftSkillTenths: 380,
    essenceCost: 2,
    craftGroup: 'ON_HIT',
    description: 'Chance on hit to cleave surrounding foes with steel shockwaves.',
  },
  hit_point_increase: {
    id: 'hit_point_increase',
    name: 'Hit Point Increase',
    intensityLabel: '1 - 5',
    minIntensity: 1,
    maxIntensity: 5,
    unit: '',
    maxCap: 25,
    maxCapLabel: '25',
    type: 'PERSISTENT',
    availability: ['ARMOR'],
    specialAvailability: [],
    craftableOnWeapon: false,
    minCraftSkillTenths: 300,
    essenceCost: 1,
    craftGroup: 'DEFENSE',
    description: 'Increases maximum Hit Points (25 cap).',
  },
  hit_point_regeneration: {
    id: 'hit_point_regeneration',
    name: 'Hit Point Regeneration',
    intensityLabel: '1 - 2',
    minIntensity: 1,
    maxIntensity: 2,
    unit: '',
    maxCap: 18,
    maxCapLabel: '18 (+2 Human)',
    type: 'PERSISTENT',
    availability: ['ARMOR'],
    specialAvailability: ['JEWEL', 'SHIELD', 'WEAPON'],
    craftableOnWeapon: true,
    minCraftSkillTenths: 380,
    essenceCost: 2,
    craftGroup: 'DEFENSE',
    description: 'Passive HP regeneration tick (18 cap; +2 human racial bonus after cap).',
  },
  hit_poison_area: {
    id: 'hit_poison_area',
    name: 'Hit Poison Area',
    intensityLabel: '2 - 50%',
    minIntensity: 2,
    maxIntensity: 50,
    unit: '%',
    maxCap: 100,
    maxCapLabel: '100%',
    type: 'ON_HIT',
    availability: ['WEAPON'],
    specialAvailability: [],
    craftableOnWeapon: true,
    minCraftSkillTenths: 400,
    essenceCost: 2,
    craftGroup: 'ON_HIT',
    description: 'Chance on hit to release a venomous cloud around enemies.',
  },
  hit_stamina_leech: {
    id: 'hit_stamina_leech',
    name: 'Hit Stamina Leech',
    intensityLabel: '2 - 50%',
    minIntensity: 2,
    maxIntensity: 50,
    unit: '%',
    maxCap: 100,
    maxCapLabel: '100%',
    type: 'ON_HIT',
    availability: ['WEAPON'],
    specialAvailability: [],
    craftableOnWeapon: true,
    minCraftSkillTenths: 220,
    essenceCost: 1,
    craftGroup: 'ON_HIT',
    description: 'Restores Stamina on successful weapon hits.',
  },
  insured: {
    id: 'insured',
    name: 'Insured',
    intensityLabel: '-',
    minIntensity: null,
    maxIntensity: null,
    unit: '',
    maxCap: null,
    maxCapLabel: '-',
    type: 'PERMANENT',
    availability: ['ARMOR', 'JEWEL', 'SHIELD', 'WEAPON'],
    specialAvailability: [],
    craftableOnWeapon: false,
    minCraftSkillTenths: 100,
    essenceCost: 0,
    craftGroup: 'UTILITY',
    description: 'Insured item retained cleanly upon spirit resurrection.',
  },
  intelligence_bonus: {
    id: 'intelligence_bonus',
    name: 'Intelligence Bonus',
    intensityLabel: '1 - 8',
    minIntensity: 1,
    maxIntensity: 8,
    unit: '',
    maxCap: 25,
    maxCapLabel: '25',
    type: 'PERSISTENT',
    availability: ['JEWEL', 'SPELLBOOK'],
    specialAvailability: ['ARMOR'],
    craftableOnWeapon: false,
    minCraftSkillTenths: 300,
    essenceCost: 2,
    craftGroup: 'UTILITY',
    description: 'Raises Intelligence & mana pool (25 cap).',
  },
  killer: {
    id: 'killer',
    name: 'Killer',
    intensityLabel: '1 - 100',
    minIntensity: 1,
    maxIntensity: 100,
    unit: '',
    maxCap: 100,
    maxCapLabel: '100',
    type: 'ON_HIT',
    availability: [],
    specialAvailability: ['WEAPON'],
    craftableOnWeapon: false,
    minCraftSkillTenths: 950,
    essenceCost: 5,
    craftGroup: 'OFFENSE',
    description: 'Deadly artifact property amplifying execution strikes (100 cap).',
  },
  lower_ammo_cost: {
    id: 'lower_ammo_cost',
    name: 'Lower Ammo Cost',
    intensityLabel: '20%',
    minIntensity: 20,
    maxIntensity: 20,
    unit: '%',
    maxCap: null,
    maxCapLabel: '-',
    type: 'PERSISTENT',
    availability: [],
    specialAvailability: ['WEAPON'],
    craftableOnWeapon: true,
    minCraftSkillTenths: 280,
    essenceCost: 1,
    craftGroup: 'UTILITY',
    description: '20% chance to conserve arrows/bolts or stamina on ranged shots.',
  },
  lower_mana_cost: {
    id: 'lower_mana_cost',
    name: 'Lower Mana Cost',
    intensityLabel: '1 - 8%',
    minIntensity: 1,
    maxIntensity: 8,
    unit: '%',
    maxCap: 40,
    maxCapLabel: '40%',
    type: 'PERSISTENT',
    availability: ['ARMOR', 'JEWEL', 'SPELLBOOK'],
    specialAvailability: [],
    craftableOnWeapon: false,
    minCraftSkillTenths: 300,
    essenceCost: 2,
    craftGroup: 'UTILITY',
    description: 'Reduces mana spent on spells and special moves (40% cap).',
  },
  lower_reagent_cost: {
    id: 'lower_reagent_cost',
    name: 'Lower Reagent Cost',
    intensityLabel: '1 - 20%',
    minIntensity: 1,
    maxIntensity: 20,
    unit: '%',
    maxCap: 100,
    maxCapLabel: '100%',
    type: 'PERSISTENT',
    availability: ['ARMOR', 'JEWEL', 'SPELLBOOK'],
    specialAvailability: [],
    craftableOnWeapon: false,
    minCraftSkillTenths: 280,
    essenceCost: 1,
    craftGroup: 'UTILITY',
    description: 'Reduces spell reagent consumption up to 100%.',
  },
  lower_requirements: {
    id: 'lower_requirements',
    name: 'Lower Requirements',
    intensityLabel: '10 - 100%',
    minIntensity: 10,
    maxIntensity: 100,
    unit: '%',
    maxCap: 100,
    maxCapLabel: '100%',
    type: 'PERSISTENT',
    availability: ['ARMOR', 'SHIELD', 'WEAPON'],
    specialAvailability: [],
    craftableOnWeapon: true,
    minCraftSkillTenths: 120,
    essenceCost: 1,
    craftGroup: 'UTILITY',
    description: 'Reduces Strength Requirement up to 100%.',
  },
  luck: {
    id: 'luck',
    name: 'Luck',
    intensityLabel: '1 - 100',
    minIntensity: 1,
    maxIntensity: 100,
    unit: '',
    maxCap: null,
    maxCapLabel: '-',
    type: 'PERSISTENT',
    availability: ['ARMOR', 'JEWEL', 'SHIELD', 'WEAPON'],
    specialAvailability: [],
    craftableOnWeapon: true,
    minCraftSkillTenths: 250,
    essenceCost: 1,
    craftGroup: 'UTILITY',
    description: 'Increases monster loot mod quality & bonus gold finds.',
  },
  mage_armor: {
    id: 'mage_armor',
    name: 'Mage Armor',
    intensityLabel: '-',
    minIntensity: null,
    maxIntensity: null,
    unit: '',
    maxCap: null,
    maxCapLabel: '-',
    type: 'PERSISTENT',
    availability: ['ARMOR'],
    specialAvailability: [],
    craftableOnWeapon: false,
    minCraftSkillTenths: 400,
    essenceCost: 2,
    craftGroup: 'UTILITY',
    description: 'Allows heavy armor pieces to be worn without hampering Meditation.',
  },
  mage_weapon: {
    id: 'mage_weapon',
    name: 'Mage Weapon',
    intensityLabel: '-20 - -29',
    minIntensity: -29,
    maxIntensity: -20,
    unit: '',
    maxCap: 0,
    maxCapLabel: '0',
    type: 'PERSISTENT',
    availability: ['WEAPON'],
    specialAvailability: [],
    craftableOnWeapon: true,
    minCraftSkillTenths: 420,
    essenceCost: 2,
    craftGroup: 'UTILITY',
    description: 'Lets Magery substitute for Weapon Skill (offset -20 to -29).',
  },
  mana_increase: {
    id: 'mana_increase',
    name: 'Mana Increase',
    intensityLabel: '1 - 8',
    minIntensity: 1,
    maxIntensity: 8,
    unit: '',
    maxCap: null,
    maxCapLabel: '-',
    type: 'PERSISTENT',
    availability: ['ARMOR', 'SPELLBOOK'],
    specialAvailability: [],
    craftableOnWeapon: false,
    minCraftSkillTenths: 280,
    essenceCost: 1,
    craftGroup: 'UTILITY',
    description: 'Adds +Mana to maximum mana pool.',
  },
  mana_regeneration: {
    id: 'mana_regeneration',
    name: 'Mana Regeneration',
    intensityLabel: '1 - 2',
    minIntensity: 1,
    maxIntensity: 2,
    unit: '',
    maxCap: 18,
    maxCapLabel: '18',
    type: 'PERSISTENT',
    availability: ['ARMOR', 'SPELLBOOK'],
    specialAvailability: ['JEWEL'],
    craftableOnWeapon: false,
    minCraftSkillTenths: 320,
    essenceCost: 2,
    craftGroup: 'UTILITY',
    description: 'Boosts passive Mana Regeneration (18 cap).',
  },
  night_sight: {
    id: 'night_sight',
    name: 'Night Sight',
    intensityLabel: '-',
    minIntensity: null,
    maxIntensity: null,
    unit: '',
    maxCap: null,
    maxCapLabel: '-',
    type: 'PERSISTENT',
    availability: ['ARMOR', 'JEWEL'],
    specialAvailability: [],
    craftableOnWeapon: false,
    minCraftSkillTenths: 100,
    essenceCost: 1,
    craftGroup: 'UTILITY',
    description: 'Pierces dungeon darkness and nighttime haze.',
  },
  owned_by: {
    id: 'owned_by',
    name: 'Owned By',
    intensityLabel: '-',
    minIntensity: null,
    maxIntensity: null,
    unit: '',
    maxCap: null,
    maxCapLabel: '-',
    type: 'PERMANENT',
    availability: [],
    specialAvailability: ['ARMOR', 'JEWEL', 'SHIELD', 'WEAPON'],
    craftableOnWeapon: false,
    minCraftSkillTenths: 1000,
    essenceCost: 0,
    craftGroup: 'UTILITY',
    description: 'Personal engraving marking the rightful owner.',
  },
  physical_damage: {
    id: 'physical_damage',
    name: 'Physical Damage',
    intensityLabel: '-',
    minIntensity: null,
    maxIntensity: null,
    unit: '',
    maxCap: null,
    maxCapLabel: '-',
    type: 'ON_HIT',
    availability: ['WEAPON'],
    specialAvailability: [],
    craftableOnWeapon: true,
    minCraftSkillTenths: 100,
    essenceCost: 1,
    craftGroup: 'OFFENSE',
    description: 'Concentrates strike force into pure crushing Physical damage (+6%).',
  },
  physical_resist: {
    id: 'physical_resist',
    name: 'Physical Resist',
    intensityLabel: '1 - 15%',
    minIntensity: 1,
    maxIntensity: 15,
    unit: '%',
    maxCap: 70,
    maxCapLabel: '70%',
    type: 'PERSISTENT',
    availability: ['ARMOR', 'JEWEL', 'SHIELD', 'WEAPON'],
    specialAvailability: [],
    craftableOnWeapon: true,
    minCraftSkillTenths: 200,
    essenceCost: 1,
    craftGroup: 'DEFENSE',
    description: 'Reduces incoming physical melee & arrow damage (70% cap).',
  },
  poison_damage: {
    id: 'poison_damage',
    name: 'Poison Damage',
    intensityLabel: '-',
    minIntensity: null,
    maxIntensity: null,
    unit: '',
    maxCap: null,
    maxCapLabel: '-',
    type: 'ON_HIT',
    availability: ['WEAPON'],
    specialAvailability: [],
    craftableOnWeapon: true,
    minCraftSkillTenths: 300,
    essenceCost: 2,
    craftGroup: 'OFFENSE',
    description: 'Coats weapon strikes with toxic Poison damage.',
  },
  poison_resist: {
    id: 'poison_resist',
    name: 'Poison Resist',
    intensityLabel: '1 - 15%',
    minIntensity: 1,
    maxIntensity: 15,
    unit: '%',
    maxCap: 70,
    maxCapLabel: '70%',
    type: 'PERSISTENT',
    availability: ['ARMOR', 'JEWEL', 'SHIELD', 'WEAPON'],
    specialAvailability: [],
    craftableOnWeapon: true,
    minCraftSkillTenths: 200,
    essenceCost: 1,
    craftGroup: 'DEFENSE',
    description: 'Reduces incoming venom & acid damage (70% cap).',
  },
  protection: {
    id: 'protection',
    name: 'Protection',
    intensityLabel: '1 - 60%',
    minIntensity: 1,
    maxIntensity: 60,
    unit: '%',
    maxCap: 60,
    maxCapLabel: '60%',
    type: 'ON_HIT',
    availability: [],
    specialAvailability: ['ARMOR', 'SHIELD'],
    craftableOnWeapon: false,
    minCraftSkillTenths: 700,
    essenceCost: 3,
    craftGroup: 'DEFENSE',
    description: 'Prevents spell disruption while taking hits (60% cap).',
  },
  reflect_physical_damage: {
    id: 'reflect_physical_damage',
    name: 'Reflect Physical Damage',
    intensityLabel: '1 - 15%',
    minIntensity: 1,
    maxIntensity: 15,
    unit: '%',
    maxCap: 100,
    maxCapLabel: '100%',
    type: 'ON_HIT',
    availability: ['ARMOR', 'SHIELD'],
    specialAvailability: [],
    craftableOnWeapon: false,
    minCraftSkillTenths: 320,
    essenceCost: 2,
    craftGroup: 'DEFENSE',
    description: 'Reflects a portion of physical damage back onto attackers (100% cap).',
  },
  self_repair: {
    id: 'self_repair',
    name: 'Self Repair',
    intensityLabel: '1 - 5',
    minIntensity: 1,
    maxIntensity: 5,
    unit: '',
    maxCap: 5,
    maxCapLabel: '5',
    type: 'ON_HIT',
    availability: ['ARMOR', 'SHIELD'],
    specialAvailability: ['WEAPON'],
    craftableOnWeapon: true,
    minCraftSkillTenths: 320,
    essenceCost: 2,
    craftGroup: 'UTILITY',
    description: 'Automatically mends durability during combat (5 cap).',
  },
  skill_bonus: {
    id: 'skill_bonus',
    name: 'Skill Bonus',
    intensityLabel: '1 - 15',
    minIntensity: 1,
    maxIntensity: 15,
    unit: '',
    maxCap: null,
    maxCapLabel: '-',
    type: 'PERSISTENT',
    availability: ['JEWEL', 'SPELLBOOK'],
    specialAvailability: [],
    craftableOnWeapon: false,
    minCraftSkillTenths: 350,
    essenceCost: 2,
    craftGroup: 'UTILITY',
    description: 'Grants +1 to +15 bonus points to a core skill.',
  },
  slayer: {
    id: 'slayer',
    name: 'Slayer',
    intensityLabel: '-',
    minIntensity: null,
    maxIntensity: null,
    unit: '',
    maxCap: null,
    maxCapLabel: '-',
    type: 'ON_HIT',
    availability: ['SPELLBOOK', 'WEAPON'],
    specialAvailability: [],
    craftableOnWeapon: true,
    minCraftSkillTenths: 500,
    essenceCost: 3,
    craftGroup: 'OFFENSE',
    description: 'Doubles damage against matching monster bloodlines (Undead, Arachnid, Demon, etc.).',
  },
  spell_channeling: {
    id: 'spell_channeling',
    name: 'Spell Channeling',
    intensityLabel: '-',
    minIntensity: null,
    maxIntensity: null,
    unit: '',
    maxCap: null,
    maxCapLabel: '-',
    type: 'PERSISTENT',
    availability: ['SHIELD', 'WEAPON'],
    specialAvailability: [],
    craftableOnWeapon: true,
    minCraftSkillTenths: 360,
    essenceCost: 2,
    craftGroup: 'UTILITY',
    description: 'Allows casting spells cleanly while holding the weapon without unequipping.',
  },
  spell_damage_increase: {
    id: 'spell_damage_increase',
    name: 'Spell Damage Increase',
    intensityLabel: '1 - 12%',
    minIntensity: 1,
    maxIntensity: 12,
    unit: '%',
    maxCap: null,
    maxCapLabel: '-',
    type: 'PERSISTENT',
    availability: ['JEWEL', 'SPELLBOOK'],
    specialAvailability: [],
    craftableOnWeapon: false,
    minCraftSkillTenths: 350,
    essenceCost: 2,
    craftGroup: 'OFFENSE',
    description: 'Increases offensive spell damage (+1% to +12% per piece).',
  },
  stamina_increase: {
    id: 'stamina_increase',
    name: 'Stamina Increase',
    intensityLabel: '1 - 8',
    minIntensity: 1,
    maxIntensity: 8,
    unit: '',
    maxCap: null,
    maxCapLabel: '-',
    type: 'PERSISTENT',
    availability: ['ARMOR'],
    specialAvailability: [],
    craftableOnWeapon: false,
    minCraftSkillTenths: 250,
    essenceCost: 1,
    craftGroup: 'UTILITY',
    description: 'Raises maximum Stamina pool.',
  },
  stamina_regeneration: {
    id: 'stamina_regeneration',
    name: 'Stamina Regeneration',
    intensityLabel: '1 - 3',
    minIntensity: 1,
    maxIntensity: 3,
    unit: '',
    maxCap: 24,
    maxCapLabel: '24',
    type: 'PERSISTENT',
    availability: ['ARMOR'],
    specialAvailability: [],
    craftableOnWeapon: false,
    minCraftSkillTenths: 300,
    essenceCost: 2,
    craftGroup: 'UTILITY',
    description: 'Boosts passive Stamina Regeneration (24 cap).',
  },
  strength_bonus: {
    id: 'strength_bonus',
    name: 'Strength Bonus',
    intensityLabel: '1 - 8',
    minIntensity: 1,
    maxIntensity: 8,
    unit: '',
    maxCap: 25,
    maxCapLabel: '25',
    type: 'PERSISTENT',
    availability: ['JEWEL'],
    specialAvailability: ['ARMOR'],
    craftableOnWeapon: false,
    minCraftSkillTenths: 300,
    essenceCost: 2,
    craftGroup: 'UTILITY',
    description: 'Raises Strength & melee health bonus (25 cap).',
  },
  strength_requirement: {
    id: 'strength_requirement',
    name: 'Strength Requirement',
    intensityLabel: '10 - 95',
    minIntensity: 10,
    maxIntensity: 95,
    unit: '',
    maxCap: 95,
    maxCapLabel: '95',
    type: 'PERMANENT',
    availability: ['ARMOR', 'SHIELD', 'WEAPON'],
    specialAvailability: [],
    craftableOnWeapon: false,
    minCraftSkillTenths: 100,
    essenceCost: 0,
    craftGroup: 'UTILITY',
    description: 'Minimum Strength needed to wield at full efficiency.',
  },
  swing_speed_increase: {
    id: 'swing_speed_increase',
    name: 'Swing Speed Increase',
    intensityLabel: '5 - 30%',
    minIntensity: 5,
    maxIntensity: 30,
    unit: '%',
    maxCap: null,
    maxCapLabel: '-',
    type: 'PERSISTENT',
    availability: ['WEAPON'],
    specialAvailability: ['ARMOR', 'SHIELD'],
    craftableOnWeapon: true,
    minCraftSkillTenths: 200,
    essenceCost: 2,
    craftGroup: 'OFFENSE',
    description: 'Accelerates weapon swing frequency by 5% to 30%.',
  },
  uses_remaining: {
    id: 'uses_remaining',
    name: 'Uses Remaining',
    intensityLabel: '0 - ?',
    minIntensity: 1,
    maxIntensity: 50,
    unit: '',
    maxCap: null,
    maxCapLabel: '-',
    type: 'PERMANENT',
    availability: [],
    specialAvailability: [],
    craftableOnWeapon: false,
    minCraftSkillTenths: 0,
    essenceCost: 0,
    craftGroup: 'UTILITY',
    description: 'Charges left on a tool, scroll, or runic craft kit.',
  },
  use_best_weapon_skill: {
    id: 'use_best_weapon_skill',
    name: 'Use Best Weapon Skill',
    intensityLabel: '-',
    minIntensity: null,
    maxIntensity: null,
    unit: '',
    maxCap: null,
    maxCapLabel: '-',
    type: 'PERSISTENT',
    availability: ['WEAPON'],
    specialAvailability: [],
    craftableOnWeapon: true,
    minCraftSkillTenths: 400,
    essenceCost: 2,
    craftGroup: 'UTILITY',
    description: 'Wielder automatically applies their highest combat skill (Melee, Archery, Throwing, Bushido, Chivalry).',
  },
  velocity: {
    id: 'velocity',
    name: 'Velocity',
    intensityLabel: '2 - 50%',
    minIntensity: 2,
    maxIntensity: 50,
    unit: '%',
    maxCap: 100,
    maxCapLabel: '100%',
    type: 'ON_HIT',
    availability: ['WEAPON'],
    specialAvailability: [],
    craftableOnWeapon: true,
    minCraftSkillTenths: 320,
    essenceCost: 2,
    craftGroup: 'ON_HIT',
    description: 'Ranged shot velocity bonus dealing extra kinetic damage based on distance (100% cap).',
  },
  weapon_speed: {
    id: 'weapon_speed',
    name: 'Weapon Speed',
    intensityLabel: '2s - 5s',
    minIntensity: 2.0,
    maxIntensity: 5.0,
    unit: 's',
    maxCap: 2.0,
    maxCapLabel: '2s',
    type: 'PERSISTENT',
    availability: ['WEAPON'],
    specialAvailability: [],
    craftableOnWeapon: true,
    minCraftSkillTenths: 250,
    essenceCost: 2,
    craftGroup: 'OFFENSE',
    description: 'Sets/tempers weapon swing speed toward the 2.0s UODemise cap.',
  },
  weight: {
    id: 'weight',
    name: 'Weight',
    intensityLabel: '1 - ?',
    minIntensity: 1,
    maxIntensity: 18,
    unit: '',
    maxCap: null,
    maxCapLabel: '-',
    type: 'PERMANENT',
    availability: ['ARMOR', 'JEWEL', 'SHIELD', 'WEAPON'],
    specialAvailability: [],
    craftableOnWeapon: true,
    minCraftSkillTenths: 100,
    essenceCost: 1,
    craftGroup: 'UTILITY',
    description: 'Lightens stone weight of crafted gear.',
  },
};

export const UO_ITEM_MOD_LIST: ItemModDefinition[] = Object.values(UO_ITEM_MODS);
export const CRAFTABLE_WEAPON_MODS: ItemModDefinition[] = UO_ITEM_MOD_LIST.filter((m) => m.craftableOnWeapon);

export function formatModValue(mod: ItemModEntry): string {
  const def = UO_ITEM_MODS[mod.modId];
  if (!def) return `${mod.modId}`;
  if (mod.modId === 'slayer') return mod.detail || def.name;
  if (mod.modId === 'skill_bonus') return `${mod.detail || 'Combat'} +${mod.value}`;
  if (mod.modId === 'owned_by') return `Owned By ${mod.detail || 'Adventurer'}`;
  if (mod.modId === 'weapon_speed') return `${def.name} ${Number(mod.value).toFixed(2).replace(/\.00$/, '.0')}s`;
  if (mod.modId === 'mage_weapon') return `${def.name} ${mod.value} skill`;
  if (def.minIntensity === null && def.maxIntensity === null) return def.name;
  const sign = mod.modId === 'dexterity_bonus' || mod.modId === 'intelligence_bonus' || mod.modId === 'strength_bonus' || mod.modId === 'hit_point_increase' || mod.modId === 'mana_increase' || mod.modId === 'stamina_increase' ? '+' : '';
  return `${def.name} ${sign}${mod.value}${def.unit}`;
}

export interface ModCategoryInput {
  templateId: string;
  kind: string;
  slot?: string;
}

export function getItemModCategory(item: ModCategoryInput): ItemModCategory | null {
  if (item.kind === 'WEAPON' || item.slot === 'MAIN_HAND') return 'WEAPON';
  if (item.slot === 'OFF_HAND') return 'SHIELD';
  if (item.slot === 'NECK') return 'JEWEL';
  if (item.templateId === 'mage_spellbook' || item.templateId === 'runebook') return 'SPELLBOOK';
  if (item.kind === 'ARMOR' || item.kind === 'CLOAK') return 'ARMOR';
  return null;
}

export function getEligibleModsForCategory(
  category: ItemModCategory,
  includeSpecial = false,
): ItemModDefinition[] {
  return UO_ITEM_MOD_LIST.filter(
    (m) => m.availability.includes(category) || (includeSpecial && m.specialAvailability.includes(category)),
  );
}

const WEAPON_LOOT_POOL: ItemModId[] = [
  'damage_increase',
  'swing_speed_increase',
  'hit_chance_increase',
  'defense_chance_increase',
  'hit_life_leech',
  'hit_mana_leech',
  'hit_stamina_leech',
  'hit_lower_attack',
  'hit_lower_defense',
  'hit_fireball',
  'hit_lightning',
  'hit_harm',
  'hit_magic_arrow',
  'hit_fire_area',
  'hit_cold_area',
  'hit_energy_area',
  'hit_poison_area',
  'hit_physical_area',
  'hit_dispel',
  'spell_channeling',
  'use_best_weapon_skill',
  'mage_weapon',
  'slayer',
  'luck',
  'lower_requirements',
  'physical_resist',
  'fire_resist',
  'cold_resist',
  'poison_resist',
  'energy_resist',
  'fire_damage',
  'energy_damage',
  'poison_damage',
  'physical_damage',
  'durability',
  'weapon_speed',
];

const RANGED_ONLY_WEAPON_MODS: ItemModId[] = ['velocity', 'balanced', 'lower_ammo_cost'];

export function rollRandomItemMods(
  item: ModCategoryInput & { rarity: string; weaponStats?: WeaponBaseStats },
  opts: { luck?: number; runicTier?: number; isCrafted?: boolean; rng?: () => number } = {},
): ItemModEntry[] {
  const rng = opts.rng ?? Math.random;
  const cat = getItemModCategory(item);
  if (!cat) return [];

  const rarityTarget =
    item.rarity === 'EPIC' ? 4 + (rng() < 0.55 ? 1 : 0) : item.rarity === 'RARE' ? 3 + (rng() < 0.45 ? 1 : 0) : item.rarity === 'MAGIC' ? 1 + (rng() < 0.65 ? 1 : 0) : 0;
  const runicBonusCount = opts.runicTier ? Math.min(4, opts.runicTier) : 0;
  const count = Math.min(MAX_WEAPON_MOD_SLOTS, Math.max(rarityTarget, runicBonusCount));
  if (count <= 0) return [];

  const luckBoost = Math.min(0.45, Math.max(0, (opts.luck ?? 0) / 1400) + (opts.runicTier ?? 0) * 0.12);

  let pool: ItemModId[];
  if (cat === 'WEAPON') {
    pool = [...WEAPON_LOOT_POOL];
    if (item.weaponStats?.isRanged) {
      pool.push(...RANGED_ONLY_WEAPON_MODS, 'velocity', 'balanced');
    }
    if (item.rarity === 'EPIC' || (opts.runicTier ?? 0) >= 3) {
      pool.push('chaos_damage', 'faster_casting', 'hit_point_regeneration', 'self_repair');
    }
  } else {
    pool = getEligibleModsForCategory(cat, item.rarity === 'EPIC' || (opts.runicTier ?? 0) >= 3)
      .map((m) => m.id)
      .filter((id) => id !== 'cursed' && id !== 'owned_by' && id !== 'uses_remaining');
  }

  const chosen = new Set<ItemModId>();
  const out: ItemModEntry[] = [];
  let guard = 0;

  while (out.length < count && guard < 40) {
    guard++;
    const modId = pool[Math.floor(rng() * pool.length)];
    if (!modId || chosen.has(modId)) continue;
    const def = UO_ITEM_MODS[modId];
    if (!def) continue;
    chosen.add(modId);

    let val = 1;
    if (modId === 'weapon_speed' && item.weaponStats) {
      // Lower swing delay than base (capped at 2.0s)
      const base = item.weaponStats.swingSpeedSec;
      const reduction = Math.min(base - 2.0, 0.25 + (0.25 + luckBoost) * rng() * 1.1);
      val = Math.max(2.0, Math.round((base - Math.max(0.15, reduction)) * 100) / 100);
      if (val >= base) continue;
    } else if (def.minIntensity !== null && def.maxIntensity !== null) {
      const span = def.maxIntensity - def.minIntensity;
      const bias = Math.min(0.95, rng() * (0.68 + luckBoost) + luckBoost * 0.4);
      val = Math.round(def.minIntensity + span * bias);
      val = Math.max(def.minIntensity, Math.min(def.maxIntensity, val));
    }

    const entry: ItemModEntry = { modId, value: val };
    if (modId === 'slayer') {
      entry.detail = SLAYER_TYPES[Math.floor(rng() * SLAYER_TYPES.length)];
    } else if (modId === 'skill_bonus') {
      const sk = ['Melee Fighting', 'Magery', 'Archery', 'Parry', 'Tactics', 'Healing', 'Focus'];
      entry.detail = sk[Math.floor(rng() * sk.length)];
    }
    out.push(entry);
  }

  return out;
}

export function computeCraftModIntensity(
  def: ItemModDefinition,
  craftSkillTenths: number,
  imbuingTenths: number,
  runicBonusTier: number,
  baseSwingSpeedSec = 3.0,
  rng: () => number = Math.random,
): number {
  if (def.id === 'weapon_speed') {
    const skillRatio = Math.min(1, (craftSkillTenths * 0.65 + imbuingTenths * 0.35 + runicBonusTier * 150) / 1100);
    const maxReduction = Math.max(0.15, baseSwingSpeedSec - 2.0);
    const reduction = maxReduction * (0.45 + 0.55 * skillRatio);
    return Math.max(2.0, Math.round((baseSwingSpeedSec - reduction) * 100) / 100);
  }
  if (def.minIntensity === null || def.maxIntensity === null) return 1;
  const effectiveRatio = Math.min(
    1,
    Math.max(0.15, craftSkillTenths / 1000 * 0.58 + imbuingTenths / 1000 * 0.30 + runicBonusTier * 0.14),
  );
  const floorPct = Math.max(0.15, effectiveRatio - 0.18);
  const rollPct = Math.min(1, floorPct + rng() * (effectiveRatio - floorPct + 0.12));
  const raw = Math.round(def.minIntensity + (def.maxIntensity - def.minIntensity) * rollPct);
  return Math.max(def.minIntensity, Math.min(def.maxIntensity, raw));
}

export interface AggregatedModTotals {
  damageIncrease: number; // cap 100
  hitChanceIncrease: number; // cap 45
  defenseChanceIncrease: number; // cap 45
  swingSpeedIncrease: number;
  spellDamageIncrease: number;
  lowerManaCost: number; // cap 40
  lowerReagentCost: number; // cap 100
  lowerRequirements: number; // cap 100
  lowerAmmoCost: number;
  fasterCasting: number; // cap 4
  fasterCastRecovery: number; // cap 6
  enhancePotions: number; // cap 50
  luck: number;
  strBonus: number; // cap 25
  dexBonus: number; // cap 25
  intBonus: number; // cap 25
  hpIncrease: number; // cap 25
  manaIncrease: number;
  staminaIncrease: number;
  hpRegen: number; // cap 18 (+2 human)
  manaRegen: number; // cap 18
  staminaRegen: number; // cap 24
  physicalResist: number; // cap 70
  fireResist: number; // cap 70
  coldResist: number; // cap 70
  poisonResist: number; // cap 70
  energyResist: number; // cap 70
  reflectPhysicalDamage: number; // cap 100
  selfRepair: number; // cap 5
  protection: number; // cap 60
  hitLifeLeech: number; // cap 100
  hitManaLeech: number; // cap 100
  hitStaminaLeech: number; // cap 100
  hitLowerAttack: number; // cap 100
  hitLowerDefense: number; // cap 100
  hitFireball: number; // cap 100
  hitLightning: number; // cap 100
  hitHarm: number; // cap 100
  hitMagicArrow: number; // cap 100
  hitDispel: number; // cap 100
  hitFireArea: number; // cap 100
  hitColdArea: number; // cap 100
  hitPoisonArea: number; // cap 100
  hitEnergyArea: number; // cap 100
  hitPhysicalArea: number; // cap 100
  velocity: number; // cap 100
  killer: number; // cap 100
  balanced: boolean;
  spellChanneling: boolean;
  mageArmor: boolean;
  useBestWeaponSkill: boolean;
  nightSight: boolean;
  slayers: string[];
  mageWeaponOffset: number | null;
  weaponSpeedOverrideSec: number | null;
  elementalWeaponFlags: {
    physical: boolean;
    fire: boolean;
    cold: boolean;
    poison: boolean;
    energy: boolean;
    chaos: boolean;
    direct: boolean;
  };
}

export function aggregateEquipmentMods(items: Array<{ mods?: ItemModEntry[] }>): AggregatedModTotals {
  const out: AggregatedModTotals = {
    damageIncrease: 0,
    hitChanceIncrease: 0,
    defenseChanceIncrease: 0,
    swingSpeedIncrease: 0,
    spellDamageIncrease: 0,
    lowerManaCost: 0,
    lowerReagentCost: 0,
    lowerRequirements: 0,
    lowerAmmoCost: 0,
    fasterCasting: 0,
    fasterCastRecovery: 0,
    enhancePotions: 0,
    luck: 0,
    strBonus: 0,
    dexBonus: 0,
    intBonus: 0,
    hpIncrease: 0,
    manaIncrease: 0,
    staminaIncrease: 0,
    hpRegen: 0,
    manaRegen: 0,
    staminaRegen: 0,
    physicalResist: 0,
    fireResist: 0,
    coldResist: 0,
    poisonResist: 0,
    energyResist: 0,
    reflectPhysicalDamage: 0,
    selfRepair: 0,
    protection: 0,
    hitLifeLeech: 0,
    hitManaLeech: 0,
    hitStaminaLeech: 0,
    hitLowerAttack: 0,
    hitLowerDefense: 0,
    hitFireball: 0,
    hitLightning: 0,
    hitHarm: 0,
    hitMagicArrow: 0,
    hitDispel: 0,
    hitFireArea: 0,
    hitColdArea: 0,
    hitPoisonArea: 0,
    hitEnergyArea: 0,
    hitPhysicalArea: 0,
    velocity: 0,
    killer: 0,
    balanced: false,
    spellChanneling: false,
    mageArmor: false,
    useBestWeaponSkill: false,
    nightSight: false,
    slayers: [],
    mageWeaponOffset: null,
    weaponSpeedOverrideSec: null,
    elementalWeaponFlags: {
      physical: false,
      fire: false,
      cold: false,
      poison: false,
      energy: false,
      chaos: false,
      direct: false,
    },
  };

  for (const item of items) {
    if (!item?.mods) continue;
    for (const m of item.mods) {
      const v = m.value || 0;
      switch (m.modId) {
        case 'damage_increase': out.damageIncrease += v; break;
        case 'hit_chance_increase': out.hitChanceIncrease += v; break;
        case 'defense_chance_increase': out.defenseChanceIncrease += v; break;
        case 'swing_speed_increase': out.swingSpeedIncrease += v; break;
        case 'spell_damage_increase': out.spellDamageIncrease += v; break;
        case 'lower_mana_cost': out.lowerManaCost += v; break;
        case 'lower_reagent_cost': out.lowerReagentCost += v; break;
        case 'lower_requirements': out.lowerRequirements += v; break;
        case 'lower_ammo_cost': out.lowerAmmoCost += v; break;
        case 'faster_casting': out.fasterCasting += v; break;
        case 'faster_cast_recovery': out.fasterCastRecovery += v; break;
        case 'enhance_potions': out.enhancePotions += v; break;
        case 'luck': out.luck += v; break;
        case 'strength_bonus': out.strBonus += v; break;
        case 'dexterity_bonus': out.dexBonus += v; break;
        case 'intelligence_bonus': out.intBonus += v; break;
        case 'hit_point_increase': out.hpIncrease += v; break;
        case 'mana_increase': out.manaIncrease += v; break;
        case 'stamina_increase': out.staminaIncrease += v; break;
        case 'hit_point_regeneration': out.hpRegen += v; break;
        case 'mana_regeneration': out.manaRegen += v; break;
        case 'stamina_regeneration': out.staminaRegen += v; break;
        case 'physical_resist': out.physicalResist += v; break;
        case 'fire_resist': out.fireResist += v; break;
        case 'cold_resist': out.coldResist += v; break;
        case 'poison_resist': out.poisonResist += v; break;
        case 'energy_resist': out.energyResist += v; break;
        case 'reflect_physical_damage': out.reflectPhysicalDamage += v; break;
        case 'self_repair': out.selfRepair += v; break;
        case 'protection': out.protection += v; break;
        case 'hit_life_leech': out.hitLifeLeech += v; break;
        case 'hit_mana_leech': out.hitManaLeech += v; break;
        case 'hit_stamina_leech': out.hitStaminaLeech += v; break;
        case 'hit_lower_attack': out.hitLowerAttack += v; break;
        case 'hit_lower_defense': out.hitLowerDefense += v; break;
        case 'hit_fireball': out.hitFireball += v; break;
        case 'hit_lightning': out.hitLightning += v; break;
        case 'hit_harm': out.hitHarm += v; break;
        case 'hit_magic_arrow': out.hitMagicArrow += v; break;
        case 'hit_dispel': out.hitDispel += v; break;
        case 'hit_fire_area': out.hitFireArea += v; break;
        case 'hit_cold_area': out.hitColdArea += v; break;
        case 'hit_poison_area': out.hitPoisonArea += v; break;
        case 'hit_energy_area': out.hitEnergyArea += v; break;
        case 'hit_physical_area': out.hitPhysicalArea += v; break;
        case 'velocity': out.velocity += v; break;
        case 'killer': out.killer += v; break;
        case 'balanced': out.balanced = true; break;
        case 'spell_channeling': out.spellChanneling = true; break;
        case 'mage_armor': out.mageArmor = true; break;
        case 'use_best_weapon_skill': out.useBestWeaponSkill = true; break;
        case 'night_sight': out.nightSight = true; break;
        case 'slayer':
          if (m.detail && !out.slayers.includes(m.detail)) out.slayers.push(m.detail);
          break;
        case 'mage_weapon':
          out.mageWeaponOffset = out.mageWeaponOffset === null ? v : Math.max(out.mageWeaponOffset, v);
          break;
        case 'weapon_speed':
          if (v >= 2.0 && (out.weaponSpeedOverrideSec === null || v < out.weaponSpeedOverrideSec)) {
            out.weaponSpeedOverrideSec = v;
          }
          break;
        case 'physical_damage': out.elementalWeaponFlags.physical = true; break;
        case 'fire_damage': out.elementalWeaponFlags.fire = true; break;
        case 'energy_damage': out.elementalWeaponFlags.energy = true; break;
        case 'poison_damage': out.elementalWeaponFlags.poison = true; break;
        case 'chaos_damage': out.elementalWeaponFlags.chaos = true; break;
        case 'direct_damage': out.elementalWeaponFlags.direct = true; break;
      }
    }
  }

  // Enforce UODemise Maximum Caps
  out.damageIncrease = Math.min(100, out.damageIncrease);
  out.hitChanceIncrease = Math.min(45, out.hitChanceIncrease);
  out.defenseChanceIncrease = Math.min(45, out.defenseChanceIncrease);
  out.swingSpeedIncrease = Math.min(60, out.swingSpeedIncrease);
  out.lowerManaCost = Math.min(40, out.lowerManaCost);
  out.lowerReagentCost = Math.min(100, out.lowerReagentCost);
  out.lowerRequirements = Math.min(100, out.lowerRequirements);
  out.fasterCasting = Math.min(4, out.fasterCasting);
  out.fasterCastRecovery = Math.min(6, out.fasterCastRecovery);
  out.enhancePotions = Math.min(50, out.enhancePotions);
  out.strBonus = Math.min(25, out.strBonus);
  out.dexBonus = Math.min(25, out.dexBonus);
  out.intBonus = Math.min(25, out.intBonus);
  out.hpIncrease = Math.min(25, out.hpIncrease);
  // Note from PDF page 4: HP Regen max cap is 18, human racial +2 applied post-cap
  out.hpRegen = Math.min(18, out.hpRegen) + 2;
  out.manaRegen = Math.min(18, out.manaRegen);
  out.staminaRegen = Math.min(24, out.staminaRegen);
  out.physicalResist = Math.min(70, out.physicalResist);
  out.fireResist = Math.min(70, out.fireResist);
  out.coldResist = Math.min(70, out.coldResist);
  out.poisonResist = Math.min(70, out.poisonResist);
  out.energyResist = Math.min(70, out.energyResist);
  out.reflectPhysicalDamage = Math.min(100, out.reflectPhysicalDamage);
  out.selfRepair = Math.min(5, out.selfRepair);
  out.protection = Math.min(60, out.protection);
  out.hitLifeLeech = Math.min(100, out.hitLifeLeech);
  out.hitManaLeech = Math.min(100, out.hitManaLeech);
  out.hitStaminaLeech = Math.min(100, out.hitStaminaLeech);
  out.hitLowerAttack = Math.min(100, out.hitLowerAttack);
  out.hitLowerDefense = Math.min(100, out.hitLowerDefense);
  out.hitFireball = Math.min(100, out.hitFireball);
  out.hitLightning = Math.min(100, out.hitLightning);
  out.hitHarm = Math.min(100, out.hitHarm);
  out.hitMagicArrow = Math.min(100, out.hitMagicArrow);
  out.hitDispel = Math.min(100, out.hitDispel);
  out.hitFireArea = Math.min(100, out.hitFireArea);
  out.hitColdArea = Math.min(100, out.hitColdArea);
  out.hitPoisonArea = Math.min(100, out.hitPoisonArea);
  out.hitEnergyArea = Math.min(100, out.hitEnergyArea);
  out.hitPhysicalArea = Math.min(100, out.hitPhysicalArea);
  out.velocity = Math.min(100, out.velocity);
  out.killer = Math.min(100, out.killer);

  return out;
}

export interface EffectiveWeaponStats {
  baseDamageMin: number;
  baseDamageMax: number;
  baseSwingSpeedSec: number;
  effectiveSwingSpeedSec: number;
  /** Combat swing cooldown used in the action engine (scales with Swing Speed Increase & Weapon Speed). */
  combatCooldownSec: number;
  range: number;
  isRanged: boolean;
  dps: number;
  crafterSkill: WeaponCrafterSkill | null;
}

export function computeEffectiveWeaponStats(
  weapon: { powerBonus?: number; weaponStats?: WeaponBaseStats; mods?: ItemModEntry[] } | undefined,
  agg?: AggregatedModTotals,
): EffectiveWeaponStats {
  const baseMin = weapon?.weaponStats?.baseDamageMin ?? Math.max(6, Math.round(7 + (weapon?.powerBonus ?? 0) * 0.45));
  const baseMax = weapon?.weaponStats?.baseDamageMax ?? Math.max(10, Math.round(12 + (weapon?.powerBonus ?? 0) * 0.68));
  const weaponModSpeed = weapon?.mods?.find((m) => m.modId === 'weapon_speed')?.value;
  const rawSpeed = weaponModSpeed && weaponModSpeed >= 2.0 ? weaponModSpeed : weapon?.weaponStats?.swingSpeedSec ?? 2.75;
  const baseSpeed = Math.max(2.0, Math.min(5.0, rawSpeed));

  const ssi = agg?.swingSpeedIncrease ?? weapon?.mods?.find((m) => m.modId === 'swing_speed_increase')?.value ?? 0;
  const effectiveSpeed = Math.max(1.25, Math.round((baseSpeed / (1 + Math.max(0, ssi) / 100)) * 100) / 100);
  // Action-RPG combat cooldown derived smoothly from UO 2s-5s swing speed (e.g. 2.0s -> 0.42s, 3.75s -> 0.78s, minus SSI)
  const combatCooldownSec = Math.max(0.32, Math.round((effectiveSpeed * 0.21) * 100) / 100);

  const isRanged = weapon?.weaponStats?.isRanged ?? false;
  const balancedBonus = weapon?.mods?.some((m) => m.modId === 'balanced') ? 1.2 : 0;
  const range = (weapon?.weaponStats?.range ?? 2.8) + balancedBonus;

  const avgBase = (baseMin + baseMax) / 2;
  const diMult = 1 + (agg?.damageIncrease ?? weapon?.mods?.find((m) => m.modId === 'damage_increase')?.value ?? 0) / 100;
  const dps = Math.round(((avgBase * diMult) / effectiveSpeed) * 10) / 10;

  return {
    baseDamageMin: baseMin,
    baseDamageMax: baseMax,
    baseSwingSpeedSec: baseSpeed,
    effectiveSwingSpeedSec: effectiveSpeed,
    combatCooldownSec,
    range: Math.round(range * 10) / 10,
    isRanged,
    dps,
    crafterSkill: weapon?.weaponStats?.crafterSkill ?? null,
  };
}
