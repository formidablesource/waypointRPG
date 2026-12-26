import type { SkillKey } from './britannia.ts';

export type CharacterMode = 'NORMAL' | 'SOULBOUND';
export type BalanceAlignment = 'NONE' | 'GOOD' | 'EVIL';
export type GuildId =
  | 'NONE'
  | 'BLACKSMITHS'
  | 'TAILORS'
  | 'DRUIDS'
  | 'WARRIORS'
  | 'HEALERS'
  | 'THIEVES';

export type PetStance = 'FOLLOW' | 'GUARD' | 'STAY' | 'KILL';
export type SpellPathId = 'MONK' | 'JESTER' | 'PRIEST' | 'BARD' | 'ARCHMAGE';

export const STAT_GAIN_COOLDOWN_MS = 15 * 60 * 1000; // 15 minutes per stat per UA guide
export const AUTO_REZ_WAIT_SEC = 30;
export const AUTO_REZ_COOLDOWN_MS = 30 * 60 * 1000; // 30 minute cooldown
export const FREE_AUTO_REZ_CHARGES = 3;
export const UA_INITIAL_SKILL_CAP_TENTHS = 24000; // 2,400.0 until Quest for Power completed
export const UA_EVIL_KARMA_THRESHOLD = -4000;
export const UA_EVIL_MURDER_THRESHOLD = 3;
export const UA_THIEVES_KARMA_THRESHOLD = -500;
export const MURDER_COUNT_CLEANSE_GOLD = 10000;
export const MURDER_DECAY_HOURS = 40;
export const BASE_FOLLOWER_SLOTS = 2;
export const MAX_FOLLOWER_SLOTS = 16;
export const STARTING_UA_GOLD = 5000;

export interface UaStats {
  str: number;
  dex: number;
  int: number;
  lastStrGainAt: number;
  lastDexGainAt: number;
  lastIntGainAt: number;
  strLock: 'UP' | 'DOWN' | 'LOCKED';
  dexLock: 'UP' | 'DOWN' | 'LOCKED';
  intLock: 'UP' | 'DOWN' | 'LOCKED';
}

export interface UaBuffs {
  reactiveArmor: boolean; // +15% physical resist, permanent until toggled off
  protection: boolean; // stops casting disruption
  magicUntrap: boolean; // protective orb against dungeon traps
  hidden: boolean; // disengage from monsters
  vampiricForm: boolean; // necromancy life leech (drains karma)
  consecrateArms: boolean; // chivalry weapon boost
  divineFury: boolean; // chivalry attack boost
  enemyOfOne: boolean; // bonus damage vs single target type
}

export interface UaFollowerEntry {
  id: string;
  name: string;
  species: string;
  kind: 'PET' | 'HENCHMAN' | 'SQUIRE';
  slots: number; // 1–7 dynamic for pets, 1 for henchmen, 3 for squires
  loyalty: number; // 0–100 (pets drop on AoE/fast commands)
  sellValue: number;
  powerBonus: number;
  level: number;
}

export type InnQuestCategory = 'SLAY' | 'GATHER' | 'BOSS' | 'CRAFT' | 'DUNGEON';

export interface InnQuest {
  id: string;
  title: string;
  dungeonName: string;
  targetItem: string;
  rewardGold: number;
  rewardFame: number;
  progress: number;
  targetCount: number;
  category?: InnQuestCategory;
  description?: string;
  giverNpc?: string;
}

export interface UaGameSettings {
  autoRun: boolean;
  autoOpenDoors: boolean;
  autoOpenCorpses: boolean;
  autoLoot: boolean; // simple auto-looter (skips trash)
  showHealthBars: boolean;
  oneClickSpells: boolean;
  circleOfTransparency: boolean;
  treesToStumps: boolean;
  showItemLabels: boolean; // Ctrl+Shift toggle
  soundVolume: number; // 0–100
}

