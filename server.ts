import http from 'http';
import crypto from 'crypto';
import path from 'path';
import fs from 'fs';
import express from 'express';
import dotenv from 'dotenv';
import { WebSocketServer, WebSocket } from 'ws';
import { createServer as createViteServer } from 'vite';
import { createItemInstance, type InventoryItem } from './src/shared/britannia.ts';
import {
  buildSpawnEnemy,
  generateOverworldDungeonGuardSpawns,
  generateOverworldWildernessSpawns,
  generateProceduralDungeon,
  isWalkableDungeonPoint,
  type DungeonAltar,
  type DungeonChest,
  type DungeonLayout,
  type DungeonSwitch,
  type DungeonTrap,
  type DungeonUrn,
  type ZoneId,
} from './src/shared/dungeon.ts';
import { WEATHER_META, type WeatherKind, type WeatherState } from './src/shared/homestead.ts';
import {
  DEFAULT_DUNGEON_ID,
  DEFAULT_TOWN_ID,
  OVERWORLD_PLAYABLE_HALF_X,
  OVERWORLD_PLAYABLE_HALF_Z,
  OVERWORLD_STEEP_HILLS,
  SERVER_VIEW_RADIUS,
  TOWN_SAFE_RADIUS,
  TOWN_WORLD_CENTER,
  createDefaultWorldSpawns,
  createInitialDungeonSites,
  getTownDef,
  isOverworldPointBlocked,
  mapToWorldCoords,
  nearestTownForCoords,
  nearestTownForWorldCoords,
  regionFromMapCoords,
  resolveOverworldMove,
  type CustomWorldSpawn,
  type DungeonSiteId,
  type DungeonSiteState,
} from './src/shared/world.ts';
import type {
  ChatMessage,
  ClientToServerMsg,
  LiveEnemyState,
  MarketListing,
  MarketSaleRecord,
  RemotePlayerState,
  ServerToClientMsg,
  TradeOffer,
  WorldLootDrop,
} from './src/shared/protocol.ts';

dotenv.config();

const PORT = Number(process.env.PORT || 3000);
const isProd = process.env.NODE_ENV === 'production';

interface ServerTrade {
  id: string;
  aId: string;
  bId: string;
  aOffer: TradeOffer;
  bOffer: TradeOffer;
}

interface RoomState {
  id: string;
  seedBase: number;
  floor: number;
  bossDefeated: boolean;
  secretRevealed: boolean;
  sanctumUnlocked: boolean;
  activeDungeonId: DungeonSiteId;
  dungeonSites: DungeonSiteState[];
  worldSpawns: CustomWorldSpawn[];
  dungeon: DungeonLayout;
  chests: Map<string, DungeonChest>;
  traps: Map<string, DungeonTrap>;
  switches: Map<string, DungeonSwitch>;
  altars: Map<string, DungeonAltar>;
  urns: Map<string, DungeonUrn>;
  players: Map<string, RemotePlayerState>;
  sockets: Map<string, WebSocket>;
  enemies: Map<string, LiveEnemyState>;
  lootDrops: Map<string, WorldLootDrop>;
  trades: Map<string, ServerTrade>;
  chat: ChatMessage[];
  weather: WeatherState;
  marketListings: MarketListing[];
  marketHistory: MarketSaleRecord[];
  marketEscrowBySeller: Map<string, number>;
  sellerKeyByPlayerId: Map<string, string>;
  listingSellerKeys: Map<string, string>;
  lastTickAt: number;
  minionSeq: number;
}

const rooms = new Map<string, RoomState>();

function sanitizeRoomId(raw: unknown): string {
  const s = typeof raw === 'string' ? raw.trim().toLowerCase() : '';
  const cleaned = s.replace(/[^a-z0-9\-_]/g, '').slice(0, 28);
  return cleaned || 'britannia-1';
}

function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function buildEnemyMap(
  dungeon: DungeonLayout,
  dungeonSites: DungeonSiteState[],
  worldSpawns: CustomWorldSpawn[],
): Map<string, LiveEnemyState> {
  const map = new Map<string, LiveEnemyState>();
  for (const spawn of dungeon.enemySpawns) {
    map.set(spawn.id, {
      ...spawn,
      zone: 'DUNGEON',
      locationId: dungeon.dungeonId,
      alive: true,
      targetPlayerId: null,
      windupUntil: 0,
      windupKind: 'NONE',
      bossPhase: spawn.isBoss ? 1 : undefined,
      attackCooldownUntil: 0,
      rotY: 0,
      lastHitAt: 0,
    });
  }
  const overworldSpawns = generateOverworldWildernessSpawns(dungeonSites, worldSpawns);
  for (const spawn of overworldSpawns) {
    map.set(spawn.id, {
      ...spawn,
      zone: 'TOWN',
      locationId: 'overworld',
      alive: true,
      targetPlayerId: null,
      windupUntil: 0,
      windupKind: 'NONE',
      attackCooldownUntil: 0,
      rotY: 0,
      lastHitAt: 0,
    });
  }
  return map;
}

function getVisibleEnemiesForPlayer(room: RoomState, p: RemotePlayerState): LiveEnemyState[] {
  if (p.zone === 'HOMESTEAD') return [];
  const out: LiveEnemyState[] = [];
  for (const enemy of room.enemies.values()) {
    if (p.zone === 'DUNGEON') {
      if (enemy.zone === 'DUNGEON' && enemy.locationId === p.dungeonId) {
        out.push(enemy);
      }
    } else if (enemy.zone === 'TOWN') {
      if (Math.hypot(enemy.x - p.x, enemy.z - p.z) <= SERVER_VIEW_RADIUS) {
        out.push(enemy);
      }
    }
  }
  return out;
}

function pickNextWeather(current: WeatherKind): WeatherKind {
  const r = Math.random();
  if (current === 'CLEAR') return r < 0.55 ? 'OVERCAST' : r < 0.85 ? 'RAIN' : 'SNOW';
  if (current === 'OVERCAST') return r < 0.45 ? 'RAIN' : r < 0.72 ? 'CLEAR' : r < 0.88 ? 'STORM' : 'SNOW';
  if (current === 'RAIN') return r < 0.4 ? 'STORM' : r < 0.78 ? 'OVERCAST' : 'CLEAR';
  if (current === 'STORM') return r < 0.6 ? 'RAIN' : 'OVERCAST';
  return r < 0.5 ? 'OVERCAST' : 'CLEAR';
}

function broadcastEnemiesToView(room: RoomState): void {
  for (const [id, ws] of room.sockets.entries()) {
    if (ws.readyState !== WebSocket.OPEN) continue;
    const player = room.players.get(id);
    if (!player) continue;
    ws.send(JSON.stringify({ type: 'enemies:tick', enemies: getVisibleEnemiesForPlayer(room, player) }));
  }
}

function buildChestMap(dungeon: DungeonLayout): Map<string, DungeonChest> {
  const map = new Map<string, DungeonChest>();
  for (const c of dungeon.chests) map.set(c.id, { ...c });
  return map;
}

function buildTrapMap(dungeon: DungeonLayout): Map<string, DungeonTrap> {
  const map = new Map<string, DungeonTrap>();
  for (const t of dungeon.traps) map.set(t.id, { ...t });
  return map;
}

function buildSwitchMap(dungeon: DungeonLayout): Map<string, DungeonSwitch> {
  const map = new Map<string, DungeonSwitch>();
  for (const s of dungeon.switches) map.set(s.id, { ...s });
  return map;
}

function buildAltarMap(dungeon: DungeonLayout): Map<string, DungeonAltar> {
  const map = new Map<string, DungeonAltar>();
  for (const a of dungeon.altars) map.set(a.id, { ...a });
  return map;
}

function buildUrnMap(dungeon: DungeonLayout): Map<string, DungeonUrn> {
  const map = new Map<string, DungeonUrn>();
  for (const u of dungeon.urns) map.set(u.id, { ...u });
  return map;
}

function getOrCreateRoom(rawId: string): RoomState {
  const id = sanitizeRoomId(rawId);
  const existing = rooms.get(id);
  if (existing) return existing;
  const seedBase = hashString(id);
  const dungeonSites = createInitialDungeonSites();
  const worldSpawns = createDefaultWorldSpawns();
  const activeSite = dungeonSites.find((s) => s.id === DEFAULT_DUNGEON_ID) ?? dungeonSites[0];
  const dungeon = generateProceduralDungeon(activeSite.floor, seedBase, {
    dungeonId: activeSite.id,
    name: activeSite.name,
    tier: activeSite.tier,
    biome: activeSite.biome,
    preferredBoss: activeSite.preferredBoss,
    themeColors: activeSite.themeColors,
    customSpawns: worldSpawns,
  });
  const room: RoomState = {
    id,
    seedBase,
    floor: activeSite.floor,
    bossDefeated: false,
    secretRevealed: false,
    sanctumUnlocked: false,
    activeDungeonId: activeSite.id,
    dungeonSites,
    worldSpawns,
    dungeon,
    chests: buildChestMap(dungeon),
    traps: buildTrapMap(dungeon),
    switches: buildSwitchMap(dungeon),
    altars: buildAltarMap(dungeon),
    urns: buildUrnMap(dungeon),
    players: new Map(),
    sockets: new Map(),
    enemies: buildEnemyMap(dungeon, dungeonSites, worldSpawns),
    lootDrops: new Map(),
    trades: new Map(),
    chat: [
      {
        id: `sys_${Date.now()}`,
        senderName: 'Realm',
        text: `Entered shard ${id}. Train in Caerstead or explore towns and dungeons on the Watershed Atlas.`,
        timestamp: Date.now(),
        system: true,
      },
    ],
    weather: {
      kind: 'CLEAR',
      intensity: 0.7,
      nextChangeAt: Date.now() + 95000,
      forecast: 'OVERCAST',
    },
    marketListings: [],
    marketHistory: [],
    marketEscrowBySeller: new Map(),
    sellerKeyByPlayerId: new Map(),
    listingSellerKeys: new Map(),
    lastTickAt: Date.now(),
    minionSeq: 1,
  };
  rooms.set(id, room);
  return room;
}

function sendJson(ws: WebSocket | undefined, msg: ServerToClientMsg): void {
  if (ws && ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(msg));
  }
}

function broadcast(room: RoomState, msg: ServerToClientMsg, excludeId?: string): void {
  const payload = JSON.stringify(msg);
  for (const [id, ws] of room.sockets.entries()) {
    if (excludeId && id === excludeId) continue;
    if (ws.readyState === WebSocket.OPEN) ws.send(payload);
  }
}

