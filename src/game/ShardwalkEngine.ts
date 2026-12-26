import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  buildAllTownWorldInteractables,
  buildOverworldDungeonGates,
  buildWildernessNodes,
  isWalkableDungeonPoint,
  type DungeonAltar,
  type DungeonChest,
  type DungeonLayout,
  type DungeonSwitch,
  type DungeonTrap,
  type DungeonUrn,
  type TownInteractable,
  type ZoneId,
} from '../shared/dungeon';
import {
  DEFAULT_DUNGEON_ID,
  DEFAULT_TOWN_ID,
  INITIAL_DUNGEON_SITES,
  OVERWORLD_CAMPSITES,
  OVERWORLD_CHUNK_SIZE,
  OVERWORLD_HALF_X,
  OVERWORLD_HALF_Z,
  OVERWORLD_PLAYABLE_HALF_X,
  OVERWORLD_PLAYABLE_HALF_Z,
  OVERWORLD_STEEP_HILLS,
  OVERWORLD_VIEW_RADIUS,
  TOWN_WORLD_CENTER,
  WORLD_ROAD_SEGMENTS,
  WORLD_TOWNS,
  biomeFromWorldCoords,
  distanceToNearestRoad,
  getOverworldGroundHeight,
  getTownDef,
  getTownWorldSpawnPos,
  isOverworldPointBlocked,
  mapToWorldCoords,
  nearestTownForWorldCoords,
  resolveOverworldMove,
  type DungeonSiteId,
  type DungeonSiteState,
  type OverworldHillDef,
  type TownDef,
  type TownId,
} from '../shared/world';
import type { EnchantAuraRung, GearVisual, LiveEnemyState, RemotePlayerState, WorldLootDrop } from '../shared/protocol';
import type { SkillCategory } from '../shared/britannia';
import {
  CROPS,
  HOMESTEAD_TIERS,
  type DayPhase,
  type HomesteadState,
  type WeatherState,
} from '../shared/homestead';
import {
  applyHeroGearVisual,
  createAdventurerModel,
  createAlchemyStation,
  createArcaneObelisk,
  createBankChest,
  createCampsiteModel,
  createCitadelGate,
  createCookingHearth,
  createCreatureModel,
  createDungeonAltar,
  createDungeonPortal,
  createEnemyModel,
  createFloorTrap,
  createForgeStation,
  createHomesteadEstate,
  createHomesteadFurnitureMesh,
  createHomesteadPlotMesh,
  createLootDropMesh,
  createOakTree,
  createOreVein,
  createPineTree,
  createPracticeDummy,
  createProvisionerStall,
  createRelicUrn,
  createRunicSwitchPillar,
  createSanctumBarrierGate,
  createSecretRuneWall,
  createSteepHillModel,
  createTownCottage,
  createTownLantern,
  createTownNpcModel,
  createTreasureChest,
  createVirtueShrine,
  createAuctioneerStall,
  createBalancePillar,
  createPriestModel,
  createHerbPlant,
  createRepairWorkbench,
  createProfessionTrainer,
  type CreatureModelRefs,
  type EnemyModelRefs,
  type HeroModelRefs,
  type TownNpcModelRefs,
  type TownNpcRole,
} from './models';
import {
  CAMERA_PRESET_OPTIONS,
  type CameraPresetMode,
  type HeroMoveStyle,
} from '../shared/assetPlaces';
import {
  createLighthouseTower,
  createTownHouseVariant,
  createTownNoticeboard,
  createTownWatchtower,
  createTownWell,
  createWindmillTower,
  type TownHouseArchetype,
} from './townModels';
import { createProceduralTextures, type PixelSpellKind, type ProceduralTextureSet } from './textures';

export interface TownNpcClickData {
  id: string;
  role: TownNpcRole;
  name: string;
  title: string;
  townId: string;
  townName: string;
  x: number;
  z: number;
}

export interface HomesteadInteractEvent {
  kind: 'HEARTH' | 'BENCH' | 'STASH' | 'EXIT' | 'PLOT';
  plotIndex?: number;
}

export interface EngineCallbacks {
  onInteractTown: (item: TownInteractable) => void;
  onInteractNpc: (npc: TownNpcClickData) => void;
  onInteractHomestead?: (ev: HomesteadInteractEvent) => void;
  onWeatherLightning?: (intensity?: number) => void;
  onFootstep?: (surface: 'STONE' | 'GRASS' | 'WOOD' | 'DUNGEON' | 'WET') => void;
  onSelectEnemy: (enemyId: string) => void;
  onPickupLoot: (lootId: string) => void;
  onClickChest: (chestId: string) => void;
  onClickTrap: (trapId: string) => void;
  onClickSwitch: (switchId: string) => void;
  onClickAltar: (altarId: string) => void;
  onClickUrn: (urnId: string) => void;
  onTrapStepped: (trapId: string) => void;
  onCompanionAttack: (enemyId: string, species: string) => void;
  onClickRemotePlayer: (playerId: string) => void;
  onReturnPortal: () => void;
  onDescendPortal: () => void;
  onAutoSwing: (enemyId: string) => void;
  onRightClick: (worldX: number, worldZ: number, enemyId: string | null) => void;
  onPositionTick: (x: number, z: number, rotY: number) => void;
  onHoverLabel: (label: string | null, screenX: number, screenY: number) => void;
}

export type FloatingDamageType = 'PHYSICAL' | 'FIRE' | 'ARCANE' | 'NECRO' | 'POISON' | 'HOLY' | 'HEAL' | 'STATUS';

export interface FloatingTextOptions {
  damageType?: FloatingDamageType;
  isCrit?: boolean;
  color?: string;
  isSkillGain?: boolean;
  skillCategory?: SkillCategory;
}

export const SKILL_CATEGORY_THEMES: Record<
  SkillCategory,
  {
    name: string;
    textColor: string;
    glowColor: string;
    badgeBg: string;
    badgeBorder: string;
    badgeText: string;
    flareGradient: string;
    icon: string;
  }
> = {
  COMBAT: {
    name: 'Combat',
    textColor: '#FF8A65', // Fiery ember orange
    glowColor: 'rgba(255, 112, 67, 0.95)',
    badgeBg: 'rgba(183, 28, 28, 0.88)',
    badgeBorder: 'rgba(255, 138, 101, 0.75)',
    badgeText: '#FFCCBC',
    flareGradient:
      'radial-gradient(circle, rgba(255, 112, 67, 0.85) 0%, rgba(229, 57, 53, 0.48) 38%, rgba(255, 87, 34, 0.18) 65%, rgba(0, 0, 0, 0) 80%)',
    icon: '⚔️',
  },
  MAGIC: {
    name: 'Magic',
    textColor: '#D8B4FE', // Arcane celestial violet
    glowColor: 'rgba(168, 85, 247, 0.95)',
    badgeBg: 'rgba(88, 28, 135, 0.88)',
    badgeBorder: 'rgba(192, 132, 252, 0.8)',
    badgeText: '#F3E8FF',
    flareGradient:
      'radial-gradient(circle, rgba(192, 132, 252, 0.88) 0%, rgba(139, 92, 246, 0.52) 40%, rgba(59, 130, 246, 0.2) 68%, rgba(0, 0, 0, 0) 80%)',
    icon: '✨',
  },
  COMPANIONS: {
    name: 'Companions',
    textColor: '#6EE7B7', // Emerald / Jade spirit
    glowColor: 'rgba(52, 211, 153, 0.95)',
    badgeBg: 'rgba(6, 78, 59, 0.88)',
    badgeBorder: 'rgba(52, 211, 153, 0.8)',
    badgeText: '#D1FAE5',
    flareGradient:
      'radial-gradient(circle, rgba(52, 211, 153, 0.88) 0%, rgba(16, 185, 129, 0.5) 40%, rgba(5, 150, 105, 0.2) 68%, rgba(0, 0, 0, 0) 80%)',
    icon: '🐾',
  },
  WILDERNESS: {
    name: 'Wilderness',
    textColor: '#FDE047', // Sunlit gold / ranger amber
    glowColor: 'rgba(234, 179, 8, 0.95)',
    badgeBg: 'rgba(113, 63, 18, 0.88)',
    badgeBorder: 'rgba(250, 204, 21, 0.8)',
    badgeText: '#FEF08A',
    flareGradient:
      'radial-gradient(circle, rgba(250, 204, 21, 0.88) 0%, rgba(217, 119, 6, 0.5) 40%, rgba(180, 83, 9, 0.18) 68%, rgba(0, 0, 0, 0) 80%)',
    icon: '🌿',
  },
  TRADE: {
    name: 'Trade',
    textColor: '#FDBA74', // Molten bronze / forge copper
    glowColor: 'rgba(245, 158, 11, 0.95)',
    badgeBg: 'rgba(124, 45, 18, 0.88)',
    badgeBorder: 'rgba(249, 115, 22, 0.8)',
    badgeText: '#FFEDD5',
    flareGradient:
      'radial-gradient(circle, rgba(249, 115, 22, 0.88) 0%, rgba(217, 119, 6, 0.5) 40%, rgba(245, 158, 11, 0.2) 68%, rgba(0, 0, 0, 0) 80%)',
    icon: '⚒️',
  },
  THIEVERY: {
    name: 'Thievery',
    textColor: '#F472B6', // Shadow mauve / rogue magenta
    glowColor: 'rgba(236, 72, 153, 0.95)',
    badgeBg: 'rgba(131, 24, 67, 0.88)',
    badgeBorder: 'rgba(244, 114, 182, 0.8)',
    badgeText: '#FCE7F3',
    flareGradient:
      'radial-gradient(circle, rgba(244, 114, 182, 0.88) 0%, rgba(219, 39, 119, 0.5) 40%, rgba(157, 23, 77, 0.2) 68%, rgba(0, 0, 0, 0) 80%)',
    icon: '🗡️',
  },
};

export interface FloatingTextEvent {
  id: number;
  text: string;
  color: string;
  damageType: FloatingDamageType;
  isCrit: boolean;
  isSkillGain?: boolean;
  skillCategory?: SkillCategory;
  worldX: number;
  worldY: number;
  worldZ: number;
  vx: number;
  vy: number;
  vz: number;
  gravity: number;
  life: number;
  maxLife: number;
  flareEl?: HTMLElement | null;
}

export type HeroActionAnimKind = 'MELEE' | 'CLEAVE' | 'CAST' | 'HEAL' | 'DODGE';

interface HeroAnimState {
  walkPhase: number;
  actionTimer: number;
  actionDuration: number;
  actionKind: HeroActionAnimKind;
  hitFlinch: number;
  trailColorHex?: number;
  trailAccum?: number;
}

interface Particle {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  gravity: number;
  startScale?: number;
  rotSpeed?: number;
}

interface ScreenShockwave {
  el: HTMLDivElement;
  ringEl: HTMLDivElement;
  echoEl: HTMLDivElement;
  flashEl: HTMLDivElement;
  worldX: number;
  worldY: number;
  worldZ: number;
  life: number;
  maxLife: number;
  radiusPx: number;
  intensity: number;
}

interface ClickableEntry {
  proxy: THREE.Object3D;
  kind:
    | 'TOWN'
    | 'TOWN_NPC'
    | 'HOMESTEAD_PROP'
    | 'ENEMY'
    | 'LOOT'
    | 'CHEST'
    | 'TRAP'
    | 'SWITCH'
    | 'ALTAR'
    | 'URN'
    | 'PLAYER'
    | 'RETURN_PORTAL'
    | 'DESCEND_PORTAL';
  id: string;
  label: string;
  x: number;
  z: number;
}

interface EnemyVisual {
  id: string;
  zone: ZoneId;
  locationId: string;
  archetype: LiveEnemyState['archetype'];
  model: EnemyModelRefs;
  targetX: number;
  targetZ: number;
  targetRotY: number;
  lastHitAt: number;
  hitRecoil: number;
  walkPhase: number;
  windupUntil: number;
  windupKind: LiveEnemyState['windupKind'];
  hp: number;
  maxHp: number;
  isBoss: boolean;
  bossPhase: number;
  name: string;
  proxy: THREE.Mesh;
  hpBarEl: HTMLDivElement | null;
  hpFillEl: HTMLDivElement | null;
}

interface TownNpcEntry {
  id: string;
  refs: TownNpcModelRefs;
  name: string;
  title: string;
  tagEl: HTMLDivElement | null;
  badgeEl: HTMLSpanElement | null;
  proxy: THREE.Mesh;
  clickable: ClickableEntry;
  baseX: number;
  baseZ: number;
  baseRotY: number;
  patrolRadius: number;
  phase: number;
}

interface TownCreatureEntry {
  refs: CreatureModelRefs;
  kind: 'STAG' | 'WOLF' | 'BOAR' | 'BEAR';
  baseX: number;
  baseZ: number;
  phase: number;
}

interface DummySpring {
  pivot: THREE.Object3D;
  angle: number;
  vel: number;
}

interface OverworldChunkEntry {
  key: string;
  cx: number;
  cz: number;
  group: THREE.Group;
  clickables: ClickableEntry[];
  npcs: TownNpcEntry[];
  creatures: TownCreatureEntry[];
  dummies: Map<string, DummySpring>;
  groundMat?: THREE.MeshStandardMaterial;
  lanterns: { globeMat: THREE.MeshStandardMaterial; halo?: THREE.Sprite; worldX: number; worldZ: number }[];
  animatedProps: { obj: THREE.Object3D; kind: 'SAIL' | 'SIGN' | 'BEACON' | 'BANNER' }[];
  firefliesMesh: THREE.Points | null;
}

function hashChunkCoords(cx: number, cz: number): number {
  let h = (cx * 374761393 + cz * 668265263) ^ 0x9e3779b9;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return (h ^ (h >>> 16)) >>> 0;
}

function mulberry32Chunk(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function createSoftHaloTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
    grad.addColorStop(0.0, 'rgba(255, 240, 195, 0.92)');
    grad.addColorStop(0.26, 'rgba(255, 192, 102, 0.52)');
    grad.addColorStop(0.62, 'rgba(255, 140, 48, 0.14)');
    grad.addColorStop(1.0, 'rgba(255, 120, 30, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createRainRippleMaterial(tintHex = 0xcfe8ff): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uProgress: { value: 0 },
      uColor: { value: new THREE.Color(tintHex) },
      uOpacity: { value: 0.45 },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uProgress;
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec2 vUv;
      void main() {
        vec2 p = vUv - 0.5;
        float d = length(p) * 2.0;
        float r1 = smoothstep(0.07, 0.0, abs(d - uProgress * 0.92));
        float r2 = smoothstep(0.055, 0.0, abs(d - max(0.0, uProgress - 0.24) * 0.92)) * 0.65;
        float fade = (1.0 - uProgress) * (1.0 - smoothstep(0.85, 1.0, d));
        float alpha = (r1 + r2) * fade * uOpacity;
        if (alpha < 0.01) discard;
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
  });
}

interface EnchantRungSpec {
  primary: number;
  secondary: number;
  emissiveIntensity: number;
  weaponCount: number;
  armorCount: number;
  orbitSpeed: number;
  glowOpacity: number;
  glowScale: number;
  haloOpacity: number;
  isTwinHelix: boolean;
}

const ENCHANT_RUNG_PALETTE: Record<Exclude<EnchantAuraRung, 'NONE'>, EnchantRungSpec> = {
  MAGIC: {
    primary: 0x38bdf8,
    secondary: 0x7dd3fc,
    emissiveIntensity: 0.28,
    weaponCount: 10,
    armorCount: 8,
    orbitSpeed: 1.4,
    glowOpacity: 0.22,
    glowScale: 0.72,
    haloOpacity: 0,
    isTwinHelix: false,
  },
  RARE: {
    primary: 0xc4b5fd,
    secondary: 0x8b5cf6,
    emissiveIntensity: 0.52,
    weaponCount: 14,
    armorCount: 14,
    orbitSpeed: 1.85,
    glowOpacity: 0.36,
    glowScale: 0.9,
    haloOpacity: 0,
    isTwinHelix: false,
  },
  EPIC: {
    primary: 0xfb923c,
    secondary: 0xf97316,
    emissiveIntensity: 0.95,
    weaponCount: 22,
    armorCount: 24,
    orbitSpeed: 2.45,
    glowOpacity: 0.58,
    glowScale: 1.2,
    haloOpacity: 0.48,
    isTwinHelix: false,
  },
  LEGENDARY: {
    primary: 0xfacc15,
    secondary: 0xf59e0b,
    emissiveIntensity: 1.38,
    weaponCount: 28,
    armorCount: 34,
    orbitSpeed: 3.1,
    glowOpacity: 0.78,
    glowScale: 1.52,
    haloOpacity: 0.74,
    isTwinHelix: true,
  },
};

function createEnchantGroundHaloMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uPrimary: { value: new THREE.Color(0xfb923c) },
      uSecondary: { value: new THREE.Color(0xf97316) },
      uOpacity: { value: 0 },
      uLegendary: { value: 0 },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uPrimary;
      uniform vec3 uSecondary;
      uniform float uOpacity;
      uniform float uLegendary;
      varying vec2 vUv;
      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        float r = length(p);
        if (r > 1.0) discard;
        float a = atan(p.y, p.x);
        float outerRing = smoothstep(0.06, 0.0, abs(r - 0.86));
        float innerRing = smoothstep(0.05, 0.0, abs(r - 0.58)) * mix(0.28, 0.9, uLegendary);
        float runeTicks = step(0.45, sin(a * mix(6.0, 12.0, uLegendary) + uTime * 1.4)) * smoothstep(0.09, 0.0, abs(r - 0.72));
        float pulse = 0.82 + 0.18 * sin(uTime * 3.2 + r * 6.0);
        float softWash = smoothstep(1.0, 0.25, r) * 0.14;
        float mask = (outerRing + innerRing + runeTicks * 0.55 + softWash) * pulse;
        vec3 col = mix(uSecondary, uPrimary, outerRing + runeTicks * 0.5);
        float alpha = mask * uOpacity;
        if (alpha < 0.01) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
}

interface HeroEnchantAura {
  weaponPoints: THREE.Points;
  weaponPos: Float32Array;
  weaponMat: THREE.PointsMaterial;
  weaponPhases: Float32Array;
  weaponGlow: THREE.Sprite;
  weaponGlowMat: THREE.SpriteMaterial;
  armorPoints: THREE.Points;
  armorPos: Float32Array;
  armorMat: THREE.PointsMaterial;
  armorPhases: Float32Array;
  groundHalo: THREE.Mesh;
  groundHaloMat: THREE.ShaderMaterial;
  weaponRung: EnchantAuraRung;
  armorRung: EnchantAuraRung;
  weaponStyle: GearVisual['weaponStyle'];
  refs: HeroModelRefs;
}

const MAX_WEAPON_AURA_PTS = 28;
const MAX_ARMOR_AURA_PTS = 34;

