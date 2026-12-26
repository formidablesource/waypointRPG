import {
  DEFAULT_DUNGEON_ID,
  DEFAULT_TOWN_ID,
  INITIAL_DUNGEON_SITES,
  OVERWORLD_CAMPSITES,
  OVERWORLD_SHRINES,
  OVERWORLD_STEEP_HILLS,
  TOWN_SAFE_RADIUS,
  TOWN_WORLD_CENTER,
  WORLD_ROAD_SEGMENTS,
  WORLD_TOWNS,
  biomeFromWorldCoords,
  getTownDef,
  isOverworldPointBlocked,
  mapToWorldCoords,
  nearestTownForWorldCoords,
  type CustomWorldSpawn,
  type DungeonBiome,
  type DungeonSiteId,
  type DungeonSiteState,
  type SpawnArchetype,
  type TownId,
} from './world.ts';

export type ZoneId = 'TOWN' | 'DUNGEON' | 'HOMESTEAD';

export interface DungeonRoomRect {
  id?: string;
  x: number;
  z: number;
  w: number;
  h: number;
  kind: 'ENTRY' | 'CHAMBER' | 'SANCTUM' | 'SECRET';
}

export interface DungeonPillar {
  x: number;
  z: number;
  radius: number;
}

export interface DungeonTorch {
  x: number;
  z: number;
}

export interface DungeonEnemySpawn {
  id: string;
  name: string;
  archetype: 'SKELETON' | 'SPIDER' | 'CULTIST' | 'GOLEM' | 'BANDIT' | 'WRAITH' | 'BOSS_LICH' | 'BOSS_WYRM';
  x: number;
  z: number;
  hp: number;
  maxHp: number;
  baseDamage: number;
  isMagical: boolean;
  isBoss: boolean;
  aggroRadius: number;
  attackRange: number;
  moveSpeed: number;
  homeX?: number;
  homeZ?: number;
  leashRadius?: number;
  respawnSec?: number;
}

export interface DungeonChest {
  id: string;
  x: number;
  z: number;
  isLocked: boolean;
  isTrapped: boolean;
  isSecret: boolean;
  difficultyTenths: number;
  opened: boolean;
  disarmed: boolean;
}

export type DungeonTrapKind = 'SPIKE' | 'FROST_RUNE' | 'POISON_VENT';

export interface DungeonTrap {
  id: string;
  x: number;
  z: number;
  radius: number;
  kind: DungeonTrapKind;
  revealed: boolean;
  disarmed: boolean;
  triggeredUntil: number;
}

export interface DungeonSwitch {
  id: string;
  x: number;
  z: number;
  wing: 'WEST' | 'EAST';
  label: string;
  activated: boolean;
}

export interface DungeonAltar {
  id: string;
  x: number;
  z: number;
  kind: 'RENEWAL' | 'BLOOD';
  label: string;
  used: boolean;
}

export interface DungeonUrn {
  id: string;
  x: number;
  z: number;
  smashed: boolean;
}

export interface DungeonLayout {
  dungeonId: DungeonSiteId;
  name: string;
  tier: number;
  themeColors: DungeonSiteState['themeColors'];
  floor: number;
  seed: number;
  boundsHalf: number;
  entryX: number;
  entryZ: number;
  exitX: number;
  exitZ: number;
  secretDoorX: number;
  secretDoorZ: number;
  sanctumBarrierZ: number;
  rooms: DungeonRoomRect[];
  pillars: DungeonPillar[];
  torches: DungeonTorch[];
  enemySpawns: DungeonEnemySpawn[];
  chests: DungeonChest[];
  traps: DungeonTrap[];
  switches: DungeonSwitch[];
  altars: DungeonAltar[];
  urns: DungeonUrn[];
}

export interface TownInteractable {
  id: string;
  kind:
    | 'DUMMY'
    | 'OBELISK'
    | 'ORE'
    | 'TREE'
    | 'FISH'
    | 'FORGE'
    | 'HEARTH'
    | 'VENDOR'
    | 'ALCHEMY'
    | 'BANK'
    | 'PORTAL'
    | 'DUNGEON_GATE'
    | 'SHRINE_COMPASSION'
    | 'SHRINE_HONESTY'
    | 'SHRINE_VALOR'
    | 'SHRINE_SACRIFICE'
    | 'CREATURE_STAG'
    | 'CREATURE_WOLF'
    | 'CREATURE_BOAR'
    | 'CREATURE_BEAR'
    | 'CAMP_WAYFARER'
    | 'CAMP_BANDIT'
    | 'AUCTIONEER'
    | 'REPAIR'
    | 'REPAIR_BENCH'
    | 'MERCHANT'
    | 'BALANCE_PILLAR'
    | 'PROFESSION_TRAINER'
    | 'HERB_PLANT'
    | 'PRIEST'
    | 'QUESTMASTER';
  label: string;
  x: number;
  z: number;
  radius: number;
  townId?: TownId;
  dungeonId?: DungeonSiteId;
  difficultyTenths?: number;
}

export const TOWN_BOUNDS_HALF = 26;

