import type { InventoryItem, Notoriety } from './britannia.ts';
import type {
  DungeonAltar,
  DungeonChest,
  DungeonEnemySpawn,
  DungeonLayout,
  DungeonSwitch,
  DungeonTrap,
  DungeonTrapKind,
  DungeonUrn,
  ZoneId,
} from './dungeon.ts';
import type { CustomWorldSpawn, DungeonSiteId, DungeonSiteState, SpawnArchetype, TownId } from './world.ts';
import type { WeatherKind, WeatherState } from './homestead.ts';

import type {
  HeroBackStyle,
  HeroBeardStyle,
  HeroBuildStyle,
  HeroHeadwearStyle,
  HeroMoveStyle,
} from './assetPlaces.ts';

export type HeroHairStyle = 'SHORT' | 'LONG' | 'PONYTAIL' | 'TOPKNOT' | 'BALD';
export type EnchantAuraRung = 'NONE' | 'MAGIC' | 'RARE' | 'EPIC' | 'LEGENDARY';

export interface GearVisual {
  weaponStyle: 'SWORD' | 'CLAYMORE' | 'DAGGER' | 'BOW' | 'STAFF' | 'NONE';
  weaponColor: string;
  hasShield: boolean;
  hasHelm: boolean;
  armorStyle: 'ROBE' | 'CLOTH' | 'LEATHER' | 'PLATE';
  armorColor: string;
  cloakColor: string;
  skinColor?: string;
  hairStyle?: HeroHairStyle;
  hairColor?: string;
  tunicColor?: string;
  buildStyle?: HeroBuildStyle;
  beardStyle?: HeroBeardStyle;
  headwearStyle?: HeroHeadwearStyle;
  backStyle?: HeroBackStyle;
  moveStyle?: HeroMoveStyle;
  weaponAuraRung?: EnchantAuraRung;
  armorAuraRung?: EnchantAuraRung;
}

export interface RemotePlayerState {
  id: string;
  name: string;
  title: string;
  zone: ZoneId;
  townId: TownId;
  dungeonId: DungeonSiteId;
  x: number;
  z: number;
  rotY: number;
  hp: number;
  maxHp: number;
  ghostMode: boolean;
  notoriety: Notoriety;
  cloakColor: string;
  gearVisual?: GearVisual;
  lastAction?: string;
  lastActionAt?: number;
}

export interface LiveEnemyState extends DungeonEnemySpawn {
  zone: ZoneId;
  locationId: string; // 'overworld' when zone === 'TOWN', DungeonSiteId when zone === 'DUNGEON'
  alive: boolean;
  respawnAt?: number;
  targetPlayerId: string | null;
  windupUntil: number;
  windupKind: 'NONE' | 'MELEE' | 'SPELL' | 'BOSS_SLAM' | 'BOSS_NOVA' | 'BOSS_METEOR';
  bossPhase?: 1 | 2 | 3;
  attackCooldownUntil: number;
  rotY: number;
  lastHitAt: number;
}

export interface WorldLootDrop {
  id: string;
  zone: ZoneId;
  locationId: string;
  x: number;
  z: number;
  gold?: number;
  item?: InventoryItem;
  label: string;
  rarity: 'COMMON' | 'MAGIC' | 'RARE' | 'EPIC' | 'GOLD';
  createdAt: number;
}

export interface ChatMessage {
  id: string;
  senderName: string;
  text: string;
  timestamp: number;
  system?: boolean;
}

export interface TradeOffer {
  gold: number;
  items: InventoryItem[];
  ready: boolean;
}

export interface TradeSessionState {
  id: string;
  partnerId: string;
  partnerName: string;
  selfOffer: TradeOffer;
  partnerOffer: TradeOffer;
}

export interface MarketListing {
  id: string;
  sellerId: string;
  sellerName: string;
  item: InventoryItem;
  unitPrice: number;
  listedAt: number;
}

export interface MarketSaleRecord {
  id: string;
  itemName: string;
  quantity: number;
  price: number;
  sellerName: string;
  buyerName: string;
  soldAt: number;
}