function createHeroEnchantAura(
  refs: HeroModelRefs,
  haloTex: THREE.CanvasTexture | null,
  haloGeo: THREE.PlaneGeometry,
): HeroEnchantAura {
  const weaponPos = new Float32Array(MAX_WEAPON_AURA_PTS * 3);
  const weaponPhases = new Float32Array(MAX_WEAPON_AURA_PTS);
  for (let i = 0; i < MAX_WEAPON_AURA_PTS; i++) {
    weaponPhases[i] = i / MAX_WEAPON_AURA_PTS;
  }
  const wGeo = new THREE.BufferGeometry();
  wGeo.setAttribute('position', new THREE.BufferAttribute(weaponPos, 3));
  wGeo.setDrawRange(0, 0);
  const weaponMat = new THREE.PointsMaterial({
    color: 0xfb923c,
    size: 0.14,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const weaponPoints = new THREE.Points(wGeo, weaponMat);
  weaponPoints.visible = false;
  weaponPoints.frustumCulled = false;
  refs.rightArm.add(weaponPoints);

  const weaponGlowMat = new THREE.SpriteMaterial({
    map: haloTex || undefined,
    color: 0xfb923c,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const weaponGlow = new THREE.Sprite(weaponGlowMat);
  weaponGlow.position.set(0.05, -0.35, 0.45);
  weaponGlow.visible = false;
  refs.rightArm.add(weaponGlow);

  const armorPos = new Float32Array(MAX_ARMOR_AURA_PTS * 3);
  const armorPhases = new Float32Array(MAX_ARMOR_AURA_PTS);
  for (let i = 0; i < MAX_ARMOR_AURA_PTS; i++) {
    armorPhases[i] = i / MAX_ARMOR_AURA_PTS;
  }
  const aGeo = new THREE.BufferGeometry();
  aGeo.setAttribute('position', new THREE.BufferAttribute(armorPos, 3));
  aGeo.setDrawRange(0, 0);
  const armorMat = new THREE.PointsMaterial({
    color: 0xfb923c,
    size: 0.15,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const armorPoints = new THREE.Points(aGeo, armorMat);
  armorPoints.visible = false;
  armorPoints.frustumCulled = false;
  refs.root.add(armorPoints);

  const groundHaloMat = createEnchantGroundHaloMaterial();
  const groundHalo = new THREE.Mesh(haloGeo, groundHaloMat);
  groundHalo.position.set(0, 0.06, 0);
  groundHalo.visible = false;
  refs.root.add(groundHalo);

  return {
    weaponPoints,
    weaponPos,
    weaponMat,
    weaponPhases,
    weaponGlow,
    weaponGlowMat,
    armorPoints,
    armorPos,
    armorMat,
    armorPhases,
    groundHalo,
    groundHaloMat,
    weaponRung: 'NONE',
    armorRung: 'NONE',
    weaponStyle: 'SWORD',
    refs,
  };
}

function applyHeroEnchantVisual(aura: HeroEnchantAura, vis: GearVisual): void {
  const wRung: EnchantAuraRung = vis.weaponStyle === 'NONE' ? 'NONE' : (vis.weaponAuraRung ?? 'NONE');
  const aRung: EnchantAuraRung = vis.armorAuraRung ?? 'NONE';
  aura.weaponRung = wRung;
  aura.armorRung = aRung;
  aura.weaponStyle = vis.weaponStyle;

  if (wRung === 'NONE') {
    aura.weaponPoints.visible = false;
    aura.weaponGlow.visible = false;
    aura.refs.swordBlade.emissive.setHex(0x000000);
    aura.refs.swordBlade.emissiveIntensity = 0;
  } else {
    const spec = ENCHANT_RUNG_PALETTE[wRung];
    aura.weaponMat.color.setHex(spec.primary);
    aura.weaponMat.size = wRung === 'LEGENDARY' ? 0.17 : wRung === 'EPIC' ? 0.15 : 0.12;
    aura.weaponPoints.geometry.setDrawRange(0, spec.weaponCount);
    aura.weaponPoints.visible = true;
    aura.weaponGlowMat.color.setHex(spec.primary);
    aura.weaponGlow.visible = true;
    aura.refs.swordBlade.emissive.setHex(spec.primary);
    aura.refs.swordBlade.emissiveIntensity = spec.emissiveIntensity;
  }

  if (aRung === 'NONE') {
    aura.armorPoints.visible = false;
    aura.groundHalo.visible = false;
  } else {
    const spec = ENCHANT_RUNG_PALETTE[aRung];
    aura.armorMat.color.setHex(spec.primary);
    aura.armorMat.size = aRung === 'LEGENDARY' ? 0.165 : aRung === 'EPIC' ? 0.145 : 0.12;
    aura.armorPoints.geometry.setDrawRange(0, spec.armorCount);
    aura.armorPoints.visible = true;
    if (spec.haloOpacity > 0) {
      aura.groundHaloMat.uniforms.uPrimary.value.setHex(spec.primary);
      aura.groundHaloMat.uniforms.uSecondary.value.setHex(spec.secondary);
      aura.groundHaloMat.uniforms.uLegendary.value = spec.isTwinHelix ? 1 : 0;
      aura.groundHalo.visible = true;
    } else {
      aura.groundHalo.visible = false;
    }
  }
}

function updateHeroEnchantAura(aura: HeroEnchantAura, elapsed: number, ghostMode: boolean): void {
  if (ghostMode) {
    aura.weaponPoints.visible = false;
    aura.weaponGlow.visible = false;
    aura.armorPoints.visible = false;
    aura.groundHalo.visible = false;
    return;
  }

  if (aura.weaponRung !== 'NONE' && aura.weaponStyle !== 'NONE') {
    const spec = ENCHANT_RUNG_PALETTE[aura.weaponRung];
    aura.weaponPoints.visible = true;
    aura.weaponGlow.visible = true;

    const isStaff = aura.weaponStyle === 'STAFF';
    const isClaymore = aura.weaponStyle === 'CLAYMORE';
    const isDagger = aura.weaponStyle === 'DAGGER';
    const isBow = aura.weaponStyle === 'BOW';

    const baseZ = isStaff ? 0.08 : isBow ? 0.25 : isClaymore ? 0.52 : isDagger ? 0.34 : 0.44;
    const baseY = isStaff ? 0.35 : -0.35;
    const span = isStaff ? 0.65 : isClaymore ? 1.15 : isDagger ? 0.5 : isBow ? 0.95 : 0.85;
    const radBase = isStaff ? 0.26 : isBow ? 0.34 : 0.14;

    const arr = aura.weaponPos;
    const count = spec.weaponCount;
    for (let i = 0; i < count; i++) {
      const cyc = (aura.weaponPhases[i] + elapsed * (0.65 + (i % 3) * 0.14)) % 1;
      const ang = cyc * Math.PI * 2 * (spec.isTwinHelix ? 2.5 : 1.5) + i * 1.13 + elapsed * spec.orbitSpeed * 0.45;
      const r = radBase * (0.65 + 0.5 * Math.sin(cyc * Math.PI));
      const idx = i * 3;
      if (isStaff) {
        arr[idx] = Math.cos(ang) * r;
        arr[idx + 1] = baseY + cyc * span;
        arr[idx + 2] = baseZ + Math.sin(ang) * r;
      } else {
        arr[idx] = Math.cos(ang) * r;
        arr[idx + 1] = baseY + Math.sin(ang) * r;
        arr[idx + 2] = baseZ + cyc * span * 0.82 - span * 0.2;
      }
    }
    (aura.weaponPoints.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    const pulse = 0.86 + Math.sin(elapsed * spec.orbitSpeed * 2.1) * 0.16;
    aura.weaponMat.opacity = Math.min(0.95, 0.52 + spec.glowOpacity * 0.5) * pulse;
    aura.weaponGlow.position.set(0, isStaff ? 0.72 : -0.35, isStaff ? 0.08 : baseZ + span * 0.34);
    const gs = spec.glowScale * (0.9 + Math.sin(elapsed * 4.5) * 0.12);
    aura.weaponGlow.scale.set(gs, gs, 1);
    aura.weaponGlowMat.opacity = spec.glowOpacity * pulse;
    aura.refs.swordBlade.emissiveIntensity = spec.emissiveIntensity * (0.88 + Math.sin(elapsed * 3.8) * 0.18);
  }

  if (aura.armorRung !== 'NONE') {
    const spec = ENCHANT_RUNG_PALETTE[aura.armorRung];
    aura.armorPoints.visible = true;
    const arr = aura.armorPos;
    const count = spec.armorCount;
    for (let i = 0; i < count; i++) {
      const cyc = (aura.armorPhases[i] + elapsed * (0.34 + (i % 4) * 0.055)) % 1;
      const helixOffset = spec.isTwinHelix && i % 2 === 1 ? Math.PI : 0;
      const ang = cyc * Math.PI * 2 + elapsed * spec.orbitSpeed * 0.55 + helixOffset + i * (spec.isTwinHelix ? 0.55 : 1.05);
      const radius = (spec.isTwinHelix ? 0.72 : 0.66) + Math.sin(cyc * Math.PI) * 0.18;
      const idx = i * 3;
      arr[idx] = Math.cos(ang) * radius;
      arr[idx + 1] = 0.22 + cyc * 1.85;
      arr[idx + 2] = Math.sin(ang) * radius;
    }
    (aura.armorPoints.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    aura.armorMat.opacity = (spec.isTwinHelix ? 0.85 : 0.68) * (0.85 + Math.sin(elapsed * 3.0) * 0.15);

    if (spec.haloOpacity > 0) {
      aura.groundHalo.visible = true;
      aura.groundHaloMat.uniforms.uTime.value = elapsed;
      aura.groundHaloMat.uniforms.uOpacity.value = spec.haloOpacity;
      aura.groundHalo.rotation.y = elapsed * (spec.isTwinHelix ? 0.75 : 0.42);
      const hs = spec.isTwinHelix ? 1.12 + Math.sin(elapsed * 2.6) * 0.06 : 1.0 + Math.sin(elapsed * 2.2) * 0.04;
      aura.groundHalo.scale.setScalar(hs);
    } else {
      aura.groundHalo.visible = false;
    }
  }
}

function disposeHeroEnchantAura(aura: HeroEnchantAura): void {
  aura.refs.rightArm.remove(aura.weaponPoints, aura.weaponGlow);
  aura.refs.root.remove(aura.armorPoints, aura.groundHalo);
  aura.weaponPoints.geometry.dispose();
  aura.weaponMat.dispose();
  aura.weaponGlowMat.dispose();
  aura.armorPoints.geometry.dispose();
  aura.armorMat.dispose();
  aura.groundHaloMat.dispose();
}

const DAMAGE_COLORS: Record<FloatingDamageType, { normal: string; crit: string; glow: string }> = {
  PHYSICAL: { normal: '#F4EFE2', crit: '#FACC15', glow: 'rgba(250, 204, 21, 0.55)' },
  FIRE: { normal: '#FB923C', crit: '#FF6B2B', glow: 'rgba(255, 107, 43, 0.65)' },
  ARCANE: { normal: '#38BDF8', crit: '#7DD3FC', glow: 'rgba(56, 189, 248, 0.65)' },
  NECRO: { normal: '#C084FC', crit: '#E9D5FF', glow: 'rgba(168, 85, 247, 0.65)' },
  POISON: { normal: '#A3E635', crit: '#BEF264', glow: 'rgba(132, 204, 22, 0.65)' },
  HOLY: { normal: '#FEF08A', crit: '#FDE047', glow: 'rgba(253, 224, 71, 0.7)' },
  HEAL: { normal: '#4ADE80', crit: '#86EFAC', glow: 'rgba(74, 222, 128, 0.6)' },
  STATUS: { normal: '#93C5FD', crit: '#E0F2FE', glow: 'rgba(147, 197, 253, 0.55)' },
};

const _vec3 = new THREE.Vector3();
const _proj = new THREE.Vector3();

function detectSoftwareGl(): boolean {
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2') || c.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export class WaypointEngine {
  private container: HTMLElement;
  private floatLayer: HTMLElement | null;
  private callbacks: EngineCallbacks;
  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private textures: ProceduralTextureSet;

  private sunLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private torchLights: THREE.PointLight[] = [];

  private townGroup = new THREE.Group();
  private dungeonGroup = new THREE.Group();
  private homesteadGroup = new THREE.Group();
  private actorsGroup = new THREE.Group();
  private fxGroup = new THREE.Group();

  private selfHero: HeroModelRefs;
  private selfAura: HeroEnchantAura;
  private enchantHaloGeo = new THREE.PlaneGeometry(2.1, 2.1);
  private selfAnim: HeroAnimState = {
    walkPhase: 0,
    actionTimer: 0,
    actionDuration: 0.3,
    actionKind: 'MELEE',
    hitFlinch: 0,
  };
  private companionGroup = new THREE.Group();
  private companions: {
    refs: CreatureModelRefs;
    species: string;
    x: number;
    z: number;
    cd: number;
    pounce: number;
    walkPhase: number;
  }[] = [];
  private loadedChunks = new Map<string, OverworldChunkEntry>();
  private lastChunkX = Number.NaN;
  private lastChunkZ = Number.NaN;
  private chunkGroundGeo = new THREE.PlaneGeometry(OVERWORLD_CHUNK_SIZE, OVERWORLD_CHUNK_SIZE);
  private sharedPropsSet = new Set<THREE.BufferGeometry | THREE.Material>();
  private instGeos: {
    oakTrunk: THREE.BufferGeometry;
    oakCrown: THREE.BufferGeometry;
    pineTrunk: THREE.BufferGeometry;
    pineLow: THREE.BufferGeometry;
    pineMid: THREE.BufferGeometry;
    pineTop: THREE.BufferGeometry;
    shrub: THREE.BufferGeometry;
    rock: THREE.BufferGeometry;
    grass: THREE.BufferGeometry;
  };
  private instMats: {
    bark: THREE.MeshStandardMaterial;
    oakFoliage: THREE.MeshStandardMaterial;
    pineFoliage: THREE.MeshStandardMaterial;
    shrub: THREE.MeshStandardMaterial;
    rock: THREE.MeshStandardMaterial;
    grass: THREE.MeshStandardMaterial;
  };
  private townsByChunk = new Map<string, TownDef[]>();
  private wildNodesByChunk = new Map<string, TownInteractable[]>();
  private steepHillsByChunk = new Map<string, OverworldHillDef[]>();
  private roadSlicesByChunk = new Map<string, { x: number; z: number; len: number; rotY: number }[]>();
  private interactablesById = new Map<string, TownInteractable>();
  private overworldStaticInteractables: TownInteractable[] = [];
  private dungeonGateEntries: {
    site: DungeonSiteState;
    gate: TownInteractable;
    mesh: THREE.Group;
    proxy: THREE.Mesh;
    tagEl: HTMLDivElement | null;
  }[] = [];
  private overworldGatesGroup = new THREE.Group();
  private townLanternPool: THREE.PointLight[] = [];
  private remoteHeroes = new Map<
    string,
    {
      refs: HeroModelRefs;
      anim: HeroAnimState;
      tx: number;
      tz: number;
      trot: number;
      zone: ZoneId;
      townId: TownId;
      dungeonId: DungeonSiteId;
      name: string;
      ghost: boolean;
      moveStyle: HeroMoveStyle;
      aura: HeroEnchantAura;
      proxy: THREE.Mesh;
    }
  >();
  private enemyVisuals = new Map<string, EnemyVisual>();
  private lootVisuals = new Map<string, { mesh: THREE.Group; zone: ZoneId; locationId: string; proxy: THREE.Mesh }>();
  private chestVisuals = new Map<string, { data: DungeonChest; vis: ReturnType<typeof createTreasureChest>; proxy: THREE.Mesh }>();
  private trapVisuals = new Map<string, { data: DungeonTrap; vis: ReturnType<typeof createFloorTrap>; proxy: THREE.Mesh }>();
  private switchVisuals = new Map<string, { data: DungeonSwitch; vis: ReturnType<typeof createRunicSwitchPillar>; proxy: THREE.Mesh }>();
  private altarVisuals = new Map<string, { data: DungeonAltar; vis: ReturnType<typeof createDungeonAltar>; proxy: THREE.Mesh }>();
  private urnVisuals = new Map<string, { data: DungeonUrn; vis: ReturnType<typeof createRelicUrn>; proxy: THREE.Mesh }>();
  private sanctumBarrierMesh: THREE.Group | null = null;
  private sanctumUnlocked = false;
  private townNpcsById = new Map<string, TownNpcClickData>();
  private activeQuestStatus: 'NONE' | 'ACTIVE' | 'COMPLETE' = 'NONE';
  private secretWallMesh: THREE.Group | null = null;
  private secretRevealed = false;
  private timeMode: 'AUTO' | 'DAY' | 'DUSK' | 'NIGHT' = 'AUTO';
  private dayPhase = 0.16;

  private descendPortalMesh: THREE.Group | null = null;
  private groundClickPlane: THREE.Mesh;
  private moveMarker: THREE.Mesh;
  private targetRing: THREE.Mesh;
  private moveMarkerLife = 0;

  private particles: Particle[] = [];
  private particleGeo = new THREE.SphereGeometry(0.11, 6, 6);
  private trailSparkGeo = new THREE.OctahedronGeometry(0.09, 0);
  private particleMatCache = new Map<number, THREE.MeshBasicMaterial>();
  private projectiles: {
    mesh: THREE.Mesh;
    sprite?: THREE.Sprite;
    startX: number;
    startZ: number;
    endX: number;
    endZ: number;
    t: number;
    dur: number;
    colorHex: number;
    trailAccum: number;
  }[] = [];
  private blasts: {
    group: THREE.Group;
    sigilMesh: THREE.Mesh;
    sigilMat: THREE.ShaderMaterial;
    echoMesh: THREE.Mesh;
    echoMat: THREE.MeshBasicMaterial;
    particles: THREE.Points;
    particlesMat: THREE.ShaderMaterial;
    life: number;
    maxLife: number;
    targetScale: number;
    baseY: number;
    spinSpeed: number;
  }[] = [];
  private arcaneShockwaveGeo = new THREE.PlaneGeometry(2, 2);
  private blastEchoRingGeo = new THREE.RingGeometry(0.78, 0.96, 36);
  private spellSpritesFx: { sprite: THREE.Sprite; life: number; maxLife: number; baseScale: number }[] = [];
  private shockwaves: ScreenShockwave[] = [];
  private floatTexts: { el: HTMLDivElement; data: FloatingTextEvent }[] = [];
  private floatIdSeq = 1;

  // Pooled 3D Weather & Homestead & Weapon Trail state
  private homesteadClickables: ClickableEntry[] = [];
  private lastHomesteadSignature = '';
  private weatherState: WeatherState = {
    kind: 'CLEAR',
    intensity: 0.7,
    nextChangeAt: 0,
    forecast: 'OVERCAST',
  };
  private weatherPoints: THREE.Points;
  private weatherPositions: Float32Array;
  private weatherPointsMat: THREE.PointsMaterial;
  private rainLines: THREE.LineSegments;
  private rainPositions: Float32Array;
  private rainMat: THREE.LineBasicMaterial;
  private wetness = 0;
  private ripplePool: { mesh: THREE.Mesh; mat: THREE.ShaderMaterial; life: number; maxLife: number; active: boolean }[] = [];
  private rippleGeo = new THREE.PlaneGeometry(1.6, 1.6);
  private nextRippleAt = 0;
  private haloTex: THREE.CanvasTexture | null = null;
  private torchHalos: { sprite: THREE.Sprite; baseScale: number; phase: number }[] = [];
  private ambientEmbers: THREE.Points;
  private ambientEmberPos: Float32Array;
  private ambientEmberMat: THREE.PointsMaterial;
  private dungeonMotes: THREE.Points;
  private dungeonMotePos: Float32Array;
  private dungeonMoteMat: THREE.PointsMaterial;
  private townBirdsGroup = new THREE.Group();
  private townBirds: { root: THREE.Group; wingL: THREE.Mesh; wingR: THREE.Mesh; angle: number; radius: number; height: number; speed: number; phase: number }[] = [];
  private activeTouchPointers = new Map<number, { x: number; y: number }>();
  private lastPinchDist = 0;
  private footstepAccum = 0;
  private prefersReducedMotion = typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  private lightningFlash = 0;
  private nextLightningAt = 0;
  private pendingThunderAt = 0;
  private pendingThunderIntensity = 0.85;
  private weaponTrailMesh: THREE.Mesh;
  private weaponTrailMat: THREE.MeshBasicMaterial;
  private weaponTrailCoreMesh: THREE.Mesh;
  private weaponTrailCoreMat: THREE.MeshBasicMaterial;
  private weaponTrailTimer = 0;
  private weaponTrailDur = 0.24;
  private weaponTrailSpin = false;
  private weaponTrailBaseRot = 0;
  private castHaloMesh: THREE.Mesh;
  private castHaloMat: THREE.ShaderMaterial;
  private castHaloTimer = 0;
  private castHaloDur = 0.42;
  private castHaloX = 0;
  private castHaloZ = 0;

  private raycaster = new THREE.Raycaster();
  private pointerNdc = new THREE.Vector2();
  private keysHeld = new Set<string>();
  private lmbHeld = false;
  private rmbHeld = false;
  private rmbRepeatTimer = 0;
  private cursorWorldX = 0;
  private cursorWorldZ = 0;
  private joyX = 0;
  private joyZ = 0;

  private zone: ZoneId = 'TOWN';
  private townId: TownId = DEFAULT_TOWN_ID;
  private dungeonId: DungeonSiteId = DEFAULT_DUNGEON_ID;
  private dungeonLayout: DungeonLayout | null = null;
  private bossDefeated = false;
  private titleMode = true;
  private ghostMode = false;

  // Player kinematics
  private px = 0;
  private pz = 6;
  private protY = Math.PI;
  private moveTarget: { x: number; z: number } | null = null;
  private pendingInteract: ClickableEntry | null = null;
  private engagedEnemyId: string | null = null;
  private autoSwingTimer = 0;
  private syncTimer = 0;
  private lastTrapCheckAt = 0;

  // Player & Movement / Camera customization
  private selfMoveStyle: HeroMoveStyle = 'HEROIC_STRIDE';
  private cameraPreset: CameraPresetMode = 'CLASSIC';
  private cameraSmooth: 'SNAPPY' | 'CINEMATIC' = 'CINEMATIC';

  // Camera
  private camYaw = Math.PI * 0.25;
  private camDist = 20;
  private camTargetX = 0;
  private camTargetZ = 4;
  private camShake = 0;
  private hitstopTimer = 0;
  private draggingCam = false;
  private lastDragX = 0;

  private frameId = 0;
  private disposed = false;
  private lastFrameTime = performance.now();
  private elapsed = 0;
  private lastHoverCheck = 0;
  private hasActiveWater = false;

  constructor(
    container: HTMLElement,
    floatLayer: HTMLElement | null,
    callbacks: EngineCallbacks,
  ) {
    this.container = container;
    this.floatLayer = floatLayer;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareGl();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xc2dcf2);
    this.scene.fog = new THREE.Fog(0xc2dcf2, 34, 86);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const aspect = (container.clientWidth || window.innerWidth) / Math.max(1, container.clientHeight || window.innerHeight);
    this.camera = new THREE.PerspectiveCamera(32, aspect, 0.5, 160);

    this.textures = createProceduralTextures(this.renderer.capabilities.getMaxAnisotropy());

    // Lighting rig
    this.hemiLight = new THREE.HemisphereLight(0x9acbf5, 0x7c6242, 0.92);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xffe4b3, 1.85);
    this.sunLight.position.set(22, 36, 18);
    this.sunLight.castShadow = !this.isSoftwareGl;
    this.sunLight.shadow.mapSize.width = 1024;
    this.sunLight.shadow.mapSize.height = 1024;
    this.sunLight.shadow.camera.near = 5;
    this.sunLight.shadow.camera.far = 90;
    const d = 28;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.025;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    this.scene.add(this.townGroup, this.dungeonGroup, this.homesteadGroup, this.actorsGroup, this.fxGroup);
    this.homesteadGroup.visible = false;
    this.actorsGroup.add(this.companionGroup);

    // Pooled 3D weather precipitation particle buffer (zero per-frame allocations)
    const wCount = 540;
    this.weatherPositions = new Float32Array(wCount * 3);
    for (let i = 0; i < wCount; i++) {
      this.weatherPositions[i * 3] = (Math.random() - 0.5) * 44;
      this.weatherPositions[i * 3 + 1] = Math.random() * 18;
      this.weatherPositions[i * 3 + 2] = (Math.random() - 0.5) * 44;
    }
    const wGeo = new THREE.BufferGeometry();
    wGeo.setAttribute('position', new THREE.BufferAttribute(this.weatherPositions, 3));
    this.weatherPointsMat = new THREE.PointsMaterial({
      color: 0x93c5fd,
      size: 0.22,
      transparent: true,
      opacity: 0.58,
      depthWrite: false,
    });
    this.weatherPoints = new THREE.Points(wGeo, this.weatherPointsMat);
    this.weatherPoints.visible = false;
    this.weatherPoints.frustumCulled = false;
    this.fxGroup.add(this.weatherPoints);

    // Pooled directional slanted rain streaks (zero per-frame allocations)
    const rCount = 320;
    this.rainPositions = new Float32Array(rCount * 6);
    for (let i = 0; i < rCount; i++) {
      const rx = (Math.random() - 0.5) * 44;
      const ry = Math.random() * 19;
      const rz = (Math.random() - 0.5) * 44;
      const off = i * 6;
      this.rainPositions[off] = rx;
      this.rainPositions[off + 1] = ry;
      this.rainPositions[off + 2] = rz;
      this.rainPositions[off + 3] = rx - 0.14;
      this.rainPositions[off + 4] = ry - 0.95;
      this.rainPositions[off + 5] = rz - 0.05;
    }
    const rGeo = new THREE.BufferGeometry();
    rGeo.setAttribute('position', new THREE.BufferAttribute(this.rainPositions, 3));
    this.rainMat = new THREE.LineBasicMaterial({
      color: 0xaed4ff,
      transparent: true,
      opacity: 0.38,
      depthWrite: false,
    });
    this.rainLines = new THREE.LineSegments(rGeo, this.rainMat);
    this.rainLines.visible = false;
    this.rainLines.frustumCulled = false;
    this.fxGroup.add(this.rainLines);

    // Pooled GLSL raindrop & cave-drip ripple rings
    this.rippleGeo.rotateX(-Math.PI / 2);
    for (let i = 0; i < 12; i++) {
      const mat = createRainRippleMaterial(0xcfe8ff);
      const mesh = new THREE.Mesh(this.rippleGeo, mat);
      mesh.visible = false;
      this.fxGroup.add(mesh);
      this.ripplePool.push({ mesh, mat, life: 0, maxLife: 0.85, active: false });
    }

    // Soft additive halo glow sprite texture for lanterns & dungeon torches
    this.haloTex = createSoftHaloTexture();

    // Ambient warm hearth/chimney embers & wisps in towns/homestead
    const eCount = 72;
    this.ambientEmberPos = new Float32Array(eCount * 3);
    for (let i = 0; i < eCount; i++) {
      this.ambientEmberPos[i * 3] = (Math.random() - 0.5) * 38;
      this.ambientEmberPos[i * 3 + 1] = 0.6 + Math.random() * 8;
      this.ambientEmberPos[i * 3 + 2] = (Math.random() - 0.5) * 38;
    }
    const eGeo = new THREE.BufferGeometry();
    eGeo.setAttribute('position', new THREE.BufferAttribute(this.ambientEmberPos, 3));
    this.ambientEmberMat = new THREE.PointsMaterial({
      color: 0xffb36b,
      size: 0.2,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.ambientEmbers = new THREE.Points(eGeo, this.ambientEmberMat);
    this.ambientEmbers.frustumCulled = false;
    this.fxGroup.add(this.ambientEmbers);

    // Floating dungeon dust motes & luminescent cavern spores
    const dCount = 140;
    this.dungeonMotePos = new Float32Array(dCount * 3);
    for (let i = 0; i < dCount; i++) {
      this.dungeonMotePos[i * 3] = (Math.random() - 0.5) * 42;
      this.dungeonMotePos[i * 3 + 1] = 0.5 + Math.random() * 5.2;
      this.dungeonMotePos[i * 3 + 2] = (Math.random() - 0.5) * 42;
    }
    const dGeo = new THREE.BufferGeometry();
    dGeo.setAttribute('position', new THREE.BufferAttribute(this.dungeonMotePos, 3));
    this.dungeonMoteMat = new THREE.PointsMaterial({
      color: 0xd9e8ff,
      size: 0.16,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.dungeonMotes = new THREE.Points(dGeo, this.dungeonMoteMat);
    this.dungeonMotes.visible = false;
    this.dungeonMotes.frustumCulled = false;
    this.fxGroup.add(this.dungeonMotes);

    // Small circling flock of low-poly birds soaring above town roofs
    const birdBodyMat = new THREE.MeshBasicMaterial({ color: 0x202634 });
    const wingGeo = new THREE.BoxGeometry(0.46, 0.04, 0.2);
    const bodyGeo = new THREE.ConeGeometry(0.08, 0.34, 4);
    bodyGeo.rotateX(Math.PI / 2);
    for (let i = 0; i < 6; i++) {
      const root = new THREE.Group();
      const body = new THREE.Mesh(bodyGeo, birdBodyMat);
      const wingL = new THREE.Mesh(wingGeo, birdBodyMat);
      wingL.position.set(-0.22, 0, 0);
      const wingR = new THREE.Mesh(wingGeo, birdBodyMat);
      wingR.position.set(0.22, 0, 0);
      root.add(body, wingL, wingR);
      this.townBirdsGroup.add(root);
      this.townBirds.push({
        root,
        wingL,
        wingR,
        angle: (i / 6) * Math.PI * 2,
        radius: 11 + (i % 3) * 5.2,
        height: 11.5 + (i % 3) * 2.1,
        speed: 0.22 + (i % 3) * 0.05,
        phase: i * 1.17,
      });
    }
    this.fxGroup.add(this.townBirdsGroup);

    // Reusable curved Weapon Swing Trail arc + hot inner core flash
    const trailGeo = new THREE.RingGeometry(0.95, 2.35, 24, 1, -Math.PI * 0.48, Math.PI * 0.96);
    this.weaponTrailMat = new THREE.MeshBasicMaterial({
      map: this.textures.weaponTrail,
      color: 0xf4cf76,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.weaponTrailMesh = new THREE.Mesh(trailGeo, this.weaponTrailMat);
    this.weaponTrailMesh.rotation.x = -Math.PI / 2;
    this.weaponTrailMesh.visible = false;
    this.fxGroup.add(this.weaponTrailMesh);

    const trailCoreGeo = new THREE.RingGeometry(1.52, 2.15, 24, 1, -Math.PI * 0.34, Math.PI * 0.68);
    this.weaponTrailCoreMat = new THREE.MeshBasicMaterial({
      map: this.textures.weaponTrail,
      color: 0xffffff,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.weaponTrailCoreMesh = new THREE.Mesh(trailCoreGeo, this.weaponTrailCoreMat);
    this.weaponTrailCoreMesh.rotation.x = -Math.PI / 2;
    this.weaponTrailCoreMesh.visible = false;
    this.fxGroup.add(this.weaponTrailCoreMesh);

    // Reusable procedural arcane spellcasting ground halo
    this.castHaloMat = this.createArcaneShockwaveMaterial(0x60a5fa, 0.7);
    this.castHaloMesh = new THREE.Mesh(this.arcaneShockwaveGeo, this.castHaloMat);
    this.castHaloMesh.rotation.x = -Math.PI / 2;
    this.castHaloMesh.visible = false;
    this.fxGroup.add(this.castHaloMesh);

    // Initialize player in starting town's real open-world coordinates
    const initialPos = getTownWorldSpawnPos(this.townId);
    this.px = initialPos.x;
    this.pz = initialPos.z;
    this.camTargetX = this.px;
    this.camTargetZ = this.pz;

    // Self hero & enchanted gear aura
    this.enchantHaloGeo.rotateX(-Math.PI / 2);
    this.selfHero = createAdventurerModel('#2b4f8c', this.textures.contactShadow, true);
    this.selfHero.root.position.set(this.px, 0, this.pz);
    this.selfAura = createHeroEnchantAura(this.selfHero, this.haloTex, this.enchantHaloGeo);
    this.actorsGroup.add(this.selfHero.root);

    // Dynamic ground click plane follows hero in overworld
    this.groundClickPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(180, 180),
      new THREE.MeshBasicMaterial({ visible: false }),
    );
    this.groundClickPlane.rotation.x = -Math.PI / 2;
    this.groundClickPlane.position.set(this.px, 0.02, this.pz);
    this.scene.add(this.groundClickPlane);

    // Click-to-move decal ring
    this.moveMarker = new THREE.Mesh(
      new THREE.RingGeometry(0.28, 0.45, 24),
      new THREE.MeshBasicMaterial({
        color: 0xf4cf76,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      }),
    );
    this.moveMarker.rotation.x = -Math.PI / 2;
    this.moveMarker.position.y = 0.05;
    this.fxGroup.add(this.moveMarker);

    this.targetRing = new THREE.Mesh(
      new THREE.RingGeometry(0.95, 1.18, 28),
      new THREE.MeshBasicMaterial({
        color: 0xf87171,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.78,
        depthWrite: false,
      }),
    );
    this.targetRing.rotation.x = -Math.PI / 2;
    this.targetRing.position.y = 0.07;
    this.targetRing.visible = false;
    this.fxGroup.add(this.targetRing);

    // Reusable town lantern point-light pool (moves smoothly to nearest 4 lanterns)
    for (let i = 0; i < 4; i++) {
      const pl = new THREE.PointLight(0xffad52, 0, 15, 1.6);
      pl.position.set(this.px, -20, this.pz);
      this.townGroup.add(pl);
      this.townLanternPool.push(pl);
    }
    this.townGroup.add(this.overworldGatesGroup);

    // Shared instanced geometries & materials for dense open-world trees, shrubs, rocks & grass
    const oakTrunk = new THREE.CylinderGeometry(0.18, 0.28, 2.2, 6);
    oakTrunk.translate(0, 1.1, 0);
    const oakCrown = new THREE.DodecahedronGeometry(1.45, 1);
    oakCrown.translate(0, 2.95, 0);

    const pineTrunk = new THREE.CylinderGeometry(0.15, 0.24, 2.0, 6);
    pineTrunk.translate(0, 1.0, 0);
    const pineLow = new THREE.ConeGeometry(1.45, 2.2, 7);
    pineLow.translate(0, 2.3, 0);
    const pineMid = new THREE.ConeGeometry(1.12, 2.0, 7);
    pineMid.translate(0, 3.35, 0);
    const pineTop = new THREE.ConeGeometry(0.76, 1.7, 7);
    pineTop.translate(0, 4.35, 0);

    const shrub = new THREE.DodecahedronGeometry(0.65, 1);
    shrub.scale(1.25, 0.78, 1.15);
    shrub.translate(0, 0.36, 0);

    const rock = new THREE.DodecahedronGeometry(0.82, 0);
    rock.scale(1.25, 0.72, 1.05);
    rock.translate(0, 0.32, 0);

    const grass = new THREE.ConeGeometry(0.24, 0.58, 4);
    grass.translate(0, 0.26, 0);

    this.instGeos = { oakTrunk, oakCrown, pineTrunk, pineLow, pineMid, pineTop, shrub, rock, grass };
    this.instMats = {
      bark: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.92 }),
      oakFoliage: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 }),
      pineFoliage: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.86 }),
      shrub: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.88 }),
      rock: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.93 }),
      grass: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 }),
    };
    this.sharedPropsSet.add(this.chunkGroundGeo);
    for (const g of Object.values(this.instGeos)) this.sharedPropsSet.add(g);
    for (const m of Object.values(this.instMats)) this.sharedPropsSet.add(m);

    this.indexOverworldContent();
    this.syncDungeonSites(INITIAL_DUNGEON_SITES);
    this.updateOverworldChunks(true);
    this.applyZoneVisuals('TOWN');
    this.bindEvents();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.lastFrameTime = performance.now();
    this.tick();
  }

  private groundYAt(x: number, z: number): number {
    return this.zone === 'TOWN' ? getOverworldGroundHeight(x, z) : 0;
  }

  private indexOverworldContent(): void {
    const townInteractables = buildAllTownWorldInteractables();
    const wildNodes = buildWildernessNodes();
    this.overworldStaticInteractables = [...townInteractables, ...wildNodes];

    for (const town of WORLD_TOWNS) {
      const center = TOWN_WORLD_CENTER[town.id];
      const cx = Math.floor(center.x / OVERWORLD_CHUNK_SIZE);
      const cz = Math.floor(center.z / OVERWORLD_CHUNK_SIZE);
      const key = `${cx},${cz}`;
      const bucket = this.townsByChunk.get(key) || [];
      bucket.push(town);
      this.townsByChunk.set(key, bucket);
    }

    // Bucket standalone wilderness nodes (non-town items) by chunk
    for (const item of wildNodes) {
      const cx = Math.floor(item.x / OVERWORLD_CHUNK_SIZE);
      const cz = Math.floor(item.z / OVERWORLD_CHUNK_SIZE);
      const key = `${cx},${cz}`;
      const bucket = this.wildNodesByChunk.get(key) || [];
      bucket.push(item);
      this.wildNodesByChunk.set(key, bucket);
    }

    // Bucket steep impassable cliffs/hills by their center chunk
    for (const sh of OVERWORLD_STEEP_HILLS) {
      const cx = Math.floor(sh.x / OVERWORLD_CHUNK_SIZE);
      const cz = Math.floor(sh.z / OVERWORLD_CHUNK_SIZE);
      const key = `${cx},${cz}`;
      const bucket = this.steepHillsByChunk.get(key) || [];
      bucket.push(sh);
      this.steepHillsByChunk.set(key, bucket);
    }

    // Slice connecting roads into 14m strips indexed by chunk
    for (const seg of WORLD_ROAD_SEGMENTS) {
      const dx = seg.x2 - seg.x1;
      const dz = seg.z2 - seg.z1;
      const len = Math.hypot(dx, dz);
      const rotY = Math.atan2(dx, dz);
      const steps = Math.max(1, Math.ceil(len / 14));
      const sliceLen = len / steps + 0.6;
      for (let i = 0; i < steps; i++) {
        const t = (i + 0.5) / steps;
        const mx = seg.x1 + dx * t;
        const mz = seg.z1 + dz * t;
        // Skip interior town plaza radius so plaza stays crisp
        if (Math.hypot(mx - seg.x1, mz - seg.z1) < 13 || Math.hypot(mx - seg.x2, mz - seg.z2) < 13) continue;
        const cx = Math.floor(mx / OVERWORLD_CHUNK_SIZE);
        const cz = Math.floor(mz / OVERWORLD_CHUNK_SIZE);
        const key = `${cx},${cz}`;
        const bucket = this.roadSlicesByChunk.get(key) || [];
        bucket.push({ x: mx, z: mz, len: sliceLen, rotY });
        this.roadSlicesByChunk.set(key, bucket);
      }
    }
  }

  public syncDungeonSites(sites: DungeonSiteState[]): void {
    // Rebuild gate interactables lookup
    const gates = buildOverworldDungeonGates(sites);
    this.interactablesById.clear();
    for (const item of this.overworldStaticInteractables) {
      this.interactablesById.set(item.id, item);
    }
    for (const g of gates) {
      this.interactablesById.set(g.id, g);
    }

    for (const prev of this.dungeonGateEntries) {
      this.overworldGatesGroup.remove(prev.mesh, prev.proxy);
      prev.tagEl?.remove();
    }
    this.dungeonGateEntries = [];

    for (const site of sites) {
      const gate = gates.find((g) => g.dungeonId === site.id);
      if (!gate) continue;
      const pos = mapToWorldCoords(site.mapX, site.mapY);
      const gy = getOverworldGroundHeight(pos.x, pos.z);
      const mesh = createDungeonPortal(this.textures.contactShadow, site.themeColors.torchHex);
      mesh.position.set(pos.x, gy, pos.z);
      const proxy = new THREE.Mesh(
        new THREE.CylinderGeometry(gate.radius, gate.radius, 3.4, 10),
        new THREE.MeshBasicMaterial({ visible: false }),
      );
      proxy.position.set(pos.x, gy + 1.7, pos.z);
      this.overworldGatesGroup.add(mesh, proxy);

      let tagEl: HTMLDivElement | null = null;
      if (this.floatLayer) {
        tagEl = document.createElement('div');
        tagEl.style.position = 'absolute';
        tagEl.style.transform = 'translate(-50%, -100%)';
        tagEl.style.pointerEvents = 'none';
        tagEl.style.textAlign = 'center';
        tagEl.style.padding = '3px 8px';
        tagEl.style.borderRadius = '6px';
        tagEl.style.background = 'rgba(20, 14, 28, 0.86)';
        tagEl.style.border = '1px solid rgba(192, 132, 252, 0.55)';
        tagEl.style.whiteSpace = 'nowrap';
        tagEl.style.lineHeight = '1.15';
        tagEl.style.display = 'none';
        const title = document.createElement('div');
        title.textContent = site.name;
        title.style.fontSize = '11px';
        title.style.fontWeight = '700';
        title.style.color = '#E9D5FF';
        const sub = document.createElement('div');
        sub.textContent = `Tier ${site.tier} · Floor ${site.floor} Dungeon`;
        sub.style.fontSize = '9.5px';
        sub.style.color = '#C084FC';
        tagEl.appendChild(title);
        tagEl.appendChild(sub);
        this.floatLayer.appendChild(tagEl);
      }

      this.dungeonGateEntries.push({ site, gate, mesh, proxy, tagEl });
    }
  }

  public setTown(townId: TownId, resetHeroPos = true): void {
    this.townId = townId;
    this.engagedEnemyId = null;
    this.moveTarget = null;
    this.pendingInteract = null;
    if (resetHeroPos && this.zone === 'TOWN') {
      const spawn = getTownWorldSpawnPos(townId);
      this.px = spawn.x;
      this.pz = spawn.z;
      this.selfHero.root.position.set(this.px, 0, this.pz);
      this.camTargetX = this.px;
      this.camTargetZ = this.pz;
      this.groundClickPlane.position.set(this.px, 0.02, this.pz);
      this.updateOverworldChunks(true);
    }
    this.applyZoneVisuals(this.zone);
    this.callbacks.onPositionTick(this.px, this.pz, this.protY);
  }

  public setOverworldPosition(x: number, z: number): void {
    this.zone = 'TOWN';
    this.engagedEnemyId = null;
    this.moveTarget = null;
    this.pendingInteract = null;
    this.px = THREE.MathUtils.clamp(x, -OVERWORLD_PLAYABLE_HALF_X, OVERWORLD_PLAYABLE_HALF_X);
    this.pz = THREE.MathUtils.clamp(z, -OVERWORLD_PLAYABLE_HALF_Z, OVERWORLD_PLAYABLE_HALF_Z);
    this.townId = nearestTownForWorldCoords(this.px, this.pz).town.id;
    this.selfHero.root.position.set(this.px, 0, this.pz);
    this.camTargetX = this.px;
    this.camTargetZ = this.pz;
    this.groundClickPlane.position.set(this.px, 0.02, this.pz);
    this.updateOverworldChunks(true);
    this.applyZoneVisuals('TOWN');
    this.callbacks.onPositionTick(this.px, this.pz, this.protY);
  }

  private buildInteractableMesh(item: TownInteractable, treeKind: 'OAK' | 'PINE'): THREE.Group {
    const makeTree = (scale: number) =>
      treeKind === 'PINE'
        ? createPineTree(this.textures.contactShadow, scale)
        : createOakTree(this.textures.contactShadow, scale);

    if (item.kind === 'DUMMY') return createPracticeDummy(this.textures.contactShadow);
    if (item.kind === 'OBELISK') return createArcaneObelisk(this.textures.contactShadow);
    if (item.kind === 'ORE') return createOreVein(this.textures.contactShadow);
    if (item.kind === 'TREE') return makeTree(1.08);
    if (item.kind === 'FORGE') return createForgeStation(this.textures.contactShadow);
    if (item.kind === 'HEARTH') return createCookingHearth(this.textures.contactShadow);
    if (item.kind === 'VENDOR') return createProvisionerStall(this.textures.contactShadow);
    if (item.kind === 'ALCHEMY') return createAlchemyStation(this.textures.contactShadow);
    if (item.kind === 'BANK') return createBankChest(this.textures.contactShadow);
    if (item.kind === 'PORTAL') return createDungeonPortal(this.textures.contactShadow, 0x4f8bff);
    if (item.kind === 'SHRINE_COMPASSION') return createVirtueShrine(0xef4444, this.textures.contactShadow);
    if (item.kind === 'SHRINE_HONESTY') return createVirtueShrine(0x3b82f6, this.textures.contactShadow);
    if (item.kind === 'SHRINE_VALOR') return createVirtueShrine(0xf59e0b, this.textures.contactShadow);
    if (item.kind === 'SHRINE_SACRIFICE') return createVirtueShrine(0x10b981, this.textures.contactShadow);
    if (item.kind === 'CREATURE_STAG') return createCreatureModel('STAG', this.textures.contactShadow).root;
    if (item.kind === 'CREATURE_WOLF') return createCreatureModel('WOLF', this.textures.contactShadow).root;
    if (item.kind === 'CREATURE_BOAR') return createCreatureModel('BOAR', this.textures.contactShadow).root;
    if (item.kind === 'CREATURE_BEAR') return createCreatureModel('BEAR', this.textures.contactShadow).root;
    if (item.kind === 'CAMP_WAYFARER') return createCampsiteModel('WAYFARER', this.textures.contactShadow);
    if (item.kind === 'CAMP_BANDIT') return createCampsiteModel('BANDIT', this.textures.contactShadow);
    if (item.kind === 'AUCTIONEER') return createAuctioneerStall(this.textures.contactShadow);
    if (item.kind === 'REPAIR') return createRepairWorkbench(this.textures.contactShadow);
    if (item.kind === 'BALANCE_PILLAR') return createBalancePillar(this.textures.contactShadow);
    if (item.kind === 'PROFESSION_TRAINER') return createProfessionTrainer(this.textures.contactShadow);
    if (item.kind === 'HERB_PLANT') return createHerbPlant(this.textures.contactShadow);
    if (item.kind === 'PRIEST') return createPriestModel(this.textures.contactShadow);

    const g = new THREE.Group();
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.9, 1.25, 24),
      new THREE.MeshBasicMaterial({ color: 0xbce8ff, transparent: true, opacity: 0.7, side: THREE.DoubleSide }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.08;
    ring.name = 'spin_halo';
    g.add(ring);
    return g;
  }

  private createOverworldChunk(cx: number, cz: number): OverworldChunkEntry {
    const key = `${cx},${cz}`;
    const group = new THREE.Group();
    const centerX = (cx + 0.5) * OVERWORLD_CHUNK_SIZE;
    const centerZ = (cz + 0.5) * OVERWORLD_CHUNK_SIZE;
    const rng = mulberry32Chunk(hashChunkCoords(cx, cz));
    const bio = biomeFromWorldCoords(centerX, centerZ);

    const entry: OverworldChunkEntry = {
      key,
      cx,
      cz,
      group,
      clickables: [],
      npcs: [],
      creatures: [],
      dummies: new Map(),
      lanterns: [],
      animatedProps: [],
      firefliesMesh: null,
    };

    const isOuterSea =
      Math.abs(centerX) > OVERWORLD_HALF_X + 12 ||
      Math.abs(centerZ) > OVERWORLD_HALF_Z + 12;

    if (isOuterSea) {
      const seaMat = new THREE.MeshStandardMaterial({
        map: this.textures.water,
        color: 0x2f688a,
        roughness: 0.22,
        metalness: 0.25,
      });
      const sea = new THREE.Mesh(this.chunkGroundGeo, seaMat);
      sea.rotation.x = -Math.PI / 2;
      sea.position.set(centerX, -0.06, centerZ);
      group.add(sea);
      this.hasActiveWater = true;
      this.townGroup.add(group);
      return entry;
    }

    // 1. Subdivided Undulating Biome Terrain Tile (gentle rolling hills & valleys)
    const shadeFactor = 0.94 + rng() * 0.12;
    const tileColor = new THREE.Color(bio.groundHex).multiplyScalar(shadeFactor);
    const groundMat = new THREE.MeshStandardMaterial({
      map: this.textures.grass,
      color: tileColor,
      roughness: 0.94,
      metalness: 0,
    });
    const terrainGeo = new THREE.PlaneGeometry(OVERWORLD_CHUNK_SIZE, OVERWORLD_CHUNK_SIZE, 12, 12);
    terrainGeo.rotateX(-Math.PI / 2);
    const posAttr = terrainGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < posAttr.count; i++) {
      const lx = posAttr.getX(i);
      const lz = posAttr.getZ(i);
      posAttr.setY(i, getOverworldGroundHeight(centerX + lx, centerZ + lz));
    }
    terrainGeo.computeVertexNormals();
    const groundMesh = new THREE.Mesh(terrainGeo, groundMat);
    groundMesh.position.set(centerX, 0, centerZ);
    groundMesh.receiveShadow = true;
    group.add(groundMesh);
    entry.groundMat = groundMat;

    // Subtle Highland / Coastal Ridge Stones near map edges
    if (Math.abs(centerX) > OVERWORLD_PLAYABLE_HALF_X - 18 || Math.abs(centerZ) > OVERWORLD_PLAYABLE_HALF_Z - 18) {
      const ridgeMat = new THREE.MeshStandardMaterial({ color: 0x5c6068, roughness: 0.92 });
      for (let r = 0; r < 4; r++) {
        const rx = centerX + (rng() - 0.5) * 38;
        const rz = centerZ + (rng() - 0.5) * 38;
        const gy = getOverworldGroundHeight(rx, rz);
        const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(1.8 + rng() * 2.1, 0), ridgeMat);
        rock.position.set(rx, gy + 1.1, rz);
        rock.scale.set(1.3, 0.8 + rng() * 0.8, 1.2);
        rock.rotation.y = rng() * Math.PI * 2;
        rock.receiveShadow = true;
        group.add(rock);
      }
    }

    // 1b. Impassable Steep Hills / Crag Cliffs (players & monsters must route around)
    const steepHills = this.steepHillsByChunk.get(key) || [];
    steepHills.forEach((sh, shIdx) => {
      const hillMesh = createSteepHillModel(
        sh.radiusX,
        sh.radiusZ,
        sh.rotY,
        sh.height,
        bio.groundHex,
        sh.treeKind,
        cx * 31 + cz * 17 + shIdx,
      );
      hillMesh.position.set(sh.x, getOverworldGroundHeight(sh.x, sh.z) * 0.45, sh.z);
      group.add(hillMesh);
    });

    // 2. Road Ribbons crossing this chunk
    const roads = this.roadSlicesByChunk.get(key) || [];
    if (roads.length > 0) {
      const roadMat = new THREE.MeshStandardMaterial({
        map: this.textures.cobble,
        color: 0x8b7e6d,
        roughness: 0.9,
      });
      for (const slice of roads) {
        const strip = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.03, slice.len), roadMat);
        strip.position.set(slice.x, getOverworldGroundHeight(slice.x, slice.z) + 0.012, slice.z);
        strip.rotation.y = slice.rotY;
        strip.receiveShadow = true;
        group.add(strip);
      }
    }

    // 3. Towns situated inside this chunk
    const townsHere = this.townsByChunk.get(key) || [];
    for (const town of townsHere) {
      const tc = TOWN_WORLD_CENTER[town.id];
      const { palette } = town;
      const makeTownTree = (scale: number) =>
        palette.treeKind === 'PINE'
          ? createPineTree(this.textures.contactShadow, scale)
          : createOakTree(this.textures.contactShadow, scale);

      const plaza = new THREE.Mesh(
        new THREE.BoxGeometry(24, 0.06, 22),
        new THREE.MeshStandardMaterial({
          map: this.textures.cobble,
          color: palette.plazaHex,
          roughness: 0.88,
          metalness: 0.02,
          polygonOffset: true,
          polygonOffsetFactor: -1,
          polygonOffsetUnits: -1,
        }),
      );
      plaza.position.set(tc.x, 0.015, tc.z + 2);
      plaza.receiveShadow = true;
      group.add(plaza);

      const northRoad = new THREE.Mesh(
        new THREE.BoxGeometry(5.5, 0.05, 16),
        new THREE.MeshStandardMaterial({ map: this.textures.cobble, color: palette.plazaHex, roughness: 0.88 }),
      );
      northRoad.position.set(tc.x, 0.012, tc.z - 11);
      northRoad.receiveShadow = true;
      group.add(northRoad);

      if (palette.waterSide !== 'NONE') {
        const waterMat = new THREE.MeshStandardMaterial({
          map: this.textures.water,
          roughness: 0.18,
          metalness: 0.25,
        });
        const wx = palette.waterSide === 'WEST' ? -18.0 : palette.waterSide === 'SOUTH' ? 12.5 : 17.5;
        const wz = palette.waterSide === 'SOUTH' ? 18.0 : -13.5;
        const water = new THREE.Mesh(new THREE.CircleGeometry(7.6, 28), waterMat);
        water.rotation.x = -Math.PI / 2;
        water.position.set(tc.x + wx, 0.04, tc.z + wz);
        group.add(water);
        this.hasActiveWater = true;

        const dock = new THREE.Mesh(
          new THREE.BoxGeometry(4.2, 0.22, 1.8),
          new THREE.MeshStandardMaterial({ map: this.textures.wood, roughness: 0.86 }),
        );
        dock.position.set(
          tc.x + (palette.waterSide === 'WEST' ? -14.2 : palette.waterSide === 'SOUTH' ? 11.2 : 14.0),
          0.14,
          tc.z + (palette.waterSide === 'SOUTH' ? 14.5 : -12.0),
        );
        dock.rotation.y = palette.waterSide === 'WEST' ? 0.35 : -0.35;
        dock.receiveShadow = true;
        dock.castShadow = true;
        group.add(dock);
      }

      if (palette.keepWalls) {
        const northGate = createCitadelGate(this.textures.contactShadow);
        northGate.position.set(tc.x, 0, tc.z - 11.5);
        group.add(northGate);
        for (const side of [-1, 1] as const) {
          const tower = createTownWatchtower(palette.roofHexes[0], this.textures.contactShadow);
          tower.position.set(tc.x + side * 12.8, 0, tc.z - 15.8);
          group.add(tower);
        }
      }

      // Expanded 3D Architectural Roster: Manor Hall, Tavern Inn, Smithy Hall, Townhouses, Cottages & Boathouses
      const buildingSpecs: { x: number; z: number; rot: number; roof: number; archetype: TownHouseArchetype }[] = [
        { x: -16.8, z: 16.8, rot: 0.52, roof: palette.roofHexes[0], archetype: 'GABLED_TOWNHOUSE' },
        { x: 13.8, z: 17.6, rot: -0.46, roof: palette.roofHexes[1], archetype: 'TAVERN_INN' },
        { x: -20.2, z: -2.8, rot: Math.PI / 2 - 0.12, roof: palette.roofHexes[2], archetype: 'SMITHY_HALL' },
        {
          x: 20.4,
          z: -1.8,
          rot: -Math.PI / 2 + 0.1,
          roof: palette.roofHexes[0],
          archetype: town.settlementKind === 'Citadel' || town.settlementKind === 'Village' ? 'MANOR_HALL' : 'GABLED_TOWNHOUSE',
        },
        { x: -14.8, z: -18.8, rot: 0.28, roof: palette.roofHexes[1], archetype: 'COTTAGE' },
        {
          x: 15.2,
          z: -18.4,
          rot: -0.35,
          roof: palette.roofHexes[2],
          archetype:
            palette.waterSide !== 'NONE' && (town.settlementKind === 'Harbor' || town.biome === 'COASTAL')
              ? 'HARBOR_BOATHOUSE'
              : 'COTTAGE',
        },
        { x: 0.2, z: 19.6, rot: Math.PI, roof: palette.roofHexes[1], archetype: 'GABLED_TOWNHOUSE' },
      ];
      for (const b of buildingSpecs) {
        const m =
          b.archetype === 'COTTAGE'
            ? createTownCottage(b.roof, this.textures.contactShadow)
            : createTownHouseVariant(b.archetype, b.roof, this.textures.contactShadow);
        m.position.set(tc.x + b.x, 0, tc.z + b.z);
        m.rotation.y = b.rot;
        group.add(m);
        const swingSign = m.getObjectByName('swing_sign');
        if (swingSign) entry.animatedProps.push({ obj: swingSign, kind: 'SIGN' });
      }

      // Plaza Stone Well & Civic Noticeboard
      const well = createTownWell(this.textures.contactShadow);
      well.position.set(tc.x - 2.6, 0, tc.z + 2.4);
      group.add(well);

      const board = createTownNoticeboard(this.textures.contactShadow);
      board.position.set(tc.x + 3.2, 0, tc.z + 2.6);
      board.rotation.y = -0.32;
      group.add(board);

      // Regional Settlement Landmark: Coastal Lighthouse or Rolling Windmill
      if (palette.waterSide !== 'NONE' && (town.settlementKind === 'Harbor' || town.biome === 'COASTAL' || town.biome === 'RIVERLAND')) {
        const lh = createLighthouseTower(this.textures.contactShadow);
        const lhx = palette.waterSide === 'WEST' ? -21.5 : palette.waterSide === 'SOUTH' ? 16.5 : 21.0;
        const lhz = palette.waterSide === 'SOUTH' ? 17.5 : -14.5;
        lh.position.set(tc.x + lhx, 0, tc.z + lhz);
        group.add(lh);
        const beacon = lh.getObjectByName('beacon_core');
        if (beacon) entry.animatedProps.push({ obj: beacon, kind: 'BEACON' });
      } else {
        const mill = createWindmillTower(palette.roofHexes[2], this.textures.contactShadow);
        mill.position.set(tc.x + 21.5, 0, tc.z + 14.5);
        mill.rotation.y = -0.75;
        group.add(mill);
        const sails = mill.getObjectByName('windmill_sails');
        if (sails) entry.animatedProps.push({ obj: sails, kind: 'SAIL' });
      }

      const lanternPositions: [number, number][] = [
        [-4.2, 8.8], [4.2, 8.8], [-4.2, -3.5], [4.2, -3.5], [-4.2, -13.0], [4.2, -13.0],
      ];
      for (const [lx, lz] of lanternPositions) {
        const lamp = createTownLantern(this.textures.contactShadow);
        lamp.group.position.set(tc.x + lx, 0, tc.z + lz);
        group.add(lamp.group);
        let halo: THREE.Sprite | undefined;
        if (this.haloTex) {
          const haloMat = new THREE.SpriteMaterial({
            map: this.haloTex,
            color: 0xffc66e,
            transparent: true,
            opacity: 0.22,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
          });
          halo = new THREE.Sprite(haloMat);
          halo.position.set(tc.x + lx + 0.35, 3.05, tc.z + lz);
          halo.scale.set(2.4, 2.4, 1);
          group.add(halo);
        }
        entry.lanterns.push({ globeMat: lamp.globeMat, halo, worldX: tc.x + lx, worldZ: tc.z + lz });
      }

      // Gently fluttering town heraldic banners along central avenue
      const bannerColors = [0x9f2c2c, 0x26548a, 0xb8862b];
      const bannerSpots: [number, number, number][] = [
        [-4.9, 2.4, 0],
        [4.9, 2.4, 1],
      ];
      for (const [bx, bz, cIdx] of bannerSpots) {
        const pole = new THREE.Mesh(
          new THREE.CylinderGeometry(0.055, 0.075, 4.4, 6),
          new THREE.MeshStandardMaterial({ color: 0x3b3026, roughness: 0.8 }),
        );
        pole.position.set(tc.x + bx, 2.2, tc.z + bz);
        const flagGeo = new THREE.PlaneGeometry(1.1, 1.85, 3, 4);
        flagGeo.translate(0.55, 0, 0);
        const flag = new THREE.Mesh(
          flagGeo,
          new THREE.MeshStandardMaterial({
            color: bannerColors[(cIdx + Math.abs(cx + cz)) % bannerColors.length],
            roughness: 0.85,
            side: THREE.DoubleSide,
          }),
        );
        flag.position.set(tc.x + bx, 3.45, tc.z + bz);
        flag.castShadow = !this.isSoftwareGl;
        group.add(pole, flag);
        entry.animatedProps.push({ obj: flag, kind: 'BANNER' });
      }

      // Perimeter ornamental trees around town edge
      const treeRing: [number, number, number][] = [
        [-23, -18, 1.1], [23, -20, 1.05], [25, -4, 1.1], [-24, 10, 1.1], [18, 23, 1.15],
      ];
      for (const [tx, tz, ts] of treeRing) {
        const tree = makeTownTree(ts);
        tree.position.set(tc.x + tx, 0, tc.z + tz);
        group.add(tree);
      }

      // Subtle fireflies over town plaza at dusk/night
      const moteCount = 26;
      const motePos = new Float32Array(moteCount * 3);
      for (let i = 0; i < moteCount; i++) {
        motePos[i * 3] = tc.x + (rng() - 0.5) * 34;
        motePos[i * 3 + 1] = 0.8 + rng() * 3.5;
        motePos[i * 3 + 2] = tc.z + (rng() - 0.5) * 34;
      }
      const moteGeo = new THREE.BufferGeometry();
      moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
      const moteMat = new THREE.PointsMaterial({
        color: 0xffe49e,
        size: 0.22,
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
      });
      const fireflies = new THREE.Points(moteGeo, moteMat);
      group.add(fireflies);
      entry.firefliesMesh = fireflies;

      // Town Interactables (Forge, Hearth, Vendor, Bank, Shrines, Priest, Resources, etc.)
      const townItems = this.overworldStaticInteractables.filter((it) => it.townId === town.id);
      for (const item of townItems) {
        let mesh: THREE.Group;
        if (item.kind === 'CREATURE_STAG') {
          const cre = createCreatureModel('STAG', this.textures.contactShadow);
          mesh = cre.root;
          entry.creatures.push({ refs: cre, kind: 'STAG', baseX: item.x, baseZ: item.z, phase: 0.4 });
        } else if (item.kind === 'CREATURE_WOLF') {
          const cre = createCreatureModel('WOLF', this.textures.contactShadow);
          mesh = cre.root;
          entry.creatures.push({ refs: cre, kind: 'WOLF', baseX: item.x, baseZ: item.z, phase: 2.1 });
        } else {
          mesh = this.buildInteractableMesh(item, palette.treeKind);
          if (item.kind === 'DUMMY') {
            const pivot = mesh.getObjectByName('dummy_pivot');
            if (pivot) entry.dummies.set(item.id, { pivot, angle: 0, vel: 0 });
          }
        }
        mesh.position.set(item.x, 0, item.z);
        group.add(mesh);

        const proxy = new THREE.Mesh(
          new THREE.CylinderGeometry(item.radius, item.radius, 3.0, 10),
          new THREE.MeshBasicMaterial({ visible: false }),
        );
        proxy.position.set(item.x, 1.5, item.z);
        group.add(proxy);

        entry.clickables.push({
          proxy,
          kind: 'TOWN',
          id: item.id,
          label: item.label,
          x: item.x,
          z: item.z,
        });
      }

      // Town NPCs with floating nameplates, quest markers & clickable interaction
      const npcSpecs: {
        role: TownNpcRole;
        name: string;
        title: string;
        x: number;
        z: number;
        rotY: number;
        patrolRadius: number;
      }[] = [
        { role: 'QUESTMASTER', name: 'Rowan', title: 'Tavern Questmaster', x: tc.x + 1.2, z: tc.z + 8.5, rotY: Math.PI * 0.9, patrolRadius: 0 },
        { role: 'PRIEST', name: 'Brother Cedric', title: 'Abbey Healer', x: tc.x - 1.5, z: tc.z - 9.8, rotY: 0, patrolRadius: 0 },
        { role: 'SMITH', name: 'Garrick', title: 'Master Blacksmith', x: tc.x - 10.1, z: tc.z + 10.6, rotY: -0.9, patrolRadius: 0 },
        { role: 'MERCHANT', name: 'Elena', title: 'Provisioner Merchant', x: tc.x + 8.8, z: tc.z + 6.7, rotY: Math.PI, patrolRadius: 0.45 },
        { role: 'ALCHEMIST', name: 'Lyra', title: 'Royal Alchemist', x: tc.x - 6.0, z: tc.z + 11.1, rotY: 0, patrolRadius: 0 },
        { role: 'COOK', name: 'Barnaby', title: 'Hearth Chef', x: tc.x + 2.1, z: tc.z + 12.1, rotY: -Math.PI / 2, patrolRadius: 0 },
        { role: 'BANKER', name: 'Thaddeus', title: 'Vault Banker', x: tc.x + 3.9, z: tc.z + 10.8, rotY: -0.6, patrolRadius: 0 },
        { role: 'GUARD', name: 'Alden', title: `${town.name} Guard`, x: tc.x + 2.6, z: tc.z - 14.2, rotY: -0.25, patrolRadius: 1.4 },
        { role: 'GUARD', name: 'Seren', title: 'Gate Warden', x: tc.x - 3.2, z: tc.z + 6.2, rotY: 0.85, patrolRadius: 1.9 },
      ];

      npcSpecs.forEach((spec, idx) => {
        const npcId = `npc_${town.id}_${spec.name.toLowerCase().replace(/[^a-z0-9]/g, '_')}`;
        const refs = createTownNpcModel(spec.role, this.textures.contactShadow);
        refs.root.position.set(spec.x, 0, spec.z);
        refs.root.rotation.y = spec.rotY;
        group.add(refs.root);

        const proxy = new THREE.Mesh(
          new THREE.CylinderGeometry(0.68, 0.68, 2.2, 8),
          new THREE.MeshBasicMaterial({ visible: false }),
        );
        proxy.position.set(spec.x, 1.1, spec.z);
        group.add(proxy);

        const npcData: TownNpcClickData = {
          id: npcId,
          role: spec.role,
          name: spec.name,
          title: spec.title,
          townId: town.id,
          townName: town.name,
          x: spec.x,
          z: spec.z,
        };
        this.townNpcsById.set(npcId, npcData);

        const clickable: ClickableEntry = {
          proxy,
          kind: 'TOWN_NPC',
          id: npcId,
          label: `Talk to ${spec.name} (${spec.title})`,
          x: spec.x,
          z: spec.z,
        };
        entry.clickables.push(clickable);

        let tagEl: HTMLDivElement | null = null;
        let badgeEl: HTMLSpanElement | null = null;
        if (this.floatLayer) {
          tagEl = document.createElement('div');
          tagEl.style.position = 'absolute';
          tagEl.style.transform = 'translate(-50%, -100%)';
          tagEl.style.pointerEvents = 'none';
          tagEl.style.textAlign = 'center';
          tagEl.style.padding = '2px 7px';
          tagEl.style.borderRadius = '5px';
          tagEl.style.background = 'rgba(12, 15, 22, 0.82)';
          tagEl.style.border = spec.role === 'QUESTMASTER'
            ? '1px solid rgba(250, 204, 21, 0.6)'
            : '1px solid rgba(176, 142, 82, 0.35)';
          tagEl.style.whiteSpace = 'nowrap';
          tagEl.style.lineHeight = '1.15';
          tagEl.style.textShadow = '0 1px 2px rgba(0,0,0,0.9)';
          tagEl.style.display = 'none';

          const nameLine = document.createElement('div');
          nameLine.style.fontSize = '10.5px';
          nameLine.style.fontWeight = '600';
          nameLine.style.color = '#F4EFE2';

          if (spec.role === 'QUESTMASTER') {
            badgeEl = document.createElement('span');
            badgeEl.style.fontWeight = '800';
            badgeEl.style.marginRight = '4px';
            this.applyQuestBadgeStyle(badgeEl);
            nameLine.appendChild(badgeEl);
          }

          const nameText = document.createElement('span');
          nameText.textContent = spec.name;
          nameLine.appendChild(nameText);

          const titleLine = document.createElement('div');
          titleLine.textContent = spec.title;
          titleLine.style.fontSize = '9px';
          titleLine.style.fontWeight = '500';
          titleLine.style.color = '#E5B24C';

          tagEl.appendChild(nameLine);
          tagEl.appendChild(titleLine);
          this.floatLayer.appendChild(tagEl);
        }

        entry.npcs.push({
          id: npcId,
          refs,
          name: spec.name,
          title: spec.title,
          tagEl,
          badgeEl,
          proxy,
          clickable,
          baseX: spec.x,
          baseZ: spec.z,
          baseRotY: spec.rotY,
          patrolRadius: spec.patrolRadius,
          phase: idx * 1.15,
        });
      });
    }

    // 4. Wilderness Shrines, Campsites, Creatures & Resource Nodes inside this chunk
    const wildItems = this.wildNodesByChunk.get(key) || [];
    for (const item of wildItems) {
      let mesh: THREE.Group;
      if (item.kind === 'CREATURE_STAG') {
        const cre = createCreatureModel('STAG', this.textures.contactShadow);
        mesh = cre.root;
        entry.creatures.push({ refs: cre, kind: 'STAG', baseX: item.x, baseZ: item.z, phase: 0.7 });
      } else if (item.kind === 'CREATURE_WOLF') {
        const cre = createCreatureModel('WOLF', this.textures.contactShadow);
        mesh = cre.root;
        entry.creatures.push({ refs: cre, kind: 'WOLF', baseX: item.x, baseZ: item.z, phase: 1.9 });
      } else if (item.kind === 'CREATURE_BOAR') {
        const cre = createCreatureModel('BOAR', this.textures.contactShadow);
        mesh = cre.root;
        entry.creatures.push({ refs: cre, kind: 'BOAR', baseX: item.x, baseZ: item.z, phase: 2.6 });
      } else if (item.kind === 'CREATURE_BEAR') {
        const cre = createCreatureModel('BEAR', this.textures.contactShadow);
        mesh = cre.root;
        entry.creatures.push({ refs: cre, kind: 'BEAR', baseX: item.x, baseZ: item.z, phase: 3.3 });
      } else {
        mesh = this.buildInteractableMesh(item, bio.treeKind);
        if (item.kind === 'CAMP_WAYFARER' || item.kind === 'CAMP_BANDIT') {
          const campDef = OVERWORLD_CAMPSITES.find((c) => c.id === item.id);
          if (campDef) mesh.rotation.y = campDef.rotY;
        }
      }
      const gy = getOverworldGroundHeight(item.x, item.z);
      mesh.position.set(item.x, gy, item.z);
      group.add(mesh);

      const proxy = new THREE.Mesh(
        new THREE.CylinderGeometry(item.radius, item.radius, 3.0, 10),
        new THREE.MeshBasicMaterial({ visible: false }),
      );
      proxy.position.set(item.x, gy + 1.5, item.z);
      group.add(proxy);

      entry.clickables.push({
        proxy,
        kind: 'TOWN',
        id: item.id,
        label: item.label,
        x: item.x,
        z: item.z,
      });
    }

    // 5. Dense Instanced Trees, Shrubs, Boulders & Grass Tufts (fast single-batch GPU instancing)
    const isClearForProp = (wx: number, wz: number): boolean => {
      if (nearestTownForWorldCoords(wx, wz).distance < 30.5) return false;
      if (distanceToNearestRoad(wx, wz) < 5.6) return false;
      if (isOverworldPointBlocked(wx, wz, -0.4)) return false;
      for (const g of this.dungeonGateEntries) {
        if (Math.hypot(wx - g.gate.x, wz - g.gate.z) < 8.0) return false;
      }
      for (const w of wildItems) {
        const clearance = w.kind === 'CAMP_WAYFARER' || w.kind === 'CAMP_BANDIT' ? 9.2 : 5.2;
        if (Math.hypot(wx - w.x, wz - w.z) < clearance) return false;
      }
      return true;
    };

    const oakPlacements: { x: number; y: number; z: number; s: number; ry: number; barkC: THREE.Color; leafC: THREE.Color }[] = [];
    const pinePlacements: { x: number; y: number; z: number; s: number; ry: number; barkC: THREE.Color; leafC: THREE.Color }[] = [];
    const shrubPlacements: { x: number; y: number; z: number; s: number; ry: number; c: THREE.Color }[] = [];
    const rockPlacements: { x: number; y: number; z: number; sx: number; sy: number; sz: number; ry: number; c: THREE.Color }[] = [];
    const grassPlacements: { x: number; y: number; z: number; s: number; ry: number; c: THREE.Color }[] = [];

    const treeAttempts = bio.biome === 'FOREST' ? 32 : bio.biome === 'MEADOW' ? 24 : bio.biome === 'RIVERLAND' ? 22 : 18;
    for (let i = 0; i < treeAttempts; i++) {
      const wx = centerX + (rng() - 0.5) * (OVERWORLD_CHUNK_SIZE - 4);
      const wz = centerZ + (rng() - 0.5) * (OVERWORLD_CHUNK_SIZE - 4);
      if (!isClearForProp(wx, wz)) continue;
      const gy = getOverworldGroundHeight(wx, wz);
      const s = 0.8 + rng() * 0.65;
      const ry = rng() * Math.PI * 2;
      const barkC = new THREE.Color(0x5b3f28).offsetHSL(0, 0, (rng() - 0.5) * 0.08);
      const usePine = bio.treeKind === 'PINE' ? rng() > 0.14 : rng() > 0.82;
      if (usePine) {
        const leafC = new THREE.Color(bio.biome === 'HIGHLAND' ? 0x264a34 : 0x2b5936).offsetHSL((rng() - 0.5) * 0.03, 0, (rng() - 0.5) * 0.07);
        pinePlacements.push({ x: wx, y: gy, z: wz, s, ry, barkC, leafC });
      } else {
        const leafC = new THREE.Color(0x41743a).offsetHSL((rng() - 0.5) * 0.04, 0, (rng() - 0.5) * 0.08);
        oakPlacements.push({ x: wx, y: gy, z: wz, s, ry, barkC, leafC });
      }
    }

    const shrubAttempts = bio.biome === 'FOREST' ? 16 : 12;
    for (let i = 0; i < shrubAttempts; i++) {
      const wx = centerX + (rng() - 0.5) * (OVERWORLD_CHUNK_SIZE - 4);
      const wz = centerZ + (rng() - 0.5) * (OVERWORLD_CHUNK_SIZE - 4);
      if (!isClearForProp(wx, wz)) continue;
      shrubPlacements.push({
        x: wx,
        y: getOverworldGroundHeight(wx, wz),
        z: wz,
        s: 0.7 + rng() * 0.75,
        ry: rng() * Math.PI * 2,
        c: new THREE.Color(0x3a6d37).offsetHSL((rng() - 0.5) * 0.05, 0, (rng() - 0.5) * 0.08),
      });
    }

    const rockAttempts = bio.biome === 'HIGHLAND' ? 14 : 8;
    for (let i = 0; i < rockAttempts; i++) {
      const wx = centerX + (rng() - 0.5) * (OVERWORLD_CHUNK_SIZE - 4);
      const wz = centerZ + (rng() - 0.5) * (OVERWORLD_CHUNK_SIZE - 4);
      if (!isClearForProp(wx, wz)) continue;
      const s = 0.65 + rng() * 1.1;
      rockPlacements.push({
        x: wx,
        y: getOverworldGroundHeight(wx, wz),
        z: wz,
        sx: s * (0.85 + rng() * 0.4),
        sy: s * (0.65 + rng() * 0.5),
        sz: s * (0.85 + rng() * 0.4),
        ry: rng() * Math.PI * 2,
        c: new THREE.Color(0x696e77).offsetHSL(0, 0, (rng() - 0.5) * 0.1),
      });
    }

    const grassAttempts = 30;
    for (let i = 0; i < grassAttempts; i++) {
      const wx = centerX + (rng() - 0.5) * (OVERWORLD_CHUNK_SIZE - 3);
      const wz = centerZ + (rng() - 0.5) * (OVERWORLD_CHUNK_SIZE - 3);
      if (nearestTownForWorldCoords(wx, wz).distance < 27 || distanceToNearestRoad(wx, wz) < 4.5 || isOverworldPointBlocked(wx, wz, -0.2)) continue;
      grassPlacements.push({
        x: wx,
        y: getOverworldGroundHeight(wx, wz),
        z: wz,
        s: 0.75 + rng() * 0.75,
        ry: rng() * Math.PI * 2,
        c: new THREE.Color(bio.groundHex).multiplyScalar(1.08 + (rng() - 0.5) * 0.18),
      });
    }

    const dummyObj = new THREE.Object3D();
    const buildInstanced = (
      geo: THREE.BufferGeometry,
      mat: THREE.Material,
      count: number,
      setup: (idx: number, obj: THREE.Object3D) => THREE.Color,
      castShad = true,
    ) => {
      if (count <= 0) return;
      const inst = new THREE.InstancedMesh(geo, mat, count);
      inst.castShadow = castShad && !this.isSoftwareGl;
      inst.receiveShadow = true;
      for (let i = 0; i < count; i++) {
        const col = setup(i, dummyObj);
        dummyObj.updateMatrix();
        inst.setMatrixAt(i, dummyObj.matrix);
        inst.setColorAt(i, col);
      }
      inst.instanceMatrix.needsUpdate = true;
      if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
      inst.computeBoundingSphere();
      group.add(inst);
    };

    buildInstanced(this.instGeos.oakTrunk, this.instMats.bark, oakPlacements.length, (i, o) => {
      const p = oakPlacements[i];
      o.position.set(p.x, p.y, p.z);
      o.rotation.set(0, p.ry, 0);
      o.scale.setScalar(p.s);
      return p.barkC;
    });
    buildInstanced(this.instGeos.oakCrown, this.instMats.oakFoliage, oakPlacements.length, (i, o) => {
      const p = oakPlacements[i];
      o.position.set(p.x, p.y, p.z);
      o.rotation.set(0, p.ry, 0);
      o.scale.setScalar(p.s);
      return p.leafC;
    });

    buildInstanced(this.instGeos.pineTrunk, this.instMats.bark, pinePlacements.length, (i, o) => {
      const p = pinePlacements[i];
      o.position.set(p.x, p.y, p.z);
      o.rotation.set(0, p.ry, 0);
      o.scale.setScalar(p.s);
      return p.barkC;
    });
    buildInstanced(this.instGeos.pineLow, this.instMats.pineFoliage, pinePlacements.length, (i, o) => {
      const p = pinePlacements[i];
      o.position.set(p.x, p.y, p.z);
      o.rotation.set(0, p.ry, 0);
      o.scale.setScalar(p.s);
      return p.leafC;
    });
    buildInstanced(this.instGeos.pineMid, this.instMats.pineFoliage, pinePlacements.length, (i, o) => {
      const p = pinePlacements[i];
      o.position.set(p.x, p.y, p.z);
      o.rotation.set(0, p.ry, 0);
      o.scale.setScalar(p.s);
      return p.leafC;
    });
    buildInstanced(this.instGeos.pineTop, this.instMats.pineFoliage, pinePlacements.length, (i, o) => {
      const p = pinePlacements[i];
      o.position.set(p.x, p.y, p.z);
      o.rotation.set(0, p.ry, 0);
      o.scale.setScalar(p.s);
      return p.leafC;
    });

    buildInstanced(this.instGeos.shrub, this.instMats.shrub, shrubPlacements.length, (i, o) => {
      const p = shrubPlacements[i];
      o.position.set(p.x, p.y, p.z);
      o.rotation.set(0, p.ry, 0);
      o.scale.setScalar(p.s);
      return p.c;
    });

    buildInstanced(this.instGeos.rock, this.instMats.rock, rockPlacements.length, (i, o) => {
      const p = rockPlacements[i];
      o.position.set(p.x, p.y, p.z);
      o.rotation.set(0, p.ry, 0);
      o.scale.set(p.sx, p.sy, p.sz);
      return p.c;
    });

    buildInstanced(this.instGeos.grass, this.instMats.grass, grassPlacements.length, (i, o) => {
      const p = grassPlacements[i];
      o.position.set(p.x, p.y, p.z);
      o.rotation.set(0, p.ry, 0);
      o.scale.setScalar(p.s);
      return p.c;
    }, false);

    this.townGroup.add(group);
    return entry;
  }

  private unloadChunk(entry: OverworldChunkEntry): void {
    for (const npc of entry.npcs) {
      npc.tagEl?.remove();
      this.townNpcsById.delete(npc.id);
    }
    this.townGroup.remove(entry.group);
    const disposedMats = new Set<THREE.Material>();
    entry.group.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.Points || obj instanceof THREE.InstancedMesh || obj instanceof THREE.Sprite) {
        if (!(obj instanceof THREE.Sprite) && obj.geometry && !this.sharedPropsSet.has(obj.geometry)) {
          obj.geometry.dispose();
        }
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of mats) {
          if (m && !this.sharedPropsSet.has(m) && !disposedMats.has(m)) {
            disposedMats.add(m);
            m.dispose();
          }
        }
      }
    });
    this.loadedChunks.delete(entry.key);
  }

  private updateOverworldChunks(force = false): void {
    if (this.zone !== 'TOWN') return;
    const pcx = Math.floor(this.px / OVERWORLD_CHUNK_SIZE);
    const pcz = Math.floor(this.pz / OVERWORLD_CHUNK_SIZE);
    if (!force && pcx === this.lastChunkX && pcz === this.lastChunkZ) return;
    this.lastChunkX = pcx;
    this.lastChunkZ = pcz;

    const loadRadius = 2; // 5x5 chunks (~240m x 240m streamed around player)
    const unloadRadius = 3; // Hysteresis prevents edge thrashing

    for (const entry of Array.from(this.loadedChunks.values())) {
      if (Math.abs(entry.cx - pcx) > unloadRadius || Math.abs(entry.cz - pcz) > unloadRadius) {
        this.unloadChunk(entry);
      }
    }

    for (let dx = -loadRadius; dx <= loadRadius; dx++) {
      for (let dz = -loadRadius; dz <= loadRadius; dz++) {
        const cx = pcx + dx;
        const cz = pcz + dz;
        const key = `${cx},${cz}`;
        if (!this.loadedChunks.has(key)) {
          this.loadedChunks.set(key, this.createOverworldChunk(cx, cz));
        }
      }
    }

    this.hasActiveWater = false;
    for (const entry of this.loadedChunks.values()) {
      if (entry.lanterns.length > 0 || Math.abs(entry.cx * OVERWORLD_CHUNK_SIZE) > OVERWORLD_HALF_X) {
        this.hasActiveWater = true;
        break;
      }
    }
  }

  public loadDungeonLayout(layout: DungeonLayout, bossDefeated: boolean): void {
    this.dungeonLayout = layout;
    this.dungeonId = layout.dungeonId;
    this.bossDefeated = bossDefeated;

    while (this.dungeonGroup.children.length > 0) {
      this.dungeonGroup.remove(this.dungeonGroup.children[0]);
    }
    this.torchLights = [];
    for (const th of this.torchHalos) {
      (th.sprite.material as THREE.SpriteMaterial).dispose();
    }
    this.torchHalos = [];
    this.descendPortalMesh = null;
    this.chestVisuals.clear();
    this.trapVisuals.clear();
    this.switchVisuals.clear();
    this.altarVisuals.clear();
    this.urnVisuals.clear();
    this.sanctumBarrierMesh = null;
    this.secretWallMesh = null;

    const theme = layout.themeColors;
    const floorMat = new THREE.MeshStandardMaterial({
      map: this.textures.dungeonFloor,
      color: theme.floorTint,
      roughness: 0.86,
      metalness: 0.08,
    });
    const wallMat = new THREE.MeshStandardMaterial({
      map: this.textures.dungeonWall,
      color: theme.wallTint,
      roughness: 0.9,
      metalness: 0.05,
    });
    const pillarMat = new THREE.MeshStandardMaterial({
      color: theme.wallTint,
      roughness: 0.78,
      metalness: 0.14,
    });

    // Void floor slab underneath rooms
    const sub = new THREE.Mesh(
      new THREE.PlaneGeometry(110, 110),
      new THREE.MeshStandardMaterial({ color: 0x0d1018, roughness: 1 }),
    );
    sub.rotation.x = -Math.PI / 2;
    sub.position.y = -0.15;
    this.dungeonGroup.add(sub);

    // Rooms
    for (const r of layout.rooms) {
      const slab = new THREE.Mesh(new THREE.BoxGeometry(r.w, 0.2, r.h), floorMat);
      slab.position.set(r.x, -0.1, r.z);
      slab.receiveShadow = true;
      this.dungeonGroup.add(slab);

      // Low perimeter curbs so isometric view stays open and legible
      const curbH = 0.85;
      const curbN = new THREE.Mesh(new THREE.BoxGeometry(r.w, curbH, 0.5), wallMat);
      curbN.position.set(r.x, curbH / 2, r.z - r.h / 2);
      const curbW = new THREE.Mesh(new THREE.BoxGeometry(0.5, curbH, r.h), wallMat);
      curbW.position.set(r.x - r.w / 2, curbH / 2, r.z);
      curbN.receiveShadow = true;
      curbW.receiveShadow = true;
      if (r.kind !== 'SANCTUM') {
        this.dungeonGroup.add(curbW);
      } else {
        this.dungeonGroup.add(curbN, curbW);
      }
    }

    // Connecting corridors
    const spine = new THREE.Mesh(new THREE.BoxGeometry(7.8, 0.18, 38), floorMat);
    spine.position.set(0, -0.11, 0.5);
    spine.receiveShadow = true;
    const wings = new THREE.Mesh(new THREE.BoxGeometry(31, 0.18, 7.2), floorMat);
    wings.position.set(0, -0.11, 4.0);
    wings.receiveShadow = true;
    this.dungeonGroup.add(spine, wings);

    // Pillars
    for (const p of layout.pillars) {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(p.radius, p.radius * 1.15, 0.5, 8), pillarMat);
      base.position.set(p.x, 0.25, p.z);
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(p.radius * 0.78, p.radius * 0.82, 3.6, 8), pillarMat);
      shaft.position.set(p.x, 2.2, p.z);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(p.radius * 2.1, 0.35, p.radius * 2.1), pillarMat);
      cap.position.set(p.x, 4.1, p.z);
      shaft.castShadow = true;
      base.receiveShadow = true;
      this.dungeonGroup.add(base, shaft, cap);
    }

    // Flickering braziers (cap dynamic point lights to stay fast)
    const torchFlameMat = new THREE.MeshBasicMaterial({ color: theme.torchHex });
    const standMat = new THREE.MeshStandardMaterial({ color: 0x383c48, metalness: 0.75, roughness: 0.38 });
    layout.torches.forEach((t, idx) => {
      const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.22, 1.05, 8), standMat);
      bowl.position.set(t.x, 0.52, t.z);
      const flame = new THREE.Mesh(new THREE.OctahedronGeometry(0.26, 0), torchFlameMat);
      flame.position.set(t.x, 1.28, t.z);
      flame.name = 'torch_flame';
      this.dungeonGroup.add(bowl, flame);
      if (this.haloTex) {
        const haloMat = new THREE.SpriteMaterial({
          map: this.haloTex,
          color: theme.torchHex,
          transparent: true,
          opacity: 0.46,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        });
        const sprite = new THREE.Sprite(haloMat);
        sprite.position.set(t.x, 1.38, t.z);
        sprite.scale.set(2.8, 2.8, 1);
        this.dungeonGroup.add(sprite);
        this.torchHalos.push({ sprite, baseScale: 2.8, phase: idx * 1.37 });
      }
      if (idx < 6) {
        const pl = new THREE.PointLight(theme.torchHex, 14, 18, 1.8);
        pl.position.set(t.x, 2.2, t.z);
        this.dungeonGroup.add(pl);
        this.torchLights.push(pl);
      }
    });

    // Return-to-town gate
    const returnPortal = createDungeonPortal(this.textures.contactShadow, 0x38bdf8);
    returnPortal.position.set(layout.entryX, 0, layout.entryZ + 3.8);
    this.dungeonGroup.add(returnPortal);
    const retProxy = new THREE.Mesh(
      new THREE.CylinderGeometry(2.1, 2.1, 3.2, 10),
      new THREE.MeshBasicMaterial({ visible: false }),
    );
    retProxy.position.set(layout.entryX, 1.6, layout.entryZ + 3.8);
    retProxy.userData = {
      kind: 'RETURN_PORTAL',
      id: 'return_town',
      label: `Return to ${getTownDef(this.townId).name}`,
      x: layout.entryX,
      z: layout.entryZ + 3.8,
    } satisfies Omit<ClickableEntry, 'proxy'>;
    this.dungeonGroup.add(retProxy);

    // Boss sanctum descend portal (glows brighter once boss defeated)
    const descendPortal = createDungeonPortal(
      this.textures.contactShadow,
      bossDefeated ? 0x10b981 : 0x52525b,
    );
    descendPortal.position.set(layout.exitX, 0, layout.exitZ);
    descendPortal.visible = bossDefeated;
    this.descendPortalMesh = descendPortal;
    this.dungeonGroup.add(descendPortal);
    const descProxy = new THREE.Mesh(
      new THREE.CylinderGeometry(2.3, 2.3, 3.4, 10),
      new THREE.MeshBasicMaterial({ visible: false }),
    );
    descProxy.position.set(layout.exitX, 1.6, layout.exitZ);
    descProxy.userData = {
      kind: 'DESCEND_PORTAL',
      id: 'descend_next',
      label: `Descend to Floor ${layout.floor + 1}`,
      x: layout.exitX,
      z: layout.exitZ,
    } satisfies Omit<ClickableEntry, 'proxy'>;
    descProxy.name = 'descend_proxy';
    this.dungeonGroup.add(descProxy);

    // Secret vault rune wall (hidden/removed when detected via Detect Hidden)
    const secretWall = createSecretRuneWall();
    secretWall.position.set(layout.secretDoorX, 0, layout.secretDoorZ);
    secretWall.visible = !this.secretRevealed;
    this.secretWallMesh = secretWall;
    this.dungeonGroup.add(secretWall);

    // Sanctum Runic Barrier (blocks north sanctum corridor until West & East seals are lit)
    const sanctumBarrier = createSanctumBarrierGate();
    sanctumBarrier.position.set(0, 0, layout.sanctumBarrierZ);
    sanctumBarrier.visible = !this.sanctumUnlocked;
    this.sanctumBarrierMesh = sanctumBarrier;
    this.dungeonGroup.add(sanctumBarrier);
  }

  public setBossDefeated(defeated: boolean): void {
    this.bossDefeated = defeated;
    if (this.descendPortalMesh) {
      this.descendPortalMesh.visible = defeated;
      const disc = this.descendPortalMesh.getObjectByName('portal_disc') as THREE.Mesh | undefined;
      if (disc && disc.material instanceof THREE.MeshBasicMaterial) {
        disc.material.color.setHex(0x10b981);
      }
    }
  }

  public setZone(zone: ZoneId, townId?: TownId, returnWorldPos?: { x: number; z: number }): void {
    this.zone = zone;
    if (townId) this.townId = townId;
    this.engagedEnemyId = null;
    this.moveTarget = null;
    this.pendingInteract = null;
    if (zone === 'TOWN') {
      if (returnWorldPos) {
        this.px = THREE.MathUtils.clamp(returnWorldPos.x, -OVERWORLD_PLAYABLE_HALF_X, OVERWORLD_PLAYABLE_HALF_X);
        this.pz = THREE.MathUtils.clamp(returnWorldPos.z, -OVERWORLD_PLAYABLE_HALF_Z, OVERWORLD_PLAYABLE_HALF_Z);
        this.townId = nearestTownForWorldCoords(this.px, this.pz).town.id;
      } else {
        const spawn = getTownWorldSpawnPos(this.townId);
        this.px = spawn.x;
        this.pz = spawn.z;
      }
      this.groundClickPlane.position.set(this.px, 0.02, this.pz);
      this.updateOverworldChunks(true);
    } else if (zone === 'HOMESTEAD') {
      this.px = 0;
      this.pz = 5.2;
      this.protY = Math.PI;
      this.groundClickPlane.position.set(0, 0.02, 0);
    } else if (this.dungeonLayout) {
      this.px = this.dungeonLayout.entryX;
      this.pz = this.dungeonLayout.entryZ;
      this.groundClickPlane.position.set(0, 0.02, 0);
    }
    this.selfHero.root.position.set(this.px, 0, this.pz);
    this.camTargetX = this.px;
    this.camTargetZ = this.pz;
    this.applyZoneVisuals(zone);
    this.callbacks.onPositionTick(this.px, this.pz, this.protY);
  }

  private isEnemyVisibleInCurrentLocation(zone: ZoneId, locationId: string, x?: number, z?: number): boolean {
    if (this.zone === 'HOMESTEAD') return false;
    if (zone !== this.zone) return false;
    if (zone === 'DUNGEON') return locationId === this.dungeonId;
    if (x === undefined || z === undefined) return true;
    return Math.hypot(x - this.px, z - this.pz) <= OVERWORLD_VIEW_RADIUS;
  }

  private applyZoneVisuals(zone: ZoneId): void {
    const isTown = zone === 'TOWN';
    const isHomestead = zone === 'HOMESTEAD';
    this.townGroup.visible = isTown;
    this.homesteadGroup.visible = isHomestead;
    this.dungeonGroup.visible = zone === 'DUNGEON';
    const outdoors = isTown || isHomestead;
    this.ambientEmbers.visible = outdoors;
    this.townBirdsGroup.visible = isTown;
    this.dungeonMotes.visible = zone === 'DUNGEON';
    const isRainOrStorm = this.weatherState.kind === 'RAIN' || this.weatherState.kind === 'STORM';
    this.rainLines.visible = outdoors && isRainOrStorm;
    this.weatherPoints.visible = outdoors && this.weatherState.kind === 'SNOW';
    if (zone === 'DUNGEON') {
      this.dungeonMoteMat.color.setHex(this.dungeonLayout?.themeColors.torchHex ?? 0x9ecaff);
      this.wetness = 0;
    }

    if (isTown || isHomestead) {
      this.applyTownLighting(this.elapsed);
      if (!isTown) {
        for (const chunk of this.loadedChunks.values()) {
          for (const npc of chunk.npcs) {
            if (npc.tagEl) npc.tagEl.style.display = 'none';
          }
          if (chunk.firefliesMesh) chunk.firefliesMesh.visible = false;
        }
        for (const g of this.dungeonGateEntries) {
          if (g.tagEl) g.tagEl.style.display = 'none';
        }
      }
    } else {
      const fogHex = this.dungeonLayout?.themeColors.fogHex ?? 0x111522;
      this.scene.background = new THREE.Color(fogHex);
      this.scene.fog = new THREE.Fog(fogHex, 22, 56);
      this.hemiLight.color.setHex(0x3a4d7a);
      this.hemiLight.groundColor.setHex(0x2b2018);
      this.hemiLight.intensity = 0.65;
      this.sunLight.color.setHex(0xb8c8f0);
      this.sunLight.intensity = 0.72;
      for (const chunk of this.loadedChunks.values()) {
        for (const npc of chunk.npcs) {
          if (npc.tagEl) npc.tagEl.style.display = 'none';
        }
        if (chunk.firefliesMesh) chunk.firefliesMesh.visible = false;
      }
      for (const g of this.dungeonGateEntries) {
        if (g.tagEl) g.tagEl.style.display = 'none';
      }
    }

    for (const ev of this.enemyVisuals.values()) {
      const visNow = this.isEnemyVisibleInCurrentLocation(ev.zone, ev.locationId, ev.targetX, ev.targetZ);
      ev.model.root.visible = visNow;
      ev.proxy.visible = visNow;
      if (ev.hpBarEl) ev.hpBarEl.style.display = visNow ? 'block' : 'none';
    }
    this.targetRing.visible = this.engagedEnemyId !== null && !isHomestead;
    for (const lv of this.lootVisuals.values()) {
      const visNow = this.isEnemyVisibleInCurrentLocation(lv.zone, lv.locationId, lv.mesh.position.x, lv.mesh.position.z);
      lv.mesh.visible = visNow;
      lv.proxy.visible = visNow;
    }
    for (const rh of this.remoteHeroes.values()) {
      const visNow =
        !isHomestead &&
        rh.zone === zone &&
        (zone === 'TOWN'
          ? Math.hypot(rh.tx - this.px, rh.tz - this.pz) <= OVERWORLD_VIEW_RADIUS
          : rh.dungeonId === this.dungeonId);
      rh.refs.root.visible = visNow;
      rh.proxy.visible = visNow;
    }
  }

  private applyTownLighting(elapsed: number): void {
    const t =
      this.timeMode === 'DAY'
        ? 0.15
        : this.timeMode === 'DUSK'
          ? 0.48
          : this.timeMode === 'NIGHT'
            ? 0.78
            : this.dayPhase;
    // dawnBell: warm apricot sunrise, duskBell: amber sunset, nightAmt: crisp moonlit night
    const dawnBell = Math.exp(-Math.pow((t - 0.94) / 0.08, 2)) + Math.exp(-Math.pow((t + 0.06) / 0.08, 2));
    const duskBell = Math.exp(-Math.pow((t - 0.5) / 0.16, 2));
    const nightAmt = t < 0.28 || t > 0.96 ? 0 : t >= 0.62 && t <= 0.88 ? 1 : t < 0.62 ? (t - 0.28) / 0.34 : (0.96 - t) / 0.08;

    const skyDay = new THREE.Color(0xc2dcf2);
    const skyDawn = new THREE.Color(0xf4b998);
    const skyDusk = new THREE.Color(0xe5a173);
    const skyNight = new THREE.Color(0x162138);
    const bg = skyDay
      .clone()
      .lerp(skyNight, nightAmt)
      .lerp(skyDusk, duskBell * 0.65)
      .lerp(skyDawn, Math.min(1, dawnBell) * 0.55);

    const wKind = this.weatherState.kind;
    if (wKind === 'OVERCAST') bg.lerp(new THREE.Color(0x6e7b8b), 0.45);
    else if (wKind === 'RAIN') bg.lerp(new THREE.Color(0x475a70), 0.62);
    else if (wKind === 'STORM') bg.lerp(new THREE.Color(0x1b2638), 0.8);
    else if (wKind === 'SNOW') bg.lerp(new THREE.Color(0xbcd0e0), 0.52);

    const flashScale = this.prefersReducedMotion ? 0.32 : 1.0;
    const flash = this.lightningFlash * flashScale;
    if (flash > 0.02) {
      bg.lerp(new THREE.Color(0xe2e8f0), Math.min(0.85, flash * 0.72));
    }

    this.scene.background = bg;
    const fogNear = wKind === 'STORM' ? 18 : wKind === 'RAIN' ? 24 : wKind === 'SNOW' ? 22 : 34;
    const fogFar = wKind === 'STORM' ? 50 : wKind === 'RAIN' || wKind === 'SNOW' ? 60 : 86;
    this.scene.fog = new THREE.Fog(bg.getHex(), fogNear, fogFar);

    const hemiDay = new THREE.Color(0x9acbf5);
    const hemiNight = new THREE.Color(0x3a517d);
    this.hemiLight.color.copy(hemiDay).lerp(hemiNight, nightAmt).lerp(skyDawn, Math.min(1, dawnBell) * 0.25);
    this.hemiLight.groundColor.setHex(0x6b543b).lerp(new THREE.Color(0x1e2230), nightAmt);
    const weatherDim = wKind === 'STORM' ? 0.58 : wKind === 'RAIN' ? 0.76 : wKind === 'OVERCAST' ? 0.86 : 1.0;
    this.hemiLight.intensity = THREE.MathUtils.lerp(0.92, 0.46, nightAmt) * weatherDim + flash * 0.9;

    const sunDay = new THREE.Color(0xffe4b3);
    const sunDawn = new THREE.Color(0xffbe8a);
    const sunDusk = new THREE.Color(0xff9f5a);
    const sunNight = new THREE.Color(0x9bb8f0);
    this.sunLight.color
      .copy(sunDay)
      .lerp(sunNight, nightAmt)
      .lerp(sunDusk, duskBell * 0.6)
      .lerp(sunDawn, Math.min(1, dawnBell) * 0.5);
    this.sunLight.intensity = THREE.MathUtils.lerp(1.85, 0.68, nightAmt) * weatherDim + flash * 1.9;

    // Wet-ground specular shimmer modulated smoothly across visible town chunks
    const targetRough = THREE.MathUtils.lerp(0.94, 0.42, this.wetness);
    const targetMetal = THREE.MathUtils.lerp(0.0, 0.16, this.wetness);

    const lampGlow = Math.max(nightAmt, duskBell * 0.82, Math.min(1, dawnBell) * 0.45, wKind === 'STORM' ? 0.85 : wKind === 'RAIN' ? 0.42 : 0);
    const nearLanterns: { distSq: number; x: number; z: number }[] = [];
    for (const chunk of this.loadedChunks.values()) {
      if (chunk.groundMat) {
        chunk.groundMat.roughness = targetRough;
        chunk.groundMat.metalness = targetMetal;
      }
      for (const l of chunk.lanterns) {
        const flicker = 0.92 + Math.sin(elapsed * 5.2 + l.worldX) * 0.08 + Math.sin(elapsed * 11.7 + l.worldZ) * 0.04;
        l.globeMat.emissiveIntensity = (0.28 + lampGlow * 1.55) * flicker;
        if (l.halo) {
          const hm = l.halo.material as THREE.SpriteMaterial;
          hm.opacity = Math.min(0.75, (0.06 + lampGlow * 0.52) * flicker);
          const s = (2.1 + lampGlow * 1.45) * (0.96 + flicker * 0.05);
          l.halo.scale.set(s, s, 1);
        }
        const dSq = (l.worldX - this.px) ** 2 + (l.worldZ - this.pz) ** 2;
        if (dSq <= 45 * 45) {
          nearLanterns.push({ distSq: dSq, x: l.worldX, z: l.worldZ });
        }
      }
      if (chunk.firefliesMesh) {
        chunk.firefliesMesh.visible = this.zone === 'TOWN' && lampGlow > 0.18 && wKind !== 'STORM';
        const mat = chunk.firefliesMesh.material as THREE.PointsMaterial;
        mat.opacity = Math.min(0.88, lampGlow * (0.72 + Math.sin(elapsed * 2.4) * 0.16));
      }
    }
    nearLanterns.sort((a, b) => a.distSq - b.distSq);
    this.townLanternPool.forEach((pl, i) => {
      const target = nearLanterns[i];
      if (target && lampGlow > 0.05) {
        pl.position.set(target.x + 0.4, 3.0, target.z);
        pl.intensity = lampGlow * (11.5 + Math.sin(elapsed * 5.2 + target.x) * 1.25);
      } else {
        pl.intensity = 0;
      }
    });
  }

  public setWeather(weather: WeatherState): void {
    this.weatherState = weather;
    const isRainOrStorm = weather.kind === 'RAIN' || weather.kind === 'STORM';
    const isSnow = weather.kind === 'SNOW';
    const outdoors = this.zone !== 'DUNGEON';
    this.weatherPoints.visible = isSnow && outdoors;
    this.rainLines.visible = isRainOrStorm && outdoors;
    if (isSnow) {
      this.weatherPointsMat.color.setHex(0xe8f4ff);
      this.weatherPointsMat.size = 0.28;
      this.weatherPointsMat.opacity = 0.82;
    } else if (weather.kind === 'STORM') {
      this.rainMat.color.setHex(0xc4dcff);
      this.rainMat.opacity = 0.56;
    } else {
      this.rainMat.color.setHex(0x9ecaff);
      this.rainMat.opacity = 0.36;
    }
    if (this.zone === 'TOWN' || this.zone === 'HOMESTEAD') {
      this.applyTownLighting(this.elapsed);
    }
  }

  public getDayPhase(): DayPhase {
    const t =
      this.timeMode === 'DAY'
        ? 0.15
        : this.timeMode === 'DUSK'
          ? 0.48
          : this.timeMode === 'NIGHT'
            ? 0.78
            : this.dayPhase;
    if (t >= 0.62 && t <= 0.88) return 'NIGHT';
    if (t > 0.36 && t < 0.62) return 'DUSK';
    if (t > 0.88) return 'DAWN';
    return 'DAY';
  }

  public syncHomestead(state: HomesteadState): void {
    const houseStyle = state.houseStyle || 'COTTAGE';
    const sig = JSON.stringify({
      tier: state.tier,
      houseStyle,
      plots: state.plots.map((p) => `${p.cropId || '-'}:${p.stage}:${p.watered ? 1 : 0}`),
      furn: state.furniture.map((f) => `${f.id}:${f.templateId}:${f.x.toFixed(2)}:${f.z.toFixed(2)}:${f.rotY.toFixed(2)}`),
    });
    if (sig === this.lastHomesteadSignature && this.homesteadGroup.children.length > 0) return;
    this.lastHomesteadSignature = sig;

    while (this.homesteadGroup.children.length > 0) {
      this.homesteadGroup.remove(this.homesteadGroup.children[0]);
    }
    this.homesteadClickables = [];

    const estate = createHomesteadEstate(state.tier, this.textures.contactShadow, houseStyle);
    this.homesteadGroup.add(estate);

    // Hearth, Bench, Stash Vault & Return Gate clickables
    const addFixedClickable = (id: string, label: string, x: number, z: number, radius = 1.35) => {
      const proxy = new THREE.Mesh(
        new THREE.CylinderGeometry(radius, radius, 2.2, 8),
        new THREE.MeshBasicMaterial({ visible: false }),
      );
      proxy.position.set(x, 1.1, z);
      this.homesteadGroup.add(proxy);
      this.homesteadClickables.push({ proxy, kind: 'HOMESTEAD_PROP', id, label, x, z });
    };

    addFixedClickable('HEARTH', 'Homestead Hearth (Warm & Cook)', 0, -3.1, 1.45);
    addFixedClickable('BENCH', 'Carpentry & Homestead Bench', -4.1, -2.5, 1.3);
    addFixedClickable('STASH', 'Homestead Vault Chest', 4.1, -2.5, 1.3);
    addFixedClickable('EXIT', 'Return Waygate to Britannia', 0, 9.4, 1.65);

    const activeLimit = HOMESTEAD_TIERS[state.tier - 1].plotCount;
    const plotCoords: [number, number][] = [
      [-4.4, 1.5],
      [-4.4, 4.3],
      [4.4, 1.5],
      [4.4, 4.3],
      [-4.4, 7.1],
      [4.4, 7.1],
      [-7.2, 2.9],
      [-7.2, 5.7],
      [7.2, 4.3],
    ];

    for (let i = 0; i < plotCoords.length; i++) {
      const [px, pz] = plotCoords[i];
      const plot = state.plots[i];
      const unlocked = i < activeLimit;
      const cropDef = plot?.cropId ? CROPS[plot.cropId] : null;
      const hex = cropDef ? Number(cropDef.color.replace('#', '0x')) : 0xe5b24c;
      const mesh = createHomesteadPlotMesh({
        cropColorHex: hex,
        stage: plot?.stage ?? 'EMPTY',
        watered: Boolean(plot?.watered),
        unlocked,
      });
      mesh.position.set(px, 0, pz);
      this.homesteadGroup.add(mesh);

      const label = !unlocked
        ? `Plot ${i + 1} (Upgrade Homestead to Unlock)`
        : !cropDef
          ? `Garden Plot ${i + 1} (Click to Plant)`
          : plot.stage === 'RIPE'
            ? `${cropDef.name} — RIPE! (Click to Harvest)`
            : `${cropDef.name} (${plot.stage}${plot.watered ? ' · Watered' : ' · Dry'})`;
      addFixedClickable(`PLOT:${i}`, label, px, pz, 1.15);
    }

    for (const f of state.furniture) {
      const fMesh = createHomesteadFurnitureMesh(f.templateId);
      fMesh.position.set(f.x, 0, f.z);
      fMesh.rotation.y = f.rotY;
      this.homesteadGroup.add(fMesh);
    }
  }

  public setTitleMode(on: boolean): void {
    this.titleMode = on;
  }

  public setGhostMode(ghost: boolean): void {
    this.ghostMode = ghost;
    for (const mat of this.selfHero.ghostMats) {
      mat.transparent = ghost;
      mat.opacity = ghost ? 0.42 : 1.0;
      if (ghost) {
        mat.emissive.setHex(0x60a5fa);
        mat.emissiveIntensity = 0.35;
      } else {
        mat.emissive.setHex(0x000000);
        mat.emissiveIntensity = 0;
      }
    }
  }

  public setCompanions(count: number, speciesList: string[]): void {
    for (const c of this.companions) {
      this.companionGroup.remove(c.refs.root);
    }
    this.companions = [];
    const safe = Math.min(3, count);
    for (let i = 0; i < safe; i++) {
      const species = speciesList[i] || 'Britain Hart';
      const upper = species.toUpperCase();
      const kind: 'STAG' | 'WOLF' | 'BOAR' | 'BEAR' = upper.includes('WOLF')
        ? 'WOLF'
        : upper.includes('BOAR')
          ? 'BOAR'
          : upper.includes('BEAR')
            ? 'BEAR'
            : 'STAG';
      const refs = createCreatureModel(kind, this.textures.contactShadow);
      refs.root.scale.setScalar(0.75);
      const sx = this.px - 1.6 - i * 1.1;
      const sz = this.pz + 1.2;
      refs.root.position.set(sx, 0, sz);
      this.companionGroup.add(refs.root);
      this.companions.push({ refs, species, x: sx, z: sz, cd: 0.4 + i * 0.3, pounce: 0, walkPhase: i * 1.2 });
    }
  }

  public setSelfGearVisual(vis: GearVisual): void {
    if (vis.moveStyle) this.selfMoveStyle = vis.moveStyle;
    applyHeroGearVisual(this.selfHero, vis);
    applyHeroEnchantVisual(this.selfAura, vis);
  }

  public setMovementAndCameraConfig(cfg: {
    moveStyle?: HeroMoveStyle;
    cameraPreset?: CameraPresetMode;
    cameraSmooth?: 'SNAPPY' | 'CINEMATIC';
  }): void {
    if (cfg.moveStyle) this.selfMoveStyle = cfg.moveStyle;
    if (cfg.cameraPreset) this.cameraPreset = cfg.cameraPreset;
    if (cfg.cameraSmooth) this.cameraSmooth = cfg.cameraSmooth;
  }

  public setTimeMode(mode: 'AUTO' | 'DAY' | 'DUSK' | 'NIGHT'): void {
    this.timeMode = mode;
    if (this.zone === 'TOWN') this.applyTownLighting(this.elapsed);
  }

  public setJoystickVector(ix: number, iz: number): void {
    const mag = Math.hypot(ix, iz);
    if (mag > 1) {
      this.joyX = ix / mag;
      this.joyZ = iz / mag;
    } else {
      this.joyX = ix;
      this.joyZ = iz;
    }
  }

  private applyQuestBadgeStyle(badgeEl: HTMLSpanElement): void {
    if (this.activeQuestStatus === 'COMPLETE') {
      badgeEl.textContent = '[?]';
      badgeEl.style.color = '#34D399';
    } else if (this.activeQuestStatus === 'ACTIVE') {
      badgeEl.textContent = '[…]';
      badgeEl.style.color = '#94A3B8';
    } else {
      badgeEl.textContent = '[!]';
      badgeEl.style.color = '#FACC15';
    }
  }

  public setQuestStatus(status: 'NONE' | 'ACTIVE' | 'COMPLETE'): void {
    if (this.activeQuestStatus === status) return;
    this.activeQuestStatus = status;
    for (const chunk of this.loadedChunks.values()) {
      for (const npc of chunk.npcs) {
        if (npc.badgeEl) this.applyQuestBadgeStyle(npc.badgeEl);
      }
    }
  }

  public getPlayerRotY(): number {
    return this.protY;
  }

  public syncDungeonFeatures(
    chests: DungeonChest[],
    traps: DungeonTrap[],
    secretRevealed: boolean,
    switches: DungeonSwitch[] = [],
    altars: DungeonAltar[] = [],
    urns: DungeonUrn[] = [],
    sanctumUnlocked = false,
  ): void {
    this.secretRevealed = secretRevealed;
    this.sanctumUnlocked = sanctumUnlocked;
    if (this.secretWallMesh) {
      this.secretWallMesh.visible = !secretRevealed;
    }
    if (this.sanctumBarrierMesh) {
      this.sanctumBarrierMesh.visible = !sanctumUnlocked;
    }

    // Chests
    const chestIds = new Set<string>();
    for (const c of chests) {
      chestIds.add(c.id);
      let entry = this.chestVisuals.get(c.id);
      if (!entry) {
        const vis = createTreasureChest(c.isSecret, this.textures.contactShadow);
        vis.group.position.set(c.x, 0, c.z);
        const proxy = new THREE.Mesh(
          new THREE.CylinderGeometry(0.95, 0.95, 1.8, 8),
          new THREE.MeshBasicMaterial({ visible: false }),
        );
        proxy.position.set(c.x, 0.9, c.z);
        this.dungeonGroup.add(vis.group, proxy);
        entry = { data: c, vis, proxy };
        this.chestVisuals.set(c.id, entry);
      }
      entry.data = c;
      const visible = !c.isSecret || secretRevealed;
      entry.vis.group.visible = visible;
      entry.proxy.visible = visible && !c.opened;
      entry.vis.lid.rotation.x = c.opened ? -0.95 : 0;
      entry.vis.lid.position.y = c.opened ? 0.92 : 0.62;
      entry.vis.lid.position.z = c.opened ? -0.26 : 0;
      const armed = c.isTrapped && !c.disarmed;
      entry.vis.auraRing.visible = !c.opened && (c.isLocked || armed || c.isSecret);
      const auraMat = entry.vis.auraRing.material as THREE.MeshBasicMaterial;
      auraMat.color.setHex(armed ? 0xef4444 : c.isSecret ? 0xfacc15 : 0xf59e0b);
      entry.vis.lockMat.emissiveIntensity = c.opened ? 0 : c.isLocked ? 0.7 : 0.15;
      entry.vis.lockMat.color.setHex(c.opened ? 0x52525b : armed ? 0xef4444 : 0xe5b24c);
      const stateLabel = c.opened
        ? 'Empty Chest'
        : armed
          ? `${c.isSecret ? 'Secret ' : ''}Trapped Chest (Click to Disarm)`
          : c.isLocked
            ? `${c.isSecret ? 'Secret ' : ''}Locked Chest (Lockpick)`
            : `${c.isSecret ? 'Secret ' : ''}Treasure Chest`;
      entry.proxy.userData = { label: stateLabel, chestId: c.id };
    }
    for (const [id, entry] of this.chestVisuals.entries()) {
      if (!chestIds.has(id)) {
        this.dungeonGroup.remove(entry.vis.group, entry.proxy);
        this.chestVisuals.delete(id);
      }
    }

    // Traps
    const trapIds = new Set<string>();
    for (const t of traps) {
      trapIds.add(t.id);
      let entry = this.trapVisuals.get(t.id);
      if (!entry) {
        const vis = createFloorTrap(t.radius, t.kind ?? 'SPIKE');
        vis.group.position.set(t.x, 0, t.z);
        const proxy = new THREE.Mesh(
          new THREE.CylinderGeometry(t.radius, t.radius, 0.9, 10),
          new THREE.MeshBasicMaterial({ visible: false }),
        );
        proxy.position.set(t.x, 0.45, t.z);
        this.dungeonGroup.add(vis.group, proxy);
        entry = { data: t, vis, proxy };
        this.trapVisuals.set(t.id, entry);
      }
      entry.data = t;
      entry.vis.spikes.visible = t.triggeredUntil > Date.now() && !t.disarmed;
      const armedHex = t.kind === 'FROST_RUNE' ? 0x38bdf8 : t.kind === 'POISON_VENT' ? 0x4ade80 : 0xef4444;
      entry.vis.ringMat.color.setHex(t.disarmed ? 0x5dc489 : armedHex);
      entry.vis.ringMat.opacity = t.disarmed ? 0.14 : t.revealed ? 0.56 : 0.12;
      entry.proxy.visible = t.revealed && !t.disarmed;
      const trapLabel =
        t.kind === 'FROST_RUNE'
          ? 'Frost Rune Trap (Click to Disarm)'
          : t.kind === 'POISON_VENT'
            ? 'Poison Vent Trap (Click to Disarm)'
            : 'Floor Spike Trap (Click to Disarm)';
      entry.proxy.userData = { label: trapLabel, trapId: t.id };
    }
    for (const [id, entry] of this.trapVisuals.entries()) {
      if (!trapIds.has(id)) {
        this.dungeonGroup.remove(entry.vis.group, entry.proxy);
        this.trapVisuals.delete(id);
      }
    }

    // Runic Ward Switches
    const switchIds = new Set<string>();
    for (const sw of switches) {
      switchIds.add(sw.id);
      let entry = this.switchVisuals.get(sw.id);
      if (!entry) {
        const vis = createRunicSwitchPillar();
        vis.group.position.set(sw.x, 0, sw.z);
        const proxy = new THREE.Mesh(
          new THREE.CylinderGeometry(0.95, 0.95, 2.4, 8),
          new THREE.MeshBasicMaterial({ visible: false }),
        );
        proxy.position.set(sw.x, 1.2, sw.z);
        this.dungeonGroup.add(vis.group, proxy);
        entry = { data: sw, vis, proxy };
        this.switchVisuals.set(sw.id, entry);
      }
      entry.data = sw;
      const litHex = sw.activated ? 0x22d3ee : 0xf59e0b;
      entry.vis.orbMat.color.setHex(litHex);
      entry.vis.orbMat.emissive.setHex(litHex);
      entry.vis.orbMat.emissiveIntensity = sw.activated ? 1.25 : 0.5;
      entry.vis.haloMat.color.setHex(litHex);
      entry.vis.haloMat.opacity = sw.activated ? 0.65 : 0.38;
      entry.proxy.visible = !sw.activated;
      entry.proxy.userData = { label: `${sw.label} (Click to Ignite)`, switchId: sw.id };
    }
    for (const [id, entry] of this.switchVisuals.entries()) {
      if (!switchIds.has(id)) {
        this.dungeonGroup.remove(entry.vis.group, entry.proxy);
        this.switchVisuals.delete(id);
      }
    }

    // Dungeon Altars
    const altarIds = new Set<string>();
    for (const al of altars) {
      altarIds.add(al.id);
      let entry = this.altarVisuals.get(al.id);
      if (!entry) {
        const vis = createDungeonAltar(al.kind);
        vis.group.position.set(al.x, 0, al.z);
        const proxy = new THREE.Mesh(
          new THREE.CylinderGeometry(1.3, 1.3, 2.0, 8),
          new THREE.MeshBasicMaterial({ visible: false }),
        );
        proxy.position.set(al.x, 1.0, al.z);
        this.dungeonGroup.add(vis.group, proxy);
        entry = { data: al, vis, proxy };
        this.altarVisuals.set(al.id, entry);
      }
      entry.data = al;
      entry.vis.coreMat.emissiveIntensity = al.used ? 0.08 : 0.9;
      entry.vis.ringMat.opacity = al.used ? 0.1 : 0.45;
      entry.proxy.visible = !al.used;
      entry.proxy.userData = {
        label: al.kind === 'RENEWAL' ? `${al.label} (Restore Vitals)` : `${al.label} (-22 HP · Forge Relic)`,
        altarId: al.id,
      };
    }
    for (const [id, entry] of this.altarVisuals.entries()) {
      if (!altarIds.has(id)) {
        this.dungeonGroup.remove(entry.vis.group, entry.proxy);
        this.altarVisuals.delete(id);
      }
    }

    // Breakable Relic Urns
    const urnIds = new Set<string>();
    for (const u of urns) {
      urnIds.add(u.id);
      let entry = this.urnVisuals.get(u.id);
      if (!entry) {
        const vis = createRelicUrn(this.textures.contactShadow);
        vis.group.position.set(u.x, 0, u.z);
        const proxy = new THREE.Mesh(
          new THREE.CylinderGeometry(0.6, 0.6, 1.2, 8),
          new THREE.MeshBasicMaterial({ visible: false }),
        );
        proxy.position.set(u.x, 0.6, u.z);
        this.dungeonGroup.add(vis.group, proxy);
        entry = { data: u, vis, proxy };
        this.urnVisuals.set(u.id, entry);
      }
      entry.data = u;
      entry.vis.group.visible = !u.smashed;
      entry.proxy.visible = !u.smashed;
      entry.proxy.userData = { label: 'Relic Urn (Click to Smash)', urnId: u.id };
    }
    for (const [id, entry] of this.urnVisuals.entries()) {
      if (!urnIds.has(id)) {
        this.dungeonGroup.remove(entry.vis.group, entry.proxy);
        this.urnVisuals.delete(id);
      }
    }
  }

  public syncEnemies(enemies: LiveEnemyState[]): void {
    const aliveIds = new Set<string>();
    for (const e of enemies) {
      if (!e.alive) continue;
      aliveIds.add(e.id);
      const visNow = this.isEnemyVisibleInCurrentLocation(e.zone, e.locationId, e.x, e.z);
      let vis = this.enemyVisuals.get(e.id);
      if (!vis) {
        const model = createEnemyModel(e.archetype, this.textures.contactShadow);
        const gy = this.groundYAt(e.x, e.z);
        model.root.position.set(e.x, gy, e.z);
        model.root.visible = visNow;
        const proxy = new THREE.Mesh(
          new THREE.CylinderGeometry(e.isBoss ? 1.8 : 0.95, e.isBoss ? 1.8 : 0.95, e.isBoss ? 3.8 : 2.2, 8),
          new THREE.MeshBasicMaterial({ visible: false }),
        );
        proxy.position.set(e.x, gy + (e.isBoss ? 1.9 : 1.1), e.z);
        proxy.visible = visNow;
        this.actorsGroup.add(model.root, proxy);

        let hpBarEl: HTMLDivElement | null = null;
        let hpFillEl: HTMLDivElement | null = null;
        if (this.floatLayer) {
          hpBarEl = document.createElement('div');
          hpBarEl.style.position = 'absolute';
          hpBarEl.style.transform = 'translate(-50%, -100%)';
          hpBarEl.style.width = e.isBoss ? '72px' : '42px';
          hpBarEl.style.height = e.isBoss ? '6px' : '4px';
          hpBarEl.style.borderRadius = '3px';
          hpBarEl.style.background = 'rgba(10,12,18,0.82)';
          hpBarEl.style.border = e.isBoss ? '1px solid rgba(229,178,76,0.75)' : '1px solid rgba(255,255,255,0.22)';
          hpBarEl.style.overflow = 'hidden';
          hpBarEl.style.pointerEvents = 'none';
          hpBarEl.style.display = visNow ? 'block' : 'none';
          hpFillEl = document.createElement('div');
          hpFillEl.style.height = '100%';
          hpFillEl.style.width = '100%';
          hpFillEl.style.background = e.isBoss ? '#e04f44' : '#c83e3b';
          hpBarEl.appendChild(hpFillEl);
          this.floatLayer.appendChild(hpBarEl);
        }

        vis = {
          id: e.id,
          zone: e.zone,
          locationId: e.locationId,
          archetype: e.archetype,
          model,
          targetX: e.x,
          targetZ: e.z,
          targetRotY: e.rotY,
          lastHitAt: e.lastHitAt,
          hitRecoil: 0,
          walkPhase: Math.random() * Math.PI * 2,
          windupUntil: e.windupUntil,
          windupKind: e.windupKind,
          hp: e.hp,
          maxHp: e.maxHp,
          isBoss: e.isBoss,
          bossPhase: e.bossPhase ?? 1,
          name: e.name,
          proxy,
          hpBarEl,
          hpFillEl,
        };
        this.enemyVisuals.set(e.id, vis);
      } else {
        if (e.lastHitAt > vis.lastHitAt) {
          vis.lastHitAt = e.lastHitAt;
          vis.hitRecoil = 1.0;
          if (visNow) this.flashEnemy(vis);
        }
        vis.zone = e.zone;
        vis.locationId = e.locationId;
        vis.archetype = e.archetype;
        vis.targetX = e.x;
        vis.targetZ = e.z;
        vis.targetRotY = e.rotY;
        vis.windupUntil = e.windupUntil;
        vis.windupKind = e.windupKind;
        vis.hp = e.hp;
        vis.maxHp = e.maxHp;
        vis.bossPhase = e.bossPhase ?? 1;
        vis.name = e.name;
        vis.model.root.visible = visNow;
        vis.proxy.visible = visNow;
      }

      if (vis.hpFillEl) {
        const pct = Math.max(0, Math.min(100, (e.hp / Math.max(1, e.maxHp)) * 100));
        vis.hpFillEl.style.width = `${pct}%`;
        vis.hpFillEl.style.background = e.isBoss
          ? e.bossPhase === 3
            ? '#ff3b30'
            : e.bossPhase === 2
              ? '#a855f7'
              : '#e5b24c'
          : '#c83e3b';
      }

      const tmat = vis.model.telegraph.material as THREE.MeshBasicMaterial;
      const winding = e.windupUntil > Date.now();
      if (e.windupKind === 'BOSS_METEOR') {
        tmat.color.setHex(0xff5722);
        tmat.opacity = winding ? 0.78 : 0;
        vis.model.telegraph.scale.setScalar(1.38);
      } else if (e.windupKind === 'BOSS_NOVA') {
        tmat.color.setHex(0xa855f7);
        tmat.opacity = winding ? 0.72 : 0;
        vis.model.telegraph.scale.setScalar(1.32);
      } else if (e.windupKind === 'BOSS_SLAM') {
        tmat.color.setHex(0xef4444);
        tmat.opacity = winding ? 0.68 : 0;
        vis.model.telegraph.scale.setScalar(1.18);
      } else {
        tmat.color.setHex(0xffaa33);
        tmat.opacity = winding ? 0.45 : 0;
        vis.model.telegraph.scale.setScalar(0.85);
      }
      const phaseTag = e.isBoss && e.bossPhase && e.bossPhase > 1 ? ` [P${e.bossPhase}]` : '';
      vis.proxy.userData = { label: `${e.name}${phaseTag} (${e.hp}/${e.maxHp})`, enemyId: e.id };
    }

    for (const [id, vis] of this.enemyVisuals.entries()) {
      if (!aliveIds.has(id)) {
        this.actorsGroup.remove(vis.model.root, vis.proxy);
        vis.hpBarEl?.remove();
        this.enemyVisuals.delete(id);
        if (this.engagedEnemyId === id) this.engagedEnemyId = null;
      }
    }
  }

  private flashEnemy(vis: EnemyVisual): void {
    for (const m of vis.model.hitMats) {
      m.emissive.setHex(0xffffff);
      m.emissiveIntensity = 0.8;
    }
    window.setTimeout(() => {
      if (this.disposed) return;
      for (const m of vis.model.hitMats) {
        m.emissive.setHex(0x000000);
        m.emissiveIntensity = 0;
      }
    }, 90);
  }

  public syncLoot(drops: WorldLootDrop[]): void {
    const ids = new Set<string>();
    for (const d of drops) {
      ids.add(d.id);
      const visNow = this.isEnemyVisibleInCurrentLocation(d.zone, d.locationId, d.x, d.z);
      const existing = this.lootVisuals.get(d.id);
      if (existing) {
        existing.mesh.visible = visNow;
        existing.proxy.visible = visNow;
        continue;
      }
      const mesh = createLootDropMesh(d.rarity);
      const gy = this.groundYAt(d.x, d.z);
      mesh.position.set(d.x, gy, d.z);
      mesh.visible = visNow;
      const proxy = new THREE.Mesh(
        new THREE.CylinderGeometry(0.95, 0.95, 2.2, 8),
        new THREE.MeshBasicMaterial({ visible: false }),
      );
      proxy.position.set(d.x, gy + 1.1, d.z);
      proxy.visible = visNow;
      proxy.userData = { label: d.label, lootId: d.id };
      this.actorsGroup.add(mesh, proxy);
      this.lootVisuals.set(d.id, { mesh, zone: d.zone, locationId: d.locationId, proxy });
    }
    for (const [id, lv] of this.lootVisuals.entries()) {
      if (!ids.has(id)) {
        this.actorsGroup.remove(lv.mesh, lv.proxy);
        this.lootVisuals.delete(id);
      }
    }
  }

  public syncRemotePlayers(players: RemotePlayerState[], selfId: string | null): void {
    const ids = new Set<string>();
    for (const p of players) {
      if (p.id === selfId) continue;
      ids.add(p.id);
      const visNow =
        p.zone === this.zone &&
        (this.zone === 'TOWN'
          ? Math.hypot(p.x - this.px, p.z - this.pz) <= OVERWORLD_VIEW_RADIUS
          : p.dungeonId === this.dungeonId);
      let entry = this.remoteHeroes.get(p.id);
      if (!entry) {
        const refs = createAdventurerModel(p.cloakColor || '#4b7b52', this.textures.contactShadow, false);
        refs.root.position.set(p.x, 0, p.z);
        refs.root.visible = visNow;
        const proxy = new THREE.Mesh(
          new THREE.CylinderGeometry(0.9, 0.9, 2.2, 8),
          new THREE.MeshBasicMaterial({ visible: false }),
        );
        proxy.position.set(p.x, 1.1, p.z);
        proxy.visible = visNow;
        this.actorsGroup.add(refs.root, proxy);
        entry = {
          refs,
          anim: {
            walkPhase: 0,
            actionTimer: 0,
            actionDuration: 0.3,
            actionKind: 'MELEE',
            hitFlinch: 0,
          },
          tx: p.x,
          tz: p.z,
          trot: p.rotY,
          zone: p.zone,
          townId: p.townId || DEFAULT_TOWN_ID,
          dungeonId: p.dungeonId || DEFAULT_DUNGEON_ID,
          name: p.name,
          ghost: p.ghostMode,
          moveStyle: p.gearVisual?.moveStyle || 'HEROIC_STRIDE',
          aura: createHeroEnchantAura(refs, this.haloTex, this.enchantHaloGeo),
          proxy,
        };
        this.remoteHeroes.set(p.id, entry);
      } else {
        entry.tx = p.x;
        entry.tz = p.z;
        entry.trot = p.rotY;
        entry.zone = p.zone;
        entry.townId = p.townId || entry.townId;
        entry.dungeonId = p.dungeonId || entry.dungeonId;
        entry.name = p.name;
        entry.ghost = p.ghostMode;
        if (p.gearVisual?.moveStyle) entry.moveStyle = p.gearVisual.moveStyle;
        entry.refs.root.visible = visNow;
        entry.proxy.visible = visNow;
      }
      if (p.gearVisual) {
        applyHeroGearVisual(entry.refs, p.gearVisual);
        applyHeroEnchantVisual(entry.aura, p.gearVisual);
      }
      entry.proxy.userData = {
        label: p.ghostMode ? `${p.name} (Spirit — Click to Revive)` : `${p.name} · ${p.title}`,
        playerId: p.id,
      };
      for (const m of entry.refs.ghostMats) {
        m.transparent = p.ghostMode;
        m.opacity = p.ghostMode ? 0.45 : 1.0;
      }
    }
    for (const [id, entry] of this.remoteHeroes.entries()) {
      if (!ids.has(id)) {
        disposeHeroEnchantAura(entry.aura);
        this.actorsGroup.remove(entry.refs.root, entry.proxy);
        this.remoteHeroes.delete(id);
      }
    }
  }

  public getPlayerPosition(): { x: number; z: number; rotY: number } {
    return { x: this.px, z: this.pz, rotY: this.protY };
  }

  public getEnemyPosition(enemyId: string): { x: number; z: number } | null {
    const ev = this.enemyVisuals.get(enemyId);
    if (!ev) return null;
    return { x: ev.model.root.position.x, z: ev.model.root.position.z };
  }

  private getParticleMat(colorHex: number, additive = false): THREE.MeshBasicMaterial {
    const key = additive ? -(colorHex + 1) : colorHex;
    let mat = this.particleMatCache.get(key);
    if (!mat) {
      mat = new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: additive,
        opacity: additive ? 0.92 : 1,
        depthWrite: !additive,
        blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
      });
      this.particleMatCache.set(key, mat);
    }
    return mat;
  }

  private spawnTrailParticle(
    x: number,
    y: number,
    z: number,
    colorHex: number,
    vx: number,
    vy: number,
    vz: number,
    opts?: { maxLife?: number; gravity?: number; startScale?: number; spark?: boolean; rotSpeed?: number },
  ): void {
    if (this.particles.length >= 220) {
      const oldest = this.particles.shift();
      if (oldest) this.fxGroup.remove(oldest.mesh);
    }
    const mesh = new THREE.Mesh(
      opts?.spark ? this.trailSparkGeo : this.particleGeo,
      this.getParticleMat(colorHex, true),
    );
    const s = opts?.startScale ?? 0.9;
    mesh.scale.setScalar(s);
    mesh.position.set(x, y, z);
    this.fxGroup.add(mesh);
    this.particles.push({
      mesh,
      vx,
      vy,
      vz,
      life: 0,
      maxLife: opts?.maxLife ?? 0.3,
      gravity: opts?.gravity ?? 1.8,
      startScale: s,
      rotSpeed: opts?.rotSpeed ?? (opts?.spark ? 8.5 : 0),
    });
  }

  private hexToCss(colorHex: number): string {
    return `#${(colorHex & 0xffffff).toString(16).padStart(6, '0')}`;
  }

  public spawnScreenShockwave(
    worldX: number,
    worldY: number,
    worldZ: number,
    opts?: { color?: string; radiusPx?: number; intensity?: number; duration?: number },
  ): void {
    const parent = this.floatLayer || this.container;
    if (!parent) return;
    if (this.shockwaves.length >= 6) {
      const oldest = this.shockwaves.shift();
      oldest?.el.remove();
    }
    const color = opts?.color || '#fde68a';
    const radiusPx = Math.max(48, Math.min(280, opts?.radiusPx ?? 128));
    const intensity = Math.max(0.25, Math.min(1.4, opts?.intensity ?? 0.85));
    const maxLife = Math.max(0.2, Math.min(0.85, opts?.duration ?? 0.42));

    const el = document.createElement('div');
    el.style.position = 'absolute';
    el.style.left = '0px';
    el.style.top = '0px';
    el.style.width = '0px';
    el.style.height = '0px';
    el.style.pointerEvents = 'none';
    el.style.zIndex = '95';
    el.style.transform = 'translate(-50%, -50%)';
    el.style.mixBlendMode = 'screen';

    const ringEl = document.createElement('div');
    ringEl.style.position = 'absolute';
    ringEl.style.left = '0px';
    ringEl.style.top = '0px';
    ringEl.style.borderRadius = '9999px';
    ringEl.style.transform = 'translate(-50%, -50%)';
    ringEl.style.border = `2.5px solid ${color}`;
    ringEl.style.boxShadow = `0 0 18px ${color}, inset 0 0 16px ${color}`;
    ringEl.style.background =
      `radial-gradient(circle, rgba(255,255,255,0) 56%, ${color}44 76%, rgba(255,255,255,0.68) 90%, rgba(255,255,255,0) 100%)`;

    const echoEl = document.createElement('div');
    echoEl.style.position = 'absolute';
    echoEl.style.left = '0px';
    echoEl.style.top = '0px';
    echoEl.style.borderRadius = '9999px';
    echoEl.style.transform = 'translate(-50%, -50%)';
    echoEl.style.border = '1.5px solid rgba(186, 230, 253, 0.85)';
    echoEl.style.boxShadow = '0 0 12px rgba(251, 146, 60, 0.55)';

    const flashEl = document.createElement('div');
    flashEl.style.position = 'absolute';
    flashEl.style.left = '0px';
    flashEl.style.top = '0px';
    flashEl.style.borderRadius = '9999px';
    flashEl.style.transform = 'translate(-50%, -50%)';
    flashEl.style.background = `radial-gradient(circle, rgba(255,255,255,0.9) 0%, ${color}99 35%, rgba(255,255,255,0) 75%)`;

    el.appendChild(echoEl);
    el.appendChild(ringEl);
    el.appendChild(flashEl);
    parent.appendChild(el);

    this.shockwaves.push({
      el,
      ringEl,
      echoEl,
      flashEl,
      worldX,
      worldY,
      worldZ,
      life: 0,
      maxLife,
      radiusPx,
      intensity,
    });
  }

  private emitHeroActionTrails(root: THREE.Group, anim: HeroAnimState, dt: number): void {
    if (anim.actionTimer <= 0) return;
    anim.trailAccum = (anim.trailAccum ?? 0) + dt;
    const interval = anim.actionKind === 'CLEAVE' ? 0.016 : anim.actionKind === 'MELEE' ? 0.02 : 0.028;
    if (anim.trailAccum < interval) return;
    anim.trailAccum = 0;

    const p = 1 - anim.actionTimer / Math.max(0.05, anim.actionDuration);
    const baseColor = anim.trailColorHex ?? (anim.actionKind === 'HEAL' ? 0x34d399 : anim.actionKind === 'CAST' ? 0x60a5fa : 0xf4cf76);
    const bx = root.position.x;
    const by = root.position.y;
    const bz = root.position.z;
    const yaw = root.rotation.y;

    if (anim.actionKind === 'MELEE') {
      const sweepAngle = yaw + THREE.MathUtils.lerp(-1.25, 1.25, p);
      const r = 1.68 + Math.sin(p * Math.PI) * 0.42;
      const sx = bx + Math.sin(sweepAngle) * r;
      const sz = bz + Math.cos(sweepAngle) * r;
      const sy = by + 1.05 + Math.cos(p * Math.PI) * 0.25 + (Math.random() - 0.5) * 0.14;
      const tx = Math.cos(sweepAngle) * 2.8;
      const tz = -Math.sin(sweepAngle) * 2.8;
      this.spawnTrailParticle(sx, sy, sz, baseColor, tx, 0.7 + Math.random() * 1.1, tz, {
        maxLife: 0.24 + Math.random() * 0.1,
        gravity: 3.4,
        startScale: 1.05,
        spark: true,
      });
      if (Math.random() < 0.65) {
        this.spawnTrailParticle(
          bx + Math.sin(sweepAngle) * (r * 0.8),
          sy - 0.08,
          bz + Math.cos(sweepAngle) * (r * 0.8),
          0xffffff,
          tx * 0.45,
          0.4,
          tz * 0.45,
          { maxLife: 0.18, gravity: 1.2, startScale: 0.65, spark: true },
        );
      }
    } else if (anim.actionKind === 'CLEAVE') {
      for (let arm = 0; arm < 2; arm++) {
        const ang = yaw + p * Math.PI * 2 + arm * Math.PI;
        const r = 1.9 + Math.sin(p * Math.PI) * 0.55;
        const sx = bx + Math.sin(ang) * r;
        const sz = bz + Math.cos(ang) * r;
        const sy = by + 1.0 + Math.sin(p * Math.PI * 2 + arm) * 0.22;
        this.spawnTrailParticle(sx, sy, sz, arm === 0 ? baseColor : 0xffffff, Math.cos(ang) * 3.6, 1.0, -Math.sin(ang) * 3.6, {
          maxLife: 0.3,
          gravity: 2.6,
          startScale: arm === 0 ? 1.15 : 0.8,
          spark: true,
        });
      }
    } else if (anim.actionKind === 'CAST' || anim.actionKind === 'HEAL') {
      const count = anim.actionKind === 'HEAL' ? 2 : 1;
      for (let k = 0; k < count; k++) {
        const ang = this.elapsed * 9.5 + p * Math.PI * 4 + k * Math.PI;
        const r = 0.72 + (1 - p) * 0.55;
        const sx = bx + Math.cos(ang) * r;
        const sz = bz + Math.sin(ang) * r;
        const sy = by + 0.45 + p * 1.45;
        this.spawnTrailParticle(
          sx,
          sy,
          sz,
          k === 0 ? baseColor : anim.actionKind === 'HEAL' ? 0xdcfce7 : 0xe0f2fe,
          Math.cos(ang + 1.2) * 0.8,
          1.9 + Math.random() * 1.2,
          Math.sin(ang + 1.2) * 0.8,
          { maxLife: 0.38 + Math.random() * 0.12, gravity: -1.1, startScale: 0.85, spark: anim.actionKind === 'CAST' },
        );
      }
    } else if (anim.actionKind === 'DODGE') {
      this.spawnTrailParticle(
        bx + (Math.random() - 0.5) * 0.5,
        by + 0.35 + Math.random() * 0.4,
        bz + (Math.random() - 0.5) * 0.5,
        baseColor,
        (Math.random() - 0.5) * 1.2,
        0.6 + Math.random() * 0.7,
        (Math.random() - 0.5) * 1.2,
        { maxLife: 0.28, gravity: 0.8, startScale: 0.9 },
      );
    }
  }

  public triggerSwingAnim(heavy = false, actionKind: HeroActionAnimKind = 'MELEE', trailColorHex = 0xf4cf76): void {
    this.selfAnim.actionKind = actionKind;
    this.selfAnim.actionDuration =
      actionKind === 'DODGE' ? 0.42 : actionKind === 'CLEAVE' ? 0.44 : actionKind === 'CAST' || actionKind === 'HEAL' ? 0.4 : 0.3;
    this.selfAnim.actionTimer = this.selfAnim.actionDuration;
    this.selfAnim.trailColorHex = trailColorHex;
    this.selfAnim.trailAccum = 0.1;
    if (actionKind === 'MELEE' || actionKind === 'CLEAVE') {
      this.weaponTrailDur = actionKind === 'CLEAVE' ? 0.38 : 0.24;
      this.weaponTrailTimer = this.weaponTrailDur;
      this.weaponTrailSpin = actionKind === 'CLEAVE';
      this.weaponTrailBaseRot = this.protY;
      this.weaponTrailMat.color.setHex(trailColorHex);
      this.weaponTrailMesh.visible = true;
      this.weaponTrailCoreMat.color.setHex(0xffffff);
      this.weaponTrailCoreMesh.visible = true;
      if (heavy) {
        const fx = this.px + (actionKind === 'CLEAVE' ? 0 : Math.sin(this.protY) * 1.55);
        const fz = this.pz + (actionKind === 'CLEAVE' ? 0 : Math.cos(this.protY) * 1.55);
        this.spawnScreenShockwave(fx, this.groundYAt(fx, fz) + 1.0, fz, {
          color: this.hexToCss(trailColorHex),
          radiusPx: actionKind === 'CLEAVE' ? 175 : 112,
          intensity: actionKind === 'CLEAVE' ? 0.95 : 0.72,
          duration: actionKind === 'CLEAVE' ? 0.46 : 0.32,
        });
      }
    } else if (actionKind === 'CAST' || actionKind === 'HEAL') {
      const castColor = trailColorHex === 0xf4cf76 ? (actionKind === 'HEAL' ? 0x34d399 : 0x60a5fa) : trailColorHex;
      this.selfAnim.trailColorHex = castColor;
      this.castHaloDur = actionKind === 'HEAL' ? 0.5 : 0.42;
      this.castHaloTimer = this.castHaloDur;
      this.castHaloX = this.px;
      this.castHaloZ = this.pz;
      this.castHaloMat.uniforms.uColor.value.setHex(castColor);
      this.castHaloMat.uniforms.uCoreColor.value.setHex(castColor).lerp(new THREE.Color(0xffffff), 0.72);
      this.castHaloMat.uniforms.uSeed.value = Math.random() * Math.PI * 2;
      this.castHaloMat.uniforms.uProgress.value = 0;
      this.castHaloMesh.visible = true;
      if (heavy) {
        this.spawnScreenShockwave(this.px, this.groundYAt(this.px, this.pz) + 1.15, this.pz, {
          color: this.hexToCss(castColor),
          radiusPx: 124,
          intensity: 0.72,
          duration: 0.36,
        });
      }
    }
    if (heavy) {
      this.hitstopTimer = 0.04;
      this.camShake = Math.max(this.camShake, 0.28);
    }
  }

  public triggerPlayerHitFlinch(): void {
    this.selfAnim.hitFlinch = 1.0;
  }

  public triggerTownPropReaction(id: string): void {
    for (const chunk of this.loadedChunks.values()) {
      const ds = chunk.dummies.get(id);
      if (ds) {
        ds.vel += (Math.random() > 0.5 ? 1 : -1) * 8.5;
      }
    }
  }

  public triggerRemotePlayerAction(playerId: string, action: string, targetX?: number, targetZ?: number): void {
    const entry = this.remoteHeroes.get(playerId);
    if (!entry || entry.zone !== this.zone) return;
    let kind: HeroActionAnimKind = 'MELEE';
    if (action === 'bushido_cleave' || action === 'chivalry_strike') kind = 'CLEAVE';
    else if (action === 'greater_heal') kind = 'HEAL';
    else if (action === 'ninjitsu_dash') kind = 'DODGE';
    else if (
      action === 'vas_flam' ||
      action === 'flame_strike' ||
      action === 'necromancy_wither' ||
      action === 'bardic_provoke' ||
      action === 'spellweaving_burst'
    ) {
      kind = 'CAST';
    }
    const color =
      action === 'vas_flam' || action === 'flame_strike'
        ? 0xfb923c
        : action === 'necromancy_wither'
          ? 0xa78bfa
          : action === 'greater_heal'
            ? 0x34d399
            : kind === 'CAST'
              ? 0x38bdf8
              : 0xf4cf76;
    entry.anim.actionKind = kind;
    entry.anim.actionDuration = kind === 'DODGE' ? 0.42 : kind === 'CLEAVE' ? 0.42 : 0.36;
    entry.anim.actionTimer = entry.anim.actionDuration;
    entry.anim.trailColorHex = color;
    entry.anim.trailAccum = 0.1;
    if (targetX !== undefined && targetZ !== undefined && kind === 'CAST') {
      this.spawnProjectile(entry.refs.root.position.x, entry.refs.root.position.z, targetX, targetZ, color, 0.26);
    }
  }

  public triggerScreenShake(amount = 0.35): void {
    this.camShake = Math.max(this.camShake, amount);
  }

  public getCursorWorld(): { x: number; z: number } {
    return { x: this.cursorWorldX, z: this.cursorWorldZ };
  }

  public walkToPoint(x: number, z: number): void {
    this.pendingInteract = null;
    this.engagedEnemyId = null;
    this.moveTarget = { x, z };
    this.placeMoveMarker(x, z);
  }

  public dashTowardCursor(distance = 4.5, colorHex = 0x93c5fd): { x: number; z: number } {
    const dx = this.cursorWorldX - this.px;
    const dz = this.cursorWorldZ - this.pz;
    const len = Math.hypot(dx, dz) || 1;
    const dirX = len > 0.2 ? dx / len : Math.sin(this.protY);
    const dirZ = len > 0.2 ? dz / len : Math.cos(this.protY);
    this.spawnBurst(this.px, 0.7, this.pz, colorHex, 10, 3.2);
    const steps = 6;
    for (let s = 1; s <= steps; s++) {
      const nx = this.px + dirX * (distance / steps);
      const nz = this.pz + dirZ * (distance / steps);
      if (this.zone === 'TOWN') {
        const res = resolveOverworldMove(this.px, this.pz, nx, nz, 0.7);
        if (res.moved) {
          this.px = res.x;
          this.pz = res.z;
        } else {
          break;
        }
      } else {
        const canWalk = !this.dungeonLayout || isWalkableDungeonPoint(nx, nz, this.dungeonLayout);
        if (canWalk) {
          this.px = nx;
          this.pz = nz;
        } else {
          break;
        }
      }
    }
    this.protY = Math.atan2(dirX, dirZ);
    this.moveTarget = null;
    this.spawnBurst(this.px, this.groundYAt(this.px, this.pz) + 0.6, this.pz, colorHex, 12, 3.8);
    return { x: this.px, z: this.pz };
  }

  private spellKindFromColor(colorHex: number): PixelSpellKind {
    if (colorHex === 0x4ade80 || colorHex === 0x5dc489 || colorHex === 0x22c55e) return 'HEAL';
    if (colorHex === 0xa78bfa || colorHex === 0xc084fc || colorHex === 0x8b5cf6) return 'NECRO';
    if (colorHex === 0xa3e635 || colorHex === 0x84cc16) return 'POISON';
    if (colorHex === 0xfef08a || colorHex === 0xfde047) return 'HOLY';
    if (colorHex === 0x38bdf8 || colorHex === 0x60a5fa) return 'ARCANE';
    return 'FIRE';
  }

  public spawnProjectile(
    fromX: number,
    fromZ: number,
    toX: number,
    toZ: number,
    colorHex: number,
    duration = 0.28,
    pixelKind?: PixelSpellKind,
  ): void {
    const mesh = new THREE.Mesh(
      this.particleGeo,
      this.getParticleMat(colorHex, true),
    );
    mesh.scale.setScalar(1.65);
    const startY = this.groundYAt(fromX, fromZ) + 1.35;
    mesh.position.set(fromX, startY, fromZ);
    const sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: this.textures.spellSprites[pixelKind ?? this.spellKindFromColor(colorHex)],
        transparent: true,
        depthWrite: false,
      }),
    );
    sprite.scale.setScalar(1.12);
    sprite.position.set(fromX, startY, fromZ);
    this.fxGroup.add(mesh, sprite);
    this.projectiles.push({
      mesh,
      sprite,
      startX: fromX,
      startZ: fromZ,
      endX: toX,
      endZ: toZ,
      t: 0,
      dur: duration,
      colorHex,
      trailAccum: 0.02,
    });
  }

  public spawnPixelSpellBurst(x: number, z: number, kind: PixelSpellKind, scale = 1.9): void {
    const sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: this.textures.spellSprites[kind],
        transparent: true,
        opacity: 0.96,
        depthWrite: false,
      }),
    );
    sprite.position.set(x, this.groundYAt(x, z) + 1.25, z);
    sprite.scale.setScalar(scale * 0.55);
    this.fxGroup.add(sprite);
    this.spellSpritesFx.push({ sprite, life: 0, maxLife: 0.52, baseScale: scale });
  }

  private createArcaneShockwaveMaterial(colorHex: number, seed = 0): THREE.ShaderMaterial {
    const base = new THREE.Color(colorHex);
    const core = base.clone().lerp(new THREE.Color(0xffffff), 0.72);
    return new THREE.ShaderMaterial({
      uniforms: {
        uProgress: { value: 0 },
        uColor: { value: base },
        uCoreColor: { value: core },
        uSeed: { value: seed },
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uProgress;
        uniform vec3 uColor;
        uniform vec3 uCoreColor;
        uniform float uSeed;
        varying vec2 vUv;
        void main() {
          vec2 p = (vUv - 0.5) * 2.0;
          float r = length(p);
          float a = atan(p.y, p.x);

          float ease = 1.0 - pow(1.0 - uProgress, 2.4);
          float lead = 0.14 + ease * 0.78;

          float mainWidth = 0.048 + (1.0 - uProgress) * 0.032;
          float mainBand = exp(-pow((r - lead) / mainWidth, 2.0));

          float echoR = max(0.02, lead - 0.15 - uProgress * 0.06);
          float echoBand = exp(-pow((r - echoR) / 0.034, 2.0)) * 0.65;

          float runeWave = 0.5 + 0.5 * sin(a * 12.0 + uSeed + uProgress * 5.2) * cos(a * 6.0 - uSeed * 1.3 - uProgress * 3.1);
          float glyphBand = exp(-pow((r - (lead - 0.075)) / 0.022, 2.0)) * smoothstep(0.32, 0.78, runeWave) * 0.88;

          float rays = pow(abs(sin(a * 7.0 + uSeed * 0.7)), 6.0)
            * smoothstep(0.03, 0.18, r)
            * (1.0 - smoothstep(lead * 0.68, lead, r))
            * max(0.0, 1.0 - uProgress * 1.85) * 0.68;

          float coreFlash = exp(-r * r * 14.0) * max(0.0, 1.0 - uProgress * 2.5) * 0.75;

          float energy = mainBand * 1.15 + echoBand + glyphBand + rays + coreFlash;
          float clip = 1.0 - smoothstep(0.92, 1.0, r);
          float fade = pow(max(0.0, 1.0 - uProgress), 1.15);
          float alpha = clamp(energy * clip * fade, 0.0, 1.0);
          if (alpha < 0.01) discard;

          float hot = clamp(mainBand * 0.72 + coreFlash * 0.9 + glyphBand * 0.45, 0.0, 1.0);
          vec3 col = mix(uColor, uCoreColor, hot);
          gl_FragColor = vec4(col, alpha * 0.94);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
  }

  private createArcaneShockwaveParticles(
    targetRadius: number,
    colorHex: number,
    count: number,
  ): { points: THREE.Points; mat: THREE.ShaderMaterial } {
    const positions = new Float32Array(count * 3);
    const angles = new Float32Array(count);
    const radiusScales = new Float32Array(count);
    const swirls = new Float32Array(count);
    const heights = new Float32Array(count);
    const sizes = new Float32Array(count);
    const phases = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      const baseAngle = (i / count) * Math.PI * 2;
      angles[i] = baseAngle + (Math.random() - 0.5) * 0.22;
      radiusScales[i] = 0.72 + Math.random() * 0.54;
      swirls[i] = (i % 2 === 0 ? 1 : -1) * (0.45 + Math.random() * 0.95);
      heights[i] = 0.35 + Math.random() * (0.75 + targetRadius * 0.16);
      sizes[i] = 0.95 + Math.random() * 1.15;
      phases[i] = Math.random() * Math.PI * 2;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aAngle', new THREE.BufferAttribute(angles, 1));
    geo.setAttribute('aRadiusScale', new THREE.BufferAttribute(radiusScales, 1));
    geo.setAttribute('aSwirl', new THREE.BufferAttribute(swirls, 1));
    geo.setAttribute('aHeight', new THREE.BufferAttribute(heights, 1));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

    const base = new THREE.Color(colorHex);
    const core = base.clone().lerp(new THREE.Color(0xffffff), 0.78);
    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uProgress: { value: 0 },
        uTargetRadius: { value: Math.max(0.85, targetRadius) },
        uColor: { value: base },
        uCoreColor: { value: core },
      },
      vertexShader: `
        attribute float aAngle;
        attribute float aRadiusScale;
        attribute float aSwirl;
        attribute float aHeight;
        attribute float aSize;
        attribute float aPhase;
        uniform float uProgress;
        uniform float uTargetRadius;
        varying float vLife;
        void main() {
          float ease = 1.0 - pow(1.0 - uProgress, 2.35);
          float ang = aAngle + uProgress * aSwirl;
          float rad = 0.18 + ease * uTargetRadius * aRadiusScale;
          float lift = sin(uProgress * 3.14159265) * aHeight + uProgress * aHeight * 0.55;
          vec3 pos = vec3(cos(ang) * rad, lift, sin(ang) * rad);
          vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
          gl_Position = projectionMatrix * mvPosition;
          float dist = max(1.0, -mvPosition.z);
          float pulse = 0.72 + 0.28 * sin(uProgress * 12.0 + aPhase);
          gl_PointSize = clamp((aSize * (1.0 - uProgress * 0.62) * pulse * 210.0) / dist, 2.0, 26.0);
          vLife = uProgress;
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        uniform vec3 uCoreColor;
        varying float vLife;
        void main() {
          vec2 c = gl_PointCoord - vec2(0.5);
          float d = length(c);
          if (d > 0.5) discard;
          float halo = smoothstep(0.5, 0.06, d);
          float core = smoothstep(0.24, 0.0, d);
          float fade = pow(max(0.0, 1.0 - vLife), 1.25);
          vec3 col = mix(uColor, uCoreColor, core * 0.85 + (1.0 - vLife) * 0.3);
          gl_FragColor = vec4(col, (halo * 0.82 + core * 0.6) * fade);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const points = new THREE.Points(geo, mat);
    points.frustumCulled = false;
    return { points, mat };
  }

  private spawnArcaneBlastEffect(
    x: number,
    z: number,
    radius: number,
    colorHex: number,
    maxLife = 0.54,
    withScreenWave = true,
  ): void {
    const baseY = this.groundYAt(x, z) + 0.14;
    const targetScale = Math.max(0.85, radius);
    const group = new THREE.Group();
    group.position.set(x, baseY, z);

    const sigilMat = this.createArcaneShockwaveMaterial(colorHex, Math.random() * Math.PI * 2);
    const sigilMesh = new THREE.Mesh(this.arcaneShockwaveGeo, sigilMat);
    sigilMesh.rotation.x = -Math.PI / 2;
    sigilMesh.scale.setScalar(targetScale * 1.15);

    const echoMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(colorHex).lerp(new THREE.Color(0xffffff), 0.45),
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const echoMesh = new THREE.Mesh(this.blastEchoRingGeo, echoMat);
    echoMesh.rotation.x = -Math.PI / 2;
    echoMesh.scale.setScalar(0.35);

    const particleCount = Math.min(48, Math.max(20, Math.round(16 + targetRadiusCount(targetScale) * 8)));
    const { points: particles, mat: particlesMat } = this.createArcaneShockwaveParticles(
      targetScale,
      colorHex,
      particleCount,
    );

    group.add(sigilMesh, echoMesh, particles);
    this.fxGroup.add(group);
    this.blasts.push({
      group,
      sigilMesh,
      sigilMat,
      echoMesh,
      echoMat,
      particles,
      particlesMat,
      life: 0,
      maxLife,
      targetScale,
      baseY,
      spinSpeed: (Math.random() > 0.5 ? 1 : -1) * (1.2 + Math.random() * 1.4),
    });

    if (withScreenWave) {
      this.spawnScreenShockwave(x, this.groundYAt(x, z) + 0.85, z, {
        color: this.hexToCss(colorHex),
        radiusPx: Math.max(96, Math.min(240, 72 + radius * 34)),
        intensity: Math.max(0.65, Math.min(1.15, 0.55 + radius * 0.12)),
        duration: Math.max(0.32, Math.min(0.62, maxLife)),
      });
    }

    function targetRadiusCount(r: number): number {
      return Math.min(4, Math.max(1, r));
    }
  }

  public spawnGroundBlast(x: number, z: number, radius: number, colorHex: number, maxLife = 0.54): void {
    this.spawnArcaneBlastEffect(x, z, radius, colorHex, Math.max(0.42, maxLife), true);
    this.spawnPixelSpellBurst(x, z, this.spellKindFromColor(colorHex), Math.max(1.5, Math.min(3.2, radius * 0.85)));
  }

  public spawnBurst(x: number, y: number, z: number, colorHex: number, count = 12, speed = 4.5): void {
    const mat = this.getParticleMat(colorHex, false);
    for (let i = 0; i < count; i++) {
      if (this.particles.length >= 220) {
        const oldest = this.particles.shift();
        if (oldest) this.fxGroup.remove(oldest.mesh);
      }
      const m = new THREE.Mesh(this.particleGeo, mat);
      m.position.set(x, y, z);
      const a = Math.random() * Math.PI * 2;
      const spd = (0.4 + Math.random() * 0.8) * speed;
      this.fxGroup.add(m);
      this.particles.push({
        mesh: m,
        vx: Math.cos(a) * spd,
        vy: 1.5 + Math.random() * 3.8,
        vz: Math.sin(a) * spd,
        life: 0,
        maxLife: 0.45 + Math.random() * 0.35,
        gravity: 9.5,
        startScale: 1.0,
      });
    }
  }

  public spawnFloatingText(
    worldX: number,
    worldY: number,
    worldZ: number,
    text: string,
    colorOrOpts: string | FloatingTextOptions = '#F4EFE2',
  ): void {
    if (!this.floatLayer) return;
    const opts: FloatingTextOptions =
      typeof colorOrOpts === 'string' ? { color: colorOrOpts } : colorOrOpts;

    if (opts.isSkillGain) {
      const category: SkillCategory = opts.skillCategory || 'COMBAT';
      const theme = SKILL_CATEGORY_THEMES[category] || SKILL_CATEGORY_THEMES.COMBAT;

      const el = document.createElement('div');
      el.style.position = 'absolute';
      el.style.transform = 'translate(-50%, -50%) scale(0.65)';
      el.style.pointerEvents = 'none';
      el.style.whiteSpace = 'nowrap';
      el.style.zIndex = '130';
      el.style.userSelect = 'none';

      // Radial animated flare background element
      const flareEl = document.createElement('div');
      flareEl.style.position = 'absolute';
      flareEl.style.left = '50%';
      flareEl.style.top = '50%';
      flareEl.style.transform = 'translate(-50%, -50%) scale(0.5)';
      flareEl.style.width = '160px';
      flareEl.style.height = '160px';
      flareEl.style.borderRadius = '50%';
      flareEl.style.background = theme.flareGradient;
      flareEl.style.filter = 'blur(6px)';
      flareEl.style.opacity = '0.9';
      flareEl.style.pointerEvents = 'none';
      flareEl.style.mixBlendMode = 'screen';
      el.appendChild(flareEl);

      // Distinct glowing skill badge
      const badge = document.createElement('div');
      badge.style.position = 'relative';
      badge.style.display = 'inline-flex';
      badge.style.alignItems = 'center';
      badge.style.gap = '7px';
      badge.style.padding = '4px 11px 4px 7px';
      badge.style.borderRadius = '9999px';
      badge.style.background = 'rgba(10, 14, 20, 0.94)';
      badge.style.border = `1.5px solid ${theme.badgeBorder}`;
      badge.style.boxShadow = `0 4px 18px rgba(0,0,0,0.88), 0 0 20px ${theme.glowColor}`;
      badge.style.fontFamily = '"Cinzel", "JetBrains Mono", serif';
      badge.style.fontWeight = '700';
      badge.style.fontSize = '13.5px';
      badge.style.color = theme.textColor;
      badge.style.textShadow = `0 0 12px ${theme.glowColor}, 0 2px 4px rgba(0,0,0,0.95)`;

      const iconSpan = document.createElement('span');
      iconSpan.textContent = theme.icon;
      iconSpan.style.display = 'inline-flex';
      iconSpan.style.alignItems = 'center';
      iconSpan.style.justifyContent = 'center';
      iconSpan.style.width = '22px';
      iconSpan.style.height = '22px';
      iconSpan.style.borderRadius = '50%';
      iconSpan.style.background = theme.badgeBg;
      iconSpan.style.border = `1px solid ${theme.badgeBorder}`;
      iconSpan.style.fontSize = '11px';
      iconSpan.style.lineHeight = '1';
      iconSpan.style.boxShadow = `0 0 8px ${theme.glowColor}`;

      const textSpan = document.createElement('span');
      textSpan.textContent = text;
      textSpan.style.letterSpacing = '0.02em';

      const catSpan = document.createElement('span');
      catSpan.textContent = theme.name;
      catSpan.style.fontSize = '9.5px';
      catSpan.style.textTransform = 'uppercase';
      catSpan.style.letterSpacing = '0.08em';
      catSpan.style.fontWeight = '800';
      catSpan.style.padding = '2px 6px';
      catSpan.style.borderRadius = '4px';
      catSpan.style.background = theme.badgeBg;
      catSpan.style.color = theme.badgeText;
      catSpan.style.border = `1px solid ${theme.badgeBorder}`;
      catSpan.style.lineHeight = '1';
      catSpan.style.marginLeft = '2px';

      badge.appendChild(iconSpan);
      badge.appendChild(textSpan);
      badge.appendChild(catSpan);
      el.appendChild(badge);
      this.floatLayer.appendChild(el);

      this.floatTexts.push({
        el,
        data: {
          id: this.floatIdSeq++,
          text,
          color: theme.textColor,
          damageType: 'HOLY',
          isCrit: false,
          isSkillGain: true,
          skillCategory: category,
          worldX: worldX + (Math.random() - 0.5) * 0.2,
          worldY: worldY + 0.35,
          worldZ: worldZ + (Math.random() - 0.5) * 0.2,
          vx: (Math.random() - 0.5) * 0.35,
          vy: 2.35,
          vz: (Math.random() - 0.5) * 0.35,
          gravity: 0.9,
          life: 0,
          maxLife: 2.1,
          flareEl,
        },
      });
      return;
    }

    const damageType: FloatingDamageType = opts.damageType ?? 'PHYSICAL';
    const isCrit = Boolean(opts.isCrit);
    const palette = DAMAGE_COLORS[damageType];
    const resolvedColor = opts.color ?? (isCrit ? palette.crit : palette.normal);

    const el = document.createElement('div');
    el.textContent = isCrit && !text.includes('!') ? `${text}!` : text;
    el.style.position = 'absolute';
    el.style.transform = 'translate(-50%, -50%) scale(1)';
    el.style.fontFamily = isCrit ? '"Cinzel", "JetBrains Mono", serif' : '"JetBrains Mono", monospace';
    el.style.fontWeight = isCrit ? '800' : '700';
    el.style.fontSize = isCrit ? '18px' : '13px';
    el.style.letterSpacing = isCrit ? '0.03em' : '0';
    el.style.color = resolvedColor;
    el.style.textShadow = isCrit
      ? `0 2px 8px rgba(0,0,0,0.95), 0 0 12px ${palette.glow}`
      : '0 2px 5px rgba(0,0,0,0.92)';
    el.style.pointerEvents = 'none';
    el.style.whiteSpace = 'nowrap';
    this.floatLayer.appendChild(el);

    const angle = Math.random() * Math.PI * 2;
    const lateral = (isCrit ? 1.55 : 1.05) * (0.45 + Math.random() * 0.55);
    this.floatTexts.push({
      el,
      data: {
        id: this.floatIdSeq++,
        text,
        color: resolvedColor,
        damageType,
        isCrit,
        worldX: worldX + (Math.random() - 0.5) * 0.35,
        worldY,
        worldZ: worldZ + (Math.random() - 0.5) * 0.35,
        vx: Math.cos(angle) * lateral,
        vy: isCrit ? 4.4 : 3.1 + Math.random() * 0.5,
        vz: Math.sin(angle) * lateral,
        gravity: isCrit ? 6.2 : 5.4,
        life: 0,
        maxLife: isCrit ? 1.35 : 1.05,
      },
    });
  }

  private getClickables(): ClickableEntry[] {
    const list: ClickableEntry[] = [];
    if (this.zone === 'HOMESTEAD') {
      return [...this.homesteadClickables];
    }
    if (this.zone === 'TOWN') {
      for (const chunk of this.loadedChunks.values()) {
        for (const c of chunk.clickables) {
          if (Math.hypot(c.x - this.px, c.z - this.pz) <= OVERWORLD_VIEW_RADIUS) {
            list.push(c);
          }
        }
      }
      for (const g of this.dungeonGateEntries) {
        if (Math.hypot(g.gate.x - this.px, g.gate.z - this.pz) <= OVERWORLD_VIEW_RADIUS) {
          list.push({
            proxy: g.proxy,
            kind: 'TOWN',
            id: g.gate.id,
            label: g.gate.label,
            x: g.gate.x,
            z: g.gate.z,
          });
        }
      }
    }
    for (const ev of this.enemyVisuals.values()) {
      if (!this.isEnemyVisibleInCurrentLocation(ev.zone, ev.locationId, ev.model.root.position.x, ev.model.root.position.z)) continue;
      list.push({
        proxy: ev.proxy,
        kind: 'ENEMY',
        id: ev.id,
        label: ev.proxy.userData.label || 'Enemy',
        x: ev.model.root.position.x,
        z: ev.model.root.position.z,
      });
    }
    for (const [id, lv] of this.lootVisuals.entries()) {
      if (!this.isEnemyVisibleInCurrentLocation(lv.zone, lv.locationId, lv.mesh.position.x, lv.mesh.position.z)) continue;
      list.push({
        proxy: lv.proxy,
        kind: 'LOOT',
        id,
        label: lv.proxy.userData.label || 'Loot',
        x: lv.mesh.position.x,
        z: lv.mesh.position.z,
      });
    }
    for (const [id, rh] of this.remoteHeroes.entries()) {
      const sameLoc =
        rh.zone === this.zone &&
        (this.zone === 'TOWN'
          ? Math.hypot(rh.refs.root.position.x - this.px, rh.refs.root.position.z - this.pz) <= OVERWORLD_VIEW_RADIUS
          : rh.dungeonId === this.dungeonId);
      if (!sameLoc) continue;
      list.push({
        proxy: rh.proxy,
        kind: 'PLAYER',
        id,
        label: rh.proxy.userData.label || rh.name,
        x: rh.refs.root.position.x,
        z: rh.refs.root.position.z,
      });
    }
    if (this.zone === 'TOWN') {
      return list;
    }
    for (const [id, entry] of this.chestVisuals.entries()) {
      if (entry.data.opened) continue;
      if (entry.data.isSecret && !this.secretRevealed) continue;
      list.push({
        proxy: entry.proxy,
        kind: 'CHEST',
        id,
        label: entry.proxy.userData.label || 'Chest',
        x: entry.data.x,
        z: entry.data.z,
      });
    }
    for (const [id, entry] of this.trapVisuals.entries()) {
      if (!entry.data.revealed || entry.data.disarmed) continue;
      list.push({
        proxy: entry.proxy,
        kind: 'TRAP',
        id,
        label: entry.proxy.userData.label || 'Floor Trap',
        x: entry.data.x,
        z: entry.data.z,
      });
    }
    for (const [id, entry] of this.switchVisuals.entries()) {
      if (entry.data.activated) continue;
      list.push({
        proxy: entry.proxy,
        kind: 'SWITCH',
        id,
        label: entry.proxy.userData.label || entry.data.label,
        x: entry.data.x,
        z: entry.data.z,
      });
    }
    for (const [id, entry] of this.altarVisuals.entries()) {
      if (entry.data.used) continue;
      list.push({
        proxy: entry.proxy,
        kind: 'ALTAR',
        id,
        label: entry.proxy.userData.label || entry.data.label,
        x: entry.data.x,
        z: entry.data.z,
      });
    }
    for (const [id, entry] of this.urnVisuals.entries()) {
      if (entry.data.smashed) continue;
      list.push({
        proxy: entry.proxy,
        kind: 'URN',
        id,
        label: entry.proxy.userData.label || 'Relic Urn',
        x: entry.data.x,
        z: entry.data.z,
      });
    }
    for (const obj of this.dungeonGroup.children) {
      if (obj.userData?.kind === 'RETURN_PORTAL') {
        list.push({ proxy: obj, ...obj.userData } as ClickableEntry);
      } else if (obj.userData?.kind === 'DESCEND_PORTAL' && this.bossDefeated) {
        list.push({ proxy: obj, ...obj.userData } as ClickableEntry);
      }
    }
    return list;
  }

  private updatePointerNdc(e: PointerEvent | MouseEvent | WheelEvent): void {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointerNdc.x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    this.pointerNdc.y = -((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;
  }

  /** Mobile action-arc primary attack: strikes engaged enemy or approaches nearest visible foe. */
  public triggerMobileAttack(): boolean {
    if (this.titleMode) return false;
    let targetId = this.engagedEnemyId;
    let targetPos: { x: number; z: number } | null = null;
    if (targetId) {
      const ev = this.enemyVisuals.get(targetId);
      if (ev && ev.model.root.visible) {
        targetPos = { x: ev.targetX, z: ev.targetZ };
      } else {
        targetId = null;
      }
    }
    if (!targetId) {
      let bestDist = Infinity;
      for (const [id, ev] of this.enemyVisuals.entries()) {
        if (!ev.model.root.visible) continue;
        const d = Math.hypot(ev.targetX - this.px, ev.targetZ - this.pz);
        if (d < bestDist && d <= 20) {
          bestDist = d;
          targetId = id;
          targetPos = { x: ev.targetX, z: ev.targetZ };
        }
      }
    }
    if (!targetId || !targetPos) return false;
    this.engagedEnemyId = targetId;
    this.callbacks.onSelectEnemy(targetId);
    const dist = Math.hypot(targetPos.x - this.px, targetPos.z - this.pz);
    if (dist <= 2.9) {
      this.callbacks.onAutoSwing(targetId);
    } else {
      this.pendingInteract = {
        proxy: this.groundClickPlane,
        kind: 'ENEMY',
        id: targetId,
        label: 'Attack',
        x: targetPos.x,
        z: targetPos.z,
      };
      this.moveTarget = { x: targetPos.x, z: targetPos.z };
      this.placeMoveMarker(targetPos.x, targetPos.z);
    }
    return true;
  }

  /** Mobile action-arc interact: activates nearest loot, chest, NPC, station, or portal within reach. */
  public triggerMobileInteract(): boolean {
    if (this.titleMode) return false;
    const clickables = this.getClickables().filter((c) => c.kind !== 'ENEMY');
    let best: ClickableEntry | null = null;
    let bestDist = Infinity;
    for (const c of clickables) {
      const d = Math.hypot(c.x - this.px, c.z - this.pz);
      if (d < bestDist && d <= 5.5) {
        bestDist = d;
        best = c;
      }
    }
    if (!best) return false;
    if (bestDist <= 3.35) {
      this.executeInteraction(best);
    } else {
      this.pendingInteract = best;
      this.moveTarget = { x: best.x, z: best.z };
      this.placeMoveMarker(best.x, best.z);
    }
    return true;
  }

  /** Programmatic smooth camera zoom helper for touch buttons or pinch gestures. */
  public zoomBy(delta: number): void {
    this.camDist = THREE.MathUtils.clamp(this.camDist + delta, 11, 32);
  }

  private handlePointerDown = (e: PointerEvent): void => {
    if (this.titleMode) return;
    if (e.pointerType === 'touch') {
      this.activeTouchPointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (this.activeTouchPointers.size === 2) {
        const pts = Array.from(this.activeTouchPointers.values());
        this.lastPinchDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        this.lmbHeld = false;
        return;
      }
    }
    if (e.button === 1) {
      this.draggingCam = true;
      this.lastDragX = e.clientX;
      return;
    }

    this.updatePointerNdc(e);
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    const groundHits = this.raycaster.intersectObject(this.groundClickPlane, false);
    if (groundHits.length > 0) {
      this.cursorWorldX = groundHits[0].point.x;
      this.cursorWorldZ = groundHits[0].point.z;
    }

    const clickables = this.getClickables();
    const hits = this.raycaster.intersectObjects(clickables.map((c) => c.proxy), false);

    // Diablo-style RMB dedicated cursor-aimed secondary ability
    if (e.button === 2) {
      this.rmbHeld = true;
      this.rmbRepeatTimer = 0.25;
      const pickedEnemy = hits.length > 0 ? clickables.find((c) => c.proxy === hits[0].object && c.kind === 'ENEMY') : undefined;
      this.callbacks.onRightClick(this.cursorWorldX, this.cursorWorldZ, pickedEnemy ? pickedEnemy.id : null);
      return;
    }

    if (e.button !== 0) return;
    this.lmbHeld = true;

    if (hits.length > 0) {
      const picked = clickables.find((c) => c.proxy === hits[0].object);
      if (picked) {
        this.pendingInteract = picked;
        if (picked.kind === 'ENEMY') {
          this.engagedEnemyId = picked.id;
          this.callbacks.onSelectEnemy(picked.id);
        } else {
          this.engagedEnemyId = null;
        }
        const dist = Math.hypot(picked.x - this.px, picked.z - this.pz);
        if (dist <= (picked.kind === 'ENEMY' ? 2.6 : 3.2)) {
          this.executeInteraction(picked);
        } else {
          this.moveTarget = { x: picked.x, z: picked.z };
          this.placeMoveMarker(picked.x, picked.z);
        }
        return;
      }
    }

    if (groundHits.length > 0) {
      const pt = groundHits[0].point;
      this.engagedEnemyId = null;
      this.pendingInteract = null;
      this.moveTarget = { x: pt.x, z: pt.z };
      this.placeMoveMarker(pt.x, pt.z);
    }
  };

  private handlePointerMove = (e: PointerEvent): void => {
    if (e.pointerType === 'touch' && this.activeTouchPointers.has(e.pointerId)) {
      this.activeTouchPointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (this.activeTouchPointers.size === 2) {
        const pts = Array.from(this.activeTouchPointers.values());
        const d = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        if (this.lastPinchDist > 0) {
          this.camDist = THREE.MathUtils.clamp(this.camDist - (d - this.lastPinchDist) * 0.045, 11, 32);
        }
        this.lastPinchDist = d;
        return;
      }
    }
    if (this.draggingCam) {
      const dx = e.clientX - this.lastDragX;
      this.lastDragX = e.clientX;
      this.camYaw -= dx * 0.008;
      return;
    }
    if (this.titleMode) return;
    this.updatePointerNdc(e);
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    const groundHits = this.raycaster.intersectObject(this.groundClickPlane, false);
    if (groundHits.length > 0) {
      this.cursorWorldX = groundHits[0].point.x;
      this.cursorWorldZ = groundHits[0].point.z;
      if (this.lmbHeld && !this.engagedEnemyId && !this.pendingInteract) {
        this.moveTarget = { x: this.cursorWorldX, z: this.cursorWorldZ };
      }
    }

    const now = performance.now();
    if (now - this.lastHoverCheck < 65) return;
    this.lastHoverCheck = now;

    const clickables = this.getClickables();
    const hits = this.raycaster.intersectObjects(clickables.map((c) => c.proxy), false);
    if (hits.length > 0) {
      const picked = clickables.find((c) => c.proxy === hits[0].object);
      if (picked) {
        this.renderer.domElement.style.cursor = 'pointer';
        this.callbacks.onHoverLabel(picked.label, e.clientX, e.clientY);
        return;
      }
    }
    this.renderer.domElement.style.cursor = 'default';
    this.callbacks.onHoverLabel(null, 0, 0);
  };

  private handlePointerUp = (e: PointerEvent): void => {
    if (e.pointerType === 'touch') {
      this.activeTouchPointers.delete(e.pointerId);
      if (this.activeTouchPointers.size < 2) this.lastPinchDist = 0;
    }
    if (e.button === 1) this.draggingCam = false;
    if (e.button === 0) this.lmbHeld = false;
    if (e.button === 2) this.rmbHeld = false;
  };

  private handleWheel = (e: WheelEvent): void => {
    if (this.titleMode) return;
    e.preventDefault();
    this.camDist = THREE.MathUtils.clamp(this.camDist + e.deltaY * 0.015, 11, 32);
  };

  private handleContextMenu = (e: MouseEvent): void => {
    e.preventDefault();
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    this.keysHeld.add(e.code);
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.keysHeld.delete(e.code);
  };

  private handleBlur = (): void => {
    this.keysHeld.clear();
    this.draggingCam = false;
    this.lmbHeld = false;
    this.rmbHeld = false;
  };

  private handleResize = (): void => {
    const w = this.container.clientWidth || window.innerWidth;
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private bindEvents(): void {
    const el = this.renderer.domElement;
    el.style.touchAction = 'none';
    el.addEventListener('pointerdown', this.handlePointerDown);
    window.addEventListener('pointermove', this.handlePointerMove);
    window.addEventListener('pointerup', this.handlePointerUp);
    window.addEventListener('pointercancel', this.handlePointerUp);
    el.addEventListener('wheel', this.handleWheel, { passive: false });
    el.addEventListener('contextmenu', this.handleContextMenu);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
    window.addEventListener('resize', this.handleResize);
  }

  private placeMoveMarker(x: number, z: number): void {
    this.moveMarker.position.set(x, this.groundYAt(x, z) + 0.07, z);
    this.moveMarkerLife = 0.65;
  }

  private executeInteraction(item: ClickableEntry): void {
    this.pendingInteract = null;
    if (item.kind === 'TOWN') {
      const def = this.interactablesById.get(item.id);
      if (def) this.callbacks.onInteractTown(def);
    } else if (item.kind === 'TOWN_NPC') {
      const npc = this.townNpcsById.get(item.id);
      if (npc) this.callbacks.onInteractNpc(npc);
    } else if (item.kind === 'HOMESTEAD_PROP') {
      if (item.id.startsWith('PLOT:')) {
        const idx = Number(item.id.split(':')[1] || 0);
        this.callbacks.onInteractHomestead?.({ kind: 'PLOT', plotIndex: idx });
      } else if (item.id === 'HEARTH' || item.id === 'BENCH' || item.id === 'STASH' || item.id === 'EXIT') {
        this.callbacks.onInteractHomestead?.({ kind: item.id });
      }
    } else if (item.kind === 'LOOT') {
      this.callbacks.onPickupLoot(item.id);
    } else if (item.kind === 'CHEST') {
      this.callbacks.onClickChest(item.id);
    } else if (item.kind === 'TRAP') {
      this.callbacks.onClickTrap(item.id);
    } else if (item.kind === 'SWITCH') {
      this.callbacks.onClickSwitch(item.id);
    } else if (item.kind === 'ALTAR') {
      this.callbacks.onClickAltar(item.id);
    } else if (item.kind === 'URN') {
      this.callbacks.onClickUrn(item.id);
    } else if (item.kind === 'PLAYER') {
      this.callbacks.onClickRemotePlayer(item.id);
    } else if (item.kind === 'RETURN_PORTAL') {
      this.callbacks.onReturnPortal();
    } else if (item.kind === 'DESCEND_PORTAL') {
      this.callbacks.onDescendPortal();
    } else if (item.kind === 'ENEMY') {
      this.engagedEnemyId = item.id;
      this.autoSwingTimer = 0.1;
    }
  }

  private stepSimulation(dt: number): void {
    this.elapsed += dt;

    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= dt;
      return;
    }

    // Rotate camera with Q/E
    if (this.keysHeld.has('KeyQ')) this.camYaw += dt * 1.6;
    if (this.keysHeld.has('KeyE')) this.camYaw -= dt * 1.6;

    // Continuous RMB hold casting
    if (!this.titleMode && this.rmbHeld) {
      this.rmbRepeatTimer -= dt;
      if (this.rmbRepeatTimer <= 0) {
        this.rmbRepeatTimer = 0.28;
        this.callbacks.onRightClick(this.cursorWorldX, this.cursorWorldZ, this.engagedEnemyId);
      }
    }

    // Move hero via mobile joystick (camera-relative) OR click-to-move
    let moving = false;
    const speed = this.ghostMode ? 7.6 : 6.4;
    if (!this.titleMode && (Math.abs(this.joyX) > 0.08 || Math.abs(this.joyZ) > 0.08)) {
      this.moveTarget = null;
      this.pendingInteract = null;
      // Camera right & forward projected onto XZ plane
      const rx = Math.cos(this.camYaw);
      const rz = -Math.sin(this.camYaw);
      const fx = -Math.sin(this.camYaw);
      const fz = -Math.cos(this.camYaw);
      const vx = rx * this.joyX + fx * -this.joyZ;
      const vz = rz * this.joyX + fz * -this.joyZ;
      const mag = Math.hypot(vx, vz) || 1;
      const nx = this.px + (vx / mag) * speed * dt;
      const nz = this.pz + (vz / mag) * speed * dt;
      if (this.zone === 'TOWN') {
        const res = resolveOverworldMove(this.px, this.pz, nx, nz, 0.7);
        if (res.moved) {
          this.px = res.x;
          this.pz = res.z;
          moving = true;
        }
      } else if (this.zone === 'HOMESTEAD') {
        if (Math.hypot(nx, nz) <= 10.6 && !(Math.abs(nx) < 4.5 && nz < -3.6)) {
          this.px = nx;
          this.pz = nz;
          moving = true;
        }
      } else {
        const canWalk =
          !this.dungeonLayout ||
          isWalkableDungeonPoint(nx, nz, this.dungeonLayout, this.secretRevealed, this.sanctumUnlocked);
        if (canWalk) {
          this.px = nx;
          this.pz = nz;
          moving = true;
        }
      }
      this.protY = Math.atan2(vx, vz);
    } else if (!this.titleMode && this.moveTarget) {
      const dx = this.moveTarget.x - this.px;
      const dz = this.moveTarget.z - this.pz;
      const dist = Math.hypot(dx, dz);

      if (this.pendingInteract) {
        const stopDist = this.pendingInteract.kind === 'ENEMY' ? 2.15 : 3.1;
        if (dist <= stopDist) {
          const target = this.pendingInteract;
          this.moveTarget = null;
          this.protY = Math.atan2(dx, dz);
          this.executeInteraction(target);
        }
      }

      if (this.moveTarget && dist > 0.18) {
        const step = Math.min(dist, speed * dt);
        const nx = this.px + (dx / dist) * step;
        const nz = this.pz + (dz / dist) * step;
        if (this.zone === 'TOWN') {
          const res = resolveOverworldMove(this.px, this.pz, nx, nz, 0.7);
          if (res.moved) {
            this.px = res.x;
            this.pz = res.z;
            moving = true;
          } else {
            this.moveTarget = null;
          }
        } else if (this.zone === 'HOMESTEAD') {
          if (Math.hypot(nx, nz) <= 10.6 && !(Math.abs(nx) < 4.5 && nz < -3.6)) {
            this.px = nx;
            this.pz = nz;
            moving = true;
          } else {
            this.moveTarget = null;
          }
        } else {
          const canWalk =
            !this.dungeonLayout ||
            isWalkableDungeonPoint(nx, nz, this.dungeonLayout, this.secretRevealed, this.sanctumUnlocked);
          if (canWalk) {
            this.px = nx;
            this.pz = nz;
            moving = true;
          } else {
            this.moveTarget = null;
          }
        }
        this.protY = Math.atan2(dx, dz);
      } else if (this.moveTarget && dist <= 0.18) {
        this.moveTarget = null;
      }
    }

    // Surface-aware rhythmic footstep foley synced to actual travel distance
    if (moving && !this.titleMode && !this.ghostMode) {
      this.footstepAccum += speed * dt;
      if (this.footstepAccum >= 1.9) {
        this.footstepAccum = 0;
        let surface: 'STONE' | 'GRASS' | 'WOOD' | 'DUNGEON' | 'WET' = 'STONE';
        if (this.zone === 'DUNGEON') surface = 'DUNGEON';
        else if (this.wetness > 0.35) surface = 'WET';
        else if (this.zone === 'HOMESTEAD') surface = 'WOOD';
        else if (Math.abs(this.px) > 12 || Math.abs(this.pz) > 12) surface = 'GRASS';
        this.callbacks.onFootstep?.(surface);
      }
    } else if (!moving) {
      this.footstepAccum = Math.min(this.footstepAccum, 1.1);
    }

    // Stream open-world chunks and keep ground click plane & visibility updated as player moves
    if (this.zone === 'TOWN') {
      this.groundClickPlane.position.set(this.px, getOverworldGroundHeight(this.px, this.pz) + 0.02, this.pz);
      this.updateOverworldChunks(false);
    }

    // Floor trap step check in dungeons
    if (!this.titleMode && !this.ghostMode && this.zone === 'DUNGEON') {
      const nowMs = Date.now();
      if (nowMs - this.lastTrapCheckAt > 250) {
        this.lastTrapCheckAt = nowMs;
        for (const t of this.trapVisuals.values()) {
          if (t.data.disarmed) continue;
          const d = Math.hypot(this.px - t.data.x, this.pz - t.data.z);
          if (d <= t.data.radius * 0.85) {
            this.callbacks.onTrapStepped(t.data.id);
            break;
          }
        }
      }
    }

    // Auto-swing loop against engaged enemy (works in both Dungeons and Overworld)
    if (!this.titleMode && !this.ghostMode && this.engagedEnemyId) {
      const ev = this.enemyVisuals.get(this.engagedEnemyId);
      if (ev && this.isEnemyVisibleInCurrentLocation(ev.zone, ev.locationId, ev.model.root.position.x, ev.model.root.position.z)) {
        const ex = ev.model.root.position.x;
        const ez = ev.model.root.position.z;
        const dist = Math.hypot(ex - this.px, ez - this.pz);
        if (dist > 2.6 && !this.moveTarget) {
          this.moveTarget = { x: ex, z: ez };
        } else if (dist <= 2.9) {
          this.protY = Math.atan2(ex - this.px, ez - this.pz);
          this.autoSwingTimer -= dt;
          if (this.autoSwingTimer <= 0) {
            this.autoSwingTimer = 1.8;
            this.callbacks.onAutoSwing(this.engagedEnemyId);
          }
        }
      } else {
        this.engagedEnemyId = null;
      }
    }

    // Self hero animation (grounded on undulating terrain height)
    this.selfHero.root.position.set(this.px, this.groundYAt(this.px, this.pz), this.pz);
    this.selfHero.root.rotation.y = this.protY;
    this.animateHeroRig(this.selfHero, this.selfAnim, moving, this.ghostMode, dt, this.selfMoveStyle);
    updateHeroEnchantAura(this.selfAura, this.elapsed, this.ghostMode);
    this.emitHeroActionTrails(this.selfHero.root, this.selfAnim, dt);

    // Town NPCs, Town Wildlife & Practice Dummy Springs within view distance
    if (this.zone === 'TOWN') {
      this.animateTownActors(dt);
    }

    // Active Companion AI: charge & attack nearest visible enemy, otherwise follow hero
    this.companions.forEach((c, i) => {
      c.cd = Math.max(0, c.cd - dt);
      c.pounce = Math.max(0, c.pounce - dt * 3.8);
      let targetEnemy: EnemyVisual | null = null;
      if (!this.titleMode && !this.ghostMode) {
        let bestDist = this.zone === 'TOWN' ? 9.5 : 10.5;
        for (const ev of this.enemyVisuals.values()) {
          if (!this.isEnemyVisibleInCurrentLocation(ev.zone, ev.locationId, ev.model.root.position.x, ev.model.root.position.z)) continue;
          const d = Math.hypot(ev.model.root.position.x - this.px, ev.model.root.position.z - this.pz);
          if (d < bestDist) {
            bestDist = d;
            targetEnemy = ev;
          }
        }
      }
      let compMoving = false;
      if (targetEnemy) {
        const ex = targetEnemy.model.root.position.x;
        const ez = targetEnemy.model.root.position.z;
        const dx = ex - c.x;
        const dz = ez - c.z;
        const dist = Math.hypot(dx, dz);
        c.refs.root.rotation.y = Math.atan2(dx, dz);
        if (dist > 2.2) {
          const spd = 6.2;
          c.x += (dx / Math.max(0.01, dist)) * Math.min(dist, spd * dt);
          c.z += (dz / Math.max(0.01, dist)) * Math.min(dist, spd * dt);
          compMoving = true;
        } else if (c.cd <= 0) {
          c.cd = 2.1;
          c.pounce = 1.0;
          const upperSp = c.species.toUpperCase();
          const burstHex = upperSp.includes('WOLF')
            ? 0xfbbf24
            : upperSp.includes('BEAR')
              ? 0xd97706
              : upperSp.includes('BOAR')
                ? 0xf97316
                : 0x5dc489;
          this.spawnBurst(ex, this.groundYAt(ex, ez) + 1.0, ez, burstHex, 5, 2.8);
          this.callbacks.onCompanionAttack(targetEnemy.id, c.species);
        }
        c.refs.root.position.set(c.x, this.groundYAt(c.x, c.z), c.z);
      } else {
        const targetX = this.px - Math.cos(this.protY) * (1.7 + i * 1.0);
        const targetZ = this.pz + Math.sin(this.protY) * (1.7 + i * 1.0) + 0.9;
        const dx = targetX - c.x;
        const dz = targetZ - c.z;
        const dist = Math.hypot(dx, dz);
        c.x = THREE.MathUtils.damp(c.x, targetX, 4.5, dt);
        c.z = THREE.MathUtils.damp(c.z, targetZ, 4.5, dt);
        c.refs.root.position.set(c.x, this.groundYAt(c.x, c.z), c.z);
        if (dist > 0.25) {
          c.refs.root.rotation.y = Math.atan2(dx, dz);
          compMoving = true;
        } else {
          c.refs.root.rotation.y = this.protY;
        }
      }
      if (compMoving) c.walkPhase += dt * 13;
      this.animateCreatureRig(c.refs, compMoving, c.walkPhase, c.pounce, i * 1.4, dt);
    });

    // Smooth remote player interpolation, view distance culling & animation
    for (const rh of this.remoteHeroes.values()) {
      const dx = rh.tx - rh.refs.root.position.x;
      const dz = rh.tz - rh.refs.root.position.z;
      const distMoved = Math.hypot(dx, dz);
      rh.refs.root.position.x = THREE.MathUtils.damp(rh.refs.root.position.x, rh.tx, 10, dt);
      rh.refs.root.position.z = THREE.MathUtils.damp(rh.refs.root.position.z, rh.tz, 10, dt);
      const rgy = rh.zone === 'TOWN' ? getOverworldGroundHeight(rh.refs.root.position.x, rh.refs.root.position.z) : 0;
      rh.refs.root.position.y = rgy;
      rh.refs.root.rotation.y = rh.trot;
      rh.proxy.position.set(rh.refs.root.position.x, rgy + 1.1, rh.refs.root.position.z);
      const visNow =
        rh.zone === this.zone &&
        (this.zone === 'TOWN'
          ? Math.hypot(rh.refs.root.position.x - this.px, rh.refs.root.position.z - this.pz) <= OVERWORLD_VIEW_RADIUS
          : rh.dungeonId === this.dungeonId);
      rh.refs.root.visible = visNow;
      rh.proxy.visible = visNow;
      if (visNow) {
        this.animateHeroRig(rh.refs, rh.anim, distMoved > 0.04, rh.ghost, dt, rh.moveStyle);
        updateHeroEnchantAura(rh.aura, this.elapsed, rh.ghost);
        this.emitHeroActionTrails(rh.refs.root, rh.anim, dt);
      }
    }

    // Smooth enemy interpolation, view distance culling & archetype animations
    const nowMs = Date.now();
    for (const ev of this.enemyVisuals.values()) {
      const dx = ev.targetX - ev.model.root.position.x;
      const dz = ev.targetZ - ev.model.root.position.z;
      const enemyMoving = Math.hypot(dx, dz) > 0.04;
      ev.model.root.position.x = THREE.MathUtils.damp(ev.model.root.position.x, ev.targetX, 9, dt);
      ev.model.root.position.z = THREE.MathUtils.damp(ev.model.root.position.z, ev.targetZ, 9, dt);
      const egy = ev.zone === 'TOWN' ? getOverworldGroundHeight(ev.model.root.position.x, ev.model.root.position.z) : 0;
      ev.model.root.position.y = egy;
      ev.model.root.rotation.y = ev.targetRotY;
      ev.proxy.position.set(ev.model.root.position.x, egy + (ev.isBoss ? 1.9 : 1.1), ev.model.root.position.z);
      const visNow = this.isEnemyVisibleInCurrentLocation(
        ev.zone,
        ev.locationId,
        ev.model.root.position.x,
        ev.model.root.position.z,
      );
      ev.model.root.visible = visNow;
      ev.proxy.visible = visNow;
      if (visNow) {
        this.animateEnemyRig(ev, enemyMoving, nowMs, dt);
      }
    }

    // Spin halos, portal discs, camp flames, loot gems, torch flicker
    if (this.zone === 'TOWN') {
      for (const g of this.dungeonGateEntries) {
        const dist = Math.hypot(g.gate.x - this.px, g.gate.z - this.pz);
        const visNow = dist <= OVERWORLD_VIEW_RADIUS;
        g.mesh.visible = visNow;
        g.proxy.visible = visNow;
        if (visNow) {
          const disc = g.mesh.getObjectByName('portal_disc');
          if (disc) disc.rotation.z += dt * 1.1;
        }
      }
      for (const chunk of this.loadedChunks.values()) {
        if (Math.hypot(chunk.cx * OVERWORLD_CHUNK_SIZE + 24 - this.px, chunk.cz * OVERWORLD_CHUNK_SIZE + 24 - this.pz) > OVERWORLD_VIEW_RADIUS + 28) continue;
        chunk.group.traverse((o) => {
          if (o.name === 'spin_halo') o.rotation.y += dt * 1.4;
          else if (o.name === 'portal_disc') o.rotation.z += dt * 1.1;
          else if (o.name === 'camp_flame') {
            o.scale.y = 0.85 + Math.sin(this.elapsed * 10 + o.position.x) * 0.22;
            o.rotation.y += dt * 2.1;
          }
        });
        for (const prop of chunk.animatedProps) {
          if (prop.kind === 'SAIL') {
            prop.obj.rotation.z += dt * 0.78;
          } else if (prop.kind === 'SIGN') {
            prop.obj.rotation.z = Math.sin(this.elapsed * 2.1) * 0.085;
          } else if (prop.kind === 'BEACON') {
            prop.obj.rotation.y += dt * 1.35;
          } else if (prop.kind === 'BANNER') {
            const windAmp = this.weatherState.kind === 'STORM' ? 0.28 : this.weatherState.kind === 'RAIN' ? 0.18 : 0.1;
            const scaleM = this.prefersReducedMotion ? 0.35 : 1.0;
            prop.obj.rotation.y = Math.sin(this.elapsed * 3.2 + prop.obj.position.x * 0.4) * windAmp * scaleM;
            prop.obj.rotation.z = Math.sin(this.elapsed * 2.4 + prop.obj.position.z * 0.5) * windAmp * 0.45 * scaleM;
          }
        }
      }
    } else if (this.zone === 'HOMESTEAD') {
      this.homesteadGroup.traverse((o) => {
        if (o.name === 'camp_flame') {
          o.scale.y = 0.88 + Math.sin(this.elapsed * 10 + o.position.x) * 0.22;
          o.rotation.y += dt * 2.1;
        }
      });
    } else {
      this.dungeonGroup.traverse((o) => {
        if (o.name === 'spin_halo') o.rotation.y += dt * 1.4;
        else if (o.name === 'portal_disc') o.rotation.z += dt * 1.1;
        else if (o.name === 'torch_flame') o.scale.y = 0.88 + Math.sin(this.elapsed * 9 + o.position.x) * 0.16;
      });
    }
    for (const lv of this.lootVisuals.values()) {
      const visNow = this.isEnemyVisibleInCurrentLocation(lv.zone, lv.locationId, lv.mesh.position.x, lv.mesh.position.z);
      lv.mesh.visible = visNow;
      lv.proxy.visible = visNow;
      if (!visNow) continue;
      const gem = lv.mesh.getObjectByName('loot_gem');
      if (gem) {
        gem.rotation.y += dt * 2.2;
        gem.position.y = 0.42 + Math.sin(this.elapsed * 3.2 + lv.mesh.position.x) * 0.1;
      }
    }
    this.torchLights.forEach((pl, i) => {
      pl.intensity = 13 + Math.sin(this.elapsed * 7.5 + i * 2.1) * 2.4;
    });
    if (this.zone === 'DUNGEON') {
      for (const th of this.torchHalos) {
        const flick = 0.9 + Math.sin(this.elapsed * 7.2 + th.phase) * 0.11 + Math.sin(this.elapsed * 13.4 + th.phase) * 0.05;
        const s = th.baseScale * flick;
        th.sprite.scale.set(s, s, 1);
        (th.sprite.material as THREE.SpriteMaterial).opacity = 0.36 + (flick - 0.85) * 0.85;
      }
    }
    if (this.hasActiveWater) {
      this.textures.water.offset.x += dt * 0.04;
      this.textures.water.offset.y += dt * 0.02;
    }

    // Town / Homestead day-night cycle, storm lightning, wetness, delayed thunder & living ambience
    if (this.zone === 'TOWN' || this.zone === 'HOMESTEAD') {
      if (this.timeMode === 'AUTO') {
        this.dayPhase = (this.dayPhase + dt / 180) % 1;
      }
      const isWetWeather = this.weatherState.kind === 'RAIN' || this.weatherState.kind === 'STORM';
      this.wetness = THREE.MathUtils.clamp(
        this.wetness + (isWetWeather ? dt * (this.weatherState.kind === 'STORM' ? 0.24 : 0.14) : -dt * 0.065),
        0,
        1,
      );
      if (this.weatherState.kind === 'STORM') {
        if (this.elapsed >= this.nextLightningAt) {
          this.nextLightningAt = this.elapsed + 6.0 + Math.random() * 9.0;
          this.lightningFlash = 1.0;
          // Realistic delayed thunder roll after flash
          this.pendingThunderAt = this.elapsed + 0.38 + Math.random() * 1.15;
          this.pendingThunderIntensity = 0.55 + Math.random() * 0.45;
        }
      }
      if (this.pendingThunderAt > 0 && this.elapsed >= this.pendingThunderAt) {
        this.pendingThunderAt = 0;
        this.callbacks.onWeatherLightning?.(this.pendingThunderIntensity);
      }
      this.lightningFlash = Math.max(0, this.lightningFlash - dt * 3.4);
      this.applyTownLighting(this.elapsed);
      if (this.zone === 'TOWN') {
        for (const chunk of this.loadedChunks.values()) {
          if (chunk.firefliesMesh && chunk.firefliesMesh.visible) {
            const pos = chunk.firefliesMesh.geometry.attributes.position as THREE.BufferAttribute;
            for (let i = 0; i < pos.count; i++) {
              const x = pos.getX(i);
              const y = pos.getY(i);
              pos.setX(i, x + Math.sin(this.elapsed * 0.9 + i * 1.7) * dt * 0.4);
              pos.setY(i, 0.8 + ((y - 0.8 + Math.sin(this.elapsed * 1.4 + i) * dt * 0.45 + 3.2) % 3.2));
            }
            pos.needsUpdate = true;
          }
        }
      }
    }

    // Slanted directional rain streaks
    if (this.rainLines.visible) {
      const arr = this.rainPositions;
      const isStorm = this.weatherState.kind === 'STORM';
      const fallSpeed = isStorm ? 26 : 19;
      const windX = isStorm ? 6.2 : 2.6;
      const streakLen = isStorm ? 1.35 : 0.95;
      const streakDx = isStorm ? -0.34 : -0.14;
      const py = this.groundYAt(this.px, this.pz);
      for (let i = 0; i < arr.length; i += 6) {
        arr[i] += windX * dt;
        arr[i + 1] -= fallSpeed * dt;
        if (arr[i + 1] < py) {
          arr[i] = this.px + (Math.random() - 0.5) * 44;
          arr[i + 1] = py + 15 + Math.random() * 5;
          arr[i + 2] = this.pz + (Math.random() - 0.5) * 44;
        }
        arr[i + 3] = arr[i] + streakDx;
        arr[i + 4] = arr[i + 1] - streakLen;
        arr[i + 5] = arr[i + 2] - 0.05;
      }
      (this.rainLines.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    }

    // Swirling snow flurries
    if (this.weatherPoints.visible) {
      const posAttr = this.weatherPoints.geometry.attributes.position as THREE.BufferAttribute;
      const arr = this.weatherPositions;
      const py = this.groundYAt(this.px, this.pz);
      for (let i = 0; i < arr.length; i += 3) {
        arr[i] += (1.35 + Math.sin(this.elapsed * 1.9 + i * 0.37) * 0.95) * dt;
        arr[i + 1] -= 3.6 * dt;
        arr[i + 2] += Math.cos(this.elapsed * 1.5 + i * 0.41) * 0.55 * dt;
        if (arr[i + 1] < py) {
          arr[i] = this.px + (Math.random() - 0.5) * 44;
          arr[i + 1] = py + 15 + Math.random() * 5;
          arr[i + 2] = this.pz + (Math.random() - 0.5) * 44;
        }
      }
      posAttr.needsUpdate = true;
    }

    // Pooled GLSL raindrop ripples outdoors & damp cave drip ripples inside dungeons
    const wantsRipples = (this.zone !== 'DUNGEON' && this.wetness > 0.22) || this.zone === 'DUNGEON';
    if (wantsRipples && this.elapsed >= this.nextRippleAt) {
      const slot = this.ripplePool.find((r) => !r.active);
      if (slot) {
        const isDrip = this.zone === 'DUNGEON';
        const rx = this.px + (Math.random() - 0.5) * (isDrip ? 18 : 22);
        const rz = this.pz + (Math.random() - 0.5) * (isDrip ? 18 : 22);
        const ry = this.groundYAt(rx, rz) + 0.05;
        slot.active = true;
        slot.life = 0;
        slot.maxLife = isDrip ? 1.15 : 0.72 + Math.random() * 0.28;
        slot.mesh.position.set(rx, ry, rz);
        const s = isDrip ? 0.9 : 0.7 + Math.random() * 0.55;
        slot.mesh.scale.setScalar(s);
        slot.mat.uniforms.uColor.value.setHex(isDrip ? 0x8cc8f8 : 0xd8eeff);
        slot.mat.uniforms.uOpacity.value = isDrip ? 0.34 : 0.45 * this.wetness;
        slot.mesh.visible = true;
      }
      this.nextRippleAt =
        this.elapsed +
        (this.zone === 'DUNGEON'
          ? 1.1 + Math.random() * 1.4
          : this.weatherState.kind === 'STORM'
            ? 0.09
            : 0.17);
    }
    for (const r of this.ripplePool) {
      if (!r.active) continue;
      r.life += dt;
      if (r.life >= r.maxLife) {
        r.active = false;
        r.mesh.visible = false;
      } else {
        r.mat.uniforms.uProgress.value = r.life / r.maxLife;
      }
    }

    // Rising ambient hearth/chimney embers outdoors
    if (this.ambientEmbers.visible) {
      const arr = this.ambientEmberPos;
      const py = this.groundYAt(this.px, this.pz);
      for (let i = 0; i < arr.length; i += 3) {
        arr[i] += Math.sin(this.elapsed * 1.1 + i) * 0.45 * dt + (this.weatherState.kind === 'STORM' ? 1.8 * dt : 0.25 * dt);
        arr[i + 1] += (0.85 + (i % 5) * 0.18) * dt;
        if (arr[i + 1] > py + 11) {
          arr[i] = this.px + (Math.random() - 0.5) * 34;
          arr[i + 1] = py + 0.6 + Math.random() * 1.8;
          arr[i + 2] = this.pz + (Math.random() - 0.5) * 34;
        }
      }
      (this.ambientEmbers.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
      this.ambientEmberMat.opacity = this.weatherState.kind === 'RAIN' || this.weatherState.kind === 'STORM' ? 0.16 : 0.36;
    }

    // Floating dungeon dust motes & luminescent spores
    if (this.dungeonMotes.visible) {
      const arr = this.dungeonMotePos;
      for (let i = 0; i < arr.length; i += 3) {
        arr[i] += Math.sin(this.elapsed * 0.55 + i * 0.7) * 0.28 * dt;
        arr[i + 1] += (0.22 + Math.sin(this.elapsed * 0.9 + i) * 0.18) * dt;
        arr[i + 2] += Math.cos(this.elapsed * 0.5 + i * 0.6) * 0.28 * dt;
        if (arr[i + 1] > 5.8 || Math.hypot(arr[i] - this.px, arr[i + 2] - this.pz) > 24) {
          arr[i] = this.px + (Math.random() - 0.5) * 36;
          arr[i + 1] = 0.4 + Math.random() * 1.6;
          arr[i + 2] = this.pz + (Math.random() - 0.5) * 36;
        }
      }
      (this.dungeonMotes.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    }

    // Circling town silhouette birds during clear/overcast daytime
    if (this.zone === 'TOWN') {
      const dayPhase = this.getDayPhase();
      const showBirds = dayPhase !== 'NIGHT' && this.weatherState.kind !== 'STORM' && this.weatherState.kind !== 'RAIN';
      this.townBirdsGroup.visible = showBirds;
      if (showBirds) {
        for (const b of this.townBirds) {
          b.angle += b.speed * dt;
          const bx = this.px + Math.cos(b.angle) * b.radius;
          const bz = this.pz + Math.sin(b.angle) * b.radius;
          b.root.position.set(bx, b.height + Math.sin(this.elapsed * 1.2 + b.phase) * 0.8, bz);
          b.root.rotation.y = -b.angle;
          const flap = Math.sin(this.elapsed * 7.8 + b.phase) * 0.55;
          b.wingL.rotation.z = flap;
          b.wingR.rotation.z = -flap;
        }
      }
    } else {
      this.townBirdsGroup.visible = false;
    }

    // Move marker fade
    if (this.moveMarkerLife > 0) {
      this.moveMarkerLife = Math.max(0, this.moveMarkerLife - dt);
      const t = this.moveMarkerLife / 0.65;
      (this.moveMarker.material as THREE.MeshBasicMaterial).opacity = t * 0.85;
      this.moveMarker.scale.setScalar(1 + (1 - t) * 0.7);
    } else {
      (this.moveMarker.material as THREE.MeshBasicMaterial).opacity = 0;
    }

    // Particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.fxGroup.remove(p.mesh);
        this.particles.splice(i, 1);
        continue;
      }
      p.vy -= p.gravity * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y = Math.max(0.05, p.mesh.position.y + p.vy * dt);
      p.mesh.position.z += p.vz * dt;
      if (p.rotSpeed) {
        p.mesh.rotation.x += p.rotSpeed * dt;
        p.mesh.rotation.y += p.rotSpeed * 0.7 * dt;
      }
      const s = (p.startScale ?? 1) * (1 - p.life / p.maxLife);
      p.mesh.scale.setScalar(Math.max(0.01, s));
    }

    // Weapon Swing Trail arc sweep + hot core slash
    if (this.weaponTrailTimer > 0) {
      this.weaponTrailTimer = Math.max(0, this.weaponTrailTimer - dt);
      const p = 1 - this.weaponTrailTimer / Math.max(0.05, this.weaponTrailDur);
      const easeOut = 1 - Math.pow(1 - p, 2);
      const baseY = this.groundYAt(this.px, this.pz) + 1.15;
      const rotZ = this.weaponTrailBaseRot + (this.weaponTrailSpin ? easeOut * Math.PI * 2.4 : (p - 0.5) * 2.15);
      const env = Math.sin(p * Math.PI);
      this.weaponTrailMesh.position.set(this.px, baseY, this.pz);
      this.weaponTrailMesh.rotation.z = rotZ;
      this.weaponTrailMat.opacity = Math.pow(env, 0.75) * 0.92;
      this.weaponTrailMesh.scale.setScalar(this.weaponTrailSpin ? 1.25 + p * 0.25 : 0.96 + p * 0.22);

      this.weaponTrailCoreMesh.position.set(this.px, baseY + 0.05, this.pz);
      this.weaponTrailCoreMesh.rotation.z = rotZ + 0.08;
      this.weaponTrailCoreMat.opacity = Math.pow(env, 1.3) * 0.85;
      this.weaponTrailCoreMesh.scale.setScalar(this.weaponTrailSpin ? 1.28 + p * 0.26 : 1.0 + p * 0.22);

      if (this.weaponTrailTimer <= 0) {
        this.weaponTrailMesh.visible = false;
        this.weaponTrailCoreMesh.visible = false;
      }
    }

    // Spellcasting ground halo pulse (procedural arcane sigil shader)
    if (this.castHaloTimer > 0) {
      this.castHaloTimer = Math.max(0, this.castHaloTimer - dt);
      const p = 1 - this.castHaloTimer / Math.max(0.05, this.castHaloDur);
      const baseY = this.groundYAt(this.castHaloX, this.castHaloZ) + 0.14;
      this.castHaloMesh.position.set(this.castHaloX, baseY, this.castHaloZ);
      this.castHaloMesh.rotation.z += dt * 3.8;
      this.castHaloMesh.scale.setScalar(1.35 + p * 0.95);
      this.castHaloMat.uniforms.uProgress.value = p;
      if (this.castHaloTimer <= 0) this.castHaloMesh.visible = false;
    }

    // Projectiles + pixel spell sprites + continuous glowing flight trails
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const pr = this.projectiles[i];
      pr.t += dt / pr.dur;
      if (pr.t >= 1) {
        const hitY = this.groundYAt(pr.endX, pr.endZ) + 1.25;
        for (let k = 0; k < 6; k++) {
          const a = (k / 6) * Math.PI * 2 + Math.random() * 0.5;
          this.spawnTrailParticle(
            pr.endX,
            hitY,
            pr.endZ,
            k % 2 === 0 ? pr.colorHex : 0xffffff,
            Math.cos(a) * (2.5 + Math.random() * 1.6),
            1.2 + Math.random() * 1.8,
            Math.sin(a) * (2.5 + Math.random() * 1.6),
            { maxLife: 0.28 + Math.random() * 0.1, gravity: 4.5, startScale: 1.0, spark: true },
          );
        }
        this.spawnArcaneBlastEffect(pr.endX, pr.endZ, 1.38, pr.colorHex, 0.42, false);
        this.spawnScreenShockwave(pr.endX, hitY, pr.endZ, {
          color: this.hexToCss(pr.colorHex),
          radiusPx: 92,
          intensity: 0.62,
          duration: 0.28,
        });
        this.fxGroup.remove(pr.mesh);
        if (pr.sprite) {
          (pr.sprite.material as THREE.SpriteMaterial).dispose();
          this.fxGroup.remove(pr.sprite);
        }
        this.projectiles.splice(i, 1);
        continue;
      }
      const px = THREE.MathUtils.lerp(pr.startX, pr.endX, pr.t);
      const pz = THREE.MathUtils.lerp(pr.startZ, pr.endZ, pr.t);
      const py = this.groundYAt(px, pz) + 1.3 + Math.sin(pr.t * Math.PI) * 0.55;
      pr.mesh.position.set(px, py, pz);
      if (pr.sprite) {
        pr.sprite.position.set(px, py, pz);
        pr.sprite.scale.setScalar(1.0 + Math.sin(pr.t * Math.PI * 5) * 0.22);
        (pr.sprite.material as THREE.SpriteMaterial).rotation = pr.t * Math.PI * 3;
      }
      pr.trailAccum += dt;
      if (pr.trailAccum >= 0.018) {
        pr.trailAccum = 0;
        const spread = 0.2;
        this.spawnTrailParticle(
          px + (Math.random() - 0.5) * spread,
          py + (Math.random() - 0.5) * spread,
          pz + (Math.random() - 0.5) * spread,
          Math.random() < 0.72 ? pr.colorHex : 0xffffff,
          (Math.random() - 0.5) * 0.85,
          0.35 + Math.random() * 0.5,
          (Math.random() - 0.5) * 0.85,
          { maxLife: 0.24 + Math.random() * 0.1, gravity: 0.2, startScale: 0.92, spark: true },
        );
      }
    }

    // Pixel-art spell burst sprites
    for (let i = this.spellSpritesFx.length - 1; i >= 0; i--) {
      const sp = this.spellSpritesFx[i];
      sp.life += dt;
      if (sp.life >= sp.maxLife) {
        (sp.sprite.material as THREE.SpriteMaterial).dispose();
        this.fxGroup.remove(sp.sprite);
        this.spellSpritesFx.splice(i, 1);
        continue;
      }
      const p = sp.life / sp.maxLife;
      sp.sprite.position.y += dt * 1.1;
      sp.sprite.scale.setScalar(sp.baseScale * (0.65 + p * 0.85));
      (sp.sprite.material as THREE.SpriteMaterial).opacity = (1 - p) * 0.95;
    }

    // Expanding arcane shockwave impact rings + GPU particle wave
    for (let i = this.blasts.length - 1; i >= 0; i--) {
      const bl = this.blasts[i];
      bl.life += dt;
      if (bl.life >= bl.maxLife) {
        bl.sigilMat.dispose();
        bl.echoMat.dispose();
        bl.particles.geometry.dispose();
        bl.particlesMat.dispose();
        this.fxGroup.remove(bl.group);
        this.blasts.splice(i, 1);
        continue;
      }
      const p = bl.life / bl.maxLife;
      const easeOut = 1 - Math.pow(1 - p, 2.35);
      bl.sigilMat.uniforms.uProgress.value = p;
      bl.sigilMesh.rotation.z += bl.spinSpeed * dt;
      bl.particlesMat.uniforms.uProgress.value = p;

      bl.echoMesh.position.y = 0.08 + easeOut * 0.92;
      bl.echoMesh.scale.setScalar(0.32 + easeOut * bl.targetScale * 0.94);
      bl.echoMat.opacity = Math.pow(1 - p, 1.45) * 0.72;
    }

    // Screen-space impact shockwaves (world-locked projection)
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.life += dt;
      if (sw.life >= sw.maxLife) {
        sw.el.remove();
        this.shockwaves.splice(i, 1);
        continue;
      }
      const p = sw.life / sw.maxLife;
      const easeOut = 1 - Math.pow(1 - p, 2.6);
      _proj.set(sw.worldX, sw.worldY, sw.worldZ);
      _proj.project(this.camera);
      if (_proj.z > 1) {
        sw.el.style.display = 'none';
        continue;
      }
      sw.el.style.display = 'block';
      sw.el.style.left = `${((_proj.x + 1) / 2) * w}px`;
      sw.el.style.top = `${((-_proj.y + 1) / 2) * h}px`;

      const size = Math.max(8, easeOut * sw.radiusPx * 2);
      const alpha = Math.pow(1 - p, 1.35) * sw.intensity;
      sw.ringEl.style.width = `${size.toFixed(1)}px`;
      sw.ringEl.style.height = `${size.toFixed(1)}px`;
      sw.ringEl.style.opacity = `${Math.min(1, alpha).toFixed(3)}`;
      sw.ringEl.style.borderWidth = `${Math.max(0.8, 3.2 * (1 - p)).toFixed(2)}px`;

      const echoSize = size * 1.14;
      sw.echoEl.style.width = `${echoSize.toFixed(1)}px`;
      sw.echoEl.style.height = `${echoSize.toFixed(1)}px`;
      sw.echoEl.style.opacity = `${Math.min(1, alpha * 0.65).toFixed(3)}`;

      const flashSize = (0.35 + easeOut * 0.95) * sw.radiusPx * 0.85;
      const flashAlpha = p < 0.3 ? (1 - p / 0.3) * sw.intensity * 0.85 : 0;
      sw.flashEl.style.width = `${flashSize.toFixed(1)}px`;
      sw.flashEl.style.height = `${flashSize.toFixed(1)}px`;
      sw.flashEl.style.opacity = `${Math.min(1, flashAlpha).toFixed(3)}`;
    }

    // Floating world-to-screen texts with parabolic arc trajectories & crit scaling
    for (let i = this.floatTexts.length - 1; i >= 0; i--) {
      const ft = this.floatTexts[i];
      const d = ft.data;
      d.life += dt;
      if (d.life >= d.maxLife) {
        ft.el.remove();
        this.floatTexts.splice(i, 1);
        continue;
      }
      d.vy -= d.gravity * dt;
      d.worldX += d.vx * dt;
      d.worldY += d.vy * dt;
      d.worldZ += d.vz * dt;
      const progress = d.life / d.maxLife;

      if (d.isSkillGain) {
        const popScale =
          progress < 0.18
            ? THREE.MathUtils.lerp(0.65, 1.25, progress / 0.18)
            : progress < 0.38
              ? THREE.MathUtils.lerp(1.25, 1.05, (progress - 0.18) / 0.2)
              : THREE.MathUtils.lerp(1.05, 0.95, (progress - 0.38) / 0.62);

        if (d.flareEl) {
          const flareScale = THREE.MathUtils.lerp(0.5, 2.5, progress);
          const flareOpacity =
            progress < 0.3
              ? THREE.MathUtils.lerp(0.5, 1.0, progress / 0.3)
              : Math.max(0, 1 - (progress - 0.3) / 0.7);
          d.flareEl.style.transform = `translate(-50%, -50%) scale(${flareScale.toFixed(3)}) rotate(${(progress * 90).toFixed(1)}deg)`;
          d.flareEl.style.opacity = `${(flareOpacity * 0.92).toFixed(3)}`;
        }

        _proj.set(d.worldX, d.worldY, d.worldZ);
        _proj.project(this.camera);
        ft.el.style.left = `${((_proj.x + 1) / 2) * w}px`;
        ft.el.style.top = `${((-_proj.y + 1) / 2) * h}px`;
        ft.el.style.transform = `translate(-50%, -50%) scale(${popScale.toFixed(3)})`;
        ft.el.style.opacity = `${progress < 0.68 ? 1 : Math.max(0, 1 - (progress - 0.68) / 0.32)}`;
        continue;
      }

      const popScale = d.isCrit
        ? progress < 0.14
          ? THREE.MathUtils.lerp(0.75, 1.65, progress / 0.14)
          : progress < 0.34
            ? THREE.MathUtils.lerp(1.65, 1.18, (progress - 0.14) / 0.2)
            : THREE.MathUtils.lerp(1.18, 0.92, (progress - 0.34) / 0.66)
        : progress < 0.16
          ? THREE.MathUtils.lerp(0.8, 1.12, progress / 0.16)
          : THREE.MathUtils.lerp(1.12, 0.92, (progress - 0.16) / 0.84);
      _proj.set(d.worldX, d.worldY, d.worldZ);
      _proj.project(this.camera);
      ft.el.style.left = `${((_proj.x + 1) / 2) * w}px`;
      ft.el.style.top = `${((-_proj.y + 1) / 2) * h}px`;
      ft.el.style.transform = `translate(-50%, -50%) scale(${popScale.toFixed(3)})`;
      ft.el.style.opacity = `${progress < 0.6 ? 1 : Math.max(0, 1 - (progress - 0.6) / 0.4)}`;
    }

    if (!this.titleMode) {
      for (const ev of this.enemyVisuals.values()) {
        if (!ev.hpBarEl) continue;
        if (!this.isEnemyVisibleInCurrentLocation(ev.zone, ev.locationId, ev.model.root.position.x, ev.model.root.position.z)) {
          ev.hpBarEl.style.display = 'none';
          continue;
        }
        _proj.set(ev.model.root.position.x, ev.model.root.position.y + (ev.isBoss ? 4.3 : 2.65), ev.model.root.position.z);
        _proj.project(this.camera);
        if (_proj.z > 1 || _proj.x < -1.1 || _proj.x > 1.1 || _proj.y < -1.1 || _proj.y > 1.1) {
          ev.hpBarEl.style.display = 'none';
        } else {
          ev.hpBarEl.style.display = 'block';
          ev.hpBarEl.style.left = `${((_proj.x + 1) / 2) * w}px`;
          ev.hpBarEl.style.top = `${((-_proj.y + 1) / 2) * h}px`;
        }
      }
      for (const chunk of this.loadedChunks.values()) {
        for (const npc of chunk.npcs) {
          if (!npc.tagEl) continue;
          if (this.zone !== 'TOWN' || Math.hypot(npc.refs.root.position.x - this.px, npc.refs.root.position.z - this.pz) > 46) {
            npc.tagEl.style.display = 'none';
            continue;
          }
          _proj.set(npc.refs.root.position.x, npc.refs.root.position.y + 2.08, npc.refs.root.position.z);
          _proj.project(this.camera);
          if (_proj.z > 1 || _proj.x < -1.1 || _proj.x > 1.1 || _proj.y < -1.1 || _proj.y > 1.1) {
            npc.tagEl.style.display = 'none';
          } else {
            npc.tagEl.style.display = 'block';
            npc.tagEl.style.left = `${((_proj.x + 1) / 2) * w}px`;
            npc.tagEl.style.top = `${((-_proj.y + 1) / 2) * h}px`;
          }
        }
      }
      for (const g of this.dungeonGateEntries) {
        if (!g.tagEl) continue;
        if (this.zone !== 'TOWN' || Math.hypot(g.gate.x - this.px, g.gate.z - this.pz) > 48) {
          g.tagEl.style.display = 'none';
          continue;
        }
        _proj.set(g.gate.x, getOverworldGroundHeight(g.gate.x, g.gate.z) + 2.95, g.gate.z);
        _proj.project(this.camera);
        if (_proj.z > 1 || _proj.x < -1.1 || _proj.x > 1.1 || _proj.y < -1.1 || _proj.y > 1.1) {
          g.tagEl.style.display = 'none';
        } else {
          g.tagEl.style.display = 'block';
          g.tagEl.style.left = `${((_proj.x + 1) / 2) * w}px`;
          g.tagEl.style.top = `${((-_proj.y + 1) / 2) * h}px`;
        }
      }
      const sel = this.engagedEnemyId ? this.enemyVisuals.get(this.engagedEnemyId) : null;
      if (sel && this.isEnemyVisibleInCurrentLocation(sel.zone, sel.locationId, sel.model.root.position.x, sel.model.root.position.z)) {
        this.targetRing.visible = true;
        this.targetRing.position.set(sel.model.root.position.x, sel.model.root.position.y + 0.08, sel.model.root.position.z);
        const pulse = (sel.isBoss ? 1.85 : 1.0) + Math.sin(this.elapsed * 6.0) * 0.08;
        this.targetRing.scale.setScalar(pulse);
      } else {
        this.targetRing.visible = false;
      }
    } else {
      this.targetRing.visible = false;
      for (const ev of this.enemyVisuals.values()) {
        if (ev.hpBarEl) ev.hpBarEl.style.display = 'none';
      }
      for (const chunk of this.loadedChunks.values()) {
        for (const npc of chunk.npcs) {
          if (npc.tagEl) npc.tagEl.style.display = 'none';
        }
      }
      for (const g of this.dungeonGateEntries) {
        if (g.tagEl) g.tagEl.style.display = 'none';
      }
    }

    // Camera follow / Title orbit centered around active open-world town hero
    const focusY = this.groundYAt(this.camTargetX, this.camTargetZ);
    if (this.titleMode) {
      const orbitAngle = this.elapsed * 0.14;
      this.camera.position.set(this.px + Math.cos(orbitAngle) * 24, focusY + 15.5, this.pz + Math.sin(orbitAngle) * 24 - 2);
      this.camera.lookAt(this.px, focusY + 1.8, this.pz - 1);
    } else {
      const preset = CAMERA_PRESET_OPTIONS.find((c) => c.id === this.cameraPreset) ?? CAMERA_PRESET_OPTIONS[0];
      const dampRate = this.cameraSmooth === 'SNAPPY' ? 16.5 : 7.5;
      const damp = 1 - Math.exp(-dampRate * dt);
      this.camTargetX = THREE.MathUtils.lerp(this.camTargetX, this.px, damp);
      this.camTargetZ = THREE.MathUtils.lerp(this.camTargetZ, this.pz, damp);
      this.camShake = Math.max(0, this.camShake - dt * 1.8);
      const sx = (Math.random() - 0.5) * this.camShake;
      const sz = (Math.random() - 0.5) * this.camShake;

      const effectiveDist = this.camDist * (preset.dist / 19.5);
      const elev = effectiveDist * preset.pitchRatio + focusY;
      const horiz = effectiveDist * preset.horizRatio;
      _vec3.set(
        this.camTargetX + Math.sin(this.camYaw) * horiz + sx,
        elev,
        this.camTargetZ + Math.cos(this.camYaw) * horiz + sz,
      );
      this.camera.position.copy(_vec3);
      this.camera.lookAt(this.camTargetX, focusY + 1.0, this.camTargetZ);
      this.sunLight.position.set(this.camTargetX + 20, focusY + 34, this.camTargetZ + 16);
      this.sunLight.target.position.set(this.camTargetX, focusY, this.camTargetZ);
    }

    // Throttled position sync callback (~12Hz)
    this.syncTimer += dt;
    if (!this.titleMode && this.syncTimer >= 0.085) {
      this.syncTimer = 0;
      this.callbacks.onPositionTick(this.px, this.pz, this.protY);
    }
  }

  private animateHeroRig(
    refs: HeroModelRefs,
    anim: HeroAnimState,
    moving: boolean,
    ghost: boolean,
    dt: number,
    moveStyle: HeroMoveStyle = 'HEROIC_STRIDE',
  ): void {
    anim.hitFlinch = Math.max(0, anim.hitFlinch - dt * 5.2);

    if (moving) {
      if (moveStyle === 'ARCANE_GLIDE') {
        anim.walkPhase += dt * 7.5;
        const drift = Math.sin(anim.walkPhase);
        refs.leftLeg.rotation.x = THREE.MathUtils.damp(refs.leftLeg.rotation.x, 0.14 + drift * 0.12, 10, dt);
        refs.rightLeg.rotation.x = THREE.MathUtils.damp(refs.rightLeg.rotation.x, 0.24 - drift * 0.12, 10, dt);
        refs.leftArm.rotation.x = -0.22 + drift * 0.14;
        refs.body.position.y = 0.24 + Math.sin(this.elapsed * 4.2) * 0.06;
        refs.headGroup.rotation.x = -0.05;
        refs.cloak.rotation.x = 0.56 + drift * 0.08;
      } else if (moveStyle === 'SWIFT_SCOUT') {
        anim.walkPhase += dt * 15.0;
        const stride = Math.sin(anim.walkPhase);
        refs.leftLeg.rotation.x = stride * 0.78;
        refs.rightLeg.rotation.x = -stride * 0.78;
        refs.leftArm.rotation.x = -stride * 0.52;
        refs.body.position.y = Math.abs(stride) * 0.11;
        refs.headGroup.rotation.x = Math.sin(anim.walkPhase * 2) * 0.05;
        refs.cloak.rotation.x = 0.52 + stride * 0.14;
      } else if (moveStyle === 'HEAVY_MARCH') {
        anim.walkPhase += dt * 8.8;
        const stride = Math.sin(anim.walkPhase);
        refs.leftLeg.rotation.x = stride * 0.46;
        refs.rightLeg.rotation.x = -stride * 0.46;
        refs.leftArm.rotation.x = -stride * 0.24;
        refs.body.position.y = Math.abs(stride) * 0.055;
        refs.headGroup.rotation.x = Math.sin(anim.walkPhase * 2) * 0.025;
        refs.cloak.rotation.x = 0.26 + stride * 0.06;
      } else {
        anim.walkPhase += dt * 11.5;
        const stride = Math.sin(anim.walkPhase);
        refs.leftLeg.rotation.x = stride * 0.62;
        refs.rightLeg.rotation.x = -stride * 0.62;
        refs.leftArm.rotation.x = -stride * 0.35;
        refs.body.position.y = Math.abs(stride) * 0.09;
        refs.headGroup.rotation.x = Math.sin(anim.walkPhase * 2) * 0.04;
        refs.cloak.rotation.x = 0.38 + Math.sin(anim.walkPhase) * 0.1;
      }
    } else {
      refs.leftLeg.rotation.x = THREE.MathUtils.damp(refs.leftLeg.rotation.x, 0, 12, dt);
      refs.rightLeg.rotation.x = THREE.MathUtils.damp(refs.rightLeg.rotation.x, 0, 12, dt);
      refs.leftArm.rotation.x = THREE.MathUtils.damp(refs.leftArm.rotation.x, -0.08 + Math.sin(this.elapsed * 2.2) * 0.04, 8, dt);
      const baseHover =
        ghost || moveStyle === 'ARCANE_GLIDE'
          ? (ghost ? 0.24 : 0.16) + Math.sin(this.elapsed * 2.6) * 0.08
          : Math.sin(this.elapsed * 2.4) * 0.025;
      refs.body.position.y = THREE.MathUtils.damp(refs.body.position.y, baseHover, 8, dt);
      refs.headGroup.rotation.x = THREE.MathUtils.damp(refs.headGroup.rotation.x, Math.sin(this.elapsed * 1.6) * 0.03, 6, dt);
      refs.cloak.rotation.x = THREE.MathUtils.damp(refs.cloak.rotation.x, 0.16 + Math.sin(this.elapsed * 2.1) * 0.04, 6, dt);
    }

    if (anim.actionTimer > 0) {
      anim.actionTimer = Math.max(0, anim.actionTimer - dt);
      const p = 1 - anim.actionTimer / Math.max(0.05, anim.actionDuration);
      const swing = Math.sin(p * Math.PI);
      if (anim.actionKind === 'DODGE') {
        refs.body.rotation.x = p * Math.PI * 2;
        refs.body.position.y = swing * 0.38;
        refs.cloak.rotation.x = 0.72;
      } else if (anim.actionKind === 'CLEAVE') {
        const spinP = 1 - Math.pow(1 - p, 2);
        refs.body.rotation.y = spinP * Math.PI * 2;
        refs.body.rotation.x = 0.14 * swing;
        refs.body.position.y = swing * 0.14;
        refs.rightArm.rotation.x = -1.35;
        refs.rightArm.rotation.z = -0.82;
        refs.leftArm.rotation.x = -0.95;
        refs.cloak.rotation.x = 0.78;
      } else if (anim.actionKind === 'HEAL') {
        refs.rightArm.rotation.x = -swing * 2.15;
        refs.leftArm.rotation.x = -swing * 2.15;
        refs.rightArm.rotation.z = -swing * 0.38;
        refs.body.rotation.x = -swing * 0.16;
        refs.body.position.y = swing * 0.16;
        refs.headGroup.rotation.x = -swing * 0.24;
        refs.cloak.rotation.x = 0.45 + swing * 0.28;
      } else if (anim.actionKind === 'CAST') {
        const thrust = p < 0.35 ? THREE.MathUtils.lerp(0, 1, p / 0.35) : Math.max(0, 1 - (p - 0.35) / 0.65);
        refs.rightArm.rotation.x = -thrust * 1.95;
        refs.rightArm.rotation.z = -thrust * 0.22;
        refs.leftArm.rotation.x = -swing * 1.25;
        refs.body.rotation.y = -thrust * 0.34;
        refs.body.rotation.x = -thrust * 0.18;
        refs.body.position.y = swing * 0.12;
        refs.headGroup.rotation.x = -thrust * 0.16;
        refs.cloak.rotation.x = 0.62 + thrust * 0.22;
      } else {
        // Multi-stage melee swing: crisp wind-up -> whip slash -> follow-through
        const slash =
          p < 0.22
            ? -THREE.MathUtils.lerp(0, 0.55, p / 0.22)
            : p < 0.62
              ? THREE.MathUtils.lerp(-0.55, 1.15, (p - 0.22) / 0.4)
              : THREE.MathUtils.lerp(1.15, 0, (p - 0.62) / 0.38);
        refs.rightArm.rotation.x = -0.35 - slash * 1.45;
        refs.rightArm.rotation.z = slash * 0.45;
        refs.leftArm.rotation.x = 0.32 * swing;
        refs.body.rotation.y = slash * 0.58;
        refs.body.rotation.x = Math.max(0, slash) * 0.16;
        refs.cloak.rotation.x = 0.35 + Math.abs(slash) * 0.36;
      }
    } else {
      const lean =
        moveStyle === 'SWIFT_SCOUT'
          ? 0.12
          : moveStyle === 'ARCANE_GLIDE'
            ? -0.04
            : moveStyle === 'HEAVY_MARCH'
              ? 0.04
              : 0.06;
      refs.body.rotation.x = THREE.MathUtils.damp(
        refs.body.rotation.x,
        -anim.hitFlinch * 0.28 + (moving ? lean : 0),
        12,
        dt,
      );
      refs.body.rotation.y = THREE.MathUtils.damp(refs.body.rotation.y, 0, 11, dt);
      refs.rightArm.rotation.x = THREE.MathUtils.damp(
        refs.rightArm.rotation.x,
        moving
          ? moveStyle === 'ARCANE_GLIDE'
            ? -0.18 + Math.sin(anim.walkPhase) * 0.12
            : Math.sin(anim.walkPhase) * (moveStyle === 'SWIFT_SCOUT' ? 0.55 : 0.42)
          : Math.sin(this.elapsed * 2.2) * 0.05,
        10,
        dt,
      );
      refs.rightArm.rotation.z = THREE.MathUtils.damp(refs.rightArm.rotation.z, 0, 10, dt);
    }
  }

  private animateTownActors(dt: number): void {
    const t = this.elapsed;

    for (const chunk of this.loadedChunks.values()) {
      const cdx = chunk.cx * OVERWORLD_CHUNK_SIZE + OVERWORLD_CHUNK_SIZE * 0.5 - this.px;
      const cdz = chunk.cz * OVERWORLD_CHUNK_SIZE + OVERWORLD_CHUNK_SIZE * 0.5 - this.pz;
      if (Math.hypot(cdx, cdz) > OVERWORLD_VIEW_RADIUS + 24) continue;

      for (const ds of chunk.dummies.values()) {
        const springForce = -42 * ds.angle - 5.2 * ds.vel;
        ds.vel += springForce * dt;
        ds.angle += ds.vel * dt;
        ds.pivot.rotation.x = ds.angle;
        ds.pivot.rotation.z = ds.angle * 0.35;
      }

      for (const npc of chunk.npcs) {
        const { refs, phase, patrolRadius, baseX, baseZ, baseRotY } = npc;
        if (Math.hypot(baseX - this.px, baseZ - this.pz) > 54) continue;
        if (patrolRadius > 0) {
          const pt = t * 0.55 + phase;
          const nx = baseX + Math.cos(pt) * patrolRadius;
          const nz = baseZ + Math.sin(pt * 0.7) * patrolRadius * 0.55;
          const dx = nx - refs.root.position.x;
          const dz = nz - refs.root.position.z;
          refs.root.position.set(nx, 0, nz);
          npc.proxy.position.set(nx, 1.1, nz);
          npc.clickable.x = nx;
          npc.clickable.z = nz;
          if (Math.hypot(dx, dz) > 0.002) {
            refs.root.rotation.y = Math.atan2(dx, dz);
          }
          const stride = Math.sin(t * 6.5 + phase);
          refs.leftLeg.rotation.x = stride * 0.42;
          refs.rightLeg.rotation.x = -stride * 0.42;
          refs.leftArm.rotation.x = -stride * 0.32;
          refs.body.position.y = Math.abs(stride) * 0.06;
          refs.head.rotation.y = Math.sin(t * 1.1 + phase) * 0.22;
        } else {
          refs.root.rotation.y = baseRotY;
          refs.body.position.y = Math.sin(t * 2.3 + phase) * 0.02;
          refs.head.rotation.y = Math.sin(t * 1.2 + phase) * 0.16;
          if (refs.role === 'SMITH') {
            const strike = Math.pow(Math.max(0, Math.sin(t * 3.8 + phase)), 2);
            refs.rightArm.rotation.x = -0.35 - strike * 1.05;
            refs.body.rotation.x = strike * 0.16;
          } else if (refs.role === 'MERCHANT') {
            refs.rightArm.rotation.x = -0.25 + Math.sin(t * 2.6 + phase) * 0.28;
            refs.leftArm.rotation.x = Math.sin(t * 1.9 + phase) * 0.15;
          } else if (refs.role === 'ALCHEMIST') {
            refs.rightArm.rotation.x = -0.55 + Math.sin(t * 3.2 + phase) * 0.22;
            refs.rightArm.rotation.z = Math.cos(t * 3.2 + phase) * 0.16;
          } else if (refs.role === 'COOK') {
            refs.rightArm.rotation.x = -0.45 + Math.sin(t * 4.0 + phase) * 0.24;
            refs.rightArm.rotation.z = Math.cos(t * 4.0 + phase) * 0.18;
          } else if (refs.role === 'BANKER') {
            refs.head.rotation.x = 0.18 + Math.sin(t * 1.6 + phase) * 0.08;
            refs.leftArm.rotation.x = -0.45;
          } else if (refs.role === 'QUESTMASTER') {
            refs.rightArm.rotation.x = -0.42 + Math.sin(t * 2.1 + phase) * 0.18;
          } else if (refs.role === 'PRIEST') {
            refs.rightArm.rotation.x = -0.15 + Math.sin(t * 1.8 + phase) * 0.12;
          }
        }
      }

      for (const tc of chunk.creatures) {
        if (Math.hypot(tc.baseX - this.px, tc.baseZ - this.pz) > 54) continue;
        const wt = t * 0.45 + tc.phase;
        const wanderX = tc.baseX + Math.sin(wt) * 1.1;
        const wanderZ = tc.baseZ + Math.cos(wt * 0.8) * 0.9;
        const dx = wanderX - tc.refs.root.position.x;
        const dz = wanderZ - tc.refs.root.position.z;
        const moving = Math.hypot(dx, dz) > 0.003;
        tc.refs.root.position.set(wanderX, getOverworldGroundHeight(wanderX, wanderZ), wanderZ);
        if (moving) tc.refs.root.rotation.y = Math.atan2(dx, dz);
        this.animateCreatureRig(tc.refs, moving, t * 7.5 + tc.phase, 0, tc.phase, dt);
      }
    }
  }

  private animateCreatureRig(
    refs: CreatureModelRefs,
    moving: boolean,
    walkPhase: number,
    pounce: number,
    seed: number,
    dt: number,
  ): void {
    const stride = moving ? Math.sin(walkPhase) : 0;
    refs.legs.forEach((leg, idx) => {
      const sign = idx === 0 || idx === 3 ? 1 : -1;
      const targetRot = moving ? stride * 0.52 * sign : 0;
      leg.rotation.x = THREE.MathUtils.damp(leg.rotation.x, targetRot, 12, dt);
    });
    const baseY = moving ? Math.abs(stride) * 0.1 : Math.sin(this.elapsed * 2.5 + seed) * 0.025;
    refs.body.position.y = THREE.MathUtils.damp(refs.body.position.y, baseY + pounce * 0.25, 10, dt);
    refs.body.rotation.x = THREE.MathUtils.damp(refs.body.rotation.x, -pounce * 0.28, 12, dt);
    const headPitch = moving
      ? Math.sin(walkPhase * 2) * 0.06
      : Math.sin(this.elapsed * 1.4 + seed) * 0.16;
    refs.head.rotation.x = THREE.MathUtils.damp(refs.head.rotation.x, headPitch, 8, dt);
    refs.head.rotation.y = Math.sin(this.elapsed * 0.9 + seed) * 0.18;
    if (refs.tail) {
      refs.tail.rotation.y = Math.sin(this.elapsed * (moving ? 10 : 5) + seed) * 0.35;
    }
  }

  private animateEnemyRig(ev: EnemyVisual, moving: boolean, nowMs: number, dt: number): void {
    const m = ev.model;
    const t = this.elapsed;
    ev.hitRecoil = Math.max(0, ev.hitRecoil - dt * 5.5);
    const winding = ev.windupUntil > nowMs;

    if (moving) ev.walkPhase += dt * (ev.archetype === 'SPIDER' ? 16 : ev.archetype === 'BANDIT' ? 11.5 : 9.5);

    // Hit knock-tilt on root body
    m.body.rotation.x = THREE.MathUtils.damp(m.body.rotation.x, -ev.hitRecoil * 0.26, 14, dt);

    if (ev.archetype === 'SKELETON') {
      const s = moving ? Math.sin(ev.walkPhase) : 0;
      if (m.leftLeg) m.leftLeg.rotation.x = THREE.MathUtils.damp(m.leftLeg.rotation.x, s * 0.55, 12, dt);
      if (m.rightLeg) m.rightLeg.rotation.x = THREE.MathUtils.damp(m.rightLeg.rotation.x, -s * 0.55, 12, dt);
      if (m.leftArm) m.leftArm.rotation.x = THREE.MathUtils.damp(m.leftArm.rotation.x, -s * 0.4, 10, dt);
      if (m.rightArm) {
        const target = winding ? -1.45 + Math.sin(t * 14) * 0.2 : moving ? s * 0.42 : Math.sin(t * 2.5) * 0.08;
        m.rightArm.rotation.x = THREE.MathUtils.damp(m.rightArm.rotation.x, target, 12, dt);
      }
      m.body.position.y = moving ? Math.abs(s) * 0.08 : Math.sin(t * 2.4) * 0.02;
    } else if (ev.archetype === 'BANDIT') {
      const s = moving ? Math.sin(ev.walkPhase) : 0;
      if (m.leftLeg) m.leftLeg.rotation.x = THREE.MathUtils.damp(m.leftLeg.rotation.x, s * 0.65, 14, dt);
      if (m.rightLeg) m.rightLeg.rotation.x = THREE.MathUtils.damp(m.rightLeg.rotation.x, -s * 0.65, 14, dt);
      if (m.leftArm) {
        const targetL = winding ? -1.25 : moving ? -s * 0.5 : -0.15 + Math.sin(t * 2.8) * 0.06;
        m.leftArm.rotation.x = THREE.MathUtils.damp(m.leftArm.rotation.x, targetL, 12, dt);
      }
      if (m.rightArm) {
        const targetR = winding ? -1.55 + Math.sin(t * 16) * 0.22 : moving ? s * 0.52 : -0.15 + Math.cos(t * 2.8) * 0.06;
        m.rightArm.rotation.x = THREE.MathUtils.damp(m.rightArm.rotation.x, targetR, 12, dt);
      }
      m.body.position.y = moving ? Math.abs(s) * 0.09 : Math.sin(t * 3.0) * 0.02;
    } else if (ev.archetype === 'WRAITH') {
      m.body.position.y = 0.24 + Math.sin(t * 3.2) * 0.14;
      if (m.head) m.head.rotation.y = Math.sin(t * 1.4) * 0.22;
      if (m.leftArm) m.leftArm.rotation.x = THREE.MathUtils.damp(m.leftArm.rotation.x, winding ? -1.2 : -0.35 + Math.sin(t * 2.5) * 0.16, 10, dt);
      if (m.rightArm) m.rightArm.rotation.x = THREE.MathUtils.damp(m.rightArm.rotation.x, winding ? -1.4 : -0.35 + Math.cos(t * 2.5) * 0.16, 10, dt);
      if (m.orb) {
        m.orb.rotation.y += dt * (winding ? 8 : 3.2);
        m.orb.scale.setScalar(winding ? 1.4 : 1 + Math.sin(t * 4.5) * 0.14);
      }
    } else if (ev.archetype === 'SPIDER') {
      if (m.legs) {
        m.legs.forEach((leg, idx) => {
          const groupPhase = (idx % 2 === 0 ? 1 : -1) * (moving ? Math.sin(ev.walkPhase + idx * 0.7) : Math.sin(t * 2.8 + idx) * 0.15);
          leg.rotation.y = groupPhase * 0.32;
          leg.rotation.z = (winding && idx >= 6 ? 0.45 : 0) + groupPhase * 0.18;
        });
      }
      m.body.position.y = winding ? 0.22 : moving ? Math.abs(Math.sin(ev.walkPhase)) * 0.08 : Math.sin(t * 3.1) * 0.02;
      if (m.head) m.head.rotation.x = winding ? -0.35 : Math.sin(t * 4) * 0.06;
    } else if (ev.archetype === 'CULTIST') {
      m.body.position.y = 0.16 + Math.sin(t * 3.0) * 0.1;
      if (m.rightArm) {
        m.rightArm.rotation.x = THREE.MathUtils.damp(m.rightArm.rotation.x, winding ? -1.35 : Math.sin(t * 2.4) * 0.15, 10, dt);
      }
      if (m.orb) {
        m.orb.rotation.y += dt * (winding ? 7 : 2.5);
        m.orb.scale.setScalar(winding ? 1.35 : 1 + Math.sin(t * 4) * 0.1);
      }
    } else if (ev.archetype === 'GOLEM') {
      const s = moving ? Math.sin(ev.walkPhase * 0.75) : 0;
      m.body.position.y = moving ? Math.abs(s) * 0.12 : Math.sin(t * 1.8) * 0.03;
      m.body.rotation.z = moving ? s * 0.07 : 0;
      if (m.leftArm) {
        m.leftArm.rotation.x = THREE.MathUtils.damp(m.leftArm.rotation.x, winding ? -1.55 : s * 0.45, 9, dt);
      }
      if (m.rightArm) {
        m.rightArm.rotation.x = THREE.MathUtils.damp(m.rightArm.rotation.x, winding ? -1.55 : -s * 0.45, 9, dt);
      }
      if (m.orb) m.orb.scale.setScalar(1 + Math.sin(t * 4.5) * 0.16);
    } else if (ev.archetype === 'BOSS_LICH') {
      const enrage = ev.bossPhase >= 2 ? 1.45 : 1.0;
      m.body.position.y = 0.28 + Math.sin(t * 2.4 * enrage) * 0.16;
      if (m.head) m.head.rotation.y = Math.sin(t * 1.3) * 0.2;
      if (m.rightArm) {
        m.rightArm.rotation.x = THREE.MathUtils.damp(m.rightArm.rotation.x, winding ? -1.2 : Math.sin(t * 2) * 0.12, 8, dt);
      }
      if (m.orb) {
        m.orb.rotation.y += dt * (winding ? 8 : 3.2 * enrage);
        m.orb.scale.setScalar(winding ? 1.4 : 1 + Math.sin(t * 4) * 0.14);
      }
    } else {
      // BOSS_WYRM
      const flapSpeed = (winding ? 8.5 : 4.2) * (ev.bossPhase >= 2 ? 1.3 : 1.0);
      const flap = Math.sin(t * flapSpeed);
      if (m.wingL) m.wingL.rotation.z = 0.22 + flap * 0.42;
      if (m.wingR) m.wingR.rotation.z = -0.22 - flap * 0.42;
      m.body.position.y = (winding ? 0.35 : 0.12) + Math.sin(t * flapSpeed) * 0.12;
      if (m.head) {
        m.head.rotation.x = winding ? -0.38 : Math.sin(t * 2.6) * 0.12;
        m.head.rotation.y = Math.sin(t * 1.6) * 0.18;
      }
    }
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (gl && typeof gl.fenceSync === 'function') {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (this.disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          this.frameId = window.setTimeout(poll, 6);
        } else {
          if (sync) gl.deleteSync(sync);
          this.frameId = window.setTimeout(cb, 80);
        }
      };
      this.frameId = window.setTimeout(poll, 6);
    } else {
      this.frameId = window.setTimeout(cb, 80);
    }
  }

  private tick = (): void => {
    if (this.disposed) return;
    const now = performance.now();
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastFrameTime) / 1000));
    this.lastFrameTime = now;

    this.stepSimulation(dt);
    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);

    const el = this.renderer.domElement;
    el.removeEventListener('pointerdown', this.handlePointerDown);
    window.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener('pointerup', this.handlePointerUp);
    window.removeEventListener('pointercancel', this.handlePointerUp);
    el.removeEventListener('wheel', this.handleWheel);
    el.removeEventListener('contextmenu', this.handleContextMenu);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
    window.removeEventListener('resize', this.handleResize);

    for (const ft of this.floatTexts) ft.el.remove();
    this.floatTexts = [];
    for (const sw of this.shockwaves) sw.el.remove();
    this.shockwaves = [];
    for (const pr of this.projectiles) {
      if (pr.sprite) (pr.sprite.material as THREE.SpriteMaterial).dispose();
    }
    this.projectiles = [];
    for (const sp of this.spellSpritesFx) {
      (sp.sprite.material as THREE.SpriteMaterial).dispose();
    }
    this.spellSpritesFx = [];
    for (const bl of this.blasts) {
      bl.sigilMat.dispose();
      bl.echoMat.dispose();
      bl.particles.geometry.dispose();
      bl.particlesMat.dispose();
    }
    this.blasts = [];
    for (const r of this.ripplePool) r.mat.dispose();
    this.ripplePool = [];
    this.rippleGeo.dispose();
    disposeHeroEnchantAura(this.selfAura);
    for (const rh of this.remoteHeroes.values()) disposeHeroEnchantAura(rh.aura);
    this.enchantHaloGeo.dispose();
    this.haloTex?.dispose();
    this.haloTex = null;
    for (const th of this.torchHalos) (th.sprite.material as THREE.SpriteMaterial).dispose();
    this.torchHalos = [];
    this.rainLines.geometry.dispose();
    this.rainMat.dispose();
    this.ambientEmbers.geometry.dispose();
    this.ambientEmberMat.dispose();
    this.dungeonMotes.geometry.dispose();
    this.dungeonMoteMat.dispose();
    for (const entry of Array.from(this.loadedChunks.values())) {
      this.unloadChunk(entry);
    }
    for (const g of this.dungeonGateEntries) g.tagEl?.remove();
    this.dungeonGateEntries = [];
    for (const ev of this.enemyVisuals.values()) ev.hpBarEl?.remove();
    for (const g of Object.values(this.instGeos)) g.dispose();
    for (const m of Object.values(this.instMats)) m.dispose();
    this.chunkGroundGeo.dispose();
    this.weatherPoints.geometry.dispose();
    this.weatherPointsMat.dispose();
    this.weaponTrailMesh.geometry.dispose();
    this.weaponTrailMat.dispose();
    this.weaponTrailCoreMesh.geometry.dispose();
    this.weaponTrailCoreMat.dispose();
    this.castHaloMesh.geometry.dispose();
    this.castHaloMat.dispose();
    this.blastEchoRingGeo.dispose();
    for (const mat of this.particleMatCache.values()) mat.dispose();
    this.particleMatCache.clear();
    this.trailSparkGeo.dispose();
    this.textures.dispose();
    this.particleGeo.dispose();
    this.renderer.dispose();
    if (el.parentNode) el.parentNode.removeChild(el);
  }
}
