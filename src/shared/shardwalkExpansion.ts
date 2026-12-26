export interface HerbNode {
  id: string;
  name: string;
  biome: string;
  dangerTier: 'Safe' | 'Moderate' | 'Dangerous' | 'Deadly' | 'Nightmare';
  spiceTier: 'Simple' | 'Rare' | 'Legendary';
  charges: number;
}

export interface BuffDish {
  id: string;
  name: string;
  buffType: 'MELEE' | 'MAGIC' | 'DEFENSE' | 'DOUBLE_HARVEST' | 'PET_DAMAGE' | 'VAMPIRISM' | 'STAT_REGEN' | 'DOT_RESIST';
  normalBonus: number;
  rareBonus: number;
  legendaryBonus: number;
  ingredient: string;
  durationMin: number;
}

export const BUFF_DISHES: BuffDish[] = [
  { id: 'seared_ham', name: 'Seared Ham Steak', buffType: 'MELEE', normalBonus: 15, rareBonus: 22.5, legendaryBonus: 30, ingredient: 'Ham', durationMin: 60 },
  { id: 'spiced_bacon', name: 'Spiced Bacon Wrap', buffType: 'MAGIC', normalBonus: 15, rareBonus: 22.5, legendaryBonus: 30, ingredient: 'Slab of Bacon', durationMin: 60 },
  { id: 'hearty_stew', name: 'Hearty Stew', buffType: 'DEFENSE', normalBonus: -8, rareBonus: -12, legendaryBonus: -16, ingredient: 'Sausage', durationMin: 60 },
  { id: 'smokey_ribs', name: 'Smokey Ribs', buffType: 'DOUBLE_HARVEST', normalBonus: 8, rareBonus: 15, legendaryBonus: 22, ingredient: 'Raw Ribs', durationMin: 60 },
  { id: 'grilled_fish', name: 'Grilled Fish Platter', buffType: 'PET_DAMAGE', normalBonus: 15, rareBonus: 22.5, legendaryBonus: 30, ingredient: 'Prime Fish Steak', durationMin: 60 },
  { id: 'savory_soup', name: 'Savory Fish Soup', buffType: 'VAMPIRISM', normalBonus: 3, rareBonus: 4.5, legendaryBonus: 6, ingredient: 'Prime Fish', durationMin: 60 },
  { id: 'crab_feast', name: 'Crab Feast', buffType: 'STAT_REGEN', normalBonus: 50, rareBonus: 75, legendaryBonus: 100, ingredient: 'Raw Crab', durationMin: 60 },
  { id: 'lobster_bisque', name: 'Lobster Bisque', buffType: 'DOT_RESIST', normalBonus: -20, rareBonus: -30, legendaryBonus: -40, ingredient: 'Raw Lobster', durationMin: 60 },
];

export interface BestiaryUpgrade {
  id: string;
  name: string;
  maxTier: number;
  costs: number[]; // e.g. [1, 2, 3]
  effects: string[];
}

export const BESTIARY_UPGRADES: BestiaryUpgrade[] = [
  { id: 'ferocity', name: 'Ferocity', maxTier: 3, costs: [1, 2, 3], effects: ['+10% ability dmg', '+20% ability dmg', '+30% ability dmg'] },
  { id: 'swiftness', name: 'Swiftness', maxTier: 3, costs: [1, 2, 3], effects: ['-10% cd', '-20% cd', '-30% cd'] },
  { id: 'endurance', name: 'Endurance', maxTier: 3, costs: [1, 2, 3], effects: ['+15% duration', '+30% duration', '+50% duration'] },
  { id: 'feral_instinct', name: 'Feral Instinct', maxTier: 3, costs: [1, 2, 3], effects: ['-10% trigger cd', '-20% trigger cd', '-30% trigger cd'] },
  { id: 'thick_hide', name: 'Thick Hide', maxTier: 3, costs: [1, 2, 3], effects: ['-3% PvM dmg taken', '-6% PvM dmg taken', '-10% PvM dmg taken'] },
  { id: 'bloodlust', name: 'Bloodlust', maxTier: 3, costs: [1, 2, 3], effects: ['1% lifesteal', '2% lifesteal', '3% lifesteal'] },
];

