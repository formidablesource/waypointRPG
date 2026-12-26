import { useEffect, useState } from 'react';
import {
  Award,
  BookOpen,
  CheckCircle2,
  Compass,
  Droplets,
  ExternalLink,
  Flame,
  Layers,
  PawPrint,
  ScrollText,
  Settings,
  Shield,
  ShoppingBag,
  Skull,
  Sparkles,
  Swords,
  Tent,
  Utensils,
  X,
} from 'lucide-react';
import { MODEL_ASSET_PLACES } from '../shared/assetPlaces';
import { BRITANNIA_SKILLS, formatTenths, type AdventurerProfile, type SkillKey } from '../shared/britannia';
import {
  ANIMAL_BROKER_SPECIES,
  ESSENTIAL_GUIDE_CHECKLIST,
  LIBRARY_LORE_ENTRIES,
  MURDER_COUNT_CLEANSE_GOLD,
  STAT_GAIN_COOLDOWN_MS,
  UA_GUILDS,
  UA_STARTUP_BUILDS,
  calcMaxFollowerSlots,
  calcMaxHpFromStr,
  deriveUaAlignmentLabel,
  getDungeonSkillGainMultiplier,
  getGuildJoinCost,
  getStatCap,
  getUsedFollowerSlots,
  type BalanceAlignment,
  type CharacterMode,
  type GuildId,
  type UaBuffs,
  type UaGameSettings,
  type UaState,
} from '../shared/ultimaAdventures';

import {
  ACHIEVEMENT_SHOP,
  BESTIARY_UPGRADES,
  BUFF_DISHES,
  type AchievementShopReward,
} from '../shared/shardwalkExpansion';

export type GuideDrawerTab = 'OVERVIEW' | 'SURVIVAL' | 'FACTIONS' | 'QUESTS' | 'MARKET_SETTINGS';

export type UaMacroCommand =
  | 'VENDOR'
  | 'BUY'
  | 'BANK'
  | 'GUARDS'
  | 'SELL'
  | 'ALL_GUARD'
  | 'ALL_FOLLOW'
  | 'ALL_KILL'
  | 'ALL_STAY'
  | 'BANDAGE_SELF'
  | 'DETECT_HIDDEN'
  | 'USE_KINDLING'
  | 'CAMP_TENT';

interface AdventuresGuideDrawerProps {
  profile: AdventurerProfile;
  uaState: UaState;
  inDungeon: boolean;
  dungeonTier: number;
  dungeonFloor: number;
  onSelectMode: (mode: CharacterMode) => void;
  onApplyStartupBuild: (id: (typeof UA_STARTUP_BUILDS)[number]['id']) => void;
  onToggleChecklist: (id: string) => void;
  onCycleStatLock: (stat: 'STR' | 'DEX' | 'INT') => void;
  onRunMacro: (cmd: UaMacroCommand) => void;
  onThrowExplosionPotion: () => void;
  onEatFood: () => void;
  onDrinkWater: () => void;
  onToggleBuff: (key: keyof UaBuffs) => void;
  onSetManualSkill: (skillKey: SkillKey, capTenths: number) => void;
  onTitheGold: (amount: number) => void;
  onCleanseMurder: () => void;
  onPledgeBalance: (align: Exclude<BalanceAlignment, 'NONE'>) => void;
  onJoinGuild: (guildId: Exclude<GuildId, 'NONE'>) => void;
  onTameSpecies: (species: string) => void;
  onFeedPet: (followerId: string) => void;
  onStablePet: (followerId: string) => void;
  onSellPetToBroker: (followerId: string) => void;
  onHireHenchman: () => void;
  onRecruitSquire: () => void;
  onAcceptInnQuest: () => void;
  onCompleteOrProgressInnQuest: () => void;
  onAbandonInnQuest: () => void;
  onReadLore: (id: string) => void;
  onBuyResearchPouch: () => void;
  onUnlockSpellPath: (path: 'MONK' | 'JESTER' | 'PRIEST' | 'BARD') => void;
  onSeekSageRumor: (gold: number) => void;
  onClaimLegendaryItem: () => void;
  onOperateShoppee: () => void;
  onCompleteBod: () => void;
  onUpdateSetting: <K extends keyof UaGameSettings>(key: K, value: UaGameSettings[K]) => void;
  onStashDisasterBackup: (amount: number) => void;
  onSpendGold: (amount: number, reason: string) => boolean;
  initialTab?: GuideDrawerTab;
  onOpenLibraryOrQuests?: () => void;
  onOpenMarketplace?: () => void;
  onClose: () => void;
}

const MACRO_BUTTONS: { cmd: UaMacroCommand; label: string; group: 'TOWN' | 'PET' | 'SURVIVAL' }[] = [
  { cmd: 'VENDOR', label: 'Vendor', group: 'TOWN' },
  { cmd: 'BUY', label: 'Buy', group: 'TOWN' },
  { cmd: 'BANK', label: 'Bank', group: 'TOWN' },
  { cmd: 'GUARDS', label: 'Guards!', group: 'TOWN' },
  { cmd: 'SELL', label: 'Sell', group: 'TOWN' },
  { cmd: 'ALL_GUARD', label: 'All Guard', group: 'PET' },
  { cmd: 'ALL_FOLLOW', label: 'All Follow', group: 'PET' },
  { cmd: 'ALL_KILL', label: 'All Kill', group: 'PET' },
  { cmd: 'ALL_STAY', label: 'All Stay', group: 'PET' },
  { cmd: 'BANDAGE_SELF', label: 'Bandage Self', group: 'SURVIVAL' },
  { cmd: 'DETECT_HIDDEN', label: 'Detect Hidden', group: 'SURVIVAL' },
  { cmd: 'USE_KINDLING', label: 'Kindling', group: 'SURVIVAL' },
  { cmd: 'CAMP_TENT', label: 'Camp Tent', group: 'SURVIVAL' },
];

const BUFF_META: { key: keyof UaBuffs; label: string; note: string }[] = [
  { key: 'reactiveArmor', label: 'Reactive Armour', note: '+15% physical resist, weakens elemental' },
  { key: 'protection', label: 'Protection', note: 'Stops spell casting interruption' },
  { key: 'magicUntrap', label: 'Magic Untrap Orb', note: 'Protects bag & hero from Normal+ traps' },
  { key: 'hidden', label: 'Hidden', note: 'Disengage monsters (random encounters bypass!)' },
  { key: 'vampiricForm', label: 'Vampiric Form', note: 'Life leech on strikes (drains Karma)' },
  { key: 'consecrateArms', label: 'Consecrate Arms', note: 'Chivalry blessed weapon damage boost' },
  { key: 'divineFury', label: 'Divine Fury', note: 'Chivalry swing speed & stamina surge' },
  { key: 'enemyOfOne', label: 'Enemy of One', note: 'High single-target boss damage focus' },
];

