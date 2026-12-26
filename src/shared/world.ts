export type RegionId = 'Orveth' | 'Halden' | 'Selvara' | 'Istria';

export type TownId =
  | 'caerstead'
  | 'rookholt'
  | 'lindenwater'
  | 'thornwick'
  | 'wrenhaven'
  | 'silverbay'
  | 'hazelwell'
  | 'willowworth'
  | 'fallowbank'
  | 'avenden'
  | 'glenbury'
  | 'hollinsho';

export type DungeonSiteId =
  | 'fenn_barrow'
  | 'selwyn_crag'
  | 'hallow_deep'
  | 'halden_barrow'
  | 'tarn_vault'
  | 'istria_ruins';

export type DungeonBiome =
  | 'FOREST_CRYPT'
  | 'CRAG_STONE'
  | 'OBSIDIAN_HALL'
  | 'PINE_CATACOMB'
  | 'FROST_VAULT'
  | 'SUNKEN_TEMPLE';

export interface TownDef {
  id: TownId;
  name: string;
  region: RegionId;
  settlementKind: 'Citadel' | 'Village' | 'Harbor' | 'Hamlet';
  biome: 'MEADOW' | 'FOREST' | 'COASTAL' | 'RIVERLAND' | 'HIGHLAND';
  mapX: number; // % across Watershed Atlas
  mapY: number; // % down Watershed Atlas
  connectedTowns: TownId[];
  nearestDungeonId: DungeonSiteId;
  spawnPos: { x: number; z: number };
  description: string;
  palette: {
    groundHex: number;
    plazaHex: number;
    roofHexes: [number, number, number];
    treeKind: 'OAK' | 'PINE';
    waterSide: 'EAST' | 'WEST' | 'SOUTH' | 'NONE';
    keepWalls: boolean;
  };
}

export interface DungeonSiteState {
  id: DungeonSiteId;
  name: string;
  region: RegionId;
  biome: DungeonBiome;
  mapX: number;
  mapY: number;
  defaultMapX: number;
  defaultMapY: number;
  tier: number;
  floor: number;
  bossDefeated: boolean;
  preferredBoss: 'BOSS_LICH' | 'BOSS_WYRM';
  description: string;
  themeColors: {
    floorTint: number;
    wallTint: number;
    torchHex: number;
    fogHex: number;
  };
}

export type SpawnArchetype = 'SKELETON' | 'SPIDER' | 'CULTIST' | 'GOLEM' | 'BANDIT' | 'WRAITH';

export interface CustomWorldSpawn {
  id: string;
  label: string;
  scope: 'TOWN' | 'DUNGEON';
  locationId: string; // 'overworld' / nearest TownId or DungeonSiteId
  archetype: SpawnArchetype;
  mapX: number;
  mapY: number;
  worldX: number;
  worldZ: number;
  respawnSec: number;
}

export interface WorldRoadSegment {
  id: string;
  fromTownId: TownId;
  toTownId: TownId;
  x1: number;
  z1: number;
  x2: number;
  z2: number;
}

export interface OverworldShrineDef {
  id: string;
  virtue: 'COMPASSION' | 'HONESTY' | 'VALOR' | 'SACRIFICE';
  label: string;
  region: RegionId;
  mapX: number;
  mapY: number;
  x: number;
  z: number;
  colorHex: number;
}

export interface OverworldCampsiteDef {
  id: string;
  kind: 'WAYFARER' | 'BANDIT';
  name: string;
  region: RegionId;
  mapX: number;
  mapY: number;
  x: number;
  z: number;
  rotY: number;
}

export interface OverworldHillDef {
  id: string;
  kind: 'GENTLE' | 'STEEP';
  name: string;
  region: RegionId;
  mapX: number;
  mapY: number;
  x: number;
  z: number;
  radiusX: number;
  radiusZ: number;
  rotY: number;
  height: number;
  treeKind: 'OAK' | 'PINE';
}

export const OVERWORLD_HALF_X = 600; // 1200m East-West
export const OVERWORLD_HALF_Z = 432; // 864m North-South (matches 1024:738 atlas aspect)
export const OVERWORLD_PLAYABLE_HALF_X = 582;
export const OVERWORLD_PLAYABLE_HALF_Z = 414;
export const OVERWORLD_CHUNK_SIZE = 48;
export const OVERWORLD_VIEW_RADIUS = 72; // Client actor/chunk visibility radius (meters)
export const SERVER_VIEW_RADIUS = 96; // Server-to-client AOI radius (meters)
export const TOWN_SAFE_RADIUS = 23; // Town safe haven radius around town center

export function mapToWorldCoords(mapX: number, mapY: number): { x: number; z: number } {
  const cx = Math.max(1, Math.min(99, mapX));
  const cy = Math.max(2, Math.min(98, mapY));
  return {
    x: Number(((cx - 50) * 12).toFixed(1)),
    z: Number(((cy - 50) * 8.64).toFixed(1)),
  };
}

export function worldToMapCoords(x: number, z: number): { mapX: number; mapY: number } {
  return {
    mapX: Math.max(0, Math.min(100, Number((50 + x / 12).toFixed(1)))),
    mapY: Math.max(0, Math.min(100, Number((50 + z / 8.64).toFixed(1)))),
  };
}

export const DEFAULT_TOWN_ID: TownId = 'caerstead';
export const DEFAULT_DUNGEON_ID: DungeonSiteId = 'istria_ruins';