export interface UaState {
  mode: CharacterMode;
  stats: UaStats;
  hunger: number; // 0–100
  thirst: number; // 0–100
  karma: number; // -15000..15000
  fame: number; // 0..15000
  tithingPoints: number;
  skillCapUnlocked: boolean; // 2,400.0 -> Unlimited
  balancePledge: BalanceAlignment;
  balancePoints: number;
  globalBalanceGood: number; // >50 means Good leads (green pillar), <50 Evil (red pillar)
  guild: GuildId;
  guildSwitchedOnce: boolean;
  extraPetSlotDeeds: number;
  petStance: PetStance;
  followers: UaFollowerEntry[];
  buffs: UaBuffs;
  activeManualSkill: SkillKey | null;
  activeManualCapTenths: number; // 700 (standard) or 1000 (advanced GM manual)
  lastSavedAt: number;
  offlineTrainingSummary: string | null;
  freeAutoRezLeft: number;
  autoRezCooldownUntil: number;
  innQuest: InnQuest | null;
  sageRumor: { text: string; paidGold: number; dungeon: string } | null;
  researchPouchUnlocked: boolean;
  researchSpellsFound: number;
  monkUnlocked: boolean;
  jesterUnlocked: boolean;
  priestVampiresStaked: number;
  bardSongsCollected: number;
  legendaryClaimed: boolean;
  shoppeesOwned: number;
  shoppeePotGold: number;
  bodsCompleted: number;
  loreNotesRead: string[];
  settings: UaGameSettings;
  checklistDone: string[];
  disasterBackupGold: number;
  inCampTent: boolean;
  unidentifiedCount: number;
}

export interface UaStartupBuild {
  id: 'ranger' | 'wizard' | 'fighter' | 'smith' | 'tailor';
  name: string;
  tierNote: string;
  str: number;
  dex: number;
  int: number;
  primarySkills: Partial<Record<SkillKey, number>>;
  buySkills: string[];
  buyItems: string[];
  howToFight: string;
  nextSteps: string;
}

export const UA_STARTUP_BUILDS: UaStartupBuild[] = [
  {
    id: 'ranger',
    name: 'Ranger',
    tierNote: 'Strong · Pet Tank',
    str: 10,
    dex: 10,
    int: 60,
    primarySkills: { animal_taming: 500, veterinary: 500, animal_lore: 300 },
    buySkills: ['Chivalry (tithe 200–300g)', 'Archery', 'Evaluate Intelligence', 'Poisoning', 'Musicianship', 'Peacemaking'],
    buyItems: ['Leather armour (≤25 STR)', 'Throwing gloves & axes', 'Drum', '10+ Lesser Cure/Heal & Explosion pots'],
    howToFight: 'Cast Protection, set pets to All Guard / All Kill, kite at range with throwing weapons/spells, bandage & cure pets.',
    nextSteps: 'Tame 2 Jaguars outside town, upgrade to Grizzly/Polar Bears, join Druids Guild in Montor for Taming/Lore ring.',
  },
  {
    id: 'wizard',
    name: 'Wizard',
    tierNote: 'Balanced · Spell Kite',
    str: 40,
    dex: 10,
    int: 30,
    primarySkills: { archery: 500, alchemy: 500, magery_eval_med: 300 },
    buySkills: ['Chivalry (tithe 200–300g)', 'Evaluate Intelligence', 'Poisoning', 'Musicianship', 'Discordance', 'Peacemaking', 'Inscription'],
    buyItems: ['Leather armour (NOT studded)', 'Throwing gloves & stars/axes', 'Drum', 'Reagent bag (50 each, ~200g)'],
    howToFight: 'Pre-cast Fireball, toss explosion potions & ranged throwing strikes, kite during swing timer. Use potions to cure poison.',
    nextSteps: 'Watch out for Gnome Magicians and Necromancy karma loss (-4k karma makes guards attack).',
  },
  {
    id: 'fighter',
    name: 'Fighter',
    tierNote: 'Sturdy · 2H Melee',
    str: 60,
    dex: 10,
    int: 10,
    primarySkills: { alchemy: 500, chivalry: 500, melee_fighting: 300 },
    buySkills: ['Any Weapon Skill', 'Resisting Spells', 'Musicianship', 'Discordance', 'Peacemaking', 'Bushido (if using 2H parry)'],
    buyItems: ['Metal armour (high physical resist)', 'Two-Handed Weapon (or Pugilist gloves)', 'Drum', '10+ Cure/Heal & Explosion pots'],
    howToFight: 'Cast Reactive Armour (+15% phys resist), swing-and-kite with slow 2H weapons, weave Consecrate Arms, Divine Fury & Enemy of One.',
    nextSteps: 'Join Warriors Guild or Blacksmiths Guild, hunt for a Spell Channeling weapon urgently.',
  },
  {
    id: 'smith',
    name: 'Smith',
    tierNote: 'Reliable · Self-Made Gear',
    str: 60,
    dex: 10,
    int: 10,
    primarySkills: { blacksmithing: 500, alchemy: 500, mining: 300 },
    buySkills: ['Any Weapon Skill', 'Mining', 'Armslore', 'Resisting Spells', 'Chivalry (after armour)', 'Bard skills'],
    buyItems: ['2x Smith’s hammer or tongs', '2x Pickaxe / Iron Ore spade', 'Pack horse', 'Drum'],
    howToFight: 'Join Blacksmiths Guild (2k) first for exceptional bonus. Craft exceptional chainmail (45–47 phys resist) & double axe.',
    nextSteps: 'Mine safely near cave entrance (liches lurk deep!), save colored ore for BODs, aim for a Spell Channeling Valerite weapon.',
  },
  {
    id: 'tailor',
    name: 'Tailor',
    tierNote: 'Powergamey · Fast Start',
    str: 40,
    dex: 10,
    int: 30,
    primarySkills: { tailoring: 500, archery: 500, hiding: 200 },
    buySkills: ['Universal basics (Taming, Lore, Healing, Alchemy, Magery)', 'Wrestling or Archery'],
    buyItems: ['3x Sewing kits', 'Scissors', 'Horse (bank 2.5k spare before leaving town)'],
    howToFight: 'Moongate to Montor, join Tailors Guild for Epic Ring of Cloth’s Making. Craft full leather & Pugilist/Throwing gloves.',
    nextSteps: 'Tame 2 snow leopards on Frozen Isle to farm frozen leather for exceptional armor, robe & cloak.',
  },
];