function broadcastFeatures(room: RoomState): void {
  broadcast(room, {
    type: 'dungeon:features',
    chests: Array.from(room.chests.values()),
    traps: Array.from(room.traps.values()),
    switches: Array.from(room.switches.values()),
    altars: Array.from(room.altars.values()),
    urns: Array.from(room.urns.values()),
    secretRevealed: room.secretRevealed,
    sanctumUnlocked: room.sanctumUnlocked,
  });
}

function pushChat(room: RoomState, senderName: string, text: string, system = false): void {
  const clean = text.trim().slice(0, 160);
  if (!clean) return;
  const message: ChatMessage = {
    id: `m_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    senderName: senderName.slice(0, 24),
    text: clean,
    timestamp: Date.now(),
    system,
  };
  room.chat.push(message);
  if (room.chat.length > 40) room.chat.shift();
  broadcast(room, { type: 'chat:msg', message });
}

function getActiveSiteTier(room: RoomState, locationId: string): number {
  return room.dungeonSites.find((s) => s.id === locationId)?.tier ?? 1;
}

function pickRandom<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function spawnDropItem(
  room: RoomState,
  zone: ZoneId,
  locationId: string,
  x: number,
  z: number,
  item: InventoryItem,
  idPrefix = 'loot',
): void {
  const drop: WorldLootDrop = {
    id: `${idPrefix}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    zone,
    locationId,
    x,
    z,
    item,
    label: item.quantity > 1 ? `${item.quantity}x ${item.name}` : item.name,
    rarity: item.rarity,
    createdAt: Date.now(),
  };
  room.lootDrops.set(drop.id, drop);
  broadcast(room, { type: 'loot:spawned', drop });
}

function spawnLootForEnemy(room: RoomState, enemy: LiveEnemyState): void {
  const now = Date.now();
  const isOverworld = enemy.zone === 'TOWN';
  const isChampion = isOverworld && ((enemy.respawnSec ?? 20) >= 40 || enemy.maxHp >= 95);
  const siteTier = isOverworld ? 1 : getActiveSiteTier(room, enemy.locationId);
  const tierMult = 1 + (siteTier - 1) * 0.25;
  const floorMult = isOverworld ? (enemy.maxHp >= 75 ? 1.28 : 1.0) : 1 + (room.floor - 1) * 0.3;

  const goldAmount = enemy.isBoss
    ? Math.round((140 + Math.random() * 55) * tierMult * (1 + (room.floor - 1) * 0.34))
    : isChampion
      ? Math.round(46 + Math.random() * 28)
      : isOverworld
        ? Math.round((10 + Math.random() * 12) * floorMult)
        : Math.round((16 + Math.random() * 14) * tierMult * floorMult);

  const goldDrop: WorldLootDrop = {
    id: `loot_gold_${now}_${Math.random().toString(36).slice(2, 6)}`,
    zone: enemy.zone,
    locationId: enemy.locationId,
    x: enemy.x + (Math.random() - 0.5) * 1.4,
    z: enemy.z + (Math.random() - 0.5) * 1.4,
    gold: goldAmount,
    label: `${goldAmount} Gold`,
    rarity: 'GOLD',
    createdAt: now,
  };
  room.lootDrops.set(goldDrop.id, goldDrop);
  broadcast(room, { type: 'loot:spawned', drop: goldDrop });

  // Dungeon Bosses: Guaranteed tier-scaled gear, essence stack, combat supplies & rare scroll trophy
  if (enemy.isBoss) {
    const powerScore = siteTier + room.floor;
    const bossEpicPool = [
      'vanquishing_claymore',
      'runed_archmage_staff',
      'windwhisper_warbow',
      'shadowfang_kris',
      'archmage_velvet_robe',
      'shadow_leather_armor',
      'aegis_tower_shield',
    ] as const;
    const bossRarePool = [
      'runic_longsword',
      'arcane_battlestaff',
      'shadowfang_kris',
      'windwhisper_warbow',
      'archmage_velvet_robe',
      'shadow_leather_armor',
      'aegis_tower_shield',
    ] as const;
    const bossMidPool = [
      'knightly_bastard_sword',
      'elderwood_staff',
      'elven_composite_bow',
      'assassin_stiletto',
      'scholar_silk_robe',
      'studded_leather_jerkin',
      'heater_steel_shield',
      'plate_cuirass',
      'royal_plate_helm',
      'amber_amulet',
      'mage_cloak',
    ] as const;

    const gearPool = powerScore >= 5 ? bossEpicPool : powerScore >= 3 ? bossRarePool : bossMidPool;
    spawnDropItem(
      room,
      enemy.zone,
      enemy.locationId,
      enemy.x + 1.1,
      enemy.z - 0.8,
      createItemInstance(pickRandom(gearPool), 1, undefined, { rollMods: true, luck: Math.min(400, powerScore * 55) }),
      'loot_boss_gear',
    );

    const essenceQty = Math.min(7, 2 + Math.floor(powerScore / 2));
    spawnDropItem(
      room,
      enemy.zone,
      enemy.locationId,
      enemy.x - 1.1,
      enemy.z + 0.9,
      createItemInstance('arcane_essence', essenceQty),
      'loot_boss_ess',
    );

    const supplyPick = pickRandom([
      { id: 'heal_potion', qty: 2 },
      { id: 'mana_potion', qty: 2 },
      { id: 'explosion_potion', qty: 2 },
      { id: 'lockpick', qty: 3 },
    ] as const);
    spawnDropItem(
      room,
      enemy.zone,
      enemy.locationId,
      enemy.x + 0.4,
      enemy.z + 1.1,
      createItemInstance(supplyPick.id, supplyPick.qty),
      'loot_boss_sup',
    );

    const trophyChance = powerScore >= 5 ? 0.38 : powerScore >= 3 ? 0.22 : 0.1;
    if (Math.random() < trophyChance) {
      const trophyPool =
        powerScore >= 5
          ? (['power_scroll_110', 'power_scroll_105', 'training_manual_100', 'runebook'] as const)
          : (['power_scroll_105', 'training_manual_100', 'runebook'] as const);
      spawnDropItem(
        room,
        enemy.zone,
        enemy.locationId,
        enemy.x - 0.6,
        enemy.z - 1.0,
        createItemInstance(pickRandom(trophyPool), 1),
        'loot_boss_trophy',
      );
    }
    return;
  }

  // Overworld Champion Elites (Camp Captains, Colossi, etc.)
  if (isChampion) {
    if (Math.random() < 0.92) {
      const champRoll = Math.random();
      let tid: string;
      let qty = 1;
      if (champRoll < 0.14) {
        tid = pickRandom(['runic_longsword', 'shadowfang_kris', 'windwhisper_warbow', 'arcane_battlestaff', 'aegis_tower_shield']);
      } else if (champRoll < 0.52) {
        tid = pickRandom([
          'knightly_bastard_sword',
          'assassin_stiletto',
          'elven_composite_bow',
          'elderwood_staff',
          'scholar_silk_robe',
          'studded_leather_jerkin',
          'heater_steel_shield',
          'royal_plate_helm',
          'amber_amulet',
          'mage_cloak',
        ]);
      } else if (champRoll < 0.75) {
        tid = pickRandom(['unidentified_relic', 'scroll_flame_strike', 'scroll_greater_heal']);
      } else {
        tid = pickRandom(['arcane_essence', 'explosion_potion', 'heal_potion']);
        qty = 2;
      }
      spawnDropItem(
        room,
        enemy.zone,
        enemy.locationId,
        enemy.x + (Math.random() - 0.5) * 1.4,
        enemy.z + (Math.random() - 0.5) * 1.4,
        createItemInstance(tid, qty, undefined, { rollMods: true, luck: 140 }),
        'loot_champ',
      );
    }
    return;
  }

  // Regular Monsters: keep drop frequency clean so packs aren't flooded with junk gear
  const dropChance = isOverworld ? 0.42 : 0.58;
  if (Math.random() > dropChance) return;

  const roll = Math.random();
  let templateId: string;
  let qty = 1;

  if (isOverworld) {
    if (roll < 0.38) {
      // Archetype-flavored stackable materials
      if (enemy.archetype === 'BANDIT') {
        templateId = pickRandom(['bandages', 'lockpick', 'leather']);
        qty = templateId === 'bandages' ? 3 : 2;
      } else if (enemy.archetype === 'SPIDER') {
        templateId = pickRandom(['cloth', 'arcane_essence', 'taming_treat']);
        qty = templateId === 'cloth' ? 2 : 1;
      } else if (enemy.archetype === 'GOLEM') {
        templateId = pickRandom(['iron_ore', 'arcane_essence']);
        qty = templateId === 'iron_ore' ? 2 : 1;
      } else if (enemy.archetype === 'CULTIST' || enemy.archetype === 'WRAITH') {
        templateId = pickRandom(['arcane_essence', 'blank_scroll', 'unidentified_scroll']);
        qty = templateId === 'blank_scroll' ? 2 : 1;
      } else {
        templateId = pickRandom(['iron_ore', 'oak_wood', 'bandages']);
        qty = 2;
      }
    } else if (roll < 0.72) {
      // Practical survival & taming consumables
      templateId = pickRandom(['bandages', 'lesser_heal_potion', 'lesser_cure_potion', 'heal_potion', 'mana_potion', 'taming_treat']);
      qty = templateId === 'bandages' ? 2 : 1;
    } else if (roll < 0.85) {
      templateId = pickRandom(['unidentified_relic', 'unidentified_scroll', 'lockpick']);
    } else {
      // Occasional starter/tier-1 gear matching monster archetype
      const gearByArch: Record<string, readonly string[]> = {
        BANDIT: ['iron_dagger', 'steel_scimitar', 'yew_shortbow', 'leather_cap', 'leather_tunic', 'leather_gloves', 'ranger_greaves'],
        SPIDER: ['mage_hood', 'novice_linen_robe', 'cloth_sandals', 'silk_gloves'],
        SKELETON: ['iron_broadsword', 'oak_kite_shield', 'plate_helm', 'chainmail_hauberk', 'steel_gauntlets'],
        GOLEM: ['plate_helm', 'steel_gauntlets', 'heater_steel_shield', 'plate_cuirass'],
        CULTIST: ['ash_quarterstaff', 'elderwood_staff', 'novice_linen_robe', 'scholar_silk_robe', 'mage_cloak'],
        WRAITH: ['assassin_stiletto', 'elderwood_staff', 'mage_cloak', 'amber_amulet', 'silver_ring'],
      };
      const pool = gearByArch[enemy.archetype] ?? ['iron_broadsword', 'leather_tunic', 'ash_quarterstaff'];
      templateId = pickRandom(pool);
    }
  } else {
    // Dungeon regular mobs: sustain potions/lockpicks + arcane essence + scaled Magic/Rare gear
    const depthScore = siteTier + room.floor;
    if (roll < 0.28) {
      templateId = 'arcane_essence';
      qty = depthScore >= 4 ? 2 : 1;
    } else if (roll < 0.56) {
      templateId = pickRandom(['heal_potion', 'mana_potion', 'bandages', 'lockpick', 'explosion_potion', 'taming_treat']);
      qty = templateId === 'bandages' ? 3 : templateId === 'lockpick' ? 2 : 1;
    } else if (roll < 0.72) {
      templateId = pickRandom(['unidentified_relic', 'unidentified_bottle', 'unidentified_scroll']);
    } else if (depthScore >= 4 && roll >= 0.9) {
      templateId = pickRandom([
        'runic_longsword',
        'arcane_battlestaff',
        'shadowfang_kris',
        'windwhisper_warbow',
        'archmage_velvet_robe',
        'shadow_leather_armor',
        'aegis_tower_shield',
      ]);
    } else {
      templateId = pickRandom([
        'steel_scimitar',
        'knightly_bastard_sword',
        'assassin_stiletto',
        'elven_composite_bow',
        'elderwood_staff',
        'scholar_silk_robe',
        'silk_gloves',
        'studded_leather_jerkin',
        'ranger_greaves',
        'royal_plate_helm',
        'heater_steel_shield',
        'valor_plate_greaves',
        'plate_cuirass',
        'amber_amulet',
        'mage_cloak',
        'silver_ring',
      ]);
    }
  }

  spawnDropItem(
    room,
    enemy.zone,
    enemy.locationId,
    enemy.x + (Math.random() - 0.5) * 1.3,
    enemy.z + (Math.random() - 0.5) * 1.3,
    createItemInstance(templateId, qty, undefined, { rollMods: !isOverworld || Math.random() < 0.45, luck: isOverworld ? 30 : Math.min(260, (siteTier + room.floor) * 35) }),
    'loot',
  );
}