export function buildTownInteractables(townId: TownId = DEFAULT_TOWN_ID): TownInteractable[] {
  const town = getTownDef(townId);
  const treeName = town.palette.treeKind === 'PINE' ? 'Northern Pine' : 'Meadow Oak';
  const isCoastal = town.biome === 'COASTAL';
  const isHighland = town.biome === 'HIGHLAND';
  const isForest = town.biome === 'FOREST';
  const isRiver = town.biome === 'RIVERLAND';

  const waterFishX = town.palette.waterSide === 'WEST' ? -15.5 : town.palette.waterSide === 'SOUTH' ? 11.5 : 15.5;
  const waterFishZ = town.palette.waterSide === 'SOUTH' ? 15.5 : -12.0;

  const list: TownInteractable[] = [
    { id: 'dummy_1', kind: 'DUMMY', label: 'Practice Dummy', x: -7.5, z: 3.5, radius: 1.5 },
    { id: 'obelisk_1', kind: 'OBELISK', label: 'Arcane Obelisk', x: -9.5, z: -2.5, radius: 1.6 },
    { id: 'forge_1', kind: 'FORGE', label: `${town.name} Forge & Anvil`, x: -11.5, z: 11.5, radius: 2.2 },
    { id: 'hearth_1', kind: 'HEARTH', label: 'Cooking Hearth', x: 0.5, z: 12.2, radius: 1.9 },
    { id: 'vendor_1', kind: 'VENDOR', label: `${town.name} Provisioner`, x: 8.8, z: 8.2, radius: 2.0 },
    { id: 'alchemy_1', kind: 'ALCHEMY', label: 'Alchemy Table', x: -6.0, z: 12.5, radius: 1.8 },
    { id: 'bank_1', kind: 'BANK', label: `${town.name} Vault`, x: 5.5, z: 11.0, radius: 1.9 },
    { id: 'portal_dungeon', kind: 'PORTAL', label: `${town.name} Waystone Gate`, x: 0, z: -16.5, radius: 2.4 },
    { id: 'shrine_compassion', kind: 'SHRINE_COMPASSION', label: 'Shrine of Compassion', x: 9.5, z: -1.5, radius: 1.8 },
    { id: 'shrine_honesty', kind: 'SHRINE_HONESTY', label: 'Shrine of Honesty', x: 12.5, z: -5.5, radius: 1.8 },
    { id: 'shrine_valor', kind: 'SHRINE_VALOR', label: 'Shrine of Valor', x: -4.5, z: -10.5, radius: 1.8 },
    { id: 'shrine_sacrifice', kind: 'SHRINE_SACRIFICE', label: 'Shrine of Sacrifice', x: 4.5, z: -10.5, radius: 1.8 },
    { id: 'ore_1', kind: 'ORE', label: 'Iron Ore Vein', x: -16.5, z: -10.5, radius: 1.8 },
    { id: 'tree_1', kind: 'TREE', label: treeName, x: 13.5, z: 10.5, radius: 1.7 },
    { id: 'stag_1', kind: 'CREATURE_STAG', label: `${town.region} Hart`, x: 11.5, z: 3.5, radius: 1.6, difficultyTenths: 280 },
    { id: 'wolf_1', kind: 'CREATURE_WOLF', label: 'Timber Wolf', x: -14.0, z: 4.0, radius: 1.6, difficultyTenths: 420 },
    { id: 'auction_1', kind: 'AUCTIONEER', label: 'NPC Auctioneer & Market', x: 7.2, z: 12.0, radius: 2.0 },
    { id: 'repair_1', kind: 'REPAIR', label: 'Repair Master & Workbench', x: -11.5, z: 8.5, radius: 2.0 },
    { id: 'pillar_1', kind: 'BALANCE_PILLAR', label: 'Balance Pillar (Good vs Evil)', x: 4.8, z: 9.5, radius: 1.8 },
    { id: 'prof_1', kind: 'PROFESSION_TRAINER', label: 'Profession Trainer', x: -6.5, z: -2.5, radius: 1.8 },
    { id: 'herb_1', kind: 'HERB_PLANT', label: 'Glowing Herb (Wild Basil)', x: -15.0, z: -16.0, radius: 1.8 },
    { id: 'priest_1', kind: 'PRIEST', label: 'Healer & Resurrection Priest', x: 12.0, z: -2.5, radius: 1.9 },
  ];

  if (town.palette.keepWalls) {
    list.push({ id: 'dummy_2', kind: 'DUMMY', label: 'Sparring Dummy', x: -4.5, z: 5.5, radius: 1.5 });
  }
  if (isHighland || town.biome === 'MEADOW') {
    list.push({ id: 'ore_2', kind: 'ORE', label: 'Rich Iron Vein', x: -13.5, z: -14.5, radius: 1.8 });
  }
  if (isHighland) {
    list.push({ id: 'ore_3', kind: 'ORE', label: 'Highland Seam', x: 15.0, z: -9.5, radius: 1.8 });
  }
  if (isForest || town.biome === 'MEADOW') {
    list.push({ id: 'tree_2', kind: 'TREE', label: `Stout ${treeName}`, x: 17.0, z: 6.0, radius: 1.7 });
  }
  if (isForest) {
    list.push({ id: 'tree_3', kind: 'TREE', label: `Ancient ${treeName}`, x: -17.5, z: -3.0, radius: 1.7 });
  }
  if (isCoastal || isRiver || town.biome === 'MEADOW') {
    list.push({ id: 'fish_1', kind: 'FISH', label: `${town.name} Shoal`, x: waterFishX, z: waterFishZ, radius: 2.3 });
  }
  if (isCoastal) {
    list.push({
      id: 'fish_2',
      kind: 'FISH',
      label: 'Deep Tide Shoal',
      x: waterFishX + (town.palette.waterSide === 'WEST' ? -2.2 : 2.2),
      z: waterFishZ + 4.5,
      radius: 2.3,
    });
  }

  return list;
}

export const TOWN_INTERACTABLES: TownInteractable[] = buildTownInteractables(DEFAULT_TOWN_ID);

export function buildAllTownWorldInteractables(): TownInteractable[] {
  const result: TownInteractable[] = [];
  for (const town of WORLD_TOWNS) {
    const center = TOWN_WORLD_CENTER[town.id];
    const items = buildTownInteractables(town.id);
    for (const item of items) {
      result.push({
        ...item,
        id: `${town.id}__${item.id}`,
        townId: town.id,
        x: Number((center.x + item.x).toFixed(2)),
        z: Number((center.z + item.z).toFixed(2)),
      });
    }
  }
  return result;
}

