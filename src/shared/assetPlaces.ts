export type HeroBuildStyle = 'SLENDER' | 'STANDARD' | 'BROAD';
export type HeroBeardStyle = 'NONE' | 'STUBBLE' | 'FULL_BEARD' | 'GOATEE';
export type HeroHeadwearStyle = 'NONE' | 'HELM' | 'HOOD' | 'CROWN' | 'WIZARD_HAT' | 'CIRCLET';
export type HeroBackStyle = 'CAPE' | 'TRAVELER_PACK' | 'QUIVER' | 'MANTLE' | 'NONE';
export type HeroMoveStyle = 'HEROIC_STRIDE' | 'SWIFT_SCOUT' | 'ARCANE_GLIDE' | 'HEAVY_MARCH';
export type HomesteadHouseStyle = 'COTTAGE' | 'TIMBER_MANOR' | 'STONE_VILLA' | 'HARBOR_LODGE';
export type CameraPresetMode = 'CLASSIC' | 'CLOSE_ACTION' | 'WIDE_WORLD';

export interface AssetPlaceEntry {
  id: string;
  name: string;
  url: string;
  specialty: string;
  formats: string;
  licenseNote: string;
}

/**
 * Curated list of 3D model, town/house kit, character, and PBR material places.
 */
export const MODEL_ASSET_PLACES: AssetPlaceEntry[] = [
  {
    id: 'sketchfab',
    name: 'Sketchfab',
    url: 'https://sketchfab.com/',
    specialty: 'Medieval houses, fantasy towns, characters, weapons & props',
    formats: 'glTF / GLB / FBX / OBJ',
    licenseNote: 'CC & Royalty-Free picks',
  },
  {
    id: 'poly_pizza',
    name: 'Poly Pizza',
    url: 'https://poly.pizza/',
    specialty: 'Lightweight low-poly houses, village buildings, foliage & RPG props',
    formats: 'glTF / GLB / OBJ',
    licenseNote: 'CC0 & CC-BY',
  },
  {
    id: 'kenney',
    name: 'Kenney Assets',
    url: 'https://kenney.nl/assets',
    specialty: 'Modular medieval towns, castle kits, fantasy furniture & tile sets',
    formats: 'glTF / FBX / OBJ',
    licenseNote: 'CC0 Public Domain',
  },
  {
    id: 'ambientcg',
    name: 'ambientCG',
    url: 'https://ambientcg.com/',
    specialty: 'PBR stone masonry, timber planks, roof shingles, cobble & normal maps',
    formats: 'PNG / JPG / EXR PBR',
    licenseNote: 'CC0 Public Domain',
  },
  {
    id: 'quaternius',
    name: 'Quaternius',
    url: 'https://quaternius.com/',
    specialty: 'Stylized rigged heroes, modular RPG villages, taverns & monsters',
    formats: 'glTF / GLB / FBX',
    licenseNote: 'CC0 Public Domain',
  },
];

export const HERO_BUILD_OPTIONS: { id: HeroBuildStyle; label: string }[] = [
  { id: 'SLENDER', label: 'Slender' },
  { id: 'STANDARD', label: 'Standard' },
  { id: 'BROAD', label: 'Broad' },
];

export const HERO_BEARD_OPTIONS: { id: HeroBeardStyle; label: string }[] = [
  { id: 'NONE', label: 'Clean' },
  { id: 'STUBBLE', label: 'Stubble' },
  { id: 'GOATEE', label: 'Goatee' },
  { id: 'FULL_BEARD', label: 'Full Beard' },
];

export const HERO_HEADWEAR_OPTIONS: { id: HeroHeadwearStyle; label: string }[] = [
  { id: 'NONE', label: 'None' },
  { id: 'HELM', label: 'Knight Helm' },
  { id: 'HOOD', label: 'Ranger Hood' },
  { id: 'WIZARD_HAT', label: 'Mage Hat' },
  { id: 'CIRCLET', label: 'Rune Circlet' },
  { id: 'CROWN', label: 'Royal Crown' },
];

export const HERO_BACK_OPTIONS: { id: HeroBackStyle; label: string }[] = [
  { id: 'CAPE', label: 'Adventurer Cape' },
  { id: 'MANTLE', label: 'Noble Mantle' },
  { id: 'TRAVELER_PACK', label: 'Traveler Pack' },
  { id: 'QUIVER', label: 'Ranger Quiver' },
  { id: 'NONE', label: 'None' },
];

export const HERO_MOVE_OPTIONS: { id: HeroMoveStyle; label: string; note: string }[] = [
  { id: 'HEROIC_STRIDE', label: 'Heroic Stride', note: 'Balanced upright knight gait' },
  { id: 'SWIFT_SCOUT', label: 'Swift Scout', note: 'Agile forward-leaning ranger pace' },
  { id: 'ARCANE_GLIDE', label: 'Arcane Glide', note: 'Levitating caster hover motion' },
  { id: 'HEAVY_MARCH', label: 'Heavy March', note: 'Armored vanguard shoulder cadence' },
];

export const HOMESTEAD_HOUSE_STYLES: { id: HomesteadHouseStyle; label: string; note: string }[] = [
  { id: 'COTTAGE', label: 'Timber Cottage', note: 'Half-timber plaster walls & warm pitched roof' },
  { id: 'TIMBER_MANOR', label: 'Guild Manor', note: 'Jettied 2-story timber frame with dormer gable' },
  { id: 'STONE_VILLA', label: 'Stone Villa', note: 'Ashlar limestone hall with corner turrets & slate roof' },
  { id: 'HARBOR_LODGE', label: 'Harbor Lodge', note: 'Weathered timber lodge with covered deck & beacon' },
];

export const CAMERA_PRESET_OPTIONS: { id: CameraPresetMode; label: string; dist: number; pitchRatio: number; horizRatio: number }[] = [
  { id: 'CLASSIC', label: 'Classic Isometric', dist: 19.5, pitchRatio: 0.72, horizRatio: 0.85 },
  { id: 'CLOSE_ACTION', label: 'Close Action', dist: 14.5, pitchRatio: 0.58, horizRatio: 0.92 },
  { id: 'WIDE_WORLD', label: 'Wide Townscape', dist: 25.5, pitchRatio: 0.82, horizRatio: 0.84 },
];