function spawnChestLoot(room: RoomState, chest: DungeonChest): void {
  const now = Date.now();
  const siteTier = getActiveSiteTier(room, room.activeDungeonId);
  const mult = (chest.isSecret ? 2.1 : 1.0) * (1 + (siteTier - 1) * 0.22) * (1 + (room.floor - 1) * 0.3);
  const goldAmt = Math.round((50 + Math.random() * 45) * mult);
  const goldDrop: WorldLootDrop = {
    id: `chest_g_${now}_${Math.random().toString(36).slice(2, 6)}`,
    zone: 'DUNGEON',
    locationId: room.activeDungeonId,
    x: chest.x + (Math.random() - 0.5) * 1.1,
    z: chest.z + 1.0,
    gold: goldAmt,
    label: `${goldAmt} Gold`,
    rarity: 'GOLD',
    createdAt: now,
  };
  room.lootDrops.set(goldDrop.id, goldDrop);
  broadcast(room, { type: 'loot:spawned', drop: goldDrop });

  const powerScore = siteTier + room.floor;
  const pool = chest.isSecret
    ? [
        'vanquishing_claymore',
        'runed_archmage_staff',
        'windwhisper_warbow',
        'shadowfang_kris',
        'archmage_velvet_robe',
        'shadow_leather_armor',
        'aegis_tower_shield',
        'runic_longsword',
        'runebook',
        'power_scroll_105',
        'training_manual_100',
        'scroll_flame_strike',
      ]
    : powerScore >= 4
      ? [
          'runic_longsword',
          'arcane_battlestaff',
          'shadowfang_kris',
          'elven_composite_bow',
          'knightly_bastard_sword',
          'scholar_silk_robe',
          'shadow_leather_armor',
          'royal_plate_helm',
          'valor_plate_greaves',
          'aegis_tower_shield',
          'mage_cloak',
          'amber_amulet',
          'scroll_flame_strike',
          'unidentified_relic',
        ]
      : [
          'knightly_bastard_sword',
          'assassin_stiletto',
          'elven_composite_bow',
          'elderwood_staff',
          'scholar_silk_robe',
          'studded_leather_jerkin',
          'royal_plate_helm',
          'valor_plate_greaves',
          'heater_steel_shield',
          'plate_cuirass',
          'mage_cloak',
          'amber_amulet',
          'scroll_greater_heal',
          'unidentified_relic',
        ];
  const tid = pickRandom(pool);
  spawnDropItem(
    room,
    'DUNGEON',
    room.activeDungeonId,
    chest.x - 0.8 + Math.random() * 0.6,
    chest.z + 1.1,
    createItemInstance(tid, 1, undefined, { rollMods: true, luck: chest.isSecret ? 340 : Math.min(260, powerScore * 45) }),
    'chest_i',
  );

  // Secret chests guarantee Arcane Essence x3; regular chests roll bonus dungeon supplies
  if (chest.isSecret) {
    spawnDropItem(
      room,
      'DUNGEON',
      room.activeDungeonId,
      chest.x + 0.7,
      chest.z + 1.2,
      createItemInstance('arcane_essence', 3),
      'chest_s',
    );
  } else if (Math.random() < 0.65) {
    const bonus = pickRandom([
      { id: 'lockpick', qty: 2 },
      { id: 'heal_potion', qty: 2 },
      { id: 'mana_potion', qty: 2 },
      { id: 'bandages', qty: 5 },
      { id: 'explosion_potion', qty: 2 },
      { id: 'arcane_essence', qty: 2 },
    ] as const);
    spawnDropItem(
      room,
      'DUNGEON',
      room.activeDungeonId,
      chest.x + 0.65,
      chest.z + 1.15,
      createItemInstance(bonus.id, bonus.qty),
      'chest_b',
    );
  }
}

function loadDungeonSiteForRoom(room: RoomState, dungeonId: DungeonSiteId, nextFloor?: number): void {
  const site = room.dungeonSites.find((s) => s.id === dungeonId) ?? room.dungeonSites[0];
  room.activeDungeonId = site.id;
  if (nextFloor !== undefined) {
    site.floor = nextFloor;
    site.bossDefeated = false;
  }
  room.floor = site.floor;
  room.bossDefeated = site.bossDefeated;
  room.secretRevealed = false;
  room.sanctumUnlocked = false;
  room.dungeon = generateProceduralDungeon(site.floor, room.seedBase, {
    dungeonId: site.id,
    name: site.name,
    tier: site.tier,
    biome: site.biome,
    preferredBoss: site.preferredBoss,
    themeColors: site.themeColors,
    customSpawns: room.worldSpawns,
  });

  // Replace only DUNGEON enemies while preserving live TOWN perimeter spawns
  for (const [eid, e] of room.enemies.entries()) {
    if (e.zone === 'DUNGEON') room.enemies.delete(eid);
  }
  for (const spawn of room.dungeon.enemySpawns) {
    room.enemies.set(spawn.id, {
      ...spawn,
      zone: 'DUNGEON',
      locationId: site.id,
      alive: true,
      targetPlayerId: null,
      windupUntil: 0,
      windupKind: 'NONE',
      bossPhase: spawn.isBoss ? 1 : undefined,
      attackCooldownUntil: 0,
      rotY: 0,
      lastHitAt: 0,
    });
  }

  room.chests = buildChestMap(room.dungeon);
  room.traps = buildTrapMap(room.dungeon);
  room.switches = buildSwitchMap(room.dungeon);
  room.altars = buildAltarMap(room.dungeon);
  room.urns = buildUrnMap(room.dungeon);
  for (const [lid, drop] of room.lootDrops.entries()) {
    if (drop.zone === 'DUNGEON') room.lootDrops.delete(lid);
  }
  for (const [id, ws] of room.sockets.entries()) {
    if (ws.readyState !== WebSocket.OPEN) continue;
    const player = room.players.get(id);
    const enemies = player ? getVisibleEnemiesForPlayer(room, player) : Array.from(room.enemies.values());
    sendJson(ws, {
      type: 'dungeon:changed',
      dungeonId: site.id,
      floor: room.floor,
      dungeon: room.dungeon,
      enemies,
      chests: Array.from(room.chests.values()),
      traps: Array.from(room.traps.values()),
      switches: Array.from(room.switches.values()),
      altars: Array.from(room.altars.values()),
      urns: Array.from(room.urns.values()),
      secretRevealed: false,
      sanctumUnlocked: false,
      bossDefeated: room.bossDefeated,
    });
  }
}

function advanceRoomFloor(room: RoomState, nextFloor: number): void {
  loadDungeonSiteForRoom(room, room.activeDungeonId, nextFloor);
}

function sendTradeState(room: RoomState, trade: ServerTrade): void {
  const a = room.players.get(trade.aId);
  const b = room.players.get(trade.bId);
  if (!a || !b) return;
  sendJson(room.sockets.get(trade.aId), {
    type: 'trade:state',
    trade: {
      id: trade.id,
      partnerId: b.id,
      partnerName: b.name,
      selfOffer: trade.aOffer,
      partnerOffer: trade.bOffer,
    },
  });
  sendJson(room.sockets.get(trade.bId), {
    type: 'trade:state',
    trade: {
      id: trade.id,
      partnerId: a.id,
      partnerName: a.name,
      selfOffer: trade.bOffer,
      partnerOffer: trade.aOffer,
    },
  });
}

function closeTradesForPlayer(room: RoomState, playerId: string, reason: string): void {
  for (const [tid, trade] of room.trades.entries()) {
    if (trade.aId === playerId || trade.bId === playerId) {
      room.trades.delete(tid);
      sendJson(room.sockets.get(trade.aId), { type: 'trade:closed', tradeId: tid, reason });
      sendJson(room.sockets.get(trade.bId), { type: 'trade:closed', tradeId: tid, reason });
    }
  }
}