export function buildWildernessNodes(): TownInteractable[] {
  const nodes: TownInteractable[] = [];
  for (const shrine of OVERWORLD_SHRINES) {
    const kind =
      shrine.virtue === 'COMPASSION'
        ? 'SHRINE_COMPASSION'
        : shrine.virtue === 'HONESTY'
          ? 'SHRINE_HONESTY'
          : shrine.virtue === 'VALOR'
            ? 'SHRINE_VALOR'
            : 'SHRINE_SACRIFICE';
    nodes.push({
      id: shrine.id,
      kind,
      label: shrine.label,
      x: shrine.x,
      z: shrine.z,
      radius: 2.1,
    });
  }

  for (const camp of OVERWORLD_CAMPSITES) {
    nodes.push({
      id: camp.id,
      kind: camp.kind === 'WAYFARER' ? 'CAMP_WAYFARER' : 'CAMP_BANDIT',
      label: camp.kind === 'WAYFARER' ? `${camp.name} (Rest & Campfire)` : `${camp.name} (Raider Supplies)`,
      x: camp.x,
      z: camp.z,
      radius: 2.8,
    });
  }

  const anchors: { mapX: number; mapY: number; kind: TownInteractable['kind']; label: string; difficultyTenths?: number }[] = [
    // Wild Harvestables (Trees, Ore, Herbs, Shoals)
    { mapX: 28, mapY: 44, kind: 'TREE', label: 'Orveth Elderwood' },
    { mapX: 16, mapY: 34, kind: 'HERB_PLANT', label: 'Fenn Silverleaf Herb' },
    { mapX: 35, mapY: 29, kind: 'ORE', label: 'Selwyn Granite Iron' },
    { mapX: 62, mapY: 31, kind: 'ORE', label: 'Hallow Obsidian Vein' },
    { mapX: 78, mapY: 28, kind: 'ORE', label: 'Northern Silver Seam' },
    { mapX: 83, mapY: 47, kind: 'TREE', label: 'Halden High-Pine' },
    { mapX: 52, mapY: 63, kind: 'FISH', label: 'Thalen Delta Shoal' },
    { mapX: 31, mapY: 73, kind: 'HERB_PLANT', label: 'Selvara Sun-Basil' },
    { mapX: 61, mapY: 84, kind: 'TREE', label: 'Istrian Ancient Oak' },
    { mapX: 80, mapY: 66, kind: 'FISH', label: 'Lorn Tide Shoal' },
    { mapX: 14, mapY: 48, kind: 'TREE', label: 'Thornwick Pine Stand' },
    { mapX: 22, mapY: 39, kind: 'TREE', label: 'Deepwood Cedar' },
    { mapX: 8, mapY: 54, kind: 'HERB_PLANT', label: 'Linden Nightshade' },
    { mapX: 26, mapY: 62, kind: 'FISH', label: 'Wren River Bend Shoal' },
    { mapX: 43, mapY: 68, kind: 'HERB_PLANT', label: 'Rookholt Bogwort' },
    { mapX: 58, mapY: 61, kind: 'TREE', label: 'Istrian Heartwood' },
    { mapX: 66, mapY: 68, kind: 'ORE', label: 'Caerstead Quarry Vein' },
    { mapX: 48, mapY: 81, kind: 'TREE', label: 'Willowworth White Oak' },
    { mapX: 36, mapY: 86, kind: 'HERB_PLANT', label: 'Southern Marsh Mint' },
    { mapX: 13, mapY: 85, kind: 'FISH', label: 'Hazelwell Bay Shoal' },
    { mapX: 77, mapY: 87, kind: 'ORE', label: 'Glenbury Deep Iron' },
    { mapX: 86, mapY: 61, kind: 'ORE', label: 'Lorn Cliff Ore Seam' },
    { mapX: 70, mapY: 47, kind: 'TREE', label: 'Halden Ridge Fir' },
    { mapX: 54, mapY: 43, kind: 'ORE', label: 'Selwyn Foothill Iron' },
    { mapX: 47, mapY: 30, kind: 'HERB_PLANT', label: 'Mountain Frostleaf' },
    { mapX: 73, mapY: 24, kind: 'TREE', label: 'Tarn Whispering Pine' },
    { mapX: 89, mapY: 33, kind: 'ORE', label: 'Hollinsho Copper Vein' },
    { mapX: 92, mapY: 48, kind: 'FISH', label: 'Peninsula Deep Shoal' },
    { mapX: 19, mapY: 73, kind: 'TREE', label: 'Selvara Willow' },
    { mapX: 68, mapY: 80, kind: 'HERB_PLANT', label: 'Istrian Meadow Sage' },
    // Roaming Wilderness Creatures (Tameable Wildlife)
    { mapX: 48, mapY: 33, kind: 'CREATURE_WOLF', label: 'Wild Timber Wolf', difficultyTenths: 440 },
    { mapX: 28, mapY: 81, kind: 'CREATURE_STAG', label: 'Wild Meadow Hart', difficultyTenths: 300 },
    { mapX: 53, mapY: 66, kind: 'CREATURE_STAG', label: 'Istrian Golden Hart', difficultyTenths: 280 },
    { mapX: 59, mapY: 76, kind: 'CREATURE_BOAR', label: 'Istrian Tusker Boar', difficultyTenths: 360 },
    { mapX: 62, mapY: 64, kind: 'CREATURE_WOLF', label: 'Meadow Gray Wolf', difficultyTenths: 420 },
    { mapX: 49, mapY: 74, kind: 'CREATURE_BOAR', label: 'Briarback Boar', difficultyTenths: 370 },
    { mapX: 38, mapY: 75, kind: 'CREATURE_STAG', label: 'Selvara River Stag', difficultyTenths: 300 },
    { mapX: 42, mapY: 83, kind: 'CREATURE_WOLF', label: 'Southmoor Pack Wolf', difficultyTenths: 440 },
    { mapX: 24, mapY: 85, kind: 'CREATURE_BOAR', label: 'Bayshore Wild Boar', difficultyTenths: 360 },
    { mapX: 15, mapY: 72, kind: 'CREATURE_STAG', label: 'Silverbay White Hart', difficultyTenths: 320 },
    { mapX: 23, mapY: 60, kind: 'CREATURE_BEAR', label: 'Wrenwood Black Bear', difficultyTenths: 560 },
    { mapX: 15, mapY: 54, kind: 'CREATURE_WOLF', label: 'Thornwick Dire Wolf', difficultyTenths: 460 },
    { mapX: 19, mapY: 38, kind: 'CREATURE_BEAR', label: 'Fenn Grizzly Bear', difficultyTenths: 580 },
    { mapX: 26, mapY: 46, kind: 'CREATURE_BOAR', label: 'Deepwood Razorback', difficultyTenths: 390 },
    { mapX: 31, mapY: 39, kind: 'CREATURE_STAG', label: 'Orveth Forest Stag', difficultyTenths: 310 },
    { mapX: 39, mapY: 45, kind: 'CREATURE_WOLF', label: 'Selwyn Crossing Wolf', difficultyTenths: 450 },
    { mapX: 54, mapY: 48, kind: 'CREATURE_STAG', label: 'Fallowbank Moor Hart', difficultyTenths: 300 },
    { mapX: 60, mapY: 40, kind: 'CREATURE_BOAR', label: 'Halden Crag Boar', difficultyTenths: 400 },
    { mapX: 67, mapY: 44, kind: 'CREATURE_BEAR', label: 'Ashridge Brown Bear', difficultyTenths: 590 },
    { mapX: 74, mapY: 53, kind: 'CREATURE_STAG', label: 'Eastbank Antlered Hart', difficultyTenths: 310 },
    { mapX: 78, mapY: 61, kind: 'CREATURE_BOAR', label: 'Avenden Briar Boar', difficultyTenths: 380 },
    { mapX: 83, mapY: 71, kind: 'CREATURE_WOLF', label: 'Lorn Cliff Wolf', difficultyTenths: 460 },
    { mapX: 76, mapY: 89, kind: 'CREATURE_BEAR', label: 'Glenbury Cave Bear', difficultyTenths: 600 },
    { mapX: 54, mapY: 91, kind: 'CREATURE_BOAR', label: 'Borderland Tusk Boar', difficultyTenths: 380 },
    { mapX: 63, mapY: 23, kind: 'CREATURE_BEAR', label: 'Hallow Frost Bear', difficultyTenths: 620 },
    { mapX: 77, mapY: 35, kind: 'CREATURE_WOLF', label: 'Tarn Tundra Wolf', difficultyTenths: 480 },
    { mapX: 86, mapY: 42, kind: 'CREATURE_STAG', label: 'Hollinsho Cliff Stag', difficultyTenths: 320 },
    { mapX: 11, mapY: 33, kind: 'CREATURE_WOLF', label: 'Barrow Shadow Wolf', difficultyTenths: 470 },
    { mapX: 35, mapY: 27, kind: 'CREATURE_BEAR', label: 'Selwyn Stone Bear', difficultyTenths: 590 },
    { mapX: 43, mapY: 58, kind: 'CREATURE_BOAR', label: 'Rookholt Reed Boar', difficultyTenths: 360 },
  ];

  anchors.forEach((a, idx) => {
    const raw = mapToWorldCoords(a.mapX, a.mapY);
    const pos = nudgeSafeOverworldPos(raw.x, raw.z);
    nodes.push({
      id: `wild_node_${idx + 1}`,
      kind: a.kind,
      label: a.label,
      x: pos.x,
      z: pos.z,
      radius: a.kind === 'FISH' ? 2.3 : a.kind === 'CREATURE_BEAR' ? 2.0 : 1.8,
      difficultyTenths: a.difficultyTenths,
    });
  });

  return nodes;
}