export interface GuildDef {
  id: GuildId;
  name: string;
  city: string;
  cost: number;
  ringName: string;
  bonus: string;
  requiresKarmaBelow?: number;
}

export const UA_GUILDS: GuildDef[] = [
  {
    id: 'BLACKSMITHS',
    name: 'Blacksmiths Guild',
    city: 'Caerstead Forge',
    cost: 2000,
    ringName: 'Ring of the Master Smith',
    bonus: '+12% exceptional smith chance, better armor sell price, GM enhance tool',
  },
  {
    id: 'TAILORS',
    name: 'Tailors Guild',
    city: 'Montor',
    cost: 2000,
    ringName: 'Epic Ring of Cloth’s Making',
    bonus: '+15% tailoring exceptional rate & faster robe/leather crafting',
  },
  {
    id: 'DRUIDS',
    name: 'Druids Guild',
    city: 'Montor Groves',
    cost: 2000,
    ringName: 'Druid’s Bond Ring',
    bonus: '+10.0 Animal Taming & Animal Lore bonus for stronger pets',
  },
  {
    id: 'WARRIORS',
    name: 'Warriors Guild',
    city: 'Caerstead Keep',
    cost: 2000,
    ringName: 'Ring of Martial Focus',
    bonus: '+8.0 weapon & tactics synergy for quicker special moves',
  },
  {
    id: 'HEALERS',
    name: 'Healers Guild',
    city: 'Sarth Abbey',
    cost: 2000,
    ringName: 'Ring of Mending Hands',
    bonus: '+12% bandage & Greater Heal potency',
  },
  {
    id: 'THIEVES',
    name: 'Thieves Guild',
    city: 'Under-Road Cellars',
    cost: 2000,
    ringName: 'Shadow’s Knuckle Ring',
    bonus: 'Unlock player/NPC stealing quests & dungeon decor theft (req -500 Karma)',
    requiresKarmaBelow: UA_THIEVES_KARMA_THRESHOLD,
  },
];