function summonBossMinions(room: RoomState, boss: LiveEnemyState): void {
  const scale = 1 + (room.floor - 1) * 0.22;
  const offsets: [number, number][] = [
    [-3.2, 2.2],
    [3.2, 2.2],
  ];
  for (const [ox, oz] of offsets) {
    const id = `f${room.floor}_m${room.minionSeq++}`;
    const archetype = boss.archetype === 'BOSS_LICH' ? 'CULTIST' : 'SKELETON';
    const mx = Math.max(-7.5, Math.min(7.5, boss.x + ox));
    const mz = Math.max(-21.5, Math.min(-10.5, boss.z + oz));
    room.enemies.set(id, {
      id,
      name: archetype === 'CULTIST' ? 'Bound Acolyte' : 'Ashen Guard',
      archetype,
      zone: 'DUNGEON',
      locationId: room.activeDungeonId,
      x: mx,
      z: mz,
      hp: Math.round(38 * scale),
      maxHp: Math.round(38 * scale),
      baseDamage: Math.round(11 * scale),
      isMagical: archetype === 'CULTIST',
      isBoss: false,
      aggroRadius: 16,
      attackRange: archetype === 'CULTIST' ? 6.0 : 2.1,
      moveSpeed: 3.3,
      alive: true,
      targetPlayerId: boss.targetPlayerId,
      windupUntil: 0,
      windupKind: 'NONE',
      attackCooldownUntil: Date.now() + 900,
      rotY: 0,
      lastHitAt: 0,
    });
  }
}

// Authoritative AI simulation tick (10Hz) for all active rooms
setInterval(() => {
  const now = Date.now();
  for (const room of rooms.values()) {
    if (room.sockets.size === 0) continue;
    const dt = Math.min(0.2, Math.max(0.02, (now - room.lastTickAt) / 1000));
    room.lastTickAt = now;

    if (now >= room.weather.nextChangeAt) {
      const nextKind = room.weather.forecast;
      const nextForecast = pickNextWeather(nextKind);
      room.weather = {
        kind: nextKind,
        intensity: nextKind === 'STORM' ? 0.95 : nextKind === 'RAIN' || nextKind === 'SNOW' ? 0.8 : 0.65,
        nextChangeAt: now + 85000 + Math.floor(Math.random() * 40000),
        forecast: nextForecast,
      };
      broadcast(room, { type: 'weather:updated', weather: room.weather });
      if (nextKind === 'STORM' || nextKind === 'SNOW' || nextKind === 'RAIN') {
        pushChat(room, 'Realm', `Weather shifted: ${WEATHER_META[nextKind].label} — ${WEATHER_META[nextKind].summary}`, true);
      }
    }

    const activePlayers: RemotePlayerState[] = [];
    for (const p of room.players.values()) {
      if (!p.ghostMode) activePlayers.push(p);
    }

    let changed = false;
    for (const enemy of room.enemies.values()) {
      if (!enemy.alive) {
        if (enemy.zone === 'TOWN' && enemy.respawnAt && now >= enemy.respawnAt) {
          enemy.alive = true;
          enemy.hp = enemy.maxHp;
          enemy.x = enemy.homeX ?? enemy.x;
          enemy.z = enemy.homeZ ?? enemy.z;
          enemy.respawnAt = undefined;
          enemy.targetPlayerId = null;
          enemy.windupUntil = 0;
          enemy.windupKind = 'NONE';
          changed = true;
        }
        continue;
      }

      const eligiblePlayers = activePlayers.filter((p) =>
        enemy.zone === 'DUNGEON'
          ? p.zone === 'DUNGEON' && p.dungeonId === enemy.locationId
          : p.zone === 'TOWN' && Math.hypot(p.x - enemy.x, p.z - enemy.z) <= SERVER_VIEW_RADIUS,
      );

      // Skip simulation for distant idle overworld enemies with no players in range
      if (enemy.zone === 'TOWN' && eligiblePlayers.length === 0) {
        const hx = enemy.homeX ?? enemy.x;
        const hz = enemy.homeZ ?? enemy.z;
        if (Math.hypot(enemy.x - hx, enemy.z - hz) > 1.0) {
          enemy.x = hx;
          enemy.z = hz;
          enemy.hp = enemy.maxHp;
          enemy.targetPlayerId = null;
          enemy.windupUntil = 0;
          enemy.windupKind = 'NONE';
        }
        continue;
      }

      if (enemy.windupUntil > 0 && now >= enemy.windupUntil) {
        const target = enemy.targetPlayerId ? room.players.get(enemy.targetPlayerId) : undefined;
        const kind = enemy.windupKind;
        const phase = enemy.bossPhase ?? 1;
        enemy.windupUntil = 0;
        enemy.windupKind = 'NONE';
        enemy.attackCooldownUntil = now + (enemy.isBoss ? (phase === 3 ? 1450 : phase === 2 ? 1850 : 2200) : 1950);
        changed = true;

        if (kind === 'BOSS_SLAM' || kind === 'BOSS_NOVA' || kind === 'BOSS_METEOR') {
          const hitRadius = kind === 'BOSS_NOVA' ? 7.4 : kind === 'BOSS_METEOR' ? 6.2 : 5.4;
          const mult = kind === 'BOSS_METEOR' ? 1.4 : kind === 'BOSS_NOVA' ? 1.18 : 1.25;
          for (const p of eligiblePlayers) {
            const dist = Math.hypot(p.x - enemy.x, p.z - enemy.z);
            if (dist <= hitRadius) {
              broadcast(room, {
                type: 'enemy:attack',
                enemyId: enemy.id,
                targetPlayerId: p.id,
                baseDamage: Math.round(enemy.baseDamage * mult),
                isMagical: true,
                isBossSlam: true,
                attackKind: kind,
                x: enemy.x,
                z: enemy.z,
              });
            }
          }
        } else if (
          target &&
          !target.ghostMode &&
          target.zone === enemy.zone &&
          (enemy.zone === 'DUNGEON' ? target.dungeonId === enemy.locationId : true)
        ) {
          const dist = Math.hypot(target.x - enemy.x, target.z - enemy.z);
          if (dist <= enemy.attackRange + 1.8) {
            broadcast(room, {
              type: 'enemy:attack',
              enemyId: enemy.id,
              targetPlayerId: target.id,
              baseDamage: enemy.baseDamage,
              isMagical: enemy.isMagical,
              isBossSlam: false,
              attackKind: enemy.isMagical ? 'SPELL' : 'MELEE',
              x: enemy.x,
              z: enemy.z,
            });
          }
        }
        continue;
      }

      if (enemy.windupUntil > 0) continue;

      const homeX = enemy.homeX ?? enemy.x;
      const homeZ = enemy.homeZ ?? enemy.z;
      const leashRadius = enemy.leashRadius ?? 28;
      const distFromHome = Math.hypot(enemy.x - homeX, enemy.z - homeZ);

      let nearest: RemotePlayerState | null = null;
      let nearestDist = Infinity;
      for (const p of eligiblePlayers) {
        if (enemy.zone === 'TOWN') {
          const townCheck = nearestTownForWorldCoords(p.x, p.z);
          if (townCheck.distance < TOWN_SAFE_RADIUS - 2) continue;
        }
        const d = Math.hypot(p.x - enemy.x, p.z - enemy.z);
        if (d < nearestDist) {
          nearestDist = d;
          nearest = p;
        }
      }

      const mustLeash = enemy.zone === 'TOWN' && distFromHome > leashRadius;
      if (!nearest || nearestDist > enemy.aggroRadius || mustLeash) {
        if (enemy.targetPlayerId !== null) {
          enemy.targetPlayerId = null;
          changed = true;
        }
        if (enemy.zone === 'TOWN' && distFromHome > 1.2) {
          const rx = homeX - enemy.x;
          const rz = homeZ - enemy.z;
          const rDist = Math.hypot(rx, rz) || 1;
          const stepX = enemy.x + (rx / rDist) * enemy.moveSpeed * 1.15 * dt;
          const stepZ = enemy.z + (rz / rDist) * enemy.moveSpeed * 1.15 * dt;
          const res = resolveOverworldMove(enemy.x, enemy.z, stepX, stepZ, 0.75);
          if (res.moved) {
            enemy.x = res.x;
            enemy.z = res.z;
          } else {
            enemy.x = stepX;
            enemy.z = stepZ;
          }
          enemy.rotY = Math.atan2(rx, rz);
          enemy.hp = Math.min(enemy.maxHp, enemy.hp + Math.ceil(enemy.maxHp * 0.05));
          changed = true;
        }
        continue;
      }

      enemy.targetPlayerId = nearest.id;
      const dx = nearest.x - enemy.x;
      const dz = nearest.z - enemy.z;
      enemy.rotY = Math.atan2(dx, dz);

      if (nearestDist <= enemy.attackRange) {
        if (now >= enemy.attackCooldownUntil) {
          const phase = enemy.bossPhase ?? 1;
          if (enemy.isBoss) {
            const roll = Math.random();
            if (phase === 3 && roll < 0.48) {
              enemy.windupKind = 'BOSS_METEOR';
              enemy.windupUntil = now + 980;
            } else if (phase >= 2 && roll < 0.44) {
              enemy.windupKind = 'BOSS_NOVA';
              enemy.windupUntil = now + 1150;
            } else if (roll < 0.4) {
              enemy.windupKind = 'BOSS_SLAM';
              enemy.windupUntil = now + 1050;
            } else {
              enemy.windupKind = enemy.isMagical ? 'SPELL' : 'MELEE';
              enemy.windupUntil = now + 620;
            }
          } else {
            enemy.windupKind = enemy.isMagical ? 'SPELL' : 'MELEE';
            enemy.windupUntil = now + 650;
          }
          changed = true;
        }
      } else {
        const nx = enemy.x + (dx / nearestDist) * enemy.moveSpeed * dt;
        const nz = enemy.z + (dz / nearestDist) * enemy.moveSpeed * dt;
        if (enemy.zone === 'TOWN') {
          const clampedX = Math.max(-OVERWORLD_PLAYABLE_HALF_X, Math.min(OVERWORLD_PLAYABLE_HALF_X, nx));
          const clampedZ = Math.max(-OVERWORLD_PLAYABLE_HALF_Z, Math.min(OVERWORLD_PLAYABLE_HALF_Z, nz));
          const tryMove = (tx: number, tz: number) => {
            if (isOverworldPointBlocked(tx, tz, 0.8)) return false;
            return nearestTownForWorldCoords(tx, tz).distance >= TOWN_SAFE_RADIUS - 1.5;
          };
          if (tryMove(clampedX, clampedZ)) {
            enemy.x = clampedX;
            enemy.z = clampedZ;
            changed = true;
          } else if (tryMove(clampedX, enemy.z)) {
            enemy.x = clampedX;
            changed = true;
          } else if (tryMove(enemy.x, clampedZ)) {
            enemy.z = clampedZ;
            changed = true;
          }
        } else if (isWalkableDungeonPoint(nx, nz, room.dungeon, room.secretRevealed, room.sanctumUnlocked)) {
          enemy.x = nx;
          enemy.z = nz;
          changed = true;
        } else if (isWalkableDungeonPoint(nx, enemy.z, room.dungeon, room.secretRevealed, room.sanctumUnlocked)) {
          enemy.x = nx;
          changed = true;
        } else if (isWalkableDungeonPoint(enemy.x, nz, room.dungeon, room.secretRevealed, room.sanctumUnlocked)) {
          enemy.z = nz;
          changed = true;
        }
      }
    }

    if (changed) {
      broadcastEnemiesToView(room);
    }
  }
}, 100);