export const WORLD_TOWNS: TownDef[] = [
  {
    id: 'caerstead',
    name: 'Caerstead',
    region: 'Istria',
    settlementKind: 'Citadel',
    biome: 'MEADOW',
    mapX: 55.8,
    mapY: 71.2,
    connectedTowns: ['rookholt', 'fallowbank', 'avenden', 'willowworth'],
    nearestDungeonId: 'istria_ruins',
    spawnPos: { x: 0, z: 4.5 },
    description: 'Royal crossroads keep uniting the central meadows and Istrian woods.',
    palette: {
      groundHex: 0x5c7c46,
      plazaHex: 0x8b867d,
      roofHexes: [0x8f3f2d, 0x43607d, 0x7c5531],
      treeKind: 'OAK',
      waterSide: 'EAST',
      keepWalls: true,
    },
  },
  {
    id: 'rookholt',
    name: 'Rookholt',
    region: 'Selvara',
    settlementKind: 'Hamlet',
    biome: 'RIVERLAND',
    mapX: 46.0,
    mapY: 61.0,
    connectedTowns: ['caerstead', 'fallowbank'],
    nearestDungeonId: 'selwyn_crag',
    spawnPos: { x: 0, z: 4.2 },
    description: 'Bridgehead hamlet overlooking the Thalen delta and Lake Selwyn.',
    palette: {
      groundHex: 0x54784b,
      plazaHex: 0x817b72,
      roofHexes: [0x596b4d, 0x7c5531, 0x4e6678],
      treeKind: 'OAK',
      waterSide: 'SOUTH',
      keepWalls: false,
    },
  },
  {
    id: 'willowworth',
    name: 'Willowworth',
    region: 'Selvara',
    settlementKind: 'Citadel',
    biome: 'MEADOW',
    mapX: 50.8,
    mapY: 86.2,
    connectedTowns: ['hazelwell', 'caerstead', 'glenbury'],
    nearestDungeonId: 'istria_ruins',
    spawnPos: { x: 0, z: 4.5 },
    description: 'Walled frontier bastion guarding the southern caravan road.',
    palette: {
      groundHex: 0x627c44,
      plazaHex: 0x8f8779,
      roofHexes: [0x944b35, 0x735b3c, 0x53664b],
      treeKind: 'OAK',
      waterSide: 'NONE',
      keepWalls: true,
    },
  },
  {
    id: 'hazelwell',
    name: 'Hazelwell',
    region: 'Selvara',
    settlementKind: 'Harbor',
    biome: 'COASTAL',
    mapX: 20.1,
    mapY: 89.0,
    connectedTowns: ['willowworth', 'wrenhaven', 'silverbay'],
    nearestDungeonId: 'fenn_barrow',
    spawnPos: { x: -1.5, z: 4.5 },
    description: 'Bustling southern ferry port linking Selvara Bay to the western woods.',
    palette: {
      groundHex: 0x56774c,
      plazaHex: 0x87837a,
      roofHexes: [0x3d5c7a, 0x7e4c36, 0x5f6b4f],
      treeKind: 'OAK',
      waterSide: 'WEST',
      keepWalls: true,
    },
  },
  {
    id: 'silverbay',
    name: 'Silverbay',
    region: 'Selvara',
    settlementKind: 'Harbor',
    biome: 'COASTAL',
    mapX: 7.4,
    mapY: 78.5,
    connectedTowns: ['hazelwell', 'lindenwater'],
    nearestDungeonId: 'fenn_barrow',
    spawnPos: { x: 0, z: 4.5 },
    description: 'Quiet western cove famed for silver trout shoals and shipwrights.',
    palette: {
      groundHex: 0x4f734c,
      plazaHex: 0x7d8084,
      roofHexes: [0x395e75, 0x4c6b58, 0x78563a],
      treeKind: 'OAK',
      waterSide: 'EAST',
      keepWalls: false,
    },
  },
  {
    id: 'wrenhaven',
    name: 'Wrenhaven',
    region: 'Selvara',
    settlementKind: 'Village',
    biome: 'RIVERLAND',
    mapX: 19.2,
    mapY: 65.5,
    connectedTowns: ['hazelwell', 'thornwick'],
    nearestDungeonId: 'fenn_barrow',
    spawnPos: { x: 0, z: 4.5 },
    description: 'Twin-river ferry village framed by misty pine ridges.',
    palette: {
      groundHex: 0x52744a,
      plazaHex: 0x807a6f,
      roofHexes: [0x6e5238, 0x486653, 0x435d73],
      treeKind: 'PINE',
      waterSide: 'WEST',
      keepWalls: false,
    },
  },
  {
    id: 'thornwick',
    name: 'Thornwick',
    region: 'Orveth',
    settlementKind: 'Village',
    biome: 'FOREST',
    mapX: 11.8,
    mapY: 51.0,
    connectedTowns: ['wrenhaven', 'lindenwater'],
    nearestDungeonId: 'fenn_barrow',
    spawnPos: { x: 0, z: 4.5 },
    description: 'Deepwood logging camp nestled beneath the Fenn Range.',
    palette: {
      groundHex: 0x46693d,
      plazaHex: 0x736c62,
      roofHexes: [0x59422e, 0x435d3b, 0x754533],
      treeKind: 'PINE',
      waterSide: 'NONE',
      keepWalls: false,
    },
  },
  {
    id: 'lindenwater',
    name: 'Lindenwater',
    region: 'Orveth',
    settlementKind: 'Citadel',
    biome: 'FOREST',
    mapX: 3.2,
    mapY: 59.5,
    connectedTowns: ['thornwick', 'silverbay'],
    nearestDungeonId: 'fenn_barrow',
    spawnPos: { x: 0, z: 4.5 },
    description: 'Western timber fortress guarding the old Fenn barrow trails.',
    palette: {
      groundHex: 0x4a6b41,
      plazaHex: 0x7b7871,
      roofHexes: [0x7e3e2f, 0x445970, 0x5f4b34],
      treeKind: 'PINE',
      waterSide: 'WEST',
      keepWalls: true,
    },
  },
  {
    id: 'fallowbank',
    name: 'Fallowbank',
    region: 'Halden',
    settlementKind: 'Village',
    biome: 'RIVERLAND',
    mapX: 64.1,
    mapY: 52.3,
    connectedTowns: ['caerstead', 'hollinsho'],
    nearestDungeonId: 'hallow_deep',
    spawnPos: { x: 0, z: 4.5 },
    description: 'Highland riverbend outpost connecting Istria to the northern reaches.',
    palette: {
      groundHex: 0x677a49,
      plazaHex: 0x877e70,
      roofHexes: [0x7b5634, 0x4d6073, 0x854332],
      treeKind: 'PINE',
      waterSide: 'EAST',
      keepWalls: false,
    },
  },
  {
    id: 'avenden',
    name: 'Avenden',
    region: 'Istria',
    settlementKind: 'Citadel',
    biome: 'COASTAL',
    mapX: 73.2,
    mapY: 75.3,
    connectedTowns: ['caerstead', 'glenbury'],
    nearestDungeonId: 'istria_ruins',
    spawnPos: { x: 0, z: 4.5 },
    description: 'White-cliff sea citadel overlooking the Lorn Sea.',
    palette: {
      groundHex: 0x647d4c,
      plazaHex: 0x949087,
      roofHexes: [0x3d6282, 0x8d4635, 0x735b3b],
      treeKind: 'OAK',
      waterSide: 'EAST',
      keepWalls: true,
    },
  },
  {
    id: 'glenbury',
    name: 'Glenbury',
    region: 'Istria',
    settlementKind: 'Citadel',
    biome: 'HIGHLAND',
    mapX: 70.6,
    mapY: 95.8,
    connectedTowns: ['avenden', 'willowworth'],
    nearestDungeonId: 'istria_ruins',
    spawnPos: { x: 0, z: 4.5 },
    description: 'Southern mountain-pass keep rich in iron seams and highland ores.',
    palette: {
      groundHex: 0x5d7247,
      plazaHex: 0x82807a,
      roofHexes: [0x6e4736, 0x4c5869, 0x62573f],
      treeKind: 'PINE',
      waterSide: 'NONE',
      keepWalls: true,
    },
  },
  {
    id: 'hollinsho',
    name: 'Hollinsho',
    region: 'Halden',
    settlementKind: 'Harbor',
    biome: 'COASTAL',
    mapX: 96.5,
    mapY: 42.1,
    connectedTowns: ['fallowbank'],
    nearestDungeonId: 'tarn_vault',
    spawnPos: { x: 0, z: 4.5 },
    description: 'Northeastern peninsula port at the foot of the Hallow Range.',
    palette: {
      groundHex: 0x4f714c,
      plazaHex: 0x7c8085,
      roofHexes: [0x3a5b7a, 0x546949, 0x7c5036],
      treeKind: 'PINE',
      waterSide: 'SOUTH',
      keepWalls: false,
    },
  },
];