export const ANIMAL_BROKER_SPECIES: {
  species: string;
  minTamingTenths: number;
  slots: number;
  sellGold: number;
  deedChance: number;
  powerBonus: number;
}[] = [
  { species: 'Jaguar', minTamingTenths: 300, slots: 1, sellGold: 160, deedChance: 0.03, powerBonus: 6 },
  { species: 'Brown Bear', minTamingTenths: 300, slots: 1, sellGold: 190, deedChance: 0.04, powerBonus: 7 },
  { species: 'Grizzly Bear', minTamingTenths: 450, slots: 2, sellGold: 320, deedChance: 0.06, powerBonus: 10 },
  { species: 'Polar Bear', minTamingTenths: 520, slots: 2, sellGold: 460, deedChance: 0.09, powerBonus: 13 },
  { species: 'Elephant', minTamingTenths: 650, slots: 3, sellGold: 780, deedChance: 0.14, powerBonus: 17 },
  { species: 'Mammoth', minTamingTenths: 750, slots: 4, sellGold: 1150, deedChance: 0.18, powerBonus: 22 },
  { species: 'Wyvern', minTamingTenths: 720, slots: 3, sellGold: 980, deedChance: 0.15, powerBonus: 20 },
  { species: 'Dragon', minTamingTenths: 800, slots: 5, sellGold: 1850, deedChance: 0.24, powerBonus: 30 },
  { species: 'Ramadon', minTamingTenths: 900, slots: 6, sellGold: 2600, deedChance: 0.30, powerBonus: 38 },
];

export const LIBRARY_LORE_ENTRIES: { id: string; title: string; source: string; body: string; fakeNews?: boolean }[] = [
  {
    id: 'lore_camping',
    title: 'Kindling & The 15-Minute Rule',
    source: 'Sarth Abbey Library',
    body: 'Never pay for the starting 30 of Camping! Equip a dagger, use it on a tree for kindling, and double-click kindling every 15 minutes to push STR, DEX, and INT up while slowing hunger and thirst.',
  },
  {
    id: 'lore_magic_untrap',
    title: 'Dungeon Traps & Protection',
    source: 'Adventurer’s Almanac',
    body: 'In Normal+ dungeons, traps can blast, kill, teleport, or destroy gear. Always spam Detect Hidden, carry a 10-foot pole, and cast Magic Untrap on yourself to keep a protective orb in your bag.',
  },
  {
    id: 'lore_time_awaits',
    title: 'The Lord of Time',
    source: 'Bank Pillar Inscription',
    body: 'Journey to Time Awaits to permanently pledge to Good or Evil. Check the colored Bank Pillar (Green = Good, Red = Evil). Champions of Good or Evil recall safely with no death penalties!',
  },
  {
    id: 'lore_skara',
    title: 'Rumor of Skara Brea',
    source: 'Torn Tavern Note',
    body: 'A destroyed island town hides one of the realm’s greatest quests. Bring lockpicks, cure potions, patience, and expect to die once or twice before cracking its puzzles.',
  },
  {
    id: 'lore_fake_gold',
    title: 'Secret Dragon Hoard in the Pond',
    source: 'Suspicious Stranger',
    body: 'Drop 5,000 gold coins into the town fountain at midnight and an invincible golden broadsword will float to the surface.',
    fakeNews: true,
  },
  {
    id: 'lore_darkmoor',
    title: 'Outlaws of Darkmoor',
    source: 'Whispered Scroll',
    body: 'At -4,000 Karma or 3 Murder Counts, blue guards attack on sight with bolas! Outlaws seek a stranger in Lamut County for the secret way to Darkmoor, or the cave east of Sarth Abbey.',
  },
];