async function startServer() {
  const app = express();
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, activeRooms: rooms.size });
  });

  app.get('/api/rooms', (_req, res) => {
    const list = Array.from(rooms.values()).map((r) => ({
      id: r.id,
      players: r.players.size,
      floor: r.floor,
      bossDefeated: r.bossDefeated,
    }));
    res.json({ rooms: list });
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (ws) => {
    const playerId = `p_${Math.random().toString(36).slice(2, 10)}`;
    let currentRoom: RoomState | null = null;
    let lastAreaSyncX = 0;
    let lastAreaSyncZ = 0;
    let lastAreaSyncZone: ZoneId = 'TOWN';

    ws.on('message', (raw) => {
      let msg: ClientToServerMsg;
      try {
        const parsed = JSON.parse(raw.toString());
        if (!parsed || typeof parsed !== 'object' || typeof parsed.type !== 'string') return;
        msg = parsed as ClientToServerMsg;
      } catch {
        return;
      }

      if (msg.type === 'room:join') {
        if (currentRoom) {
          closeTradesForPlayer(currentRoom, playerId, 'Player switched shards.');
          currentRoom.players.delete(playerId);
          currentRoom.sockets.delete(playerId);
          currentRoom.sellerKeyByPlayerId.delete(playerId);
          broadcast(currentRoom, { type: 'player:left', playerId });
        }
        const room = getOrCreateRoom(msg.roomId);
        currentRoom = room;
        const rawToken = typeof msg.sellerToken === 'string' ? msg.sellerToken.trim() : '';
        const sellerKey =
          rawToken.length >= 16 && rawToken.length <= 128
            ? crypto.createHash('sha256').update(rawToken).digest('hex')
            : crypto.randomBytes(16).toString('hex');
        room.sellerKeyByPlayerId.set(playerId, sellerKey);
        for (const l of room.marketListings) {
          if (room.listingSellerKeys.get(l.id) === sellerKey) {
            l.sellerId = playerId;
          }
        }
        const p: RemotePlayerState = {
          id: playerId,
          name: (msg.player.name || 'Wanderer').slice(0, 24),
          title: (msg.player.title || 'Apprentice Warrior').slice(0, 40),
          zone: msg.player.zone,
          townId: msg.player.townId || DEFAULT_TOWN_ID,
          dungeonId: msg.player.dungeonId || room.activeDungeonId,
          x: msg.player.x,
          z: msg.player.z,
          rotY: msg.player.rotY,
          hp: msg.player.hp,
          maxHp: msg.player.maxHp,
          ghostMode: msg.player.ghostMode,
          notoriety: msg.player.notoriety,
          cloakColor: msg.player.cloakColor || '#2b4f8c',
          gearVisual: msg.player.gearVisual,
        };
        room.players.set(playerId, p);
        room.sockets.set(playerId, ws);
        lastAreaSyncX = p.x;
        lastAreaSyncZ = p.z;
        lastAreaSyncZone = p.zone;

        sendJson(ws, {
          type: 'world:snapshot',
          snapshot: {
            roomId: room.id,
            selfId: playerId,
            floor: room.floor,
            bossDefeated: room.bossDefeated,
            secretRevealed: room.secretRevealed,
            sanctumUnlocked: room.sanctumUnlocked,
            activeDungeonId: room.activeDungeonId,
            dungeonSites: room.dungeonSites,
            worldSpawns: room.worldSpawns,
            dungeon: room.dungeon,
            chests: Array.from(room.chests.values()),
            traps: Array.from(room.traps.values()),
            switches: Array.from(room.switches.values()),
            altars: Array.from(room.altars.values()),
            urns: Array.from(room.urns.values()),
            players: Array.from(room.players.values()),
            enemies: getVisibleEnemiesForPlayer(room, p),
            lootDrops: Array.from(room.lootDrops.values()),
            chat: room.chat.slice(-25),
            weather: room.weather,
            marketListings: room.marketListings,
            marketHistory: room.marketHistory.slice(0, 20),
            marketEscrowGold: room.marketEscrowBySeller.get(sellerKey) ?? 0,
          },
        });
        broadcast(room, { type: 'player:updated', player: p }, playerId);
        pushChat(room, 'Realm', `${p.name} arrived in ${getTownDef(p.townId).name}.`, true);
        return;
      }

      if (!currentRoom) return;
      const me = currentRoom.players.get(playerId);
      if (!me) return;

      if (msg.type === 'player:sync') {
        me.zone = msg.zone;
        me.townId = msg.townId || me.townId;
        me.dungeonId = msg.dungeonId || me.dungeonId;
        me.x = msg.x;
        me.z = msg.z;
        me.rotY = msg.rotY;
        me.hp = msg.hp;
        me.maxHp = msg.maxHp;
        me.ghostMode = msg.ghostMode;
        me.notoriety = msg.notoriety;
        if (msg.name) me.name = msg.name.slice(0, 24);
        if (msg.title) me.title = msg.title.slice(0, 40);
        if (msg.cloakColor) me.cloakColor = msg.cloakColor;
        if (msg.gearVisual) me.gearVisual = msg.gearVisual;
        broadcast(currentRoom, { type: 'player:updated', player: me }, playerId);

        // Stream updated view-distance enemies whenever player crosses a sector or changes zone
        if (lastAreaSyncZone !== me.zone || Math.hypot(me.x - lastAreaSyncX, me.z - lastAreaSyncZ) >= 18) {
          lastAreaSyncX = me.x;
          lastAreaSyncZ = me.z;
          lastAreaSyncZone = me.zone;
          sendJson(ws, { type: 'enemies:tick', enemies: getVisibleEnemiesForPlayer(currentRoom, me) });
        }
        return;
      }

      if (msg.type === 'player:action') {
        me.lastAction = msg.action;
        me.lastActionAt = Date.now();
        broadcast(
          currentRoom,
          {
            type: 'player:action_fx',
            playerId,
            action: msg.action,
            targetX: msg.targetX,
            targetZ: msg.targetZ,
          },
          playerId,
        );
        return;
      }

      if (msg.type === 'enemy:hit') {
        const enemy = currentRoom.enemies.get(msg.enemyId);
        if (!enemy || !enemy.alive || !Number.isFinite(msg.damage)) return;
        const clampedDmg = Math.max(1, Math.min(320, Math.round(msg.damage)));
        enemy.hp = Math.max(0, enemy.hp - clampedDmg);
        enemy.lastHitAt = Date.now();
        enemy.targetPlayerId = playerId;

        if (enemy.isBoss && enemy.hp > 0) {
          const ratio = enemy.hp / Math.max(1, enemy.maxHp);
          const curPhase = enemy.bossPhase ?? 1;
          if (curPhase === 1 && ratio <= 0.65) {
            enemy.bossPhase = 2;
            enemy.moveSpeed *= 1.12;
            summonBossMinions(currentRoom, enemy);
            broadcast(currentRoom, { type: 'boss:phase', enemyId: enemy.id, name: enemy.name, phase: 2 });
            pushChat(currentRoom, 'Realm', `${enemy.name} enters Phase II — minions summoned!`, true);
          } else if (curPhase === 2 && ratio <= 0.3) {
            enemy.bossPhase = 3;
            enemy.moveSpeed *= 1.15;
            broadcast(currentRoom, { type: 'boss:phase', enemyId: enemy.id, name: enemy.name, phase: 3 });
            pushChat(currentRoom, 'Realm', `${enemy.name} enters Phase III — ENRAGED!`, true);
          }
        }

        if (enemy.hp <= 0) {
          enemy.alive = false;
          enemy.windupUntil = 0;
          enemy.windupKind = 'NONE';
          if (enemy.zone === 'TOWN') {
            enemy.respawnAt = Date.now() + (enemy.respawnSec ?? 20) * 1000;
          }
          if (enemy.isBoss) {
            currentRoom.bossDefeated = true;
            const activeDungeonId = currentRoom.activeDungeonId;
            const activeSite = currentRoom.dungeonSites.find((s) => s.id === activeDungeonId);
            if (activeSite) activeSite.bossDefeated = true;
            pushChat(
              currentRoom,
              'Realm',
              `${enemy.name} has fallen! Floor ${currentRoom.floor + 1} portal unlocked.`,
              true,
            );
          }
          broadcast(currentRoom, {
            type: 'enemy:killed',
            enemyId: enemy.id,
            isBoss: enemy.isBoss,
            name: enemy.name,
            x: enemy.x,
            z: enemy.z,
            killerId: playerId,
          });
          spawnLootForEnemy(currentRoom, enemy);
        }

        broadcastEnemiesToView(currentRoom);
        return;
      }

      if (msg.type === 'secret:detect') {
        const revealedAnyTrap = Array.from(currentRoom.traps.values()).some((t) => !t.revealed && !t.disarmed);
        for (const trap of currentRoom.traps.values()) trap.revealed = true;
        const newlyRevealedSecret = !currentRoom.secretRevealed && (msg.skillTenths >= 100 || Math.random() < 0.72);
        if (newlyRevealedSecret) {
          currentRoom.secretRevealed = true;
          pushChat(currentRoom, 'Realm', `${me.name} uncovered a Secret Vault east of the Sanctum!`, true);
        }
        broadcastFeatures(currentRoom);
        sendJson(ws, {
          type: 'dungeon:feature_event',
          message: newlyRevealedSecret
            ? 'Secret Vault uncovered east of the Sanctum!'
            : revealedAnyTrap
              ? 'Hidden dungeon traps revealed!'
              : 'Area swept — no new secrets detected.',
          kind: 'GOOD',
          x: me.x,
          z: me.z,
          skillKey: 'detect_hidden',
        });
        return;
      }

      if (msg.type === 'trap:disarm') {
        const trap = currentRoom.traps.get(msg.trapId);
        if (!trap || trap.disarmed) return;
        const chance = Math.max(0.25, Math.min(0.96, 0.52 + msg.skillTenths / 1600));
        if (Math.random() <= chance) {
          trap.disarmed = true;
          trap.revealed = true;
          broadcastFeatures(currentRoom);
          sendJson(ws, {
            type: 'dungeon:feature_event',
            message: 'Trap safely disarmed!',
            kind: 'GOOD',
            x: trap.x,
            z: trap.z,
            skillKey: 'remove_trap',
          });
        } else {
          trap.triggeredUntil = Date.now() + 900;
          broadcastFeatures(currentRoom);
          sendJson(ws, {
            type: 'dungeon:feature_event',
            message: 'Disarm failed — snare snapped!',
            kind: 'WARN',
            x: trap.x,
            z: trap.z,
            skillKey: 'remove_trap',
            damage: Math.round(14 + currentRoom.floor * 4),
          });
        }
        return;
      }

      if (msg.type === 'trap:trigger') {
        const trap = currentRoom.traps.get(msg.trapId);
        if (!trap || trap.disarmed || trap.triggeredUntil > Date.now()) return;
        trap.revealed = true;
        trap.triggeredUntil = Date.now() + 3200;
        broadcastFeatures(currentRoom);
        const trapMsg =
          trap.kind === 'FROST_RUNE'
            ? 'Frost Rune erupted with chilling shards!'
            : trap.kind === 'POISON_VENT'
              ? 'Poison Vent hissed noxious fumes!'
              : 'Sprung a floor spike trap!';
        const trapDmg =
          trap.kind === 'FROST_RUNE'
            ? Math.round(13 + currentRoom.floor * 4)
            : trap.kind === 'POISON_VENT'
              ? Math.round(14 + currentRoom.floor * 4.5)
              : Math.round(16 + currentRoom.floor * 5);
        sendJson(ws, {
          type: 'dungeon:feature_event',
          message: trapMsg,
          kind: 'WARN',
          x: trap.x,
          z: trap.z,
          damage: trapDmg,
          trapKind: trap.kind,
        });
        return;
      }

      if (msg.type === 'switch:activate') {
        const sw = currentRoom.switches.get(msg.switchId);
        if (!sw || sw.activated) return;
        sw.activated = true;
        const allLit = Array.from(currentRoom.switches.values()).every((s) => s.activated);
        if (allLit && !currentRoom.sanctumUnlocked) {
          currentRoom.sanctumUnlocked = true;
          pushChat(currentRoom, 'Realm', `${me.name} ignited the final Runic Seal — the Boss Sanctum Barrier collapsed!`, true);
        } else {
          pushChat(currentRoom, 'Realm', `${me.name} ignited the ${sw.label}.`, true);
        }
        broadcastFeatures(currentRoom);
        sendJson(ws, {
          type: 'dungeon:feature_event',
          message: allLit ? 'Both Runic Seals lit — Boss Sanctum unlocked!' : `${sw.label} ignited! Light the opposite wing seal.`,
          kind: 'GOOD',
          x: sw.x,
          z: sw.z,
        });
        return;
      }

      if (msg.type === 'altar:use') {
        const altar = currentRoom.altars.get(msg.altarId);
        if (!altar || altar.used) return;
        altar.used = true;
        broadcastFeatures(currentRoom);
        if (altar.kind === 'RENEWAL') {
          for (const [pid, p] of currentRoom.players.entries()) {
            if (p.zone !== 'DUNGEON' || p.dungeonId !== currentRoom.activeDungeonId || p.ghostMode) continue;
            sendJson(currentRoom.sockets.get(pid), {
              type: 'dungeon:feature_event',
              message: `${me.name} invoked the Altar of Renewal — Vitals restored!`,
              kind: 'GOOD',
              x: altar.x,
              z: altar.z,
              healHp: 65,
              healMana: 55,
              healStam: 55,
            });
          }
          pushChat(currentRoom, 'Realm', `${me.name} activated the Altar of Renewal.`, true);
        } else {
          const rewardPool = [
            'runic_longsword',
            'arcane_battlestaff',
            'shadowfang_kris',
            'elven_composite_bow',
            'archmage_velvet_robe',
            'aegis_tower_shield',
          ];
          const gearId = pickRandom(rewardPool);
          spawnDropItem(
            currentRoom,
            'DUNGEON',
            currentRoom.activeDungeonId,
            altar.x - 0.5,
            altar.z + 1.0,
            createItemInstance(gearId, 1, undefined, { rollMods: true, luck: 240 }),
            'altar_g',
          );
          spawnDropItem(
            currentRoom,
            'DUNGEON',
            currentRoom.activeDungeonId,
            altar.x + 0.6,
            altar.z + 1.0,
            createItemInstance('arcane_essence', 2),
            'altar_e',
          );
          pushChat(currentRoom, 'Realm', `${me.name} sealed a Blood Pact at the crimson altar!`, true);
          sendJson(ws, {
            type: 'dungeon:feature_event',
            message: 'Blood Pact sealed — relic forged at your feet!',
            kind: 'WARN',
            x: altar.x,
            z: altar.z,
            damage: 22,
          });
        }
        return;
      }

      if (msg.type === 'urn:smash') {
        const urn = currentRoom.urns.get(msg.urnId);
        if (!urn || urn.smashed) return;
        urn.smashed = true;
        broadcastFeatures(currentRoom);
        const roll = Math.random();
        if (roll < 0.45) {
          const goldAmount = Math.round((22 + currentRoom.floor * 14) * (0.85 + Math.random() * 0.4));
          const drop: WorldLootDrop = {
            id: `urn_g_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            zone: 'DUNGEON',
            locationId: currentRoom.activeDungeonId,
            x: urn.x,
            z: urn.z,
            gold: goldAmount,
            label: `${goldAmount} Gold`,
            rarity: 'GOLD',
            createdAt: Date.now(),
          };
          currentRoom.lootDrops.set(drop.id, drop);
          broadcast(currentRoom, { type: 'loot:spawned', drop });
        } else if (roll < 0.85) {
          const itemPick = pickRandom([
            { id: 'heal_potion', qty: 1 },
            { id: 'mana_potion', qty: 1 },
            { id: 'bandages', qty: 3 },
            { id: 'lockpick', qty: 1 },
            { id: 'blank_scroll', qty: 2 },
            { id: 'arcane_essence', qty: 1 },
          ] as const);
          spawnDropItem(
            currentRoom,
            'DUNGEON',
            currentRoom.activeDungeonId,
            urn.x,
            urn.z,
            createItemInstance(itemPick.id, itemPick.qty),
            'urn_i',
          );
        }
        sendJson(ws, {
          type: 'dungeon:feature_event',
          message: roll < 0.85 ? 'Relic urn shattered — supplies uncovered!' : 'Relic urn crumbled into dust.',
          kind: 'GOOD',
          x: urn.x,
          z: urn.z,
        });
        return;
      }

      if (msg.type === 'chest:disarm') {
        const chest = currentRoom.chests.get(msg.chestId);
        if (!chest || chest.opened || !chest.isTrapped || chest.disarmed) return;
        const chance = Math.max(0.25, Math.min(0.95, 0.5 + msg.skillTenths / 1600));
        if (Math.random() <= chance) {
          chest.disarmed = true;
          broadcastFeatures(currentRoom);
          sendJson(ws, {
            type: 'dungeon:feature_event',
            message: 'Chest trap disarmed!',
            kind: 'GOOD',
            x: chest.x,
            z: chest.z,
            skillKey: 'remove_trap',
          });
        } else {
          sendJson(ws, {
            type: 'dungeon:feature_event',
            message: 'Chest trap exploded in your face!',
            kind: 'WARN',
            x: chest.x,
            z: chest.z,
            skillKey: 'remove_trap',
            damage: Math.round(18 + currentRoom.floor * 5),
          });
        }
        return;
      }

      if (msg.type === 'chest:open') {
        const chest = currentRoom.chests.get(msg.chestId);
        if (!chest || chest.opened) return;
        if (chest.isTrapped && !chest.disarmed) {
          chest.disarmed = true;
          broadcastFeatures(currentRoom);
          sendJson(ws, {
            type: 'dungeon:feature_event',
            message: 'Trapped chest burst open with poison darts!',
            kind: 'WARN',
            x: chest.x,
            z: chest.z,
            damage: Math.round(20 + currentRoom.floor * 5),
          });
          return;
        }
        if (chest.isLocked) {
          const effSkill = msg.skillTenths + (msg.useLockpick ? 180 : 0);
          const chance = Math.max(0.22, Math.min(0.96, 0.45 + (effSkill - chest.difficultyTenths) / 700));
          if (Math.random() > chance) {
            sendJson(ws, {
              type: 'dungeon:feature_event',
              message: msg.useLockpick
                ? `Lockpick slipped (${Math.round(chance * 100)}% chance).`
                : 'Chest is locked — need a Lockpick or higher Lockpicking.',
              kind: 'WARN',
              x: chest.x,
              z: chest.z,
              skillKey: 'lockpicking',
            });
            return;
          }
          chest.isLocked = false;
        }
        chest.opened = true;
        spawnChestLoot(currentRoom, chest);
        broadcastFeatures(currentRoom);
        pushChat(currentRoom, 'Realm', `${me.name} cracked open a ${chest.isSecret ? 'Secret Vault' : 'treasure'} chest!`, true);
        sendJson(ws, {
          type: 'dungeon:feature_event',
          message: chest.isSecret ? 'Secret Vault unlocked!' : 'Treasure chest opened!',
          kind: 'GOOD',
          x: chest.x,
          z: chest.z,
          skillKey: 'lockpicking',
        });
        return;
      }

      if (msg.type === 'loot:pickup') {
        const drop = currentRoom.lootDrops.get(msg.lootId);
        if (!drop) return;
        currentRoom.lootDrops.delete(msg.lootId);
        sendJson(ws, { type: 'loot:granted', drop });
        broadcast(currentRoom, { type: 'loot:removed', lootId: msg.lootId, pickerId: playerId });
        return;
      }

      if (msg.type === 'dungeon:select') {
        const targetSite = currentRoom.dungeonSites.find((s) => s.id === msg.dungeonId);
        if (!targetSite) return;
        loadDungeonSiteForRoom(currentRoom, targetSite.id);
        broadcast(currentRoom, {
          type: 'world:atlas_updated',
          dungeonSites: currentRoom.dungeonSites,
          worldSpawns: currentRoom.worldSpawns,
        });
        pushChat(currentRoom, 'Realm', `${me.name} opened the waygate to ${targetSite.name} (${targetSite.region}).`, true);
        return;
      }

      if (msg.type === 'dungeon:move') {
        const site = currentRoom.dungeonSites.find((s) => s.id === msg.dungeonId);
        if (!site) return;
        site.mapX = Math.max(4, Math.min(96, Number(msg.mapX) || site.mapX));
        site.mapY = Math.max(6, Math.min(94, Number(msg.mapY) || site.mapY));
        site.region = regionFromMapCoords(site.mapX, site.mapY);
        for (const eid of Array.from(currentRoom.enemies.keys())) {
          if (eid.startsWith(`dguard_${site.id}_`)) currentRoom.enemies.delete(eid);
        }
        for (const guard of generateOverworldDungeonGuardSpawns([site])) {
          currentRoom.enemies.set(guard.id, {
            ...guard,
            zone: 'TOWN',
            locationId: 'overworld',
            alive: true,
            targetPlayerId: null,
            windupUntil: 0,
            windupKind: 'NONE',
            attackCooldownUntil: 0,
            rotY: 0,
            lastHitAt: 0,
          });
        }
        const nearTown = nearestTownForCoords(site.mapX, site.mapY);
        broadcast(currentRoom, {
          type: 'world:atlas_updated',
          dungeonSites: currentRoom.dungeonSites,
          worldSpawns: currentRoom.worldSpawns,
        });
        broadcastEnemiesToView(currentRoom);
        pushChat(
          currentRoom,
          'Realm',
          `${me.name} relocated ${site.name} to ${site.region} (near ${nearTown.name}).`,
          true,
        );
        return;
      }

      if (msg.type === 'dungeon:scatter') {
        const candidateAnchors: [number, number][] = [
          [14, 24], [38, 22], [58, 17], [76, 20], [90, 23],
          [32, 46], [53, 44], [82, 56], [64, 77], [40, 82],
          [15, 72], [29, 34], [72, 34], [47, 73],
        ];
        // Shuffle anchors
        const pool = [...candidateAnchors];
        for (let i = pool.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [pool[i], pool[j]] = [pool[j], pool[i]];
        }
        currentRoom.dungeonSites.forEach((site, idx) => {
          const [ax, ay] = pool[idx % pool.length];
          site.mapX = Math.max(5, Math.min(95, ax + (Math.random() - 0.5) * 4));
          site.mapY = Math.max(8, Math.min(92, ay + (Math.random() - 0.5) * 4));
          site.region = regionFromMapCoords(site.mapX, site.mapY);
        });
        for (const eid of Array.from(currentRoom.enemies.keys())) {
          if (eid.startsWith('dguard_')) currentRoom.enemies.delete(eid);
        }
        for (const guard of generateOverworldDungeonGuardSpawns(currentRoom.dungeonSites)) {
          currentRoom.enemies.set(guard.id, {
            ...guard,
            zone: 'TOWN',
            locationId: 'overworld',
            alive: true,
            targetPlayerId: null,
            windupUntil: 0,
            windupKind: 'NONE',
            attackCooldownUntil: 0,
            rotY: 0,
            lastHitAt: 0,
          });
        }
        broadcast(currentRoom, {
          type: 'world:atlas_updated',
          dungeonSites: currentRoom.dungeonSites,
          worldSpawns: currentRoom.worldSpawns,
        });
        broadcastEnemiesToView(currentRoom);
        pushChat(currentRoom, 'Realm', `${me.name} triggered a watershed shift — all dungeons moved across the realm!`, true);
        return;
      }

      if (msg.type === 'spawn:create') {
        if (currentRoom.worldSpawns.length >= 32) {
          currentRoom.worldSpawns.shift();
        }
        const id = `sp_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
        const safeMapX = Math.max(3, Math.min(97, msg.mapX));
        const safeMapY = Math.max(5, Math.min(95, msg.mapY));
        let wx = typeof msg.worldX === 'number' ? msg.worldX : 0;
        let wz = typeof msg.worldZ === 'number' ? msg.worldZ : 0;
        if (msg.scope === 'TOWN') {
          const fromMap = mapToWorldCoords(safeMapX, safeMapY);
          wx = typeof msg.worldX === 'number' && (Math.abs(msg.worldX) > 26 || Math.abs(msg.worldZ ?? 0) > 26)
            ? msg.worldX
            : fromMap.x;
          wz = typeof msg.worldZ === 'number' && (Math.abs(msg.worldX ?? 0) > 26 || Math.abs(msg.worldZ) > 26)
            ? msg.worldZ
            : fromMap.z;
          const nearTown = nearestTownForWorldCoords(wx, wz);
          if (nearTown.distance < TOWN_SAFE_RADIUS + 3) {
            const c = TOWN_WORLD_CENTER[nearTown.town.id];
            const angle = Math.atan2(wz - c.z, wx - c.x) || 0.7;
            wx = Number((c.x + Math.cos(angle) * (TOWN_SAFE_RADIUS + 4)).toFixed(1));
            wz = Number((c.z + Math.sin(angle) * (TOWN_SAFE_RADIUS + 4)).toFixed(1));
          }
          if (isOverworldPointBlocked(wx, wz, 1.5)) {
            for (const sh of OVERWORLD_STEEP_HILLS) {
              const dist = Math.hypot(wx - sh.x, wz - sh.z);
              const pad = Math.max(sh.radiusX, sh.radiusZ) + 2.5;
              if (dist < pad) {
                const angle = Math.atan2(wz - sh.z, wx - sh.x) || 0.5;
                wx = Number((sh.x + Math.cos(angle) * pad).toFixed(1));
                wz = Number((sh.z + Math.sin(angle) * pad).toFixed(1));
              }
            }
          }
        } else if (msg.scope === 'DUNGEON' && !isWalkableDungeonPoint(wx, wz, currentRoom.dungeon, currentRoom.secretRevealed)) {
          wx = (Math.random() - 0.5) * 8;
          wz = 2 + (Math.random() - 0.5) * 6;
        }
        const defaultNames: Record<CustomWorldSpawn['archetype'], string> = {
          SKELETON: 'Risen Marauder',
          SPIDER: 'Watershed Spinner',
          CULTIST: 'Wandering Warlock',
          GOLEM: 'Crag Stoneguard',
          BANDIT: 'Crimson Brigand',
          WRAITH: 'Hollow Wraith',
        };
        const spawn: CustomWorldSpawn = {
          id,
          label: (msg.label || defaultNames[msg.archetype] || 'Wild Raider').slice(0, 28),
          scope: msg.scope,
          locationId: msg.scope === 'TOWN' ? 'overworld' : msg.locationId,
          archetype: msg.archetype,
          mapX: safeMapX,
          mapY: safeMapY,
          worldX: wx,
          worldZ: wz,
          respawnSec: 20,
        };
        currentRoom.worldSpawns.push(spawn);

        if (spawn.scope === 'TOWN' || spawn.locationId === currentRoom.activeDungeonId) {
          const enemyDef = buildSpawnEnemy(
            `custom_${spawn.id}`,
            spawn.archetype,
            spawn.worldX,
            spawn.worldZ,
            spawn.scope === 'TOWN' ? 1.05 : 1.0 + (currentRoom.floor - 1) * 0.24,
            spawn.label,
            spawn.scope === 'TOWN',
          );
          currentRoom.enemies.set(enemyDef.id, {
            ...enemyDef,
            zone: spawn.scope,
            locationId: spawn.scope === 'TOWN' ? 'overworld' : spawn.locationId,
            alive: true,
            targetPlayerId: null,
            windupUntil: 0,
            windupKind: 'NONE',
            attackCooldownUntil: 0,
            rotY: 0,
            lastHitAt: 0,
          });
        }

        broadcast(currentRoom, {
          type: 'world:atlas_updated',
          dungeonSites: currentRoom.dungeonSites,
          worldSpawns: currentRoom.worldSpawns,
        });
        broadcastEnemiesToView(currentRoom);
        pushChat(currentRoom, 'Realm', `${me.name} created a ${spawn.label} spawn.`, true);
        return;
      }

      if (msg.type === 'spawn:remove') {
        const before = currentRoom.worldSpawns.length;
        currentRoom.worldSpawns = currentRoom.worldSpawns.filter((s) => s.id !== msg.spawnId);
        if (currentRoom.worldSpawns.length !== before) {
          currentRoom.enemies.delete(`custom_${msg.spawnId}`);
          broadcast(currentRoom, {
            type: 'world:atlas_updated',
            dungeonSites: currentRoom.dungeonSites,
            worldSpawns: currentRoom.worldSpawns,
          });
          broadcastEnemiesToView(currentRoom);
        }
        return;
      }

      if (msg.type === 'dungeon:descend') {
        if (!currentRoom.bossDefeated) return;
        const nextFloor = currentRoom.floor + 1;
        advanceRoomFloor(currentRoom, nextFloor);
        pushChat(currentRoom, 'Realm', `Descending to Floor ${nextFloor} of ${currentRoom.dungeon.name}.`, true);
        return;
      }

      if (msg.type === 'dungeon:reset') {
        advanceRoomFloor(currentRoom, 1);
        pushChat(currentRoom, 'Realm', `${currentRoom.dungeon.name} reset to Floor 1.`, true);
        return;
      }

      if (msg.type === 'player:revive') {
        const target = currentRoom.players.get(msg.targetPlayerId);
        if (!target) return;
        target.ghostMode = false;
        target.hp = target.maxHp;
        broadcast(currentRoom, { type: 'player:revived', targetPlayerId: target.id, byName: me.name });
        broadcast(currentRoom, { type: 'player:updated', player: target });
        pushChat(currentRoom, 'Realm', `${me.name} resurrected ${target.name}.`, true);
        return;
      }

      // Live Player-to-Player Trading
      if (msg.type === 'trade:request') {
        const target = currentRoom.players.get(msg.targetPlayerId);
        if (!target || target.id === playerId) return;
        sendJson(currentRoom.sockets.get(target.id), {
          type: 'trade:incoming',
          fromPlayerId: playerId,
          fromName: me.name,
        });
        return;
      }

      if (msg.type === 'trade:respond') {
        const from = currentRoom.players.get(msg.fromPlayerId);
        if (!from) return;
        if (!msg.accept) {
          sendJson(currentRoom.sockets.get(from.id), {
            type: 'trade:closed',
            tradeId: 'declined',
            reason: `${me.name} declined the trade.`,
          });
          return;
        }
        closeTradesForPlayer(currentRoom, playerId, 'Started a new trade.');
        closeTradesForPlayer(currentRoom, from.id, 'Started a new trade.');
        const tradeId = `tr_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
        const trade: ServerTrade = {
          id: tradeId,
          aId: from.id,
          bId: playerId,
          aOffer: { gold: 0, items: [], ready: false },
          bOffer: { gold: 0, items: [], ready: false },
        };
        currentRoom.trades.set(tradeId, trade);
        sendTradeState(currentRoom, trade);
        return;
      }

      if (msg.type === 'trade:update') {
        const trade = currentRoom.trades.get(msg.tradeId);
        if (!trade || !Number.isFinite(msg.gold)) return;
        const clampedGold = Math.max(0, Math.min(10000000, Math.floor(msg.gold)));
        const safeItems: InventoryItem[] = Array.isArray(msg.items) ? msg.items.slice(0, 6) : [];
        if (trade.aId === playerId) {
          trade.aOffer = { gold: clampedGold, items: safeItems, ready: false };
          trade.bOffer.ready = false;
        } else if (trade.bId === playerId) {
          trade.bOffer = { gold: clampedGold, items: safeItems, ready: false };
          trade.aOffer.ready = false;
        } else {
          return;
        }
        sendTradeState(currentRoom, trade);
        return;
      }

      if (msg.type === 'trade:ready') {
        const trade = currentRoom.trades.get(msg.tradeId);
        if (!trade) return;
        if (trade.aId === playerId) trade.aOffer.ready = Boolean(msg.ready);
        else if (trade.bId === playerId) trade.bOffer.ready = Boolean(msg.ready);
        else return;

        if (trade.aOffer.ready && trade.bOffer.ready) {
          currentRoom.trades.delete(trade.id);
          const a = currentRoom.players.get(trade.aId);
          const b = currentRoom.players.get(trade.bId);
          sendJson(currentRoom.sockets.get(trade.aId), {
            type: 'trade:complete',
            tradeId: trade.id,
            partnerName: b?.name || 'Adventurer',
            receivedGold: trade.bOffer.gold,
            receivedItems: trade.bOffer.items,
            sentGold: trade.aOffer.gold,
            sentItemIds: trade.aOffer.items.map((i) => i.id),
          });
          sendJson(currentRoom.sockets.get(trade.bId), {
            type: 'trade:complete',
            tradeId: trade.id,
            partnerName: a?.name || 'Adventurer',
            receivedGold: trade.aOffer.gold,
            receivedItems: trade.aOffer.items,
            sentGold: trade.bOffer.gold,
            sentItemIds: trade.bOffer.items.map((i) => i.id),
          });
          if (a && b) pushChat(currentRoom, 'Realm', `${a.name} and ${b.name} completed a trade.`, true);
          return;
        }
        sendTradeState(currentRoom, trade);
        return;
      }

      if (msg.type === 'trade:cancel') {
        const trade = currentRoom.trades.get(msg.tradeId);
        if (!trade || (trade.aId !== playerId && trade.bId !== playerId)) return;
        currentRoom.trades.delete(trade.id);
        sendJson(currentRoom.sockets.get(trade.aId), {
          type: 'trade:closed',
          tradeId: trade.id,
          reason: `${me.name} cancelled the trade.`,
        });
        sendJson(currentRoom.sockets.get(trade.bId), {
          type: 'trade:closed',
          tradeId: trade.id,
          reason: `${me.name} cancelled the trade.`,
        });
        return;
      }

      if (msg.type === 'market:list') {
        if (!Number.isFinite(msg.price) || msg.price < 1) {
          sendJson(ws, { type: 'market:error', message: 'Invalid listing price.' });
          return;
        }
        const cleanPrice = Math.max(1, Math.min(9999999, Math.floor(msg.price)));
        const mySellerKey = currentRoom.sellerKeyByPlayerId.get(playerId) || playerId;
        const sellerCount = currentRoom.marketListings.filter(
          (l) => currentRoom!.listingSellerKeys.get(l.id) === mySellerKey,
        ).length;
        if (sellerCount >= 8) {
          sendJson(ws, { type: 'market:error', message: 'You already have 8 active listings on this shard.' });
          return;
        }
        if (currentRoom.marketListings.length >= 48) {
          sendJson(ws, { type: 'market:error', message: 'Shard marketplace board is full (48 listings).' });
          return;
        }
        if (!msg.item || !msg.item.id || !msg.item.name) {
          sendJson(ws, { type: 'market:error', message: 'Invalid item for listing.' });
          return;
        }
        const listing: MarketListing = {
          id: `mkt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          sellerId: playerId,
          sellerName: me.name,
          item: { ...msg.item, quantity: Math.max(1, Math.floor(msg.item.quantity || 1)) },
          unitPrice: cleanPrice,
          listedAt: Date.now(),
        };
        currentRoom.marketListings.unshift(listing);
        currentRoom.listingSellerKeys.set(listing.id, mySellerKey);
        sendJson(ws, {
          type: 'market:listed',
          listingId: listing.id,
          consumedItemId: msg.item.id,
          consumedQty: listing.item.quantity,
        });
        broadcast(currentRoom, {
          type: 'market:updated',
          listings: currentRoom.marketListings,
          history: currentRoom.marketHistory.slice(0, 20),
        });
        pushChat(
          currentRoom,
          'Market',
          `${me.name} listed ${listing.item.quantity > 1 ? `${listing.item.quantity}x ` : ''}${listing.item.name} for ${cleanPrice.toLocaleString()}g.`,
          true,
        );
        return;
      }

      if (msg.type === 'market:buy') {
        const idx = currentRoom.marketListings.findIndex((l) => l.id === msg.listingId);
        if (idx === -1) {
          sendJson(ws, { type: 'market:error', message: 'Listing is no longer available.' });
          return;
        }
        const listing = currentRoom.marketListings[idx];
        const mySellerKey = currentRoom.sellerKeyByPlayerId.get(playerId) || playerId;
        const listingSellerKey = currentRoom.listingSellerKeys.get(listing.id) || listing.sellerId;
        if (listing.sellerId === playerId || listingSellerKey === mySellerKey) {
          sendJson(ws, { type: 'market:error', message: 'Use Cancel Listing to reclaim your own item.' });
          return;
        }
        if (!Number.isFinite(msg.buyerGold) || msg.buyerGold < listing.unitPrice) {
          sendJson(ws, { type: 'market:error', message: `Need ${listing.unitPrice.toLocaleString()}g to buy this listing.` });
          return;
        }
        currentRoom.marketListings.splice(idx, 1);
        currentRoom.listingSellerKeys.delete(listing.id);
        const newEscrow = (currentRoom.marketEscrowBySeller.get(listingSellerKey) ?? 0) + listing.unitPrice;
        currentRoom.marketEscrowBySeller.set(listingSellerKey, newEscrow);

        const sale: MarketSaleRecord = {
          id: `sale_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          itemName: listing.item.name,
          quantity: listing.item.quantity,
          price: listing.unitPrice,
          sellerName: listing.sellerName,
          buyerName: me.name,
          soldAt: Date.now(),
        };
        currentRoom.marketHistory.unshift(sale);
        if (currentRoom.marketHistory.length > 25) currentRoom.marketHistory.pop();

        sendJson(ws, {
          type: 'market:bought',
          listingId: listing.id,
          item: listing.item,
          paidGold: listing.unitPrice,
          sellerName: listing.sellerName,
        });

        for (const [pid] of currentRoom.players.entries()) {
          if (currentRoom.sellerKeyByPlayerId.get(pid) === listingSellerKey) {
            sendJson(currentRoom.sockets.get(pid), { type: 'market:escrow', escrowGold: newEscrow });
          }
        }

        broadcast(currentRoom, {
          type: 'market:updated',
          listings: currentRoom.marketListings,
          history: currentRoom.marketHistory.slice(0, 20),
        });
        pushChat(
          currentRoom,
          'Market',
          `${me.name} purchased ${listing.item.name} from ${listing.sellerName} for ${listing.unitPrice.toLocaleString()}g.`,
          true,
        );
        return;
      }

      if (msg.type === 'market:cancel') {
        const idx = currentRoom.marketListings.findIndex((l) => l.id === msg.listingId);
        if (idx === -1) return;
        const listing = currentRoom.marketListings[idx];
        const mySellerKey = currentRoom.sellerKeyByPlayerId.get(playerId) || playerId;
        const listingSellerKey = currentRoom.listingSellerKeys.get(listing.id);
        const ownsListing = listingSellerKey ? listingSellerKey === mySellerKey : listing.sellerId === playerId;
        if (!ownsListing) {
          sendJson(ws, { type: 'market:error', message: 'You can only cancel your own listings.' });
          return;
        }
        currentRoom.marketListings.splice(idx, 1);
        currentRoom.listingSellerKeys.delete(listing.id);
        sendJson(ws, { type: 'market:cancelled', listingId: listing.id, item: listing.item });
        broadcast(currentRoom, {
          type: 'market:updated',
          listings: currentRoom.marketListings,
          history: currentRoom.marketHistory.slice(0, 20),
        });
        return;
      }

      if (msg.type === 'market:claim') {
        const mySellerKey = currentRoom.sellerKeyByPlayerId.get(playerId) || playerId;
        const payout = currentRoom.marketEscrowBySeller.get(mySellerKey) ?? 0;
        if (payout <= 0) return;
        currentRoom.marketEscrowBySeller.set(mySellerKey, 0);
        sendJson(ws, { type: 'market:claimed', gold: payout });
        sendJson(ws, { type: 'market:escrow', escrowGold: 0 });
        return;
      }

      if (msg.type === 'weather:shift') {
        const candidate: WeatherKind = msg.kind ?? currentRoom.weather.forecast;
        if (!candidate || !(candidate in WEATHER_META)) return;
        const nextKind: WeatherKind = candidate;
        currentRoom.weather = {
          kind: nextKind,
          intensity: nextKind === 'STORM' ? 0.95 : nextKind === 'RAIN' || nextKind === 'SNOW' ? 0.8 : 0.65,
          nextChangeAt: Date.now() + 90000,
          forecast: pickNextWeather(nextKind),
        };
        broadcast(currentRoom, { type: 'weather:updated', weather: currentRoom.weather });
        pushChat(currentRoom, 'Realm', `${me.name} attuned the weather vane: ${WEATHER_META[nextKind].label}.`, true);
        return;
      }

      if (msg.type === 'chat:say') {
        pushChat(currentRoom, me.name, msg.text, false);
      }
    });

    ws.on('close', () => {
      if (!currentRoom) return;
      closeTradesForPlayer(currentRoom, playerId, 'Partner disconnected.');
      const p = currentRoom.players.get(playerId);
      currentRoom.players.delete(playerId);
      currentRoom.sockets.delete(playerId);
      currentRoom.sellerKeyByPlayerId.delete(playerId);
      broadcast(currentRoom, { type: 'player:left', playerId });
      if (p) pushChat(currentRoom, 'Realm', `${p.name} left the shard.`, true);
      if (currentRoom.sockets.size === 0 && currentRoom.id !== 'britannia-1') {
        rooms.delete(currentRoom.id);
      }
    });
  });

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Waypoint server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