export const INITIAL_DUNGEON_SITES: DungeonSiteState[] = [
  {
    id: 'istria_ruins',
    name: 'Istria Ruins',
    region: 'Istria',
    biome: 'SUNKEN_TEMPLE',
    mapX: 64.5,
    mapY: 77.0,
    defaultMapX: 64.5,
    defaultMapY: 77.0,
    tier: 1,
    floor: 1,
    bossDefeated: false,
    preferredBoss: 'BOSS_LICH',
    description: 'Ancient sunken temple hidden in the Istrian pines.',
    themeColors: { floorTint: 0x3f4354, wallTint: 0x52576b, torchHex: 0xff9b38, fogHex: 0x111522 },
  },
  {
    id: 'fenn_barrow',
    name: 'Fenn Barrow',
    region: 'Orveth',
    biome: 'FOREST_CRYPT',
    mapX: 10.0,
    mapY: 26.2,
    defaultMapX: 10.0,
    defaultMapY: 26.2,
    tier: 1,
    floor: 1,
    bossDefeated: false,
    preferredBoss: 'BOSS_LICH',
    description: 'Overgrown barrow crawling with Dire Widows and Bone Knights.',
    themeColors: { floorTint: 0x35453d, wallTint: 0x46594e, torchHex: 0x5eead4, fogHex: 0x0f1a18 },
  },
  {
    id: 'selwyn_crag',
    name: 'Selwyn Crag Crypt',
    region: 'Orveth',
    biome: 'CRAG_STONE',
    mapX: 40.3,
    mapY: 23.0,
    defaultMapX: 40.3,
    defaultMapY: 23.0,
    tier: 2,
    floor: 1,
    bossDefeated: false,
    preferredBoss: 'BOSS_WYRM',
    description: 'Granite mountain crypt patrolled by Obsidian Golems.',
    themeColors: { floorTint: 0x46444a, wallTint: 0x5d5a63, torchHex: 0xf59e0b, fogHex: 0x16141c },
  },
  {
    id: 'halden_barrow',
    name: 'Halden Barrow',
    region: 'Halden',
    biome: 'PINE_CATACOMB',
    mapX: 68.2,
    mapY: 21.8,
    defaultMapX: 68.2,
    defaultMapY: 21.8,
    tier: 2,
    floor: 1,
    bossDefeated: false,
    preferredBoss: 'BOSS_LICH',
    description: 'Whispering pine catacomb haunted by Shade Cultists.',
    themeColors: { floorTint: 0x393c4d, wallTint: 0x4d5169, torchHex: 0xa78bfa, fogHex: 0x121320 },
  },
  {
    id: 'hallow_deep',
    name: 'Hallow Deep',
    region: 'Halden',
    biome: 'OBSIDIAN_HALL',
    mapX: 57.6,
    mapY: 17.4,
    defaultMapX: 57.6,
    defaultMapY: 17.4,
    tier: 3,
    floor: 1,
    bossDefeated: false,
    preferredBoss: 'BOSS_WYRM',
    description: 'Volcanic obsidian chasm beneath the Hallow Range.',
    themeColors: { floorTint: 0x453437, wallTint: 0x5e4447, torchHex: 0xfb7185, fogHex: 0x1c1014 },
  },
  {
    id: 'tarn_vault',
    name: 'Eastern Tarn Vault',
    region: 'Halden',
    biome: 'FROST_VAULT',
    mapX: 91.8,
    mapY: 21.0,
    defaultMapX: 91.8,
    defaultMapY: 21.0,
    tier: 4,
    floor: 1,
    bossDefeated: false,
    preferredBoss: 'BOSS_WYRM',
    description: 'Glacial high-tier vault overlooking the northeastern tarn.',
    themeColors: { floorTint: 0x36485c, wallTint: 0x4a617a, torchHex: 0x38bdf8, fogHex: 0x0e1926 },
  },
];