export function buildOverworldDungeonGates(dungeonSites: DungeonSiteState[]): TownInteractable[] {
  return dungeonSites.map((site) => {
    const pos = mapToWorldCoords(site.mapX, site.mapY);
    return {
      id: `gate_${site.id}`,
      kind: 'DUNGEON_GATE',
      label: `Enter ${site.name} (Tier ${site.tier} · Fl ${site.floor})`,
      x: pos.x,
      z: pos.z,
      radius: 2.8,
      dungeonId: site.id,
    };
  });
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashText(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function buildSpawnEnemy(
  id: string,
  archetype: SpawnArchetype | 'BOSS_LICH' | 'BOSS_WYRM',
  x: number,
  z: number,
  scale: number,
  customLabel?: string,
  isOverworldWild = false,
  opts?: {
    leashRadius?: number;
    respawnSec?: number;
    isChampion?: boolean;
  },
): DungeonEnemySpawn {
  const champMult = opts?.isChampion ? 1.85 : 1.0;
  const champDmgMult = opts?.isChampion ? 1.32 : 1.0;
  const aggro = isOverworldWild ? (opts?.isChampion ? 11.5 : 8.5) : 10.2;
  const dmgScale = (isOverworldWild ? scale * 0.85 : scale) * champDmgMult;
  const hpScale = (isOverworldWild ? scale * 0.92 : scale) * champMult;
  const baseFields = {
    homeX: Number(x.toFixed(1)),
    homeZ: Number(z.toFixed(1)),
    leashRadius: opts?.leashRadius ?? (isOverworldWild ? 28 : 40),
    respawnSec: opts?.respawnSec ?? (opts?.isChampion ? 42 : 20),
  };

  if (archetype === 'SKELETON') {
    return {
      id,
      name: customLabel || (isOverworldWild ? 'Risen Marauder' : 'Bone Knight'),
      archetype,
      x,
      z,
      hp: Math.round(58 * hpScale),
      maxHp: Math.round(58 * hpScale),
      baseDamage: Math.round(13 * dmgScale),
      isMagical: false,
      isBoss: false,
      aggroRadius: aggro,
      attackRange: 2.0,
      moveSpeed: 3.1,
      ...baseFields,
    };
  }
  if (archetype === 'SPIDER') {
    return {
      id,
      name: customLabel || (isOverworldWild ? 'Thicket Spider' : 'Dire Widow'),
      archetype,
      x,
      z,
      hp: Math.round(46 * hpScale),
      maxHp: Math.round(46 * hpScale),
      baseDamage: Math.round(11 * dmgScale),
      isMagical: false,
      isBoss: false,
      aggroRadius: isOverworldWild ? 8.8 : 10.5,
      attackRange: 1.9,
      moveSpeed: 3.9,
      ...baseFields,
    };
  }
  if (archetype === 'CULTIST') {
    return {
      id,
      name: customLabel || (isOverworldWild ? 'Wandering Acolyte' : 'Shade Cultist'),
      archetype,
      x,
      z,
      hp: Math.round(50 * hpScale),
      maxHp: Math.round(50 * hpScale),
      baseDamage: Math.round(15 * dmgScale),
      isMagical: true,
      isBoss: false,
      aggroRadius: isOverworldWild ? 9.4 : 11.5,
      attackRange: 6.0,
      moveSpeed: 2.7,
      ...baseFields,
    };
  }
  if (archetype === 'GOLEM') {
    return {
      id,
      name: customLabel || (isOverworldWild ? 'Crag Sentinel' : 'Obsidian Golem'),
      archetype,
      x,
      z,
      hp: Math.round(92 * hpScale),
      maxHp: Math.round(92 * hpScale),
      baseDamage: Math.round(18 * dmgScale),
      isMagical: false,
      isBoss: false,
      aggroRadius: isOverworldWild ? 7.8 : 8.5,
      attackRange: 2.2,
      moveSpeed: 2.2,
      ...baseFields,
    };
  }

  if (archetype === 'BANDIT') {
    return {
      id,
      name: customLabel || (isOverworldWild ? 'Crimson Brigand' : 'Cutthroat Raider'),
      archetype,
      x,
      z,
      hp: Math.round(54 * hpScale),
      maxHp: Math.round(54 * hpScale),
      baseDamage: Math.round(14 * dmgScale),
      isMagical: false,
      isBoss: false,
      aggroRadius: isOverworldWild ? (opts?.isChampion ? 12.0 : 9.2) : 10.5,
      attackRange: 2.0,
      moveSpeed: 3.6,
      ...baseFields,
    };
  }
  if (archetype === 'WRAITH') {
    return {
      id,
      name: customLabel || (isOverworldWild ? 'Hollow Wraith' : 'Crypt Wraith'),
      archetype,
      x,
      z,
      hp: Math.round(52 * hpScale),
      maxHp: Math.round(52 * hpScale),
      baseDamage: Math.round(16 * dmgScale),
      isMagical: true,
      isBoss: false,
      aggroRadius: isOverworldWild ? (opts?.isChampion ? 12.0 : 9.6) : 11.2,
      attackRange: 5.5,
      moveSpeed: 3.3,
      ...baseFields,
    };
  }

  const isLich = archetype === 'BOSS_LICH';
  return {
    id,
    name: customLabel || (isLich ? 'Lich Archon Malakor' : 'Elder Wyrm Ashfang'),
    archetype,
    x,
    z,
    hp: Math.round(240 * scale),
    maxHp: Math.round(240 * scale),
    baseDamage: Math.round(22 * scale),
    isMagical: isLich,
    isBoss: true,
    aggroRadius: 13.0,
    attackRange: isLich ? 6.8 : 3.0,
    moveSpeed: 2.8,
    ...baseFields,
  };
}

function nudgeSafeOverworldPos(x: number, z: number): { x: number; z: number } {
  let px = x;
  let pz = z;

  const nearest = nearestTownForWorldCoords(px, pz);
  const minSafe = TOWN_SAFE_RADIUS + 4;
  if (nearest.distance < minSafe) {
    const center = TOWN_WORLD_CENTER[nearest.town.id];
    const angle = Math.atan2(pz - center.z, px - center.x) || 0.7;
    px = center.x + Math.cos(angle) * minSafe;
    pz = center.z + Math.sin(angle) * minSafe;
  }

  if (isOverworldPointBlocked(px, pz, 1.5)) {
    for (const sh of OVERWORLD_STEEP_HILLS) {
      const dx = px - sh.x;
      const dz = pz - sh.z;
      const rad = Math.max(sh.radiusX, sh.radiusZ) + 2.4;
      if (Math.hypot(dx, dz) < rad) {
        const ang = Math.atan2(dz, dx) || 0.5;
        px = sh.x + Math.cos(ang) * rad;
        pz = sh.z + Math.sin(ang) * rad;
      }
    }
  }

  return { x: Number(px.toFixed(1)), z: Number(pz.toFixed(1)) };
}

export function generateOverworldDungeonGuardSpawns(dungeonSites: DungeonSiteState[]): DungeonEnemySpawn[] {
  const list: DungeonEnemySpawn[] = [];
  for (const site of dungeonSites) {
    const center = mapToWorldCoords(site.mapX, site.mapY);
    const scale = 1 + (site.tier - 1) * 0.2;
    const pool: SpawnArchetype[] =
      site.biome === 'FOREST_CRYPT'
        ? ['SPIDER', 'SKELETON', 'WRAITH']
        : site.biome === 'CRAG_STONE' || site.biome === 'OBSIDIAN_HALL'
          ? ['GOLEM', 'CULTIST', 'WRAITH']
          : site.biome === 'FROST_VAULT'
            ? ['GOLEM', 'WRAITH', 'SKELETON']
            : ['CULTIST', 'SKELETON', 'BANDIT'];
    const guardCount = site.tier >= 3 ? 4 : 3;
    for (let i = 0; i < guardCount; i++) {
      const ang = (i / guardCount) * Math.PI * 2 + 0.45;
      const dist = 12.5 + (i % 2) * 3.5;
      const rawX = center.x + Math.cos(ang) * dist;
      const rawZ = center.z + Math.sin(ang) * dist;
      const pos = nudgeSafeOverworldPos(rawX, rawZ);
      const arch = pool[i % pool.length];
      list.push(
        buildSpawnEnemy(
          `dguard_${site.id}_${i + 1}`,
          arch,
          pos.x,
          pos.z,
          scale,
          `${site.name.split(' ')[0]} Watcher`,
          true,
          { leashRadius: 24, respawnSec: 22 },
        ),
      );
    }
  }
  return list;
}

export function generateOverworldWildernessSpawns(
  dungeonSites: DungeonSiteState[],
  customSpawns: CustomWorldSpawn[] = [],
): DungeonEnemySpawn[] {
  const list: DungeonEnemySpawn[] = [];
  const rng = mulberry32(hashText('britannia_open_world_spawns_v3'));

  // 1. Road ambush packs along routes between towns (2 monsters per encounter site)
  WORLD_ROAD_SEGMENTS.forEach((seg, segIdx) => {
    const segLen = Math.hypot(seg.x2 - seg.x1, seg.z2 - seg.z1);
    const campCount = segLen > 200 ? 3 : segLen > 120 ? 2 : 2;
    for (let c = 0; c < campCount; c++) {
      const t = (c + 1) / (campCount + 1) + (rng() - 0.5) * 0.08;
      const rx = seg.x1 + (seg.x2 - seg.x1) * t + (rng() - 0.5) * 18;
      const rz = seg.z1 + (seg.z2 - seg.z1) * t + (rng() - 0.5) * 18;
      const centerPos = nudgeSafeOverworldPos(rx, rz);
      const bio = biomeFromWorldCoords(centerPos.x, centerPos.z);

      for (let m = 0; m < 2; m++) {
        const ang = rng() * Math.PI * 2;
        const offR = m === 0 ? 0 : 4.2 + rng() * 2.5;
        const pos = nudgeSafeOverworldPos(centerPos.x + Math.cos(ang) * offR, centerPos.z + Math.sin(ang) * offR);
        const arch: SpawnArchetype =
          bio.biome === 'FOREST'
            ? rng() > 0.45
              ? 'SPIDER'
              : m === 0
                ? 'BANDIT'
                : 'SKELETON'
            : bio.biome === 'HIGHLAND'
              ? rng() > 0.5
                ? 'GOLEM'
                : rng() > 0.5
                  ? 'WRAITH'
                  : 'CULTIST'
              : rng() > 0.45
                ? 'BANDIT'
                : rng() > 0.5
                  ? 'SPIDER'
                  : 'SKELETON';
        const names: Record<SpawnArchetype, string> = {
          SKELETON: 'Roadside Marauder',
          SPIDER: 'Ambush Crawler',
          CULTIST: 'Highway Hexer',
          GOLEM: 'Pass Guardian',
          BANDIT: 'Highwayman Cutthroat',
          WRAITH: 'Roadside Shade',
        };
        list.push(
          buildSpawnEnemy(
            `wild_road_${segIdx}_${c + 1}_${m + 1}`,
            arch,
            pos.x,
            pos.z,
            0.95 + (bio.biome === 'HIGHLAND' ? 0.2 : 0),
            names[arch],
            true,
            { leashRadius: 28, respawnSec: 20 },
          ),
        );
      }
    }
  });

  // 2. Bandit & Raider Campsite Garrisons (3 raiders + 1 Camp Captain champion each)
  OVERWORLD_CAMPSITES.forEach((camp) => {
    if (camp.kind !== 'BANDIT') return;
    const scale = camp.region === 'Halden' ? 1.2 : camp.region === 'Orveth' ? 1.1 : 1.0;
    const garrison: { arch: SpawnArchetype; title: string; champion?: boolean }[] = [
      { arch: 'BANDIT', title: `${camp.region} Camp Captain`, champion: true },
      { arch: 'BANDIT', title: 'Raider Lookout' },
      { arch: 'BANDIT', title: 'Brigand Skirmisher' },
      { arch: 'CULTIST', title: 'Camp Hedge-Mage' },
    ];
    garrison.forEach((g, gIdx) => {
      const ang = (gIdx / garrison.length) * Math.PI * 2 + camp.rotY;
      const dist = g.champion ? 5.2 : 7.5 + (gIdx % 2) * 2.5;
      const pos = nudgeSafeOverworldPos(camp.x + Math.cos(ang) * dist, camp.z + Math.sin(ang) * dist);
      list.push(
        buildSpawnEnemy(
          `camp_mob_${camp.id}_${gIdx + 1}`,
          g.arch,
          pos.x,
          pos.z,
          scale,
          g.title,
          true,
          { leashRadius: 30, respawnSec: g.champion ? 38 : 22, isChampion: g.champion },
        ),
      );
    });
  });

  // 3. Dense Curated Biome Wilderness Packs across all 4 regions (multi-mob packs!)
  const biomeClusters: {
    mapX: number;
    mapY: number;
    arch: SpawnArchetype;
    packArch?: SpawnArchetype;
    packSize?: number;
    label: string;
    scale: number;
    champion?: boolean;
  }[] = [
    // Orveth Deepwood & Northwest
    { mapX: 16, mapY: 36, arch: 'SPIDER', packSize: 3, label: 'Fenn Moss Weaver', scale: 1.0 },
    { mapX: 21, mapY: 42, arch: 'SPIDER', packSize: 2, label: 'Deepwood Stalker', scale: 1.05 },
    { mapX: 28, mapY: 31, arch: 'SKELETON', packArch: 'WRAITH', packSize: 3, label: 'Barrow Bonewarden', scale: 1.1 },
    { mapX: 18, mapY: 20, arch: 'SPIDER', packSize: 3, label: 'Fenn Broodqueen', scale: 1.2, champion: true },
    { mapX: 33, mapY: 42, arch: 'CULTIST', packArch: 'WRAITH', packSize: 2, label: 'Orveth Briar Witch', scale: 1.1 },
    { mapX: 8, mapY: 43, arch: 'BANDIT', packSize: 3, label: 'Timberline Poacher', scale: 1.0 },
    { mapX: 22, mapY: 51, arch: 'WRAITH', packArch: 'SKELETON', packSize: 2, label: 'Mistwood Haunt', scale: 1.05 },
    { mapX: 13, mapY: 22, arch: 'WRAITH', packSize: 2, label: 'Barrow Mist Spectre', scale: 1.15 },
    { mapX: 37, mapY: 32, arch: 'GOLEM', packArch: 'SKELETON', packSize: 2, label: 'Cragside Sentinel', scale: 1.15 },

    // Selvara Riverlands & South Coast
    { mapX: 31, mapY: 66, arch: 'SPIDER', packSize: 3, label: 'Delta Mire Widow', scale: 1.0 },
    { mapX: 36, mapY: 74, arch: 'SKELETON', packArch: 'WRAITH', packSize: 3, label: 'Sunken Ferryman', scale: 1.05 },
    { mapX: 27, mapY: 84, arch: 'CULTIST', packSize: 2, label: 'Selvara Tidecaller', scale: 1.1 },
    { mapX: 12, mapY: 68, arch: 'SPIDER', packSize: 3, label: 'Misty Pine Spinner', scale: 1.0 },
    { mapX: 38, mapY: 50, arch: 'CULTIST', packArch: 'WRAITH', packSize: 3, label: 'Selwyn Mire Witch', scale: 1.2, champion: true },
    { mapX: 34, mapY: 91, arch: 'BANDIT', packSize: 3, label: 'Southern Corsair', scale: 1.05 },
    { mapX: 16, mapY: 79, arch: 'BANDIT', packSize: 2, label: 'Bayshore Smuggler', scale: 0.98 },
    { mapX: 25, mapY: 58, arch: 'WRAITH', packSize: 2, label: 'Wren Marsh Wraith', scale: 1.05 },
    { mapX: 43, mapY: 77, arch: 'SPIDER', packArch: 'BANDIT', packSize: 2, label: 'Thalen Reed Lurker', scale: 1.0 },
    { mapX: 10, mapY: 89, arch: 'SKELETON', packSize: 2, label: 'Drowned Mariner', scale: 1.0 },

    // Istria Central Meadows & East Coast
    { mapX: 60, mapY: 65, arch: 'BANDIT', packSize: 3, label: 'Istrian Outrider', scale: 0.95 },
    { mapX: 62, mapY: 82, arch: 'SPIDER', packSize: 3, label: 'Glade Thornspinner', scale: 1.0 },
    { mapX: 84, mapY: 74, arch: 'BANDIT', packArch: 'SKELETON', packSize: 3, label: 'Lorn Cliff Raider', scale: 1.1 },
    { mapX: 83, mapY: 88, arch: 'CULTIST', packArch: 'WRAITH', packSize: 2, label: 'Drowned Oracle', scale: 1.15 },
    { mapX: 59, mapY: 90, arch: 'GOLEM', packSize: 2, label: 'Pass Stonebound', scale: 1.15 },
    { mapX: 79, mapY: 65, arch: 'BANDIT', packArch: 'SKELETON', packSize: 3, label: 'Bloodroad Warlord', scale: 1.25, champion: true },
    { mapX: 50, mapY: 72, arch: 'SPIDER', packSize: 2, label: 'Meadow Hedge-Spider', scale: 0.92 },
    { mapX: 68, mapY: 60, arch: 'WRAITH', packArch: 'SKELETON', packSize: 2, label: 'Shepherd Barrow Shade', scale: 1.05 },
    { mapX: 79, mapY: 92, arch: 'GOLEM', packArch: 'CULTIST', packSize: 2, label: 'Glenbury Ironbound', scale: 1.2 },
    { mapX: 55, mapY: 56, arch: 'BANDIT', packSize: 2, label: 'Crossroads Cutpurse', scale: 0.95 },

    // Halden Highlands & Hallow Range
    { mapX: 52, mapY: 36, arch: 'GOLEM', packSize: 2, label: 'Highland Granite Giant', scale: 1.2 },
    { mapX: 61, mapY: 29, arch: 'CULTIST', packArch: 'WRAITH', packSize: 3, label: 'Hallow Pyromancer', scale: 1.25 },
    { mapX: 76, mapY: 32, arch: 'SKELETON', packArch: 'WRAITH', packSize: 3, label: 'Tarn Honor Guard', scale: 1.25 },
    { mapX: 84, mapY: 37, arch: 'GOLEM', packSize: 2, label: 'Hallow Magma Construct', scale: 1.35, champion: true },
    { mapX: 86, mapY: 27, arch: 'WRAITH', packArch: 'CULTIST', packSize: 3, label: 'Glacial Frostwraith', scale: 1.35 },
    { mapX: 48, mapY: 19, arch: 'GOLEM', packSize: 2, label: 'Selwyn Peak Colossus', scale: 1.3, champion: true },
    { mapX: 74, mapY: 46, arch: 'BANDIT', packArch: 'SKELETON', packSize: 3, label: 'Ashridge Vanguard', scale: 1.15 },
    { mapX: 69, mapY: 50, arch: 'SPIDER', packSize: 2, label: 'Fallowbank Crag Weaver', scale: 1.1 },
    { mapX: 90, mapY: 47, arch: 'BANDIT', packSize: 3, label: 'Hollinsho Shore Corsair', scale: 1.15 },
  ];

  biomeClusters.forEach((b, idx) => {
    const raw = mapToWorldCoords(b.mapX, b.mapY);
    const center = nudgeSafeOverworldPos(raw.x, raw.z);
    const count = b.packSize ?? 1;
    for (let p = 0; p < count; p++) {
      const ang = (p / count) * Math.PI * 2 + idx * 0.6;
      const dist = p === 0 ? 0 : 4.5 + (p % 2) * 2.8;
      const pos = nudgeSafeOverworldPos(center.x + Math.cos(ang) * dist, center.z + Math.sin(ang) * dist);
      const isLeader = p === 0;
      const arch = isLeader ? b.arch : b.packArch ?? b.arch;
      const label = isLeader ? b.label : `${b.label.split(' ')[0]} Pack`;
      list.push(
        buildSpawnEnemy(
          `wild_bio_${idx + 1}_${p + 1}`,
          arch,
          pos.x,
          pos.z,
          b.scale,
          label,
          true,
          {
            leashRadius: isLeader && b.champion ? 32 : 28,
            respawnSec: isLeader && b.champion ? 45 : 22,
            isChampion: isLeader ? b.champion : false,
          },
        ),
      );
    }
  });

  // 4. Dynamic Dungeon Exterior Guardians around each dungeon entrance
  list.push(...generateOverworldDungeonGuardSpawns(dungeonSites));

  // 5. Custom Overworld Spawns placed by players on the Atlas
  for (const cs of customSpawns) {
    if (cs.scope === 'TOWN') {
      const hasWorld = Math.abs(cs.worldX) > 26 || Math.abs(cs.worldZ) > 26;
      const base = hasWorld ? { x: cs.worldX, z: cs.worldZ } : mapToWorldCoords(cs.mapX, cs.mapY);
      const pos = nudgeSafeOverworldPos(base.x, base.z);
      list.push(
        buildSpawnEnemy(
          `custom_${cs.id}`,
          cs.archetype,
          pos.x,
          pos.z,
          1.05,
          cs.label,
          true,
          { leashRadius: 30, respawnSec: cs.respawnSec || 20 },
        ),
      );
    }
  }

  return list;
}

export interface DungeonGenSiteOptions {
  dungeonId?: DungeonSiteId;
  name?: string;
  tier?: number;
  biome?: DungeonBiome;
  preferredBoss?: 'BOSS_LICH' | 'BOSS_WYRM';
  themeColors?: DungeonSiteState['themeColors'];
  customSpawns?: CustomWorldSpawn[];
}

export function generateProceduralDungeon(
  floor: number,
  seedBase: number,
  siteOpts: DungeonGenSiteOptions = {},
): DungeonLayout {
  const defaultSite = INITIAL_DUNGEON_SITES[0];
  const dungeonId = siteOpts.dungeonId ?? DEFAULT_DUNGEON_ID;
  const siteName = siteOpts.name ?? defaultSite.name;
  const tier = Math.max(1, siteOpts.tier ?? defaultSite.tier);
  const biome = siteOpts.biome ?? defaultSite.biome;
  const themeColors = siteOpts.themeColors ?? defaultSite.themeColors;
  const preferredBoss = siteOpts.preferredBoss ?? defaultSite.preferredBoss;

  const safeFloor = Math.max(1, Math.floor(floor));
  const seed = (seedBase + safeFloor * 7919 + hashText(dungeonId)) >>> 0;
  const rng = mulberry32(seed);
  const scale = (1 + (tier - 1) * 0.22) * (1 + (safeFloor - 1) * 0.24);

  const rooms: DungeonRoomRect[] = [
    { x: 0, z: 18, w: 14, h: 12, kind: 'ENTRY' },
    { x: -14, z: 4, w: 12, h: 12, kind: 'CHAMBER' },
    { x: 14, z: 4, w: 12, h: 12, kind: 'CHAMBER' },
    { x: 0, z: 2, w: 14, h: 14, kind: 'CHAMBER' },
    { x: 0, z: -16, w: 18, h: 15, kind: 'SANCTUM' },
    { x: 17.5, z: -16, w: 9, h: 9, kind: 'CHAMBER' }, // Secret Vault
  ];

  const pillars: DungeonPillar[] = [
    { x: -4.5, z: -1.5, radius: 0.9 },
    { x: 4.5, z: -1.5, radius: 0.9 },
    { x: -4.5, z: 5.5, radius: 0.9 },
    { x: 4.5, z: 5.5, radius: 0.9 },
    { x: -6.5, z: -13.0, radius: 1.0 },
    { x: 6.5, z: -13.0, radius: 1.0 },
    { x: -6.5, z: -19.5, radius: 1.0 },
    { x: 6.5, z: -19.5, radius: 1.0 },
  ];

  const torches: DungeonTorch[] = [
    { x: -5.5, z: 14.0 },
    { x: 5.5, z: 14.0 },
    { x: -9.0, z: 8.5 },
    { x: 9.0, z: 8.5 },
    { x: -18.5, z: 4.0 },
    { x: 18.5, z: 4.0 },
    { x: -6.0, z: -9.5 },
    { x: 6.0, z: -9.5 },
    { x: -7.5, z: -22.0 },
    { x: 7.5, z: -22.0 },
    { x: 20.0, z: -19.0 },
  ];

  const biomePool: Record<DungeonBiome, SpawnArchetype[]> = {
    FOREST_CRYPT: ['SPIDER', 'SKELETON', 'SPIDER', 'CULTIST'],
    CRAG_STONE: ['GOLEM', 'SKELETON', 'CULTIST', 'GOLEM'],
    OBSIDIAN_HALL: ['GOLEM', 'CULTIST', 'SKELETON', 'GOLEM'],
    PINE_CATACOMB: ['CULTIST', 'SKELETON', 'SPIDER', 'CULTIST'],
    FROST_VAULT: ['SKELETON', 'GOLEM', 'CULTIST', 'GOLEM'],
    SUNKEN_TEMPLE: ['SKELETON', 'SPIDER', 'CULTIST', 'GOLEM'],
  };
  const pool = biomePool[biome];
  const pickArchetype = (fallbackIdx: number): SpawnArchetype =>
    pool[(fallbackIdx + Math.floor(rng() * pool.length)) % pool.length];

  const enemySpawns: DungeonEnemySpawn[] = [];
  let counter = 1;
  const pushSpawn = (arch: SpawnArchetype | 'BOSS_LICH' | 'BOSS_WYRM', x: number, z: number, label?: string) => {
    enemySpawns.push(buildSpawnEnemy(`${dungeonId}_f${safeFloor}_e${counter++}`, arch, x, z, scale, label, false));
  };

  pushSpawn(pickArchetype(0), -2.5 + rng() * 5, 4.0 + rng() * 2);
  pushSpawn(pickArchetype(1), (rng() > 0.5 ? 1 : -1) * 3.0, -0.5 + rng() * 2);
  pushSpawn(pickArchetype(2), (rng() - 0.5) * 6, 1.5 + rng() * 2);
  pushSpawn(pickArchetype(0), -13.5 + (rng() - 0.5) * 3, 4.5 + (rng() - 0.5) * 3);
  pushSpawn(pickArchetype(3), -14.5 + (rng() - 0.5) * 3, 1.5 + (rng() - 0.5) * 3);
  pushSpawn(pickArchetype(1), 13.5 + (rng() - 0.5) * 3, 5.0 + (rng() - 0.5) * 3);
  pushSpawn(pickArchetype(2), 14.5 + (rng() - 0.5) * 3, 1.5 + (rng() - 0.5) * 3);

  const bossArch = safeFloor % 2 === 1 ? preferredBoss : preferredBoss === 'BOSS_LICH' ? 'BOSS_WYRM' : 'BOSS_LICH';
  pushSpawn(bossArch, 0, -16.5);

  if (siteOpts.customSpawns) {
    for (const cs of siteOpts.customSpawns) {
      if (cs.scope === 'DUNGEON' && cs.locationId === dungeonId) {
        pushSpawn(cs.archetype, cs.worldX, cs.worldZ, cs.label);
      }
    }
  }

  const chests: DungeonChest[] = [
    {
      id: `${dungeonId}_f${safeFloor}_chest_w`,
      x: -17.5,
      z: 0.5,
      isLocked: true,
      isTrapped: true,
      isSecret: false,
      difficultyTenths: 250 + (safeFloor - 1) * 100 + (tier - 1) * 60,
      opened: false,
      disarmed: false,
    },
    {
      id: `${dungeonId}_f${safeFloor}_chest_e`,
      x: 17.5,
      z: 0.5,
      isLocked: true,
      isTrapped: rng() > 0.35,
      isSecret: false,
      difficultyTenths: 300 + (safeFloor - 1) * 100 + (tier - 1) * 60,
      opened: false,
      disarmed: false,
    },
    {
      id: `${dungeonId}_f${safeFloor}_chest_secret`,
      x: 18.8,
      z: -16.0,
      isLocked: true,
      isTrapped: true,
      isSecret: true,
      difficultyTenths: 400 + (safeFloor - 1) * 120 + (tier - 1) * 80,
      opened: false,
      disarmed: false,
    },
  ];

  const traps: DungeonTrap[] = [
    { id: `${dungeonId}_f${safeFloor}_trap_1`, x: 0, z: 10.5, radius: 1.5, kind: 'SPIKE', revealed: false, disarmed: false, triggeredUntil: 0 },
    { id: `${dungeonId}_f${safeFloor}_trap_2`, x: -9.5, z: 4.0, radius: 1.4, kind: 'FROST_RUNE', revealed: false, disarmed: false, triggeredUntil: 0 },
    { id: `${dungeonId}_f${safeFloor}_trap_3`, x: 9.5, z: 4.0, radius: 1.4, kind: 'POISON_VENT', revealed: false, disarmed: false, triggeredUntil: 0 },
    { id: `${dungeonId}_f${safeFloor}_trap_4`, x: 0, z: -7.5, radius: 1.6, kind: safeFloor % 2 === 0 ? 'FROST_RUNE' : 'SPIKE', revealed: false, disarmed: false, triggeredUntil: 0 },
    { id: `${dungeonId}_f${safeFloor}_trap_5`, x: 0, z: -11.8, radius: 1.5, kind: 'POISON_VENT', revealed: false, disarmed: false, triggeredUntil: 0 },
  ];

  const switches: DungeonSwitch[] = [
    {
      id: `${dungeonId}_f${safeFloor}_switch_w`,
      x: -17.5,
      z: 7.4,
      wing: 'WEST',
      label: 'West Runic Ward Seal',
      activated: false,
    },
    {
      id: `${dungeonId}_f${safeFloor}_switch_e`,
      x: 17.5,
      z: 7.4,
      wing: 'EAST',
      label: 'East Runic Ward Seal',
      activated: false,
    },
  ];

  const altars: DungeonAltar[] = [
    {
      id: `${dungeonId}_f${safeFloor}_altar_renewal`,
      x: 0,
      z: -2.2,
      kind: 'RENEWAL',
      label: 'Altar of Renewal (Restore Vitals)',
      used: false,
    },
  ];
  if (safeFloor >= 2 || rng() > 0.35) {
    altars.push({
      id: `${dungeonId}_f${safeFloor}_altar_blood`,
      x: -13.5,
      z: -0.6,
      kind: 'BLOOD',
      label: 'Blood Pact Altar (Trade HP for Relic)',
      used: false,
    });
  }

  const urns: DungeonUrn[] = [
    { id: `${dungeonId}_f${safeFloor}_urn_1`, x: -5.2, z: 14.8, smashed: false },
    { id: `${dungeonId}_f${safeFloor}_urn_2`, x: 5.2, z: 14.8, smashed: false },
    { id: `${dungeonId}_f${safeFloor}_urn_3`, x: -11.2, z: 7.8, smashed: false },
    { id: `${dungeonId}_f${safeFloor}_urn_4`, x: 11.2, z: 7.8, smashed: false },
    { id: `${dungeonId}_f${safeFloor}_urn_5`, x: 4.8, z: -2.5, smashed: false },
  ];

  const sanctumBarrierZ = -9.0;

  return {
    dungeonId,
    name: siteName,
    tier,
    themeColors,
    floor: safeFloor,
    seed,
    boundsHalf: 24,
    entryX: 0,
    entryZ: 18.5,
    exitX: 0,
    exitZ: -21.0,
    secretDoorX: 9.0,
    secretDoorZ: -16.0,
    sanctumBarrierZ,
    rooms,
    pillars,
    torches,
    enemySpawns,
    chests,
    traps,
    switches,
    altars,
    urns,
  };
}

export function isWalkableDungeonPoint(
  x: number,
  z: number,
  layout: DungeonLayout,
  secretRevealed = false,
  sanctumUnlocked = true,
): boolean {
  const barrierZ = layout.sanctumBarrierZ ?? -9.0;
  if (!sanctumUnlocked && z < barrierZ + 0.55) {
    return false;
  }
  for (const r of layout.rooms) {
    if (!secretRevealed && r.x > 12 && r.z < -10) continue;
    if (
      x >= r.x - r.w / 2 + 0.6 &&
      x <= r.x + r.w / 2 - 0.6 &&
      z >= r.z - r.h / 2 + 0.6 &&
      z <= r.z + r.h / 2 - 0.6
    ) {
      return true;
    }
  }
  if (x >= -3.8 && x <= 3.8 && z >= -18 && z <= 19) return true;
  if (x >= -15 && x <= 15 && z >= 0.5 && z <= 7.5) return true;
  if (secretRevealed && x >= 8.0 && x <= 14.5 && z >= -18.5 && z <= -13.5) return true;
  return false;
}