export const INN_QUEST_TEMPLATES: Omit<InnQuest, 'id' | 'progress'>[] = [
  {
    title: 'Clear the Road Watch',
    dungeonName: 'Open Road',
    targetItem: 'Wilderness Foes Slain',
    rewardGold: 360,
    rewardFame: 160,
    targetCount: 5,
    category: 'SLAY',
    description: 'Patrol the border roads outside town and cull 5 hostile brigands or wild beasts.',
    giverNpc: 'Rowan',
  },
  {
    title: 'Timber & Iron Requisition',
    dungeonName: 'Town Foundry',
    targetItem: 'Resource Nodes Harvested',
    rewardGold: 340,
    rewardFame: 140,
    targetCount: 4,
    category: 'GATHER',
    description: 'Mine ore veins, chop timber, fish shoals, or pick herbs 4 times to supply the garrison.',
    giverNpc: 'Garrick',
  },
  {
    title: 'Recover the Gilded Chalice',
    dungeonName: 'Istria Ruins',
    targetItem: 'Dungeon Foes Slain',
    rewardGold: 480,
    rewardFame: 210,
    targetCount: 4,
    category: 'DUNGEON',
    description: 'Venture beneath the Shattered Gate and defeat 4 dungeon guardians.',
    giverNpc: 'Rowan',
  },
  {
    title: 'Apothecary Supply Run',
    dungeonName: 'Town Alchemy Bench',
    targetItem: 'Potions or Meals Crafted',
    rewardGold: 390,
    rewardFame: 170,
    targetCount: 3,
    category: 'CRAFT',
    description: 'Brew healing/mana draughts or cook hearty rations 3 times for dungeon delvers.',
    giverNpc: 'Lyra',
  },
  {
    title: 'Slay Crypt Sentinels',
    dungeonName: 'Fenn Barrow',
    targetItem: 'Dungeon Foes Slain',
    rewardGold: 560,
    rewardFame: 240,
    targetCount: 6,
    category: 'DUNGEON',
    description: 'Descend into the crypts and clear 6 undead sentinels guarding the vaults.',
    giverNpc: 'Alden',
  },
  {
    title: 'Warden of the Sanctum',
    dungeonName: 'Any Dungeon Boss',
    targetItem: 'Dungeon Boss Vanquished',
    rewardGold: 950,
    rewardFame: 420,
    targetCount: 1,
    category: 'BOSS',
    description: 'Light both Runic Ward Seals inside a dungeon and vanquish its floor boss.',
    giverNpc: 'Rowan',
  },
  {
    title: 'Wilds Forager',
    dungeonName: 'Watershed Wilds',
    targetItem: 'Herb & Quarry Nodes',
    rewardGold: 420,
    rewardFame: 185,
    targetCount: 5,
    category: 'GATHER',
    description: 'Harvest 5 wild nodes across the basin to replenish town stores.',
    giverNpc: 'Barnaby',
  },
  {
    title: 'Banish Crag Cultists',
    dungeonName: 'Selwyn Crag',
    targetItem: 'Enemies Vanquished',
    rewardGold: 640,
    rewardFame: 260,
    targetCount: 8,
    category: 'SLAY',
    description: 'Eliminate 8 foes anywhere across Britannia or inside its delves.',
    giverNpc: 'Seren',
  },
];

export const ESSENTIAL_GUIDE_CHECKLIST: { id: string; label: string; tip: string }[] = [
  { id: 'chk_ctrl_shift', label: 'Press Ctrl+Shift to show item labels', tip: 'Highlights all usable objects & loot on screen.' },
  { id: 'chk_kindling', label: 'Gather kindling & raise stats', tip: 'Dagger on tree → double-click kindling every 15 mins.' },
  { id: 'chk_bandages', label: 'Cut cloth into bandages (Scissors)', tip: 'Start bandaging whenever you lose even 1 HP.' },
  { id: 'chk_alchemy', label: 'Brew Lesser Cure, Heal & Explosion pots', tip: 'Mortar & pestle + glass bottles; watch out for self-blast!' },
  { id: 'chk_magery', label: 'Buy Mage Book & 50-reg bag (~200g)', tip: 'Grab Reactive Armour, Protection & Magic Untrap.' },
  { id: 'chk_taming', label: 'Tame 2 starter pets (Jaguar / Bear)', tip: 'Use All Guard, All Kill & All Follow Me macros.' },
  { id: 'chk_bank', label: 'Bank spare gold & disaster backup kit', tip: 'Keep spare weapon, pots, pickaxe & hatchet safe.' },
  { id: 'chk_guild', label: 'Join a Profession Guild (2,000g)', tip: 'Unlocks skill-boosting ring & better sell prices.' },
];

export const DEFAULT_UA_SETTINGS: UaGameSettings = {
  autoRun: true,
  autoOpenDoors: true,
  autoOpenCorpses: false,
  autoLoot: true,
  showHealthBars: true,
  oneClickSpells: true,
  circleOfTransparency: false,
  treesToStumps: false,
  showItemLabels: false,
  soundVolume: 45,
};