export const TOWN_BY_ID: Record<TownId, TownDef> = Object.fromEntries(
  WORLD_TOWNS.map((t) => [t.id, t]),
) as Record<TownId, TownDef>;

export const TOWN_WORLD_CENTER: Record<TownId, { x: number; z: number }> = Object.fromEntries(
  WORLD_TOWNS.map((t) => [t.id, mapToWorldCoords(t.mapX, t.mapY)]),
) as Record<TownId, { x: number; z: number }>;

export function getTownDef(id?: string | null): TownDef {
  if (id && id in TOWN_BY_ID) return TOWN_BY_ID[id as TownId];
  return TOWN_BY_ID[DEFAULT_TOWN_ID];
}

export function getTownWorldCenter(id?: string | null): { x: number; z: number } {
  const t = getTownDef(id);
  return TOWN_WORLD_CENTER[t.id];
}

export function getTownWorldSpawnPos(id?: string | null): { x: number; z: number } {
  const t = getTownDef(id);
  const c = TOWN_WORLD_CENTER[t.id];
  return { x: Number((c.x + t.spawnPos.x).toFixed(1)), z: Number((c.z + t.spawnPos.z).toFixed(1)) };
}

export const WORLD_ROAD_SEGMENTS: WorldRoadSegment[] = WORLD_TOWNS.flatMap((t) =>
  t.connectedTowns
    .filter((cid) => t.id < cid)
    .map((cid) => {
      const a = TOWN_WORLD_CENTER[t.id];
      const b = TOWN_WORLD_CENTER[cid];
      return {
        id: `road_${t.id}_${cid}`,
        fromTownId: t.id,
        toTownId: cid,
        x1: a.x,
        z1: a.z,
        x2: b.x,
        z2: b.z,
      };
    }),
);

export const OVERWORLD_SHRINES: OverworldShrineDef[] = [
  {
    id: 'wild_shrine_orveth',
    virtue: 'VALOR',
    label: 'Fenn Frontier Shrine (Valor & Rez)',
    region: 'Orveth',
    mapX: 25.0,
    mapY: 36.5,
    ...mapToWorldCoords(25.0, 36.5),
    colorHex: 0xf59e0b,
  },
  {
    id: 'wild_shrine_selvara',
    virtue: 'COMPASSION',
    label: 'Selwyn Crossing Shrine (Compassion & Rez)',
    region: 'Selvara',
    mapX: 35.5,
    mapY: 56.0,
    ...mapToWorldCoords(35.5, 56.0),
    colorHex: 0xef4444,
  },
  {
    id: 'wild_shrine_halden',
    virtue: 'HONESTY',
    label: 'Hallow Pass Shrine (Honesty & Rez)',
    region: 'Halden',
    mapX: 74.0,
    mapY: 35.0,
    ...mapToWorldCoords(74.0, 35.0),
    colorHex: 0x3b82f6,
  },
  {
    id: 'wild_shrine_istria',
    virtue: 'SACRIFICE',
    label: 'Lorn Coast Shrine (Sacrifice & Rez)',
    region: 'Istria',
    mapX: 83.5,
    mapY: 85.0,
    ...mapToWorldCoords(83.5, 85.0),
    colorHex: 0x10b981,
  },
];

export function regionFromMapCoords(mapX: number, mapY: number): RegionId {
  if (mapX < 48 && mapY < 52) return 'Orveth';
  if (mapX >= 48 && mapY < 54) return 'Halden';
  if (mapX < 52 && mapY >= 52) return 'Selvara';
  return 'Istria';
}

export function regionFromWorldCoords(x: number, z: number): RegionId {
  const { mapX, mapY } = worldToMapCoords(x, z);
  return regionFromMapCoords(mapX, mapY);
}