export interface AchievementItem {
  id: string;
  category: 'COMBAT' | 'CRAFTING' | 'GATHERING' | 'EXPLORATION' | 'PETS' | 'SOCIAL' | 'ECONOMY' | 'PVP';
  title: string;
  tier: 1 | 2 | 3 | 4 | 5;
  points: number;
  unlocked: boolean;
  progress: number;
  target: number;
}

export interface AchievementShopReward {
  id: string;
  name: string;
  category: 'DECORATION' | 'TITLE' | 'UTILITY' | 'DYE';
  cost: number;
  description: string;
}

export const ACHIEVEMENT_SHOP: AchievementShopReward[] = [
  { id: 'bronze_trophy', name: 'Bronze Trophy', category: 'DECORATION', cost: 10, description: 'Displayable house trophy' },
  { id: 'rare_lantern', name: 'Rare Lantern', category: 'DECORATION', cost: 25, description: 'Glowing magical lantern' },
  { id: 'silver_trophy', name: 'Silver Trophy', category: 'DECORATION', cost: 25, description: 'Shiny silver trophy' },
  { id: 'achievement_banner', name: 'Achievement Banner', category: 'DECORATION', cost: 50, description: 'Grand guild hall banner' },
  { id: 'decorative_shield', name: 'Decorative Shield', category: 'DECORATION', cost: 50, description: 'Mounted wall shield' },
  { id: 'crystal_ball', name: 'Crystal Ball', category: 'DECORATION', cost: 50, description: 'Mystical divining sphere' },
  { id: 'gold_trophy', name: 'Gold Trophy', category: 'DECORATION', cost: 50, description: 'Gleaming gold trophy' },
  { id: 'globe', name: 'Globe', category: 'DECORATION', cost: 75, description: 'Sosarian world globe' },
  { id: 'platinum_trophy', name: 'Platinum Trophy', category: 'DECORATION', cost: 100, description: 'Pristine platinum trophy' },
  { id: 'title_achiever', name: 'Title: The Achiever', category: 'TITLE', cost: 25, description: 'Character title suffix' },
  { id: 'title_collector', name: 'Title: The Collector', category: 'TITLE', cost: 50, description: 'Character title suffix' },
  { id: 'title_legendary', name: 'Title: The Legendary', category: 'TITLE', cost: 100, description: 'Character title suffix' },
  { id: 'title_platinum', name: 'Title: Platinum', category: 'TITLE', cost: 200, description: 'Elite character title suffix' },
  { id: 'clothing_bless_deed', name: 'Clothing Bless Deed', category: 'UTILITY', cost: 150, description: 'Bless one clothing or jewelry item against death loss' },
  { id: 'dye_warm_red', name: 'Cloth Dye: Warm Red', category: 'DYE', cost: 10, description: 'Exclusive cloth color per piece' },
  { id: 'dye_forest', name: 'Cloth Dye: Forest', category: 'DYE', cost: 10, description: 'Exclusive cloth color per piece' },
  { id: 'dye_steel_blue', name: 'Cloth Dye: Steel Blue', category: 'DYE', cost: 10, description: 'Exclusive cloth color per piece' },
  { id: 'dye_amber', name: 'Cloth Dye: Amber', category: 'DYE', cost: 10, description: 'Exclusive cloth color per piece' },
  { id: 'dye_violet', name: 'Cloth Dye: Violet', category: 'DYE', cost: 10, description: 'Exclusive cloth color per piece' },
  { id: 'dye_silver', name: 'Cloth Dye: Silver', category: 'DYE', cost: 10, description: 'Exclusive cloth color per piece' },
  { id: 'dye_charcoal', name: 'Cloth Dye: Charcoal', category: 'DYE', cost: 10, description: 'Exclusive cloth color per piece' },
];

export interface AuctionListing {
  id: string;
  itemName: string;
  itemType: string;
  sellerName: string;
  price: number;
  category: 'WEAPONS' | 'ARMOR' | 'RESOURCES' | 'MISC';
  isNoAuction: boolean;
}