export function createDefaultUaState(startupId: UaStartupBuild['id'] = 'fighter'): UaState {
  const b = UA_STARTUP_BUILDS.find((x) => x.id === startupId) ?? UA_STARTUP_BUILDS[2];
  return {
    mode: 'NORMAL',
    stats: {
      str: b.str,
      dex: b.dex,
      int: b.int,
      lastStrGainAt: 0,
      lastDexGainAt: 0,
      lastIntGainAt: 0,
      strLock: 'UP',
      dexLock: 'UP',
      intLock: 'UP',
    },
    hunger: 100,
    thirst: 100,
    karma: 100,
    fame: 50,
    tithingPoints: 0,
    skillCapUnlocked: false,
    balancePledge: 'NONE',
    balancePoints: 0,
    globalBalanceGood: 56,
    guild: 'NONE',
    guildSwitchedOnce: false,
    extraPetSlotDeeds: 0,
    petStance: 'GUARD',
    followers: [],
    buffs: {
      reactiveArmor: true,
      protection: false,
      magicUntrap: false,
      hidden: false,
      vampiricForm: false,
      consecrateArms: false,
      divineFury: false,
      enemyOfOne: false,
    },
    activeManualSkill: 'animal_taming',
    activeManualCapTenths: 700,
    lastSavedAt: Date.now(),
    offlineTrainingSummary: null,
    freeAutoRezLeft: FREE_AUTO_REZ_CHARGES,
    autoRezCooldownUntil: 0,
    innQuest: null,
    sageRumor: null,
    researchPouchUnlocked: false,
    researchSpellsFound: 0,
    monkUnlocked: false,
    jesterUnlocked: false,
    priestVampiresStaked: 0,
    bardSongsCollected: 0,
    legendaryClaimed: false,
    shoppeesOwned: 0,
    shoppeePotGold: 0,
    bodsCompleted: 0,
    loreNotesRead: [],
    settings: { ...DEFAULT_UA_SETTINGS },
    checklistDone: [],
    disasterBackupGold: 0,
    inCampTent: false,
    unidentifiedCount: 0,
  };
}

export function getStatCap(mode: CharacterMode): number {
  return mode === 'SOULBOUND' ? 225 : 250;
}

/** In Ultima Adventures, each point of STR grants > 1 HP. */
export function calcMaxHpFromStr(str: number): number {
  return Math.max(40, Math.round(55 + str * 1.35));
}

/** Dynamic follower slots: base 2, max 16 via INT, Herding, Lore+Taming+Vet, and Broker deeds. */
export function calcMaxFollowerSlots(params: {
  intVal: number;
  herdingTenths: number;
  animalLoreTenths: number;
  animalTamingTenths: number;
  veterinaryTenths: number;
  extraDeeds: number;
}): number {
  let slots = BASE_FOLLOWER_SLOTS;
  if (params.intVal >= 60) slots += 1;
  if (params.intVal >= 80) slots += 1;
  if (params.intVal >= 100) slots += 1;
  if (params.intVal >= 120) slots += 1;
  if (params.herdingTenths >= 800) slots += 1;
  if (params.herdingTenths >= 1000) slots += 1;
  if (params.herdingTenths >= 1200) slots += 1;
  const comboAvg = (params.animalLoreTenths + params.animalTamingTenths + params.veterinaryTenths) / 3;
  if (comboAvg >= 800) slots += 1;
  if (comboAvg >= 1200) slots += 1;
  slots += Math.min(5, Math.max(0, params.extraDeeds));
  return Math.min(MAX_FOLLOWER_SLOTS, slots);
}

export function getUsedFollowerSlots(followers: UaFollowerEntry[]): number {
  return followers.reduce((sum, f) => sum + f.slots, 0);
}

export function deriveUaAlignmentLabel(karma: number, murderCounts: number): {
  label: string;
  color: string;
  guardsHostile: boolean;
} {
  if (murderCounts >= UA_EVIL_MURDER_THRESHOLD || karma <= UA_EVIL_KARMA_THRESHOLD) {
    return { label: murderCounts >= UA_EVIL_MURDER_THRESHOLD ? 'Murderer (Red)' : 'Evil / Outlaw', color: '#F87171', guardsHostile: true };
  }
  if (karma <= -500) {
    return { label: 'Scallywag (Thieves OK)', color: '#FBBF24', guardsHostile: false };
  }
  if (karma >= 2500) {
    return { label: 'Glorious (Good)', color: '#5DC489', guardsHostile: false };
  }
  return { label: 'Innocent (Blue)', color: '#60A5FA', guardsHostile: false };
}