export function biomeFromWorldCoords(
  x: number,
  z: number,
): {
  region: RegionId;
  biome: TownDef['biome'];
  groundHex: number;
  treeKind: 'OAK' | 'PINE';
} {
  const near = nearestTownForWorldCoords(x, z);
  if (near.distance <= 55) {
    return {
      region: near.town.region,
      biome: near.town.biome,
      groundHex: near.town.palette.groundHex,
      treeKind: near.town.palette.treeKind,
    };
  }
  const { mapX, mapY } = worldToMapCoords(x, z);
  const region = regionFromMapCoords(mapX, mapY);
  if (region === 'Orveth') {
    return { region, biome: 'FOREST', groundHex: 0x46693d, treeKind: 'PINE' };
  }
  if (region === 'Halden') {
    return { region, biome: mapX > 88 ? 'COASTAL' : 'HIGHLAND', groundHex: 0x566944, treeKind: 'PINE' };
  }
  if (region === 'Selvara') {
    return {
      region,
      biome: mapX < 15 ? 'COASTAL' : 'RIVERLAND',
      groundHex: 0x527549,
      treeKind: mapY < 62 ? 'PINE' : 'OAK',
    };
  }
  return {
    region,
    biome: mapX > 80 ? 'COASTAL' : 'MEADOW',
    groundHex: 0x5c7c46,
    treeKind: 'OAK',
  };
}

export function nearestTownForCoords(mapX: number, mapY: number): TownDef {
  let best = WORLD_TOWNS[0];
  let bestDist = Infinity;
  for (const t of WORLD_TOWNS) {
    const d = Math.hypot(t.mapX - mapX, t.mapY - mapY);
    if (d < bestDist) {
      bestDist = d;
      best = t;
    }
  }
  return best;
}

export function nearestTownForWorldCoords(x: number, z: number): { town: TownDef; distance: number } {
  let best = WORLD_TOWNS[0];
  let bestDist = Infinity;
  for (const t of WORLD_TOWNS) {
    const c = TOWN_WORLD_CENTER[t.id];
    const d = Math.hypot(c.x - x, c.z - z);
    if (d < bestDist) {
      bestDist = d;
      best = t;
    }
  }
  return { town: best, distance: bestDist };
}

export function distToSegmentSq(px: number, pz: number, x1: number, z1: number, x2: number, z2: number): number {
  const vx = x2 - x1;
  const vz = z2 - z1;
  const lenSq = vx * vx + vz * vz;
  if (lenSq <= 0.0001) return (px - x1) * (px - x1) + (pz - z1) * (pz - z1);
  const t = Math.max(0, Math.min(1, ((px - x1) * vx + (pz - z1) * vz) / lenSq));
  const cx = x1 + t * vx;
  const cz = z1 + t * vz;
  return (px - cx) * (px - cx) + (pz - cz) * (pz - cz);
}

export function distanceToNearestRoad(x: number, z: number): number {
  let minSq = Infinity;
  for (const seg of WORLD_ROAD_SEGMENTS) {
    const sq = distToSegmentSq(x, z, seg.x1, seg.z1, seg.x2, seg.z2);
    if (sq < minSq) minSq = sq;
  }
  return Math.sqrt(minSq);
}

function makeCampsite(
  id: string,
  kind: 'WAYFARER' | 'BANDIT',
  name: string,
  mapX: number,
  mapY: number,
  rotY: number,
): OverworldCampsiteDef {
  const w = mapToWorldCoords(mapX, mapY);
  return {
    id,
    kind,
    name,
    region: regionFromMapCoords(mapX, mapY),
    mapX,
    mapY,
    x: w.x,
    z: w.z,
    rotY,
  };
}

export const OVERWORLD_CAMPSITES: OverworldCampsiteDef[] = [
  // Wayfarer Rest & Ranger Campsites
  makeCampsite('camp_wayfarer_1', 'WAYFARER', 'Istrian Roadhouse Camp', 51.5, 65.5, 0.4),
  makeCampsite('camp_wayfarer_2', 'WAYFARER', 'Fenn Timber Ranger Camp', 15.2, 57.5, -0.6),
  makeCampsite('camp_wayfarer_3', 'WAYFARER', 'Selwyn Crossing Outpost', 41.2, 53.0, 1.1),
  makeCampsite('camp_wayfarer_4', 'WAYFARER', 'Thalen Delta Watchfire', 48.0, 77.5, -0.35),
  makeCampsite('camp_wayfarer_5', 'WAYFARER', 'Hazelwell Trade Bivouac', 32.5, 87.2, 0.75),
  makeCampsite('camp_wayfarer_6', 'WAYFARER', 'Avenden Shepherd Camp', 67.2, 62.5, -0.9),
  makeCampsite('camp_wayfarer_7', 'WAYFARER', 'Halden Pass Shelter', 63.0, 39.5, 0.25),
  makeCampsite('camp_wayfarer_8', 'WAYFARER', 'Fallowbank River Camp', 61.5, 51.8, 1.5),
  // Hostile Bandit & Raider Encampments
  makeCampsite('camp_bandit_1', 'BANDIT', 'Briarwood Brigand Camp', 23.0, 44.0, 0.8),
  makeCampsite('camp_bandit_2', 'BANDIT', 'Selvara Mire Stockade', 31.0, 71.0, -0.4),
  makeCampsite('camp_bandit_3', 'BANDIT', 'Hallow Ash Warcamp', 68.5, 36.5, 0.15),
  makeCampsite('camp_bandit_4', 'BANDIT', 'Lorn Cliff Corsair Camp', 82.0, 76.0, -1.1),
  makeCampsite('camp_bandit_5', 'BANDIT', 'Glenbury Moor Ambush Camp', 64.5, 88.0, 0.55),
  makeCampsite('camp_bandit_6', 'BANDIT', 'Orveth Cutthroat Hollow', 14.0, 29.0, -0.7),
  makeCampsite('camp_bandit_7', 'BANDIT', 'Thornridge Raider Bivouac', 42.5, 31.5, 1.3),
];