export interface RoomSnapshot {
  roomId: string;
  selfId: string;
  floor: number;
  bossDefeated: boolean;
  secretRevealed: boolean;
  sanctumUnlocked: boolean;
  activeDungeonId: DungeonSiteId;
  dungeonSites: DungeonSiteState[];
  worldSpawns: CustomWorldSpawn[];
  dungeon: DungeonLayout;
  chests: DungeonChest[];
  traps: DungeonTrap[];
  switches: DungeonSwitch[];
  altars: DungeonAltar[];
  urns: DungeonUrn[];
  players: RemotePlayerState[];
  enemies: LiveEnemyState[];
  lootDrops: WorldLootDrop[];
  chat: ChatMessage[];
  weather: WeatherState;
  marketListings: MarketListing[];
  marketHistory: MarketSaleRecord[];
  marketEscrowGold: number;
}

export type ClientToServerMsg =
  | {
      type: 'room:join';
      roomId: string;
      sellerToken?: string;
      player: {
        name: string;
        title: string;
        zone: ZoneId;
        townId: TownId;
        dungeonId: DungeonSiteId;
        x: number;
        z: number;
        rotY: number;
        hp: number;
        maxHp: number;
        ghostMode: boolean;
        notoriety: Notoriety;
        cloakColor: string;
        gearVisual?: GearVisual;
      };
    }
  | {
      type: 'player:sync';
      name?: string;
      title?: string;
      zone: ZoneId;
      townId: TownId;
      dungeonId: DungeonSiteId;
      x: number;
      z: number;
      rotY: number;
      hp: number;
      maxHp: number;
      ghostMode: boolean;
      notoriety: Notoriety;
      cloakColor?: string;
      gearVisual?: GearVisual;
    }
  | {
      type: 'player:action';
      action: string;
      targetX?: number;
      targetZ?: number;
    }
  | {
      type: 'enemy:hit';
      enemyId: string;
      damage: number;
      source: string;
    }
  | {
      type: 'loot:pickup';
      lootId: string;
    }
  | {
      type: 'chest:open';
      chestId: string;
      useLockpick: boolean;
      skillTenths: number;
    }
  | {
      type: 'chest:disarm';
      chestId: string;
      skillTenths: number;
    }
  | {
      type: 'trap:disarm';
      trapId: string;
      skillTenths: number;
    }
  | {
      type: 'trap:trigger';
      trapId: string;
    }
  | {
      type: 'secret:detect';
      skillTenths: number;
    }
  | {
      type: 'switch:activate';
      switchId: string;
    }
  | {
      type: 'altar:use';
      altarId: string;
    }
  | {
      type: 'urn:smash';
      urnId: string;
    }
  | {
      type: 'dungeon:select';
      dungeonId: DungeonSiteId;
    }
  | {
      type: 'dungeon:move';
      dungeonId: DungeonSiteId;
      mapX: number;
      mapY: number;
    }
  | {
      type: 'dungeon:scatter';
    }
  | {
      type: 'spawn:create';
      scope: 'TOWN' | 'DUNGEON';
      locationId: string;
      archetype: SpawnArchetype;
      mapX: number;
      mapY: number;
      worldX?: number;
      worldZ?: number;
      label?: string;
    }
  | {
      type: 'spawn:remove';
      spawnId: string;
    }
  | {
      type: 'dungeon:descend';
    }
  | {
      type: 'dungeon:reset';
    }
  | {
      type: 'player:revive';
      targetPlayerId: string;
    }
  | {
      type: 'trade:request';
      targetPlayerId: string;
    }
  | {
      type: 'trade:respond';
      fromPlayerId: string;
      accept: boolean;
    }
  | {
      type: 'trade:update';
      tradeId: string;
      gold: number;
      items: InventoryItem[];
    }
  | {
      type: 'trade:ready';
      tradeId: string;
      ready: boolean;
    }
  | {
      type: 'trade:cancel';
      tradeId: string;
    }
  | {
      type: 'market:list';
      item: InventoryItem;
      price: number;
    }
  | {
      type: 'market:buy';
      listingId: string;
      buyerGold: number;
    }
  | {
      type: 'market:cancel';
      listingId: string;
    }
  | {
      type: 'market:claim';
    }
  | {
      type: 'weather:shift';
      kind?: WeatherKind;
    }
  | {
      type: 'chat:say';
      text: string;
    };