export function rollStatGain(
  ua: UaState,
  stat: 'STR' | 'DEX' | 'INT',
  now = Date.now(),
  bypassCooldown = false,
): { nextStats: UaStats; gained: boolean; cooldownLeftMs: number } {
  const cap = getStatCap(ua.mode);
  const total = ua.stats.str + ua.stats.dex + ua.stats.int;
  const lastAt =
    stat === 'STR' ? ua.stats.lastStrGainAt : stat === 'DEX' ? ua.stats.lastDexGainAt : ua.stats.lastIntGainAt;
  const lock = stat === 'STR' ? ua.stats.strLock : stat === 'DEX' ? ua.stats.dexLock : ua.stats.intLock;
  const cooldownLeftMs = Math.max(0, STAT_GAIN_COOLDOWN_MS - (now - lastAt));

  if (lock !== 'UP' || (!bypassCooldown && cooldownLeftMs > 0)) {
    return { nextStats: ua.stats, gained: false, cooldownLeftMs };
  }
  if (total >= cap) {
    return { nextStats: ua.stats, gained: false, cooldownLeftMs: 0 };
  }
  const nextStats: UaStats = { ...ua.stats };
  if (stat === 'STR') {
    nextStats.str = Math.min(125, nextStats.str + 1);
    nextStats.lastStrGainAt = now;
  } else if (stat === 'DEX') {
    nextStats.dex = Math.min(125, nextStats.dex + 1);
    nextStats.lastDexGainAt = now;
  } else {
    nextStats.int = Math.min(125, nextStats.int + 1);
    nextStats.lastIntGainAt = now;
  }
  return { nextStats, gained: true, cooldownLeftMs: 0 };
}

export function getGuildJoinCost(ua: UaState): number {
  return ua.guild === 'NONE' && !ua.guildSwitchedOnce ? 2000 : 4000;
}

export function getDungeonSkillGainMultiplier(tier: number, floor: number): number {
  // Up to 200% faster (3.0x total) in deeper/harder dungeons per UA guide p.21
  return Math.min(3.0, 1.8 + tier * 0.25 + (floor - 1) * 0.15);
}

/** Compute diminishing returns on resists/damage per UA guide p.25. */
export function applyDiminishingReturns(rawPercent: number): number {
  if (rawPercent <= 25) return rawPercent;
  return Math.round(25 + (rawPercent - 25) * 0.62);
}

export function createRandomInnQuest(): InnQuest {
  const tpl = INN_QUEST_TEMPLATES[Math.floor(Math.random() * INN_QUEST_TEMPLATES.length)];
  return {
    ...tpl,
    id: `inq_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    progress: 0,
  };
}

export const UA_STORAGE_KEY = 'waypoint_ua_state_v1';
const LEGACY_UA_STORAGE_KEY = 'shardwalk_ua_state_v1';

export function loadUaState(): UaState {
  try {
    const raw = window.localStorage.getItem(UA_STORAGE_KEY) ?? window.localStorage.getItem(LEGACY_UA_STORAGE_KEY);
    if (!raw) return createDefaultUaState('fighter');
    const parsed = JSON.parse(raw) as Partial<UaState>;
    const base = createDefaultUaState('fighter');
    return {
      ...base,
      ...parsed,
      stats: { ...base.stats, ...(parsed.stats || {}) },
      buffs: { ...base.buffs, ...(parsed.buffs || {}) },
      settings: { ...base.settings, ...(parsed.settings || {}) },
      followers: Array.isArray(parsed.followers) ? parsed.followers : [],
      loreNotesRead: Array.isArray(parsed.loreNotesRead) ? parsed.loreNotesRead : [],
      checklistDone: Array.isArray(parsed.checklistDone) ? parsed.checklistDone : [],
    };
  } catch {
    return createDefaultUaState('fighter');
  }
}

export function saveUaState(state: UaState): void {
  try {
    window.localStorage.setItem(UA_STORAGE_KEY, JSON.stringify({ ...state, lastSavedAt: Date.now() }));
  } catch {
    // ignore quota errors
  }
}