function makeHillSpec(
  id: string,
  kind: 'GENTLE' | 'STEEP',
  name: string,
  mapX: number,
  mapY: number,
  radiusX: number,
  radiusZ: number,
  rotY: number,
  height: number,
  treeKind: 'OAK' | 'PINE',
): OverworldHillDef {
  const w = mapToWorldCoords(mapX, mapY);
  return {
    id,
    kind,
    name,
    region: regionFromMapCoords(mapX, mapY),
    mapX,
    mapY,
    x: w.x,
    z: w.z,
    radiusX,
    radiusZ,
    rotY,
    height,
    treeKind,
  };
}

const RAW_STEEP_HILLS: OverworldHillDef[] = [
  // Orveth Steep Crags & Ridge Escarpments
  makeHillSpec('steep_fenn_1', 'STEEP', 'Fenn Ridge Bluff', 16.5, 44.5, 14, 10, 0.35, 7.2, 'PINE'),
  makeHillSpec('steep_fenn_2', 'STEEP', 'Linden Crag Spire', 9.0, 40.0, 13, 11, -0.4, 7.8, 'PINE'),
  makeHillSpec('steep_fenn_3', 'STEEP', 'Northwood Escarpment', 24.5, 25.0, 17, 11, 0.5, 8.6, 'PINE'),
  makeHillSpec('steep_fenn_4', 'STEEP', 'Barrow Crag Wall', 32.0, 36.0, 15, 9, -0.25, 7.5, 'PINE'),
  makeHillSpec('steep_fenn_5', 'STEEP', 'Western Pine Tor', 7.5, 28.0, 14, 12, 0.7, 8.2, 'PINE'),
  makeHillSpec('steep_fenn_6', 'STEEP', 'Misty Fang Bluff', 19.0, 56.0, 12, 9, -0.55, 6.8, 'PINE'),
  // Selvara Steep Buttes & River Bluffs
  makeHillSpec('steep_selv_1', 'STEEP', 'Selwyn Stone Butte', 34.0, 48.0, 14, 10, 0.2, 7.4, 'PINE'),
  makeHillSpec('steep_selv_2', 'STEEP', 'Wren Ridge Tor', 12.5, 65.0, 12, 9, 0.8, 6.6, 'PINE'),
  makeHillSpec('steep_selv_3', 'STEEP', 'Delta Sandstone Bluff', 29.0, 62.0, 14, 10, -0.3, 6.9, 'OAK'),
  makeHillSpec('steep_selv_4', 'STEEP', 'Bayshore Cliff', 14.0, 82.0, 13, 10, 0.45, 7.0, 'OAK'),
  makeHillSpec('steep_selv_5', 'STEEP', 'Southmoor Monolith', 38.0, 78.0, 15, 11, -0.6, 7.3, 'OAK'),
  makeHillSpec('steep_selv_6', 'STEEP', 'Border Crag Ridge', 44.0, 92.0, 16, 10, 0.15, 7.6, 'OAK'),
  // Istria Steep Hills & Cliff Outcrops
  makeHillSpec('steep_istr_1', 'STEEP', 'Caer Ridge Tor', 64.5, 71.0, 13, 10, 0.3, 6.8, 'OAK'),
  makeHillSpec('steep_istr_2', 'STEEP', 'Tarn Gorge Bluff', 71.0, 56.0, 15, 11, -0.45, 7.9, 'PINE'),
  makeHillSpec('steep_istr_3', 'STEEP', 'Lorn Sea Promontory', 88.5, 71.0, 14, 12, 0.6, 8.1, 'OAK'),
  makeHillSpec('steep_istr_4', 'STEEP', 'Istrian Granite Crag', 76.5, 81.5, 13, 10, -0.2, 7.2, 'OAK'),
  makeHillSpec('steep_istr_5', 'STEEP', 'Meadowfall Escarpment', 58.0, 80.0, 13, 9, 0.5, 6.7, 'OAK'),
  makeHillSpec('steep_istr_6', 'STEEP', 'Southwatch Tor', 72.0, 93.0, 15, 10, -0.4, 7.5, 'OAK'),
  // Halden Steep Alpine Mountains & Ridges
  makeHillSpec('steep_hald_1', 'STEEP', 'Selwyn Spire', 45.5, 21.0, 16, 12, 0.35, 9.2, 'PINE'),
  makeHillSpec('steep_hald_2', 'STEEP', 'Hallow Crag Ridge', 56.0, 26.0, 18, 11, -0.25, 9.4, 'PINE'),
  makeHillSpec('steep_hald_3', 'STEEP', 'Ashridge Palisade', 65.5, 24.0, 16, 11, 0.45, 8.9, 'PINE'),
  makeHillSpec('steep_hald_4', 'STEEP', 'Glacial Bastion Peak', 80.5, 20.5, 17, 13, -0.5, 9.6, 'PINE'),
  makeHillSpec('steep_hald_5', 'STEEP', 'Ironscar Cliff', 55.5, 42.5, 13, 10, 0.25, 7.8, 'PINE'),
  makeHillSpec('steep_hald_6', 'STEEP', 'Eastpeak Escarpment', 91.0, 39.0, 15, 12, 0.65, 8.5, 'PINE'),
  makeHillSpec('steep_hald_7', 'STEEP', 'Highland Gap Bluff', 76.0, 44.0, 14, 10, -0.35, 8.0, 'PINE'),
  makeHillSpec('steep_hald_8', 'STEEP', 'Frosthorn Bluff', 40.5, 38.0, 14, 10, 0.5, 7.9, 'PINE'),
];