export function AdventuresGuideDrawer(props: AdventuresGuideDrawerProps) {
  const { profile, uaState, inDungeon, dungeonTier, dungeonFloor, initialTab, onClose } = props;
  const [tab, setTab] = useState<GuideDrawerTab>(initialTab ?? 'OVERVIEW');
  const [sageGold, setSageGold] = useState(5000);
  const [bestiaryPoints, setBestiaryPoints] = useState(15);
  const [unlockedUpgrades, setUnlockedUpgrades] = useState<Record<string, number>>({});
  const [achievementPoints, setAchievementPoints] = useState(240);
  const [ownedRewards, setOwnedRewards] = useState<string[]>([]);
  const now = Date.now();

  useEffect(() => {
    if (initialTab) setTab(initialTab);
  }, [initialTab]);

  const buyAchievementReward = (reward: AchievementShopReward) => {
    if (ownedRewards.includes(reward.id) || achievementPoints < reward.cost) return;
    setAchievementPoints((p) => p - reward.cost);
    setOwnedRewards((r) => [...r, reward.id]);
  };

  const upgradeBestiary = (id: string, maxTier: number, cost: number) => {
    const cur = unlockedUpgrades[id] || 0;
    if (cur >= maxTier || bestiaryPoints < cost) return;
    setBestiaryPoints((p) => p - cost);
    setUnlockedUpgrades((u) => ({ ...u, [id]: cur + 1 }));
  };

  const statTotal = uaState.stats.str + uaState.stats.dex + uaState.stats.int;
  const statCap = getStatCap(uaState.mode);
  const align = deriveUaAlignmentLabel(uaState.karma, profile.murderCounts);
  const maxSlots = calcMaxFollowerSlots({
    intVal: uaState.stats.int,
    herdingTenths: profile.skills.herding?.valueTenths ?? 0,
    animalLoreTenths: profile.skills.animal_lore?.valueTenths ?? 0,
    animalTamingTenths: profile.skills.animal_taming?.valueTenths ?? 0,
    veterinaryTenths: profile.skills.veterinary?.valueTenths ?? 0,
    extraDeeds: uaState.extraPetSlotDeeds,
  });
  const usedSlots = getUsedFollowerSlots(uaState.followers);
  const dungeonMult = inDungeon ? getDungeonSkillGainMultiplier(dungeonTier, dungeonFloor) : 1.0;

  const cdMin = (lastAt: number) => {
    const left = Math.max(0, STAT_GAIN_COOLDOWN_MS - (now - lastAt));
    return left <= 0 ? 'Ready' : `${Math.ceil(left / 60000)}m`;
  };

  const lockSymbol = (m: 'UP' | 'DOWN' | 'LOCKED') => (m === 'UP' ? '▲' : m === 'DOWN' ? '▼' : '■');

  const skillOptions = BRITANNIA_SKILLS.map((s) => ({
    key: s.skillKey,
    name: s.displayName,
    val: profile.skills[s.skillKey]?.valueTenths ?? 0,
  }));

  return (
    <div className="hud-panel hud-drawer-enter pointer-events-auto flex h-full w-full max-w-[95vw] sm:max-w-[480px] flex-col rounded-2xl text-[#F4EFE2]">
      {/* Header & Tabs */}
      <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <Compass className="h-4 w-4 shrink-0 text-[#E5B24C]" />
          <div className="min-w-0">
            <h2 className="truncate font-display text-base font-semibold tracking-wide">
              Waypoint Codex &amp; Systems
            </h2>
            <div className="truncate text-[10px] text-[#B3AB99]">
              {uaState.mode} Mode · {inDungeon ? `Dungeon Gain ${dungeonMult.toFixed(1)}×` : uaState.inCampTent ? 'Shared Camp Tent' : 'Town Safezone'}
            </div>
          </div>
        </div>
        <button onClick={onClose} className="hud-btn rounded-xl p-1.5 text-[#B3AB99] hover:text-[#F4EFE2]" aria-label="Close guide drawer">
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="flex flex-wrap gap-1 border-b border-white/10 bg-[#10141d]/95 px-3 py-2">
        {(
          [
            ['OVERVIEW', 'Overview'],
            ['SURVIVAL', 'Macros & Cuisine'],
            ['FACTIONS', 'Guilds & Karma'],
            ['QUESTS', 'Quests & Feats'],
            ['MARKET_SETTINGS', 'Market & Settings'],
          ] as [GuideDrawerTab, string][]
        ).map(([id, label]) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={`rounded-xl px-2.5 py-1 text-[11px] font-semibold transition-colors ${
              tab === id ? 'bg-[#E5B24C] text-[#14161c]' : 'hud-btn'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* BODY */}
      <div className="hud-scroll flex-1 space-y-3 overflow-y-auto px-4 py-3 text-xs">
        {/* TAB 1: OVERVIEW, PROGRESSION, PROFESSIONS & BESTIARY */}
        {tab === 'OVERVIEW' && (
          <>
            <div className="rounded border border-[#b08e52]/25 bg-[#161a24] p-3">
              <div className="mb-1.5 flex items-center justify-between">
                <span className="font-semibold text-[#E5B24C]">FinalTwist Ruleset (Active: {uaState.mode})</span>
                <span className="font-mono text-[10px] text-[#9BA3B4]">Cap {statCap} Stats</span>
              </div>
              <div className="rounded border border-[#E5B24C]/40 bg-[#2a2419] px-3 py-2">
                <div className="text-[11px] font-semibold text-[#F4EFE2]">{uaState.mode === 'SOULBOUND' ? 'Soulbound (Permadeath Challenge)' : 'Normal Ruleset (Balanced Progression)'}</div>
                <div className="text-[10px] text-[#9BA3B4]">
                  {uaState.mode === 'SOULBOUND' ? 'Permadeath enabled · 225 Stat Cap' : 'Standard respawn · 250 Stat Cap'}
                </div>
              </div>
              <p className="mt-2 text-[10.5px] text-[#B3AB99]">
                Skills scale to 2,400.0 (unlimited after Quest for Power). First {uaState.freeAutoRezLeft}/3 auto-resurrections are loss-free (30s wait, 30m cooldown).
              </p>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-[11px] font-semibold text-[#E5B24C]">
                <span>5 Tested Startup Builds (Spend 5,000g Setup)</span>
                <span className="font-mono text-[#9BA3B4]">All Skills Free Later</span>
              </div>
              {UA_STARTUP_BUILDS.map((b) => (
                <div key={b.id} className="rounded border border-white/10 bg-[#1b1f2a] p-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <span className="font-semibold text-[#F4EFE2]">{b.name}</span>{' '}
                      <span className="text-[10px] text-[#E5B24C]">({b.tierNote})</span>
                    </div>
                    <button
                      onClick={() => props.onApplyStartupBuild(b.id)}
                      className="hud-btn rounded px-2 py-0.5 text-[10.5px] font-semibold text-[#5DC489]"
                    >
                      Apply Build
                    </button>
                  </div>
                  <div className="mt-1 font-mono text-[10px] text-[#7DD3FC]">
                    STR {b.str} · DEX {b.dex} · INT {b.int} · Max HP {calcMaxHpFromStr(b.str)}
                  </div>
                  <div className="mt-1 text-[10.5px] text-[#D7D1C3]">{b.howToFight}</div>
                  <div className="mt-1 text-[10px] text-[#9BA3B4]">
                    Buy: {b.buySkills.slice(0, 4).join(', ')} · {b.buyItems.slice(0, 2).join(', ')}
                  </div>
                </div>
              ))}
            </div>

            <div className="rounded border border-white/10 bg-[#161a24] p-3">
              <div className="mb-2 font-semibold text-[#E5B24C]">First-Hour Essentials Checklist</div>
              <div className="space-y-1.5">
                {ESSENTIAL_GUIDE_CHECKLIST.map((item) => {
                  const done = uaState.checklistDone.includes(item.id);
                  return (
                    <button
                      key={item.id}
                      onClick={() => props.onToggleChecklist(item.id)}
                      className="flex w-full items-start gap-2 rounded bg-[#202532]/80 px-2.5 py-1.5 text-left hover:bg-[#272d3d]"
                    >
                      <CheckCircle2 className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${done ? 'text-[#5DC489]' : 'text-[#5d6575]'}`} />
                      <div className="min-w-0 flex-1">
                        <div className={`text-[11px] font-medium ${done ? 'line-through text-[#9BA3B4]' : 'text-[#F4EFE2]'}`}>
                          {item.label}
                        </div>
                        <div className="text-[10px] text-[#9BA3B4]">{item.tip}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="rounded border border-white/10 bg-[#161a24] p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 font-semibold text-[#E5B24C]">
                  <Swords className="h-3.5 w-3.5" /> Profession Tier System (43 Skills)
                </span>
                <span className="text-[10px] text-[#9BA3B4]">Disabled 120s in PvP</span>
              </div>
              <div className="grid grid-cols-1 gap-1.5">
                {[
                  { name: 'Crafting (Smith, Tailor, Tinker, Cook)', tier: 'Tier 3', bonus: '+1.5 AR / +6% Exceptional Chance' },
                  { name: 'Gathering (Mining, Lumber, Fishing, Forensics)', tier: 'Tier 4', bonus: '+14% Double Harvest / Rare Veins' },
                  { name: 'Barding (Music, Peace, Discord, Provoke)', tier: 'Tier 3', bonus: '+15% Power & Duration' },
                  { name: 'Taming (Lore, Taming, Vet, Herding)', tier: 'Tier 5', bonus: '+25% Pet Damage & Healing' },
                  { name: 'Trapper (Trap Dmg, Detect Hidden, Remove Trap)', tier: 'Tier 2', bonus: '+21% Trap Damage & -3s Cooldown' },
                  { name: 'Backstab (Hiding, Stealth, Tracking, Lockpick)', tier: 'Tier 4', bonus: '+15% Backstab Dmg & Shadow Wound' },
                ].map((p, idx) => (
                  <div key={idx} className="rounded bg-[#11151d] px-2.5 py-1.5">
                    <div className="flex items-center justify-between text-[11px] font-semibold text-[#F4EFE2]">
                      <span className="truncate">{p.name}</span>
                      <span className="font-mono text-[10px] text-[#E5B24C] shrink-0">{p.tier}</span>
                    </div>
                    <div className="text-[10px] text-[#5DC489]">{p.bonus}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded border border-white/10 bg-[#161a24] p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 font-semibold text-[#E5B24C]">
                  <PawPrint className="h-3.5 w-3.5" /> Bestiary Upgrade Tree
                </span>
                <span className="font-mono text-[10.5px] text-[#38BDF8]">{bestiaryPoints} pts</span>
              </div>
              <div className="space-y-1.5">
                {BESTIARY_UPGRADES.map((up) => {
                  const cur = unlockedUpgrades[up.id] || 0;
                  const nextCost = up.costs[cur] || 99;
                  return (
                    <div key={up.id} className="flex items-center justify-between gap-2 rounded bg-[#11151d] px-2.5 py-2">
                      <div className="min-w-0">
                        <div className="text-[11px] font-semibold text-[#F4EFE2]">
                          {up.name} <span className="font-mono text-[10px] text-[#E5B24C]">T{cur}/{up.maxTier}</span>
                        </div>
                        <div className="text-[10px] text-[#9BA3B4]">
                          {cur > 0 ? up.effects[cur - 1] : 'Not unlocked'}
                        </div>
                      </div>
                      <button
                        onClick={() => upgradeBestiary(up.id, up.maxTier, nextCost)}
                        disabled={cur >= up.maxTier || bestiaryPoints < nextCost}
                        className="hud-btn shrink-0 rounded px-2 py-1 text-[10px] font-semibold"
                      >
                        {cur >= up.maxTier ? 'Maxed' : `Up (${nextCost}pt)`}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </>
        )}

        {/* TAB 2: MACROS / STATS (15m RULE) / HUNGER & THIRST / BUFFS / BUFF CUISINE / OFFLINE MANUAL */}
        {tab === 'SURVIVAL' && (
          <>
            {uaState.offlineTrainingSummary && (
              <div className="rounded border border-[#5DC489]/40 bg-[#152820] px-3 py-2 text-[11px] text-[#A7F3D0]">
                <Sparkles className="mr-1.5 inline h-3.5 w-3.5 text-[#5DC489]" />
                {uaState.offlineTrainingSummary}
              </div>
            )}

            {/* Quick Speech & Action Macros */}
            <div className="rounded border border-[#b08e52]/25 bg-[#161a24] p-3">
              <div className="mb-2 flex items-center justify-between">
                <span className="font-semibold text-[#E5B24C]">Classic Assist Macro Bar</span>
                <button
                  onClick={props.onThrowExplosionPotion}
                  className="hud-btn flex items-center gap-1 rounded px-2 py-0.5 text-[10px] text-[#FB923C]"
                  title="Toss Explosion Potion (ranged AoE — careful of self-blast!)"
                >
                  <Flame className="h-3 w-3" />
                  Explosion Pot
                </button>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {MACRO_BUTTONS.map((m) => (
                  <button
                    key={m.cmd}
                    onClick={() => props.onRunMacro(m.cmd)}
                    className={`hud-btn rounded px-2 py-1.5 text-[10.5px] font-medium truncate ${
                      m.group === 'PET' ? 'text-[#86EFAC]' : m.group === 'SURVIVAL' ? 'text-[#FCD34D]' : 'text-[#E2E8F0]'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
              <div className="mt-1.5 text-[10px] text-[#9BA3B4]">
                Pet stance: <span className="font-semibold text-[#5DC489]">{uaState.petStance}</span> · Press <span className="font-mono text-[#F4EFE2]">Ctrl+Shift</span> to toggle usable labels
              </div>
            </div>

            {/* Stats & 15-Minute Rule */}
            <div className="rounded border border-white/10 bg-[#181c26] p-3">
              <div className="mb-1.5 flex items-center justify-between">
                <span className="font-semibold text-[#E5B24C]">Stats &amp; 15-Min Gain Cooldown</span>
                <span className="font-mono text-[10.5px] text-[#B3AB99]">
                  Total {statTotal}/{statCap} · HP Cap {calcMaxHpFromStr(uaState.stats.str)}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    ['STR', uaState.stats.str, uaState.stats.lastStrGainAt, uaState.stats.strLock, 'Camp/Mine/Wood'],
                    ['DEX', uaState.stats.dex, uaState.stats.lastDexGainAt, uaState.stats.dexLock, 'Camp/Alch/Hide'],
                    ['INT', uaState.stats.int, uaState.stats.lastIntGainAt, uaState.stats.intLock, 'Camp/Foren/Music'],
                  ] as const
                ).map(([label, val, lastAt, lock, tip]) => (
                  <div key={label} className="rounded bg-[#11151d] p-2">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-[#F4EFE2]">{label}</span>
                      <button
                        onClick={() => props.onCycleStatLock(label)}
                        className="rounded border border-white/15 px-1.5 text-[10px] font-mono text-[#E5B24C]"
                        title="Cycle Stat Lock (Up / Down / Locked)"
                      >
                        {lockSymbol(lock)}
                      </button>
                    </div>
                    <div className="mt-1 font-mono text-base font-bold text-[#F4EFE2]">{val}</div>
                    <div className="text-[9.5px] text-[#5DC489]">CD: {cdMin(lastAt)}</div>
                    <div className="truncate text-[9px] text-[#9BA3B4]">{tip}</div>
                  </div>
                ))}
              </div>
              <div className="mt-2 flex items-center justify-between gap-2 text-[10px] text-[#9BA3B4]">
                <span>Never pay 300g for Camping — use Kindling every 15m!</span>
                <button
                  onClick={() => props.onRunMacro('USE_KINDLING')}
                  className="hud-btn flex items-center gap-1 rounded px-2 py-1 text-[10.5px] text-[#FCD34D] shrink-0"
                >
                  <Tent className="h-3 w-3" />
                  Kindling
                </button>
              </div>
            </div>

            {/* Hunger & Thirst */}
            <div className="rounded border border-white/10 bg-[#181c26] p-3">
              <div className="mb-2 flex items-center justify-between">
                <span className="font-semibold text-[#E5B24C]">Nourishment (Slows Skill Loss)</span>
                <span className="text-[10px] text-[#9BA3B4]">Camping slows drain</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="rounded bg-[#11151d] p-2">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="flex items-center gap-1"><Utensils className="h-3 w-3 text-[#FBBF24]" /> Hunger</span>
                    <span className="font-mono">{Math.round(uaState.hunger)}%</span>
                  </div>
                  <div className="mt-1 h-1.5 overflow-hidden rounded bg-black/50">
                    <div className="h-full bg-[#FBBF24]" style={{ width: `${uaState.hunger}%` }} />
                  </div>
                  <button onClick={props.onEatFood} className="hud-btn mt-2 w-full rounded py-1 text-[10.5px]">
                    Eat Rations / Shear
                  </button>
                </div>
                <div className="rounded bg-[#11151d] p-2">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="flex items-center gap-1"><Droplets className="h-3 w-3 text-[#38BDF8]" /> Thirst</span>
                    <span className="font-mono">{Math.round(uaState.thirst)}%</span>
                  </div>
                  <div className="mt-1 h-1.5 overflow-hidden rounded bg-black/50">
                    <div className="h-full bg-[#38BDF8]" style={{ width: `${uaState.thirst}%` }} />
                  </div>
                  <button onClick={props.onDrinkWater} className="hud-btn mt-2 w-full rounded py-1 text-[10.5px]">
                    Drink Water Flask
                  </button>
                </div>
              </div>
            </div>

            {/* Active Buffs & Untrap */}
            <div className="rounded border border-white/10 bg-[#181c26] p-3">
              <div className="mb-2 font-semibold text-[#E5B24C]">Active Spells &amp; Protections</div>
              <div className="grid grid-cols-2 gap-1.5">
                {BUFF_META.map((b) => {
                  const active = uaState.buffs[b.key];
                  return (
                    <button
                      key={b.key}
                      onClick={() => props.onToggleBuff(b.key)}
                      title={b.note}
                      className={`rounded border px-2 py-1.5 text-left transition-colors ${
                        active ? 'border-[#5DC489]/70 bg-[#172822]' : 'border-white/10 bg-[#131720]'
                      }`}
                    >
                      <div className="flex items-center justify-between text-[10.5px] font-semibold">
                        <span className="truncate">{b.label}</span>
                        <span className={active ? 'text-[#5DC489]' : 'text-[#6c7380]'}>{active ? 'ON' : 'OFF'}</span>
                      </div>
                      <div className="truncate text-[9px] text-[#9BA3B4]">{b.note}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Offline Training Manual */}
            <div className="rounded border border-white/10 bg-[#181c26] p-3">
              <div className="mb-1.5 flex items-center justify-between">
                <span className="font-semibold text-[#E5B24C]">Offline Training Manual</span>
                <span className="font-mono text-[10px] text-[#38BDF8]">
                  Cap {formatTenths(uaState.activeManualCapTenths)}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <select
                  value={uaState.activeManualSkill ?? 'animal_taming'}
                  onChange={(e) => props.onSetManualSkill(e.target.value as SkillKey, uaState.activeManualCapTenths)}
                  className="flex-1 rounded border border-white/15 bg-[#11151d] px-2 py-1 text-[11px] text-[#F4EFE2]"
                >
                  {skillOptions.map((s) => (
                    <option key={s.key} value={s.key}>
                      {s.name} ({formatTenths(s.val)})
                    </option>
                  ))}
                </select>
                <button
                  onClick={() =>
                    props.onSetManualSkill(
                      uaState.activeManualSkill ?? 'animal_taming',
                      uaState.activeManualCapTenths >= 1000 ? 700 : 1000,
                    )
                  }
                  className="hud-btn rounded px-2 py-1 text-[10.5px] text-[#E5B24C]"
                  title="Switch between Starter 70.0 Manual and Advanced 100.0 Manual"
                >
                  {uaState.activeManualCapTenths >= 1000 ? 'Adv 100' : 'Std 70'}
                </button>
              </div>
              <p className="mt-1.5 text-[10px] text-[#9BA3B4]">
                Gains chosen skill passively while offline and boosts gains on return. Buy more at Sarth Abbey Library.
              </p>
            </div>

            {/* Buff Cuisine & Herbalism Spices */}
            <div className="rounded border border-white/10 bg-[#181c26] p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 font-semibold text-[#E5B24C]">
                  <Flame className="h-3.5 w-3.5" /> Buff Cuisine &amp; Herbalism Spices
                </span>
                <span className="text-[10px] text-[#9BA3B4]">60m Buffs</span>
              </div>
              <div className="space-y-1.5">
                {BUFF_DISHES.map((dish) => (
                  <div key={dish.id} className="rounded bg-[#11151d] px-2.5 py-1.5">
                    <div className="flex items-center justify-between text-[11px] font-semibold text-[#F4EFE2]">
                      <span>{dish.name}</span>
                      <span className="font-mono text-[#5DC489]">+{dish.legendaryBonus}% Legendary</span>
                    </div>
                    <div className="text-[10px] text-[#9BA3B4]">
                      Ingredient: <span className="text-[#E5B24C]">{dish.ingredient}</span> · {dish.durationMin}m
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}

        {/* TAB 3: KARMA, MURDER COUNTS, BALANCE PILLAR & 6 GUILDS */}
        {tab === 'FACTIONS' && (
          <>
            <div className="rounded border border-[#b08e52]/25 bg-[#161a24] p-3">
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-semibold text-[#F4EFE2]">Karma, Fame &amp; Alignment</div>
                  <div className="text-[11px] font-semibold" style={{ color: align.color }}>
                    {align.label}
                  </div>
                </div>
                <div className="text-right font-mono text-[11px] tabular-nums">
                  <div className="text-[#E5B24C]">Karma {uaState.karma}</div>
                  <div className="text-[#9BA3B4]">Fame {uaState.fame} · Murders {profile.murderCounts}</div>
                </div>
              </div>
              {align.guardsHostile && (
                <div className="mt-2 flex items-start gap-2 rounded border border-[#F87171]/40 bg-[#2d1619] p-2 text-[10.5px] text-[#FCA5A5]">
                  <Skull className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span>
                    At -4,000 Karma or 3 Murder Counts, blue guards attack with bolas! Seek the stranger in Lamut County for Darkmoor or the cave east of Sarth Abbey.
                  </span>
                </div>
              )}
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                <button
                  onClick={() => props.onTitheGold(250)}
                  className="hud-btn rounded px-2.5 py-1 text-[10.5px] text-[#FCD34D]"
                >
                  Tithe 250g ({uaState.tithingPoints} pts)
                </button>
                <button
                  onClick={props.onCleanseMurder}
                  disabled={profile.murderCounts <= 0}
                  className="hud-btn rounded px-2.5 py-1 text-[10.5px] text-[#5DC489]"
                >
                  Cleanse Murder ({MURDER_COUNT_CLEANSE_GOLD.toLocaleString()}g)
                </button>
              </div>
              <p className="mt-1.5 text-[10px] text-[#9BA3B4]">
                Necromancy, Stealing &amp; Begging lower Karma (-500 unlocks Thieves Guild). Murder counts decay every 40 in-game hours.
              </p>
            </div>

            {/* Balance of Good & Evil (No Virtues!) */}
            <div className="rounded border border-white/10 bg-[#181c26] p-3">
              <div className="mb-1 flex items-center justify-between">
                <span className="font-semibold text-[#E5B24C]">Lord of Time &amp; Bank Pillar</span>
                <span
                  className={`font-mono text-[10.5px] font-semibold ${
                    uaState.globalBalanceGood >= 50 ? 'text-[#5DC489]' : 'text-[#F87171]'
                  }`}
                >
                  {uaState.globalBalanceGood >= 50 ? 'GREEN PILLAR (GOOD)' : 'RED PILLAR (EVIL)'}
                </span>
              </div>
              <p className="text-[10.5px] text-[#B3AB99]">
                Adventures removes standard Virtues (cannot Honour in Bushido). In <strong>Time Awaits</strong>, permanently lock Karma &ge;0 (Good) or &le;0 (Evil). Champions recall freely with zero death penalties!
              </p>
              <div className="mt-2 h-2 overflow-hidden rounded bg-[#4a181c]">
                <div className="h-full bg-[#3ea66b]" style={{ width: `${uaState.globalBalanceGood}%` }} />
              </div>
              <div className="mt-2 flex items-center justify-between gap-2">
                <span className="font-mono text-[10.5px] text-[#E5B24C]">
                  Pledge: {uaState.balancePledge} · {uaState.balancePoints} pts
                </span>
                <div className="flex gap-1.5">
                  <button
                    onClick={() => props.onPledgeBalance('GOOD')}
                    disabled={uaState.balancePledge !== 'NONE'}
                    className="hud-btn rounded px-2 py-1 text-[10.5px] text-[#5DC489]"
                  >
                    Pledge Good
                  </button>
                  <button
                    onClick={() => props.onPledgeBalance('EVIL')}
                    disabled={uaState.balancePledge !== 'NONE'}
                    className="hud-btn rounded px-2 py-1 text-[10.5px] text-[#F87171]"
                  >
                    Pledge Evil
                  </button>
                </div>
              </div>
            </div>

            {/* 6 Profession Guilds */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px] font-semibold text-[#E5B24C]">
                <span>Profession Guilds &amp; Skill Rings</span>
                <span className="font-mono text-[#9BA3B4]">Cost: {getGuildJoinCost(uaState).toLocaleString()}g</span>
              </div>
              {UA_GUILDS.map((g) => {
                const isMember = uaState.guild === g.id;
                const lockedKarma = g.requiresKarmaBelow !== undefined && uaState.karma > g.requiresKarmaBelow;
                return (
                  <div
                    key={g.id}
                    className={`rounded border p-2.5 ${
                      isMember ? 'border-[#E5B24C] bg-[#26221a]' : 'border-white/10 bg-[#181c26]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <div className="font-semibold text-[#F4EFE2]">
                          {g.name} <span className="text-[10px] font-normal text-[#9BA3B4]">· {g.city}</span>
                        </div>
                        <div className="text-[10px] text-[#7DD3FC]">Ring: {g.ringName}</div>
                      </div>
                      <button
                        onClick={() => props.onJoinGuild(g.id as Exclude<GuildId, 'NONE'>)}
                        disabled={isMember || lockedKarma}
                        className="hud-btn rounded px-2.5 py-1 text-[10.5px] font-semibold"
                      >
                        {isMember ? 'Joined' : lockedKarma ? 'Need -500K' : `Join`}
                      </button>
                    </div>
                    <div className="mt-1 text-[10px] text-[#B3AB99]">{g.bonus}</div>
                  </div>
                );
              })}
            </div>
          </>
        )}

        {/* TAB 4: INN QUESTS, FOLLOWERS/BROKER, LIBRARY (FAKE NEWS) & CUSTOM PATHS */}
        {tab === 'QUESTS' && (
          <>
            {/* Inn Quest Board */}
            <div className="rounded border border-[#b08e52]/25 bg-[#161a24] p-3">
              <div className="mb-1.5 flex items-center justify-between">
                <span className="flex items-center gap-1.5 font-semibold text-[#E5B24C]">
                  <ScrollText className="h-3.5 w-3.5" /> Inn Tavern Quest Board
                </span>
                {uaState.innQuest && (
                  <span className="font-mono text-[10.5px] text-[#5DC489]">
                    {uaState.innQuest.progress}/{uaState.innQuest.targetCount}
                  </span>
                )}
              </div>
              {uaState.innQuest ? (
                <div>
                  <div className="font-semibold text-[#F4EFE2]">{uaState.innQuest.title}</div>
                  <div className="text-[10.5px] text-[#B3AB99]">
                    Delve {uaState.innQuest.dungeonName} for {uaState.innQuest.targetItem} · Reward: {uaState.innQuest.rewardGold}g &amp; {uaState.innQuest.rewardFame} Fame
                  </div>
                  <div className="mt-2 flex gap-2">
                    <button onClick={props.onCompleteOrProgressInnQuest} className="hud-btn flex-1 rounded py-1 text-[11px] text-[#5DC489]">
                      {uaState.innQuest.progress >= uaState.innQuest.targetCount ? 'Turn In Quest' : 'Turn In / Progress'}
                    </button>
                    <button onClick={props.onAbandonInnQuest} className="hud-btn rounded px-2.5 py-1 text-[11px] text-[#F87171]">
                      Abandon (-{uaState.innQuest.rewardGold}g)
                    </button>
                  </div>
                </div>
              ) : (
                <button onClick={props.onAcceptInnQuest} className="hud-btn w-full rounded py-1.5 text-[11px] text-[#E5B24C]">
                  Read Board &amp; Accept Quest
                </button>
              )}
            </div>

            {/* Followers: Pets (Loyalty + Animal Broker), Henchmen & Squires */}
            <div className="rounded border border-white/10 bg-[#181c26] p-3">
              <div className="mb-1.5 flex items-center justify-between">
                <span className="flex items-center gap-1.5 font-semibold text-[#E5B24C]">
                  <PawPrint className="h-3.5 w-3.5" /> Followers, Henchmen &amp; Squires
                </span>
                <span className="font-mono text-[10.5px] text-[#7DD3FC]">
                  Slots {usedSlots}/{maxSlots} (Max 16)
                </span>
              </div>
              <div className="mb-2 flex flex-wrap gap-1.5">
                {ANIMAL_BROKER_SPECIES.slice(0, 5).map((sp) => (
                  <button
                    key={sp.species}
                    onClick={() => props.onTameSpecies(sp.species)}
                    className="hud-btn rounded px-2 py-1 text-[10px]"
                    title={`Req ${formatTenths(sp.minTamingTenths)} Taming · ${sp.slots} slot(s) · Broker ${sp.sellGold}g`}
                  >
                    Tame {sp.species} ({sp.slots}s)
                  </button>
                ))}
                <button onClick={props.onHireHenchman} className="hud-btn rounded px-2 py-1 text-[10px] text-[#FCD34D]">
                  Hire Henchman (5k, 1s)
                </button>
                <button onClick={props.onRecruitSquire} className="hud-btn rounded px-2 py-1 text-[10px] text-[#C4B5FD]">
                  Recruit Squire (3s)
                </button>
              </div>
              {uaState.followers.length === 0 ? (
                <div className="text-[10.5px] text-[#9BA3B4]">
                  No followers yet. Sell Polar Bears/Elephants/Mammoths to the Animal Broker for rare Extra Pet Slot Deeds ({uaState.extraPetSlotDeeds}/5).
                </div>
              ) : (
                <div className="space-y-1.5">
                  {uaState.followers.map((f) => (
                    <div key={f.id} className="flex items-center justify-between gap-2 rounded bg-[#11151d] px-2.5 py-1.5">
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-[11px] font-semibold text-[#F4EFE2]">
                          {f.name} <span className="text-[10px] font-normal text-[#9BA3B4]">· {f.species} ({f.slots}s)</span>
                        </div>
                        <div className="text-[10px] text-[#B3AB99]">
                          Loyalty {f.loyalty}% {f.loyalty < 50 && <span className="text-[#F87171]">(AoE Risk!)</span>}
                        </div>
                      </div>
                      <div className="flex gap-1">
                        <button onClick={() => props.onFeedPet(f.id)} className="hud-btn rounded px-1.5 py-0.5 text-[10px]">Feed</button>
                        <button onClick={() => props.onStablePet(f.id)} className="hud-btn rounded px-1.5 py-0.5 text-[10px]">Stable</button>
                        {f.kind === 'PET' && (
                          <button
                            onClick={() => props.onSellPetToBroker(f.id)}
                            className="hud-btn rounded px-1.5 py-0.5 text-[10px] text-[#E5B24C]"
                          >
                            Broker {f.sellValue}g
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Sarth Abbey & Westshire Library Lore Notes */}
            <div className="rounded border border-white/10 bg-[#181c26] p-3">
              <div className="mb-1.5 flex items-center justify-between">
                <span className="flex items-center gap-1.5 font-semibold text-[#E5B24C]">
                  <BookOpen className="h-3.5 w-3.5" /> Sarth Abbey &amp; Westshire Library
                </span>
                <span className="text-[10px] text-[#9BA3B4]">Watch for Fake News!</span>
              </div>
              <div className="space-y-1.5">
                {LIBRARY_LORE_ENTRIES.map((entry) => {
                  const isRead = uaState.loreNotesRead.includes(entry.id);
                  return (
                    <div key={entry.id} className="rounded bg-[#11151d] p-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-semibold text-[#F4EFE2]">{entry.title}</span>
                        <div className="flex items-center gap-1">
                          {isRead && entry.fakeNews && (
                            <span className="rounded bg-[#3b191c] px-1.5 py-0.5 text-[9px] font-semibold text-[#F87171]">
                              FAKE NEWS
                            </span>
                          )}
                          {!isRead && (
                            <button onClick={() => props.onReadLore(entry.id)} className="hud-btn rounded px-2 py-0.5 text-[10px]">
                              Inspect w/ Monocle
                            </button>
                          )}
                        </div>
                      </div>
                      {isRead && <p className="mt-1 text-[10px] text-[#B3AB99]">{entry.body}</p>}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Long-Term Paths, Sage Rumors, Legends, Shoppees & BODs */}
            <div className="rounded border border-white/10 bg-[#181c26] p-3 space-y-2">
              <div className="flex items-center gap-1.5 font-semibold text-[#E5B24C]">
                <Award className="h-3.5 w-3.5" /> Long-Term Paths &amp; End-Game Goals
              </div>
              <div className="grid grid-cols-2 gap-1.5 text-[10.5px]">
                <button onClick={() => props.onUnlockSpellPath('MONK')} className="hud-btn rounded px-2 py-1.5 text-left">
                  <div className="font-semibold">Monk Path {uaState.monkUnlocked && '✓'}</div>
                  <div className="text-[9.5px] text-[#9BA3B4]">GM Focus/Med + Robe</div>
                </button>
                <button onClick={() => props.onUnlockSpellPath('JESTER')} className="hud-btn rounded px-2 py-1.5 text-left">
                  <div className="font-semibold">Jester Japes {uaState.jesterUnlocked && '✓'}</div>
                  <div className="text-[9.5px] text-[#9BA3B4]">Thrown Cards &amp; Balloons</div>
                </button>
                <button onClick={() => props.onUnlockSpellPath('PRIEST')} className="hud-btn rounded px-2 py-1.5 text-left">
                  <div className="font-semibold">Priest ({uaState.priestVampiresStaked}/5 Staked)</div>
                  <div className="text-[9.5px] text-[#9BA3B4]">Stake vampires &amp; heal</div>
                </button>
                <button onClick={() => props.onUnlockSpellPath('BARD')} className="hud-btn rounded px-2 py-1.5 text-left">
                  <div className="font-semibold">Bard Buffs ({uaState.bardSongsCollected}/8)</div>
                  <div className="text-[9.5px] text-[#9BA3B4]">Rare group anthems</div>
                </button>
              </div>
              <div className="flex items-center justify-between rounded bg-[#11151d] px-2.5 py-2">
                <div>
                  <div className="text-[11px] font-semibold">Archmage Research Pouch ({uaState.researchSpellsFound}/64)</div>
                  <div className="text-[9.5px] text-[#9BA3B4]">500g to Librarian · 8×8 custom spells</div>
                </div>
                <button onClick={props.onBuyResearchPouch} className="hud-btn rounded px-2 py-1 text-[10px] text-[#38BDF8]">
                  {uaState.researchPouchUnlocked ? 'Study Spell' : 'Buy 500g'}
                </button>
              </div>
              <div className="flex items-center justify-between gap-2 rounded bg-[#11151d] px-2.5 py-2">
                <div className="min-w-0 flex-1">
                  <div className="text-[11px] font-semibold">Sage Artifact Rumor</div>
                  <div className="truncate text-[9.5px] text-[#9BA3B4]">
                    {uaState.sageRumor ? `${uaState.sageRumor.dungeon}: ${uaState.sageRumor.text}` : 'Pay 5k–20k for dungeon pedestal clue'}
                  </div>
                </div>
                <select
                  value={sageGold}
                  onChange={(e) => setSageGold(Number(e.target.value))}
                  className="rounded border border-white/15 bg-[#181c26] px-1 py-0.5 text-[10px]"
                >
                  <option value={5000}>5k</option>
                  <option value={10000}>10k</option>
                  <option value={20000}>20k</option>
                </select>
                <button onClick={() => props.onSeekSageRumor(sageGold)} className="hud-btn rounded px-2 py-1 text-[10px]">
                  Ask Sage
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <button onClick={props.onOperateShoppee} className="hud-btn flex-1 rounded py-1 text-[10px]">
                  Shoppee ({uaState.shoppeesOwned} · Pot {uaState.shoppeePotGold}g)
                </button>
                <button onClick={props.onCompleteBod} className="hud-btn flex-1 rounded py-1 text-[10px]">
                  Craft BOD ({uaState.bodsCompleted} done)
                </button>
                <button
                  onClick={props.onClaimLegendaryItem}
                  disabled={uaState.legendaryClaimed}
                  className="hud-btn w-full rounded py-1 text-[10.5px] text-[#FACC15]"
                >
                  {uaState.legendaryClaimed ? 'Hall of Legends Item Claimed' : 'Hall of Legends: Claim Levelable Item (20k + 1k Fame)'}
                </button>
              </div>
              <p className="text-[10px] text-[#9BA3B4]">
                Skara Brea awaits veterans on the destroyed isle, alongside Tribute quests from green-named NPCs.
              </p>
            </div>

            {/* Achievement Shop */}
            <div className="rounded border border-white/10 bg-[#181c26] p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 font-semibold text-[#E5B24C]">
                  <Award className="h-3.5 w-3.5" /> Achievement Shop
                </span>
                <span className="font-mono text-[10.5px] text-[#E5B24C]">{achievementPoints} pts</span>
              </div>
              <div className="space-y-1.5">
                {ACHIEVEMENT_SHOP.map((reward) => {
                  const owned = ownedRewards.includes(reward.id);
                  return (
                    <div key={reward.id} className="flex items-center justify-between gap-2 rounded bg-[#11151d] px-2.5 py-2">
                      <div className="min-w-0">
                        <div className="text-[11px] font-semibold text-[#F4EFE2]">{reward.name}</div>
                        <div className="text-[10px] text-[#9BA3B4]">{reward.description}</div>
                        <div className="font-mono text-[9.5px] text-[#E5B24C]">{reward.cost} pts</div>
                      </div>
                      <button
                        onClick={() => buyAchievementReward(reward)}
                        disabled={owned || achievementPoints < reward.cost}
                        className="hud-btn shrink-0 rounded px-2.5 py-1 text-[10px] font-semibold"
                      >
                        {owned ? 'Owned' : 'Redeem'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </>
        )}

        {/* TAB 5: SHARD MARKETPLACE, RECOMMENDED SETTINGS & DISASTER RECOVERY BACKUP */}
        {tab === 'MARKET_SETTINGS' && (
          <>
            <div className="rounded border border-[#b08e52]/25 bg-[#161a24] p-3 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 font-semibold text-[#E5B24C]">
                  <ShoppingBag className="h-3.5 w-3.5" /> Live Shard Marketplace
                </span>
                <span className="font-mono text-[10.5px] text-[#E5B24C]">{profile.gold.toLocaleString()}g</span>
              </div>
              <p className="text-[11px] leading-relaxed text-[#9BA3B4]">
                Buy gear and crafted reagents listed by adventurers on this shard, post items from your pack, or claim escrow gold from sales.
              </p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  props.onOpenMarketplace?.();
                }}
                className="hud-btn w-full rounded px-3 py-2 text-[11px] font-semibold text-[#E5B24C] whitespace-nowrap shrink-0"
              >
                Open Shard Marketplace
              </button>
            </div>
            <div className="rounded border border-[#b08e52]/25 bg-[#161a24] p-3">
              <div className="mb-2 flex items-center gap-1.5 font-semibold text-[#E5B24C]">
                <Settings className="h-3.5 w-3.5" /> Recommended Game &amp; QOL Settings
              </div>
              <div className="space-y-1.5">
                {(
                  [
                    ['autoRun', 'Auto Run', 'Smooth movement toward cursor'],
                    ['autoOpenDoors', 'Auto Open Doors', 'Open portals & dungeon doors automatically'],
                    ['autoOpenCorpses', 'Auto Open Corpses', 'Warning: may trigger criminal flag if not yours!'],
                    ['autoLoot', 'Simple Auto-Looter', 'Collects jewelry, gems & value drops automatically'],
                    ['showHealthBars', 'Custom Healthbars Gump', 'Close healthbars automatically on death'],
                    ['oneClickSpells', 'One-Click Spells', 'Cast abilities immediately with a single press'],
                    ['circleOfTransparency', 'Circle of Transparency', 'Reveal targets behind walls & canopy'],
                    ['treesToStumps', 'Trees to Stumps', 'Clear canopy visibility around town & woods'],
                    ['showItemLabels', 'Show Usable Labels (Ctrl+Shift)', 'Highlight all interactables, chests & drops'],
                  ] as [keyof UaGameSettings, string, string][]
                ).map(([key, title, desc]) => (
                  <label
                    key={key}
                    className="flex cursor-pointer items-center justify-between gap-2 rounded bg-[#1b202b] px-2.5 py-1.5"
                  >
                    <div className="min-w-0">
                      <div className="text-[11px] font-medium text-[#F4EFE2]">{title}</div>
                      <div className="truncate text-[9.5px] text-[#9BA3B4]">{desc}</div>
                    </div>
                    <input
                      type="checkbox"
                      checked={Boolean(uaState.settings[key])}
                      onChange={(e) => props.onUpdateSetting(key, e.target.checked)}
                      className="accent-[#E5B24C]"
                    />
                  </label>
                ))}
              </div>
              <div className="mt-3 rounded bg-[#11151d] px-3 py-2">
                <div className="mb-1 flex items-center justify-between text-[11px]">
                  <span>Master Audio Volume (Guide: turn down!)</span>
                  <span className="font-mono text-[#E5B24C]">{uaState.settings.soundVolume}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={uaState.settings.soundVolume}
                  onChange={(e) => props.onUpdateSetting('soundVolume', Number(e.target.value))}
                  className="w-full accent-[#E5B24C]"
                />
              </div>
            </div>

            <div className="rounded border border-white/10 bg-[#181c26] p-3">
              <div className="mb-1 flex items-center justify-between">
                <span className="flex items-center gap-1.5 font-semibold text-[#E5B24C]">
                  <Shield className="h-3.5 w-3.5" /> Disaster Recovery Bank Backup
                </span>
                <span className="font-mono text-[11px] text-[#5DC489]">{uaState.disasterBackupGold}g</span>
              </div>
              <p className="text-[10.5px] text-[#B3AB99]">
                UA has <strong>NO item decay</strong> (never litter the bank floor — use Bank Noob Chests). Keep spare weapons, pots, bandages, a pickaxe &amp; hatchet reserved here.
              </p>
              <button
                onClick={() => props.onStashDisasterBackup(500)}
                disabled={profile.gold < 500}
                className="hud-btn mt-2 w-full rounded py-1.5 text-[11px] text-[#E5B24C]"
              >
                Stash 500g into Bank Recovery Bag
              </button>
            </div>

            <div className="rounded border border-[#b08e52]/25 bg-[#161a24] p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 font-semibold text-[#E5B24C]">
                  <Layers className="h-3.5 w-3.5" /> 3D Model &amp; Asset Places
                </span>
                <span className="text-[10px] text-[#9BA3B4]">Houses, Towns &amp; Textures</span>
              </div>
              <p className="text-[10.5px] text-[#9BA3B4]">
                Trusted 3D asset libraries for modular medieval houses, town kits, characters, and PBR materials:
              </p>
              <div className="space-y-1.5">
                {MODEL_ASSET_PLACES.map((place) => (
                  <a
                    key={place.id}
                    href={place.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between gap-2 rounded bg-[#11151d] px-2.5 py-2 border border-white/10 hover:border-[#E5B24C]/60 transition"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] font-semibold text-[#F4EFE2]">{place.name}</span>
                        <span className="font-mono text-[9.5px] text-[#E5B24C]">{place.licenseNote}</span>
                      </div>
                      <div className="truncate text-[9.5px] text-[#9BA3B4]">{place.specialty}</div>
                      <div className="truncate text-[9.5px] text-[#6CC490]">{place.url}</div>
                    </div>
                    <ExternalLink className="h-3.5 w-3.5 shrink-0 text-[#E5B24C]" />
                  </a>
                ))}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
