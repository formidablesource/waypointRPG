import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Coins,
  Flame,
  Hammer,
  MapPin,
  PawPrint,
  ShieldAlert,
  Sparkles,
  Store,
  Trash2,
  X,
} from 'lucide-react';
import {
  CRAFTABLE_WEAPON_MODS,
  CRAFTING_RECIPES,
  CRAFT_TRADES,
  ITEM_TEMPLATES,
  MAX_WEAPON_MOD_SLOTS,
  SINGLE_SKILL_CAP,
  SLAYER_TYPES,
  VENDOR_STOCK,
  calcCraftingOdds,
  computeEffectiveWeaponStats,
  formatModValue,
  formatTenths,
  type AdventurerProfile,
  type CraftingRecipe,
  type ItemModId,
  type TradeCraftSkillKey,
  type VirtueKey,
} from '../shared/britannia';
import type { ZoneId } from '../shared/dungeon';

export type CraftDrawerTab = 'CRAFT' | 'MODS' | 'VENDOR' | 'VIRTUES';

interface CraftingVirtuesDrawerProps {
  profile: AdventurerProfile;
  initialTab?: CraftDrawerTab;
  activeTrade: TradeCraftSkillKey;
  zone: ZoneId;
  nearForge: boolean;
  nearHearth: boolean;
  onSelectTrade: (trade: TradeCraftSkillKey) => void;
  onWalkToStation: (kind: 'FORGE' | 'HEARTH') => void;
  onBuyVendor: (stock: (typeof VENDOR_STOCK)[number]) => void;
  onCraft: (recipe: CraftingRecipe) => void;
  onModWeapon?: (
    weaponId: string,
    modId: ItemModId,
    action: 'APPLY' | 'REMOVE',
    slayerType?: string,
  ) => void;
  onPrayShrine: (key: VirtueKey) => void;
  onTameCreature: (species: 'Britain Hart' | 'Timber Wolf', difficultyTenths: number, useTreat: boolean) => void;
  onToggleFelucca: () => void;
  onClose: () => void;
}