// Filter steep hills so they NEVER block towns, roads, shrines, campsites, or initial dungeon gates
export const OVERWORLD_STEEP_HILLS: OverworldHillDef[] = RAW_STEEP_HILLS.filter((h) => {
  const pad = Math.max(h.radiusX, h.radiusZ);
  if (nearestTownForWorldCoords(h.x, h.z).distance < 30 + pad * 0.6) return false;
  if (distanceToNearestRoad(h.x, h.z) < 8 + pad * 0.55) return false;
  for (const s of OVERWORLD_SHRINES) {
    if (Math.hypot(h.x - s.x, h.z - s.z) < 10 + pad * 0.7) return false;
  }
  for (const c of OVERWORLD_CAMPSITES) {
    if (Math.hypot(h.x - c.x, h.z - c.z) < 10 + pad * 0.7) return false;
  }
  for (const d of INITIAL_DUNGEON_SITES) {
    const dp = mapToWorldCoords(d.mapX, d.mapY);
    if (Math.hypot(h.x - dp.x, h.z - dp.z) < 12 + pad * 0.7) return false;
  }
  return true;
});

export const OVERWORLD_GENTLE_HILLS: OverworldHillDef[] = [
  makeHillSpec('hill_g_1', 'GENTLE', 'Sunny Knoll', 52.5, 76.5, 22, 18, 0.2, 2.2, 'OAK'),
  makeHillSpec('hill_g_2', 'GENTLE', 'Istrian Rise', 63.0, 66.0, 24, 18, -0.3, 2.4, 'OAK'),
  makeHillSpec('hill_g_3', 'GENTLE', 'Orveth Pine Slope', 20.0, 40.0, 25, 20, 0.5, 2.6, 'PINE'),
  makeHillSpec('hill_g_4', 'GENTLE', 'Selvara Grass Mound', 26.5, 77.0, 24, 19, -0.4, 2.1, 'OAK'),
  makeHillSpec('hill_g_5', 'GENTLE', 'Thalen Bank Rise', 42.0, 71.0, 22, 17, 0.3, 2.0, 'OAK'),
  makeHillSpec('hill_g_6', 'GENTLE', 'Halden Highland Shelf', 60.0, 32.0, 26, 20, 0.1, 2.8, 'PINE'),
  makeHillSpec('hill_g_7', 'GENTLE', 'Fenn Timber Knoll', 11.0, 46.5, 22, 18, -0.2, 2.3, 'PINE'),
  makeHillSpec('hill_g_8', 'GENTLE', 'Willow Ridge Swell', 46.0, 82.0, 21, 17, 0.4, 2.0, 'OAK'),
  makeHillSpec('hill_g_9', 'GENTLE', 'Avenden Meadow Mound', 74.0, 67.5, 24, 19, -0.5, 2.3, 'OAK'),
  makeHillSpec('hill_g_10', 'GENTLE', 'Lorn Cliff Terrace', 84.0, 80.5, 22, 18, 0.25, 2.5, 'OAK'),
  makeHillSpec('hill_g_11', 'GENTLE', 'Highland Grazing Hill', 72.0, 38.0, 25, 20, -0.3, 2.7, 'PINE'),
  makeHillSpec('hill_g_12', 'GENTLE', 'Frostveil Slope', 84.0, 28.0, 25, 19, 0.4, 2.8, 'PINE'),
  makeHillSpec('hill_g_13', 'GENTLE', 'Delta Green Mound', 34.0, 65.5, 22, 18, 0.15, 2.1, 'OAK'),
  makeHillSpec('hill_g_14', 'GENTLE', 'Oakcrest Knoll', 60.0, 56.5, 22, 18, -0.35, 2.2, 'OAK'),
];

function flatMaskAt(x: number, z: number): number {
  let mask = 1.0;
  const nearTown = nearestTownForWorldCoords(x, z);
  if (nearTown.distance < 34) {
    const t = Math.max(0, (nearTown.distance - 24) / 10);
    mask = Math.min(mask, t * t * (3 - 2 * t));
  }
  const roadDist = distanceToNearestRoad(x, z);
  if (roadDist < 10.5) {
    const t = Math.max(0, (roadDist - 5.2) / 5.3);
    mask = Math.min(mask, t * t * (3 - 2 * t));
  }
  for (const s of OVERWORLD_SHRINES) {
    const d = Math.hypot(x - s.x, z - s.z);
    if (d < 11) {
      const t = Math.max(0, (d - 6.5) / 4.5);
      mask = Math.min(mask, t * t * (3 - 2 * t));
    }
  }
  for (const c of OVERWORLD_CAMPSITES) {
    const d = Math.hypot(x - c.x, z - c.z);
    if (d < 12) {
      const t = Math.max(0, (d - 7.5) / 4.5);
      mask = Math.min(mask, t * t * (3 - 2 * t));
    }
  }
  return mask;
}