export type ServerToClientMsg =
  | { type: 'world:snapshot'; snapshot: RoomSnapshot }
  | { type: 'world:atlas_updated'; dungeonSites: DungeonSiteState[]; worldSpawns: CustomWorldSpawn[] }
  | { type: 'player:updated'; player: RemotePlayerState }
  | { type: 'player:left'; playerId: string }
  | { type: 'player:action_fx'; playerId: string; action: string; targetX?: number; targetZ?: number }
  | { type: 'enemies:tick'; enemies: LiveEnemyState[] }
  | { type: 'boss:phase'; enemyId: string; name: string; phase: 2 | 3 }
  | {
      type: 'enemy:attack';
      enemyId: string;
      targetPlayerId: string;
      baseDamage: number;
      isMagical: boolean;
      isBossSlam: boolean;
      attackKind?: 'MELEE' | 'SPELL' | 'BOSS_SLAM' | 'BOSS_NOVA' | 'BOSS_METEOR';
      x: number;
      z: number;
    }
  | { type: 'enemy:killed'; enemyId: string; isBoss: boolean; name: string; x: number; z: number; killerId: string }
  | { type: 'loot:spawned'; drop: WorldLootDrop }
  | { type: 'loot:removed'; lootId: string; pickerId: string }
  | { type: 'loot:granted'; drop: WorldLootDrop }
  | {
      type: 'dungeon:features';
      chests: DungeonChest[];
      traps: DungeonTrap[];
      switches: DungeonSwitch[];
      altars: DungeonAltar[];
      urns: DungeonUrn[];
      secretRevealed: boolean;
      sanctumUnlocked: boolean;
    }
  | {
      type: 'dungeon:feature_event';
      message: string;
      kind: 'GOOD' | 'WARN';
      x: number;
      z: number;
      skillKey?: string;
      damage?: number;
      healHp?: number;
      healMana?: number;
      healStam?: number;
      trapKind?: DungeonTrapKind;
    }
  | {
      type: 'dungeon:changed';
      dungeonId: DungeonSiteId;
      floor: number;
      dungeon: DungeonLayout;
      enemies: LiveEnemyState[];
      chests: DungeonChest[];
      traps: DungeonTrap[];
      switches: DungeonSwitch[];
      altars: DungeonAltar[];
      urns: DungeonUrn[];
      secretRevealed: boolean;
      sanctumUnlocked: boolean;
      bossDefeated: boolean;
    }
  | { type: 'player:revived'; targetPlayerId: string; byName: string }
  | { type: 'trade:incoming'; fromPlayerId: string; fromName: string }
  | { type: 'trade:state'; trade: TradeSessionState }
  | { type: 'trade:complete'; tradeId: string; partnerName: string; receivedGold: number; receivedItems: InventoryItem[]; sentGold: number; sentItemIds: string[] }
  | { type: 'trade:closed'; tradeId: string; reason: string }
  | { type: 'weather:updated'; weather: WeatherState }
  | { type: 'market:updated'; listings: MarketListing[]; history: MarketSaleRecord[] }
  | { type: 'market:listed'; listingId: string; consumedItemId: string; consumedQty: number }
  | { type: 'market:bought'; listingId: string; item: InventoryItem; paidGold: number; sellerName: string }
  | { type: 'market:cancelled'; listingId: string; item: InventoryItem }
  | { type: 'market:escrow'; escrowGold: number }
  | { type: 'market:claimed'; gold: number }
  | { type: 'market:error'; message: string }
  | { type: 'chat:msg'; message: ChatMessage };