export function CraftingVirtuesDrawer({
  profile,
  initialTab = 'CRAFT',
  activeTrade,
  zone,
  nearForge,
  nearHearth,
  onSelectTrade,
  onWalkToStation,
  onBuyVendor,
  onCraft,
  onModWeapon,
  onPrayShrine,
  onTameCreature,
  onToggleFelucca,
  onClose,
}: CraftingVirtuesDrawerProps) {
  const [tab, setTab] = useState<CraftDrawerTab>(initialTab);
  const [useTreat, setUseTreat] = useState(true);
  const [selectedWeaponId, setSelectedWeaponId] = useState<string>('');
  const [modGroup, setModGroup] = useState<'ALL' | 'OFFENSE' | 'ON_HIT' | 'DEFENSE' | 'UTILITY'>('ALL');
  const [modSearch, setModSearch] = useState('');
  const [slayerPick, setSlayerPick] = useState<string>(SLAYER_TYPES[0]);
  const now = Date.now();

  const countTemplate = (tplId: string) =>
    profile.inventory
      .filter((i) => i.templateId === tplId)
      .reduce((acc, i) => acc + i.quantity, 0);

  const treatCount = countTemplate('taming_treat');
  const tradeMeta = CRAFT_TRADES.find((t) => t.skillKey === activeTrade) ?? CRAFT_TRADES[0];
  const tradeSkillTenths = profile.skills[tradeMeta.skillKey]?.valueTenths ?? 0;
  const hasTool = tradeMeta.toolTemplateIds.some((tid) => countTemplate(tid) > 0);
  const stationOk =
    tradeMeta.station === 'NONE' ||
    (tradeMeta.station === 'FORGE' && zone === 'TOWN' && nearForge) ||
    (tradeMeta.station === 'HEARTH' && zone === 'TOWN' && nearHearth);

  const tradeRecipes = CRAFTING_RECIPES.filter((r) => r.tradeSkill === tradeMeta.skillKey);
  const toolStock = VENDOR_STOCK.filter((s) => s.group === 'TOOL');
  const matStock = VENDOR_STOCK.filter((s) => s.group === 'MATERIAL');
  const gearStock = VENDOR_STOCK.filter((s) => s.group === 'GEAR');

  const moddableWeapons = profile.inventory.filter((i) => i.kind === 'WEAPON' && i.weaponStats);
  const equippedMainId = profile.equipment.MAIN_HAND;
  const targetWeapon =
    moddableWeapons.find((w) => w.id === selectedWeaponId) ??
    moddableWeapons.find((w) => w.id === equippedMainId) ??
    moddableWeapons[0] ??
    null;

  return (
    <div className="hud-panel hud-drawer-enter pointer-events-auto flex h-full w-full max-w-[94vw] sm:max-w-[450px] flex-col rounded-2xl text-[#F4EFE2]">
      <div className="flex items-center justify-between border-b border-white/10 px-4 py-3.5">
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setTab('CRAFT')}
            className={`rounded-xl px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 ${
              tab === 'CRAFT' ? 'bg-[#E5B24C] text-[#14161c]' : 'hud-btn'
            }`}
          >
            Craft
          </button>
          <button
            onClick={() => setTab('MODS')}
            className={`flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 ${
              tab === 'MODS' ? 'bg-[#E5B24C] text-[#14161c]' : 'hud-btn'
            }`}
          >
            <Sparkles className="h-3 w-3" />
            Mod Forge
          </button>
          <button
            onClick={() => setTab('VENDOR')}
            className={`flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 ${
              tab === 'VENDOR' ? 'bg-[#E5B24C] text-[#14161c]' : 'hud-btn'
            }`}
          >
            <Store className="h-3 w-3" />
            Vendor
          </button>
          <button
            onClick={() => setTab('VIRTUES')}
            className={`rounded-xl px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 ${
              tab === 'VIRTUES' ? 'bg-[#E5B24C] text-[#14161c]' : 'hud-btn'
            }`}
          >
            Balance
          </button>
        </div>
        <button
          onClick={onClose}
          className="hud-btn rounded-xl p-1.5 text-[#B3AB99] hover:text-[#F4EFE2]"
          aria-label="Close crafting drawer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {tab === 'CRAFT' && (
        <div className="flex min-h-0 flex-1 flex-col">
          {/* 8-Trade Selector */}
          <div className="border-b border-[#b08e52]/20 px-4 py-2.5">
            <div className="grid grid-cols-4 gap-1">
              {CRAFT_TRADES.map((t) => {
                const owned = t.toolTemplateIds.some((tid) => countTemplate(tid) > 0);
                const selected = t.skillKey === tradeMeta.skillKey;
                return (
                  <button
                    key={t.skillKey}
                    onClick={() => onSelectTrade(t.skillKey)}
                    className={`rounded px-1.5 py-1 text-[10px] font-medium truncate border transition-colors ${
                      selected
                        ? 'border-[#E5B24C] bg-[#2a261c] text-[#E5B24C]'
                        : owned
                          ? 'border-white/10 bg-[#222630]/80 text-[#F4EFE2] hover:border-[#b08e52]/50'
                          : 'border-white/5 bg-[#161922] text-[#7c8391]'
                    }`}
                    title={`${t.label} — ${t.toolNames.join(' / ')}`}
                  >
                    {t.label === 'Bowcraft and Fletching' ? 'Fletching' : t.label}
                  </button>
                );
              })}
            </div>

            {/* Tool & Station Status Bar */}
            <div className="mt-2.5 flex flex-col gap-1.5 rounded bg-[#161922] px-3 py-2 text-[11px]">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-[#F4EFE2] truncate">{tradeMeta.label}</span>
                <span className="font-mono tabular-nums text-[#E5B24C]">
                  {formatTenths(tradeSkillTenths)} / 100.0
                </span>
              </div>
              <div className="text-[10px] text-[#9BA3B4]">{tradeMeta.products}</div>
              <div className="flex flex-wrap items-center gap-2 pt-0.5 text-[10.5px]">
                {hasTool ? (
                  <span className="flex items-center gap-1 text-[#5DC489]">
                    <CheckCircle2 className="h-3 w-3" />
                    Tool ready ({tradeMeta.toolNames.join(' / ')})
                  </span>
                ) : (
                  <button
                    onClick={() => setTab('VENDOR')}
                    className="flex items-center gap-1 text-[#F87171] hover:underline"
                  >
                    <AlertTriangle className="h-3 w-3" />
                    Need {tradeMeta.toolNames.join(' or ')} (Buy)
                  </button>
                )}
              </div>
              {tradeMeta.station !== 'NONE' && (
                <div className="flex items-center justify-between gap-2 text-[10.5px]">
                  {stationOk ? (
                    <span className="flex items-center gap-1 text-[#5DC489]">
                      <Flame className="h-3 w-3" />
                      At {tradeMeta.stationLabel}
                    </span>
                  ) : (
                    <>
                      <span className="flex items-center gap-1 text-[#FBBF24]">
                        <MapPin className="h-3 w-3" />
                        Requires {tradeMeta.stationLabel}
                      </span>
                      {zone === 'TOWN' && (
                        <button
                          onClick={() => onWalkToStation(tradeMeta.station as 'FORGE' | 'HEARTH')}
                          className="hud-btn rounded px-2 py-0.5 text-[10px] text-[#E5B24C]"
                        >
                          Walk to Station
                        </button>
                      )}
                    </>
                  )}
                </div>
              )}
              {tradeSkillTenths >= SINGLE_SKILL_CAP && (
                <div className="text-[10px] font-medium text-[#FACC15]">
                  Grandmaster (100.0): Exceptional crafts carry your Maker’s Mark!
                </div>
              )}
            </div>
          </div>

          {/* Recipe List + Animal Taming */}
          <div className="hud-scroll flex-1 overflow-y-auto px-4 py-3">
            <div className="flex flex-col gap-2">
              {tradeRecipes.map((r) => {
                const odds = calcCraftingOdds(tradeSkillTenths, r.minSkillTenths, r.canBeExceptional ?? false);
                const hasSkill = tradeSkillTenths >= r.minSkillTenths;
                const hasMats = r.ingredients.every((ing) => countTemplate(ing.templateId) >= ing.qty);
                const canCraft = hasSkill && hasMats && hasTool && stationOk;
                return (
                  <div
                    key={r.id}
                    className="flex items-center justify-between gap-2 rounded bg-[#222630]/80 px-3 py-2"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-[#F4EFE2]">
                        <Hammer className="h-3 w-3 text-[#E5B24C] shrink-0" />
                        <span className="truncate">{r.name}</span>
                      </div>
                      <div className="mt-0.5 text-[10px] text-[#B3AB99] tabular-nums">
                        {r.ingredients
                          .map((i) => `${i.qty} ${i.label} (${countTemplate(i.templateId)})`)
                          .join(' · ')}
                      </div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[10px] tabular-nums">
                        <span className={hasSkill ? 'text-[#9BA3B4]' : 'text-[#F87171]'}>
                          Req {formatTenths(r.minSkillTenths)}
                        </span>
                        {hasSkill && (
                          <>
                            <span className="text-[#5DC489]">
                              Success {Math.round(odds.successChance * 100)}%
                            </span>
                            {r.canBeExceptional && odds.exceptionalChance > 0 && (
                              <span className="text-[#FACC15]">
                                Exc {Math.round(odds.exceptionalChance * 100)}%
                              </span>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                    <button
                      onClick={() => onCraft(r)}
                      disabled={!canCraft}
                      className="hud-btn rounded px-2.5 py-1.5 text-[11px] font-medium whitespace-nowrap shrink-0"
                    >
                      Craft
                    </button>
                  </div>
                );
              })}
            </div>

            <div className="mt-2.5 text-[10px] text-[#9BA3B4]">
              Failed attempts consume half of each required material (rounded up) and still roll skill gain.
            </div>

            {/* Animal Taming Compact Panel */}
            <div className="mt-4 border-t border-[#b08e52]/20 pt-3">
              <div className="mb-2 flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#E5B24C]">
                  <PawPrint className="h-3.5 w-3.5" />
                  <span>
                    Animal Taming ({formatTenths(profile.skills.animal_taming?.valueTenths ?? 0)})
                  </span>
                </div>
                <label className="flex items-center gap-1.5 text-[11px] text-[#B3AB99] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={useTreat}
                    onChange={(e) => setUseTreat(e.target.checked)}
                    className="accent-[#E5B24C]"
                  />
                  Treat ({treatCount})
                </label>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => onTameCreature('Britain Hart', 280, useTreat && treatCount > 0)}
                  className="hud-btn flex-1 rounded px-2.5 py-1.5 text-xs"
                >
                  Tame Hart (28.0)
                </button>
                <button
                  onClick={() => onTameCreature('Timber Wolf', 420, useTreat && treatCount > 0)}
                  className="hud-btn flex-1 rounded px-2.5 py-1.5 text-xs"
                >
                  Tame Wolf (42.0)
                </button>
              </div>
              {profile.companions.length > 0 && (
                <div className="mt-2 text-[11px] text-[#5DC489]">
                  Active companions: {profile.companions.map((c) => c.name).join(', ')}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {tab === 'MODS' && (
        <div className="hud-scroll flex-1 overflow-y-auto px-4 py-3 space-y-2.5">
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span className="font-semibold text-[#E5B24C]">Profession Weapon Mod Forge</span>
              <span className="font-mono text-[10.5px] text-[#7DD3FC] tabular-nums">
                Essence {countTemplate('arcane_essence')} · Crystal {countTemplate('mod_imbuing_crystal')}
              </span>
            </div>

            {moddableWeapons.length === 0 ? (
              <div className="rounded bg-[#161922] px-3 py-3 text-xs text-[#9BA3B4]">
                No weapons found in your pack or main hand. Craft or buy a blade, bow, or staff first.
              </div>
            ) : (
              <>
                <select
                  value={targetWeapon?.id ?? ''}
                  onChange={(e) => setSelectedWeaponId(e.target.value)}
                  className="w-full rounded border border-[#b08e52]/35 bg-[#121620] px-2.5 py-1.5 text-xs font-semibold text-[#F4EFE2] outline-none focus:border-[#E5B24C]"
                >
                  {moddableWeapons.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name} {w.id === equippedMainId ? '(Equipped)' : ''} · {w.mods?.length ?? 0}/{MAX_WEAPON_MOD_SLOTS} mods
                    </option>
                  ))}
                </select>

                {targetWeapon && targetWeapon.weaponStats && (() => {
                  const ws = targetWeapon.weaponStats;
                  const eff = computeEffectiveWeaponStats(targetWeapon);
                  const profKey = ws.crafterSkill;
                  const profLabel =
                    profKey === 'blacksmithing'
                      ? 'Blacksmithing'
                      : profKey === 'bowcraft_fletching'
                        ? 'Bowcraft & Fletching'
                        : 'Carpentry';
                  const profTenths = profile.skills[profKey]?.valueTenths ?? 0;
                  const imbuingTenths = profile.skills.imbuing?.valueTenths ?? 0;
                  const hasRunicTool =
                    profKey === 'blacksmithing'
                      ? countTemplate('runic_smith_hammer') > 0
                      : profKey === 'bowcraft_fletching'
                        ? countTemplate('runic_fletcher_tools') > 0
                        : countTemplate('runic_saw') > 0;
                  const hasStdTool =
                    hasRunicTool ||
                    (profKey === 'blacksmithing'
                      ? countTemplate('smith_hammer') > 0 || countTemplate('tongs') > 0
                      : profKey === 'bowcraft_fletching'
                        ? countTemplate('fletcher_tools') > 0
                        : countTemplate('saw') > 0);
                  const needForge = profKey === 'blacksmithing' && (zone !== 'TOWN' || !nearForge);
                  const activeMods = targetWeapon.mods ?? [];

                  const filteredMods = CRAFTABLE_WEAPON_MODS.filter((m) => {
                    if (!ws.isRanged && (m.id === 'velocity' || m.id === 'lower_ammo_cost')) return false;
                    if (modGroup !== 'ALL' && m.craftGroup !== modGroup) return false;
                    if (modSearch.trim()) {
                      const q = modSearch.trim().toLowerCase();
                      return m.name.toLowerCase().includes(q) || m.description.toLowerCase().includes(q);
                    }
                    return true;
                  });

                  return (
                    <>
                      <div className="rounded bg-[#161922] px-3 py-2 text-[10.5px] space-y-1.5">
                        <div className="grid grid-cols-4 gap-1 font-mono tabular-nums">
                          <div>
                            <span className="text-[#9BA3B4]">DMG </span>
                            <span className="text-[#F4EFE2]">{eff.baseDamageMin}-{eff.baseDamageMax}</span>
                          </div>
                          <div>
                            <span className="text-[#9BA3B4]">SPD </span>
                            <span className="text-[#E5B24C]">{eff.effectiveSwingSpeedSec}s</span>
                          </div>
                          <div>
                            <span className="text-[#9BA3B4]">RNG </span>
                            <span className="text-[#86EFAC]">{eff.range}m</span>
                          </div>
                          <div>
                            <span className="text-[#9BA3B4]">DPS </span>
                            <span className="text-[#38BDF8]">{eff.dps}</span>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 text-[10px]">
                          <span className="text-[#B3AB99]">
                            Crafter: <strong className="text-[#E5B24C]">{profLabel}</strong> ({formatTenths(profTenths)}) · Imbuing {formatTenths(imbuingTenths)}
                          </span>
                          <span className={hasRunicTool ? 'text-[#FACC15]' : hasStdTool ? 'text-[#5DC489]' : 'text-[#F87171]'}>
                            {hasRunicTool ? 'Runic Tool (+15%)' : hasStdTool ? 'Tool Ready' : 'Missing Tool'}
                          </span>
                        </div>

                        {needForge && (
                          <div className="flex items-center justify-between gap-2 text-[10px] text-[#FBBF24]">
                            <span>Blacksmith blades require the town Forge &amp; Anvil.</span>
                            {zone === 'TOWN' && (
                              <button
                                onClick={() => onWalkToStation('FORGE')}
                                className="hud-btn rounded px-2 py-0.5 text-[10px] text-[#E5B24C] whitespace-nowrap shrink-0"
                              >
                                Walk to Forge
                              </button>
                            )}
                          </div>
                        )}

                        {activeMods.length > 0 && (
                          <div className="border-t border-white/10 pt-1.5 space-y-1">
                            <div className="text-[10px] font-semibold text-[#9BA3B4]">
                              Active Weapon Mods ({activeMods.length}/{MAX_WEAPON_MOD_SLOTS})
                            </div>
                            <div className="flex flex-col gap-1">
                              {activeMods.map((mod, idx) => (
                                <div
                                  key={`${mod.modId}_${idx}`}
                                  className="flex items-center justify-between gap-2 rounded bg-[#0e1118] px-2 py-1 text-[10px] font-mono tabular-nums"
                                >
                                  <span className="text-[#7DD3FC]">{formatModValue(mod)}</span>
                                  {onModWeapon && (
                                    <button
                                      onClick={() => onModWeapon(targetWeapon.id, mod.modId, 'REMOVE')}
                                      className="text-[#F87171] hover:text-[#FCA5A5] p-0.5"
                                      title="Remove mod"
                                    >
                                      <Trash2 className="h-3 w-3" />
                                    </button>
                                  )}
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Filter & Search */}
                      <div className="flex flex-col gap-1.5">
                        <input
                          type="text"
                          value={modSearch}
                          onChange={(e) => setModSearch(e.target.value)}
                          placeholder="Search UO weapon mods (e.g. Leech, Speed, Slayer)..."
                          className="w-full rounded border border-white/15 bg-[#121620] px-2.5 py-1 text-[11px] text-[#F4EFE2] outline-none focus:border-[#E5B24C]"
                        />
                        <div className="grid grid-cols-5 gap-1">
                          {(['ALL', 'OFFENSE', 'ON_HIT', 'DEFENSE', 'UTILITY'] as const).map((g) => (
                            <button
                              key={g}
                              onClick={() => setModGroup(g)}
                              className={`rounded border py-1 text-[10px] font-medium ${
                                modGroup === g
                                  ? 'border-[#E5B24C] bg-[#2a261c] text-[#E5B24C]'
                                  : 'border-white/10 bg-[#161922] text-[#9BA3B4] hover:text-[#F4EFE2]'
                              }`}
                            >
                              {g === 'ON_HIT' ? 'On Hit' : g === 'ALL' ? 'All' : g[0] + g.slice(1).toLowerCase()}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Craftable UO Mods List */}
                      <div className="space-y-1.5">
                        {filteredMods.map((def) => {
                          const existing = activeMods.find((m) => m.modId === def.id);
                          const slotsFull = !existing && activeMods.length >= MAX_WEAPON_MOD_SLOTS;
                          const hasSkill = profTenths >= def.minCraftSkillTenths || imbuingTenths >= def.minCraftSkillTenths;
                          const essenceCount = countTemplate('arcane_essence');
                          const hasEssence = essenceCount >= def.essenceCost;
                          const canApply =
                            Boolean(onModWeapon) &&
                            hasStdTool &&
                            !needForge &&
                            hasSkill &&
                            hasEssence &&
                            !slotsFull;

                          return (
                            <div
                              key={def.id}
                              className="flex items-center justify-between gap-2 rounded bg-[#222630]/80 px-3 py-2"
                            >
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#F4EFE2]">
                                  <span className="truncate">{def.name}</span>
                                  <span className="font-mono text-[10px] text-[#7DD3FC] tabular-nums">
                                    {def.intensityLabel}
                                  </span>
                                </div>
                                <div className="mt-0.5 text-[10px] text-[#9BA3B4] leading-snug">
                                  {def.description}
                                </div>
                                <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[10px] font-mono tabular-nums">
                                  <span className={hasSkill ? 'text-[#5DC489]' : 'text-[#F87171]'}>
                                    Req {formatTenths(def.minCraftSkillTenths)}
                                  </span>
                                  <span className={hasEssence ? 'text-[#B3AB99]' : 'text-[#F87171]'}>
                                    {def.essenceCost} Essence
                                  </span>
                                  <span className="text-[#7c8391]">
                                    Cap {def.maxCapLabel} · {def.type === 'ON_HIT' ? 'On Hit' : def.type === 'PERMANENT' ? 'Perm' : 'Pers'}
                                  </span>
                                </div>
                                {def.id === 'slayer' && (
                                  <select
                                    value={slayerPick}
                                    onChange={(e) => setSlayerPick(e.target.value)}
                                    className="mt-1 rounded border border-white/15 bg-[#121620] px-2 py-0.5 text-[10px] text-[#E5B24C]"
                                  >
                                    {SLAYER_TYPES.map((s) => (
                                      <option key={s} value={s}>{s}</option>
                                    ))}
                                  </select>
                                )}
                              </div>
                              <button
                                onClick={() =>
                                  onModWeapon?.(
                                    targetWeapon.id,
                                    def.id,
                                    'APPLY',
                                    def.id === 'slayer' ? slayerPick : undefined,
                                  )
                                }
                                disabled={!canApply}
                                className="hud-btn rounded px-2.5 py-1.5 text-[11px] font-medium whitespace-nowrap shrink-0 text-[#E5B24C]"
                              >
                                {existing ? 'Reforge' : 'Imbue'}
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </>
                  );
                })()}
              </>
            )}
          </div>
        </div>
      )}

      {tab === 'VENDOR' && (
        <div className="hud-scroll flex-1 overflow-y-auto px-4 py-3">
          <div className="mb-3 flex items-center justify-between rounded bg-[#161922] px-3 py-2 text-xs">
            <span className="font-semibold text-[#F4EFE2]">Britain Provisioner</span>
            <span className="flex items-center gap-1 font-mono tabular-nums text-[#E5B24C]">
              <Coins className="h-3.5 w-3.5" />
              {profile.gold}g
            </span>
          </div>

          <div className="mb-1.5 text-[11px] font-semibold text-[#E5B24C]">Trade Tools</div>
          <div className="mb-4 flex flex-col gap-1.5">
            {toolStock.map((s) => {
              const tpl = ITEM_TEMPLATES[s.templateId];
              if (!tpl) return null;
              const owned = countTemplate(s.templateId);
              return (
                <div
                  key={s.templateId}
                  className="flex items-center justify-between gap-2 rounded bg-[#222630]/80 px-3 py-1.5"
                >
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-medium text-[#F4EFE2]">
                      {tpl.name}{' '}
                      {owned > 0 && <span className="text-[10px] text-[#5DC489]">(owned)</span>}
                    </div>
                    <div className="truncate text-[10px] text-[#9BA3B4]">{tpl.description}</div>
                  </div>
                  <button
                    onClick={() => onBuyVendor(s)}
                    disabled={profile.gold < s.price}
                    className="hud-btn rounded px-2.5 py-1 text-[11px] font-mono tabular-nums text-[#E5B24C] whitespace-nowrap shrink-0"
                  >
                    Buy {s.price}g
                  </button>
                </div>
              );
            })}
          </div>

          <div className="mb-1.5 text-[11px] font-semibold text-[#E5B24C]">Arms &amp; Apparel</div>
          <div className="mb-4 flex flex-col gap-1.5">
            {gearStock.map((s) => {
              const tpl = ITEM_TEMPLATES[s.templateId];
              if (!tpl) return null;
              const owned = countTemplate(s.templateId);
              return (
                <div
                  key={s.templateId}
                  className="flex items-center justify-between gap-2 rounded bg-[#222630]/80 px-3 py-1.5"
                >
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-medium text-[#F4EFE2]">
                      {tpl.name}{' '}
                      {owned > 0 && <span className="font-mono text-[10px] text-[#9BA3B4]">({owned})</span>}
                    </div>
                    <div className="truncate text-[10px] text-[#9BA3B4]">{tpl.description}</div>
                  </div>
                  <button
                    onClick={() => onBuyVendor(s)}
                    disabled={profile.gold < s.price}
                    className="hud-btn rounded px-2.5 py-1 text-[11px] font-mono tabular-nums text-[#E5B24C] whitespace-nowrap shrink-0"
                  >
                    Buy {s.price}g
                  </button>
                </div>
              );
            })}
          </div>

          <div className="mb-1.5 text-[11px] font-semibold text-[#E5B24C]">Crafting Materials</div>
          <div className="flex flex-col gap-1.5">
            {matStock.map((s) => {
              const tpl = ITEM_TEMPLATES[s.templateId];
              if (!tpl) return null;
              const owned = countTemplate(s.templateId);
              return (
                <div
                  key={s.templateId}
                  className="flex items-center justify-between gap-2 rounded bg-[#222630]/80 px-3 py-1.5"
                >
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-medium text-[#F4EFE2]">
                      {tpl.name} ×{s.qty}{' '}
                      <span className="font-mono text-[10px] text-[#9BA3B4]">({owned})</span>
                    </div>
                    <div className="truncate text-[10px] text-[#9BA3B4]">{tpl.description}</div>
                  </div>
                  <button
                    onClick={() => onBuyVendor(s)}
                    disabled={profile.gold < s.price}
                    className="hud-btn rounded px-2.5 py-1 text-[11px] font-mono tabular-nums text-[#E5B24C] whitespace-nowrap shrink-0"
                  >
                    Buy {s.price}g
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {tab === 'VIRTUES' && (
        <div className="hud-scroll flex-1 overflow-y-auto px-4 py-3">
          <div className="mb-3 rounded border border-[#b08e52]/25 bg-[#161a24] px-3 py-2 text-[11px] text-[#B3AB99]">
            <span className="font-semibold text-[#E5B24C]">Ultima Adventures · Balance &amp; Shrines:</span> Classic Virtues are replaced by Balance, Karma &amp; Profession Guilds (open <strong className="text-[#F4EFE2]">Guide (J)</strong>). Pray at shrines to resurrect or restore vitals.
          </div>
          <div className="mb-4 flex flex-col gap-2.5">
            {(Object.keys(profile.virtues) as VirtueKey[]).map((key) => {
              const v = profile.virtues[key];
              const cdSec = Math.max(0, Math.ceil((v.shrineCooldownUntil - now) / 1000));
              const pct = Math.min(100, (v.progress / Math.max(1, v.target)) * 100);
              return (
                <div key={key} className="rounded bg-[#222630]/80 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="text-xs font-semibold text-[#F4EFE2]">
                        {v.name} · Rank {v.rank}
                      </div>
                      <div className="text-[11px] text-[#B3AB99]">{v.bonusLabel}</div>
                    </div>
                    <button
                      onClick={() => onPrayShrine(key)}
                      disabled={cdSec > 0}
                      className="hud-btn rounded px-2.5 py-1 text-[11px] whitespace-nowrap shrink-0"
                    >
                      {cdSec > 0 ? `${cdSec}s` : 'Pray'}
                    </button>
                  </div>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-sm bg-[#0c0e13]">
                    <div className="h-full bg-[#E5B24C]" style={{ width: `${pct}%` }} />
                  </div>
                  <div className="mt-1 text-[10px] font-mono tabular-nums text-[#9BA3B4]">
                    {v.progress} / {v.target} devotion
                  </div>
                </div>
              );
            })}
          </div>

          <div className="rounded border border-[#b08e52]/25 bg-[#1a1d26] p-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ShieldAlert className="h-4 w-4 text-[#E06C65]" />
                <div>
                  <div className="text-xs font-semibold text-[#F4EFE2]">Felucca PvP Ruleset</div>
                  <div className="text-[11px] text-[#9BA3B4]">
                    Murder counts: {profile.murderCounts} (5+ marks Murderer)
                  </div>
                </div>
              </div>
              <button
                onClick={onToggleFelucca}
                className={`rounded px-2.5 py-1 text-xs font-semibold ${
                  profile.feluccaPvp ? 'bg-[#C83E3B] text-white' : 'hud-btn'
                }`}
              >
                {profile.feluccaPvp ? 'Active' : 'Off'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