function rotatedEllipticalDist(x: number, z: number, hill: OverworldHillDef): number {
  const dx = x - hill.x;
  const dz = z - hill.z;
  const cos = Math.cos(-hill.rotY);
  const sin = Math.sin(-hill.rotY);
  const lx = dx * cos - dz * sin;
  const lz = dx * sin + dz * cos;
  return Math.hypot(lx / hill.radiusX, lz / hill.radiusZ);
}

/**
 * Deterministic ground elevation at any open-world (x, z).
 * Towns, roads, shrines, campsites, and paths stay flush near y=0;
 * open meadows roll gently and steep hills rise up cleanly.
 */
export function getOverworldGroundHeight(x: number, z: number): number {
  const mask = flatMaskAt(x, z);
  if (mask <= 0.001) return 0;

  // Natural rolling meadow/highland terrain undulation
  const swell =
    (Math.sin(x * 0.019 + z * 0.014) * 0.65 +
      Math.cos(x * 0.011 - z * 0.023) * 0.55 +
      Math.sin(x * 0.043 + z * 0.037) * 0.25) *
      0.8 +
    0.75;
  let h = Math.max(0, swell);

  // Add curated walkable gentle hills
  for (const gh of OVERWORLD_GENTLE_HILLS) {
    const normD = rotatedEllipticalDist(x, z, gh);
    if (normD < 1.0) {
      const k = 1 - normD * normD;
      h += k * k * gh.height;
    }
  }

  // Blend apron of steep impassable hills into the terrain mesh
  for (const sh of OVERWORLD_STEEP_HILLS) {
    const normD = rotatedEllipticalDist(x, z, sh);
    if (normD < 1.25) {
      const k = Math.max(0, 1 - normD / 1.25);
      h += k * k * (sh.height * 0.42);
    }
  }

  return h * mask;
}

/**
 * Returns true if (x, z) is outside playable open-world borders OR on a steep impassable hill/cliff
 * that is too steep to walk over (forcing players and monsters to route around).
 */
export function isOverworldPointBlocked(x: number, z: number, margin = 0.65): boolean {
  if (Math.abs(x) > OVERWORLD_PLAYABLE_HALF_X || Math.abs(z) > OVERWORLD_PLAYABLE_HALF_Z) {
    return true;
  }
  for (const sh of OVERWORLD_STEEP_HILLS) {
    const dx = x - sh.x;
    const dz = z - sh.z;
    const maxR = Math.max(sh.radiusX, sh.radiusZ) + margin;
    if (Math.abs(dx) > maxR || Math.abs(dz) > maxR) continue;
    const cos = Math.cos(-sh.rotY);
    const sin = Math.sin(-sh.rotY);
    const lx = dx * cos - dz * sin;
    const lz = dx * sin + dz * cos;
    const normD = Math.hypot(lx / (sh.radiusX * 0.88 + margin), lz / (sh.radiusZ * 0.88 + margin));
    if (normD < 1.0) return true;
  }
  return false;
}

/**
 * Resolves overworld step with smooth cliff-edge sliding so walking into a steep hill
 * guides the hero smoothly around its flank instead of hard-locking.
 */
export function resolveOverworldMove(
  fromX: number,
  fromZ: number,
  toX: number,
  toZ: number,
  margin = 0.65,
): { x: number; z: number; moved: boolean } {
  const cx = Math.max(-OVERWORLD_PLAYABLE_HALF_X, Math.min(OVERWORLD_PLAYABLE_HALF_X, toX));
  const cz = Math.max(-OVERWORLD_PLAYABLE_HALF_Z, Math.min(OVERWORLD_PLAYABLE_HALF_Z, toZ));
  if (!isOverworldPointBlocked(cx, cz, margin)) {
    return { x: cx, z: cz, moved: Math.hypot(cx - fromX, cz - fromZ) > 0.0005 };
  }
  if (!isOverworldPointBlocked(cx, fromZ, margin)) {
    return { x: cx, z: fromZ, moved: Math.abs(cx - fromX) > 0.0005 };
  }
  if (!isOverworldPointBlocked(fromX, cz, margin)) {
    return { x: fromX, z: cz, moved: Math.abs(cz - fromZ) > 0.0005 };
  }
  return { x: fromX, z: fromZ, moved: false };
}

export function createInitialDungeonSites(): DungeonSiteState[] {
  return INITIAL_DUNGEON_SITES.map((s) => ({
    ...s,
    themeColors: { ...s.themeColors },
  }));
}

export function createDefaultWorldSpawns(): CustomWorldSpawn[] {
  const make = (
    id: string,
    label: string,
    mapX: number,
    mapY: number,
    archetype: SpawnArchetype,
    respawnSec = 22,
  ): CustomWorldSpawn => {
    const w = mapToWorldCoords(mapX, mapY);
    return {
      id,
      label,
      scope: 'TOWN',
      locationId: 'overworld',
      archetype,
      mapX,
      mapY,
      worldX: w.x,
      worldZ: w.z,
      respawnSec,
    };
  };

  return [
    make('spawn_istria_road_raider', 'Istrian Road Brigand', 59.5, 73.0, 'BANDIT', 20),
    make('spawn_fenn_broodling', 'Fenn Deepwood Weaver', 15.5, 42.0, 'SPIDER', 20),
    make('spawn_hallow_cultist', 'Hallow Ash Warlock', 69.0, 44.0, 'CULTIST', 22),
    make('spawn_selwyn_crag_sentinel', 'Selwyn Crag Sentinel', 43.0, 35.0, 'GOLEM', 26),
    make('spawn_selvara_wraith', 'Thalen Bog Wraith', 39.5, 68.0, 'WRAITH', 24),
  ];
}
