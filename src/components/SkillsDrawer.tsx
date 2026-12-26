import { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, Lock, Search, Sparkles, Swords, Wind, X } from 'lucide-react';
import {
  BRITANNIA_SKILLS,
  COMBINED_SKILL_CAP,
  PRACTICE_DRILL_CAP,
  SINGLE_SKILL_CAP,
  computeCharacterTitle,
  computeTotalSkillTenths,
  formatTenths,
  skillTitleTier,
  type SkillCategory,
  type SkillEntry,
  type SkillKey,
} from '../shared/britannia';
import { UA_INITIAL_SKILL_CAP_TENTHS, getStatCap, type UaState } from '../shared/ultimaAdventures';

interface SkillsDrawerProps {
  skills: Record<SkillKey, SkillEntry>;
  mana: number;
  meditationCooldownLeft: number;
  uaState?: UaState;
  inDungeon?: boolean;
  onCycleLock: (key: SkillKey) => void;
  onTrainDummy: () => void;
  onTrainSpell: () => void;
  onMeditate: () => void;
  onClose: () => void;
}

const CATEGORY_TABS: { id: 'ALL' | SkillCategory; label: string }[] = [
  { id: 'ALL', label: 'All (46)' },
  { id: 'COMBAT', label: 'Combat' },
  { id: 'MAGIC', label: 'Magic' },
  { id: 'COMPANIONS', label: 'Companions' },
  { id: 'WILDERNESS', label: 'Wilderness' },
  { id: 'TRADE', label: 'Trade' },
  { id: 'THIEVERY', label: 'Thievery' },
];

export function SkillsDrawer({
  skills,
  mana,
  meditationCooldownLeft,
  uaState,
  inDungeon,
  onCycleLock,
  onTrainDummy,
  onTrainSpell,
  onMeditate,
  onClose,
}: SkillsDrawerProps) {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<'ALL' | SkillCategory>('ALL');
  const [trainedOnly, setTrainedOnly] = useState(false);

  const totalTenths = computeTotalSkillTenths(skills);
  const titleInfo = computeCharacterTitle(skills);
  const displayCapTenths = uaState
    ? uaState.skillCapUnlocked
      ? Math.max(COMBINED_SKILL_CAP, totalTenths)
      : UA_INITIAL_SKILL_CAP_TENTHS
    : COMBINED_SKILL_CAP;
  const capPct = Math.min(100, (totalTenths / Math.max(1, displayCapTenths)) * 100);
  const gmCount = useMemo(
    () => BRITANNIA_SKILLS.filter((d) => (skills[d.skillKey]?.valueTenths ?? 0) >= SINGLE_SKILL_CAP).length,
    [skills],
  );
  const gmPotential = Math.floor(totalTenths / SINGLE_SKILL_CAP);

  const coreKeys: SkillKey[] = ['melee_fighting', 'magery_eval_med', 'focus'];

  const filteredDefs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return BRITANNIA_SKILLS.filter((def) => {
      if (category !== 'ALL' && def.category !== category) return false;
      const entry = skills[def.skillKey];
      if (trainedOnly && (!entry || entry.valueTenths <= 0)) return false;
      if (q && !def.displayName.toLowerCase().includes(q) && !def.role.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [category, search, skills, trainedOnly]);

  const groupedCats = useMemo(() => {
    const order: SkillCategory[] = ['COMBAT', 'MAGIC', 'COMPANIONS', 'WILDERNESS', 'TRADE', 'THIEVERY'];
    return order
      .map((cat) => ({ cat, items: filteredDefs.filter((d) => d.category === cat) }))
      .filter((g) => g.items.length > 0);
  }, [filteredDefs]);

  const catLabel = (cat: SkillCategory) => {
    switch (cat) {
      case 'COMBAT':
        return 'Combat';
      case 'MAGIC':
        return 'Magic';
      case 'COMPANIONS':
        return 'Companions & Healing';
      case 'WILDERNESS':
        return 'Wilderness & Lore';
      case 'TRADE':
        return 'Trade & Crafting';
      case 'THIEVERY':
        return 'Thievery & Stealth';
    }
  };

  return (
    <div className="hud-panel hud-drawer-enter pointer-events-auto flex h-full w-full max-w-[94vw] sm:max-w-[430px] flex-col rounded-2xl text-[#F4EFE2]">
      <div className="flex items-center justify-between border-b border-white/10 px-4 py-3.5">
        <div>
          <h2 className="font-display text-lg font-semibold tracking-wide text-[#F4EFE2]">
            Skills & Progression
          </h2>
          <div className="text-xs text-[#B3AB99]">
            <span>{titleInfo.title}</span>
            <span className="mx-1.5" aria-hidden="true">·</span>
            <span className="font-mono tabular-nums text-[#E5B24C]">
              {formatTenths(totalTenths)} / {uaState?.skillCapUnlocked ? 'Unlimited' : formatTenths(displayCapTenths)}
            </span>
          </div>
        </div>
        <button
          onClick={onClose}
          className="hud-btn rounded-xl p-1.5 text-[#B3AB99] hover:text-[#F4EFE2]"
          aria-label="Close skills panel"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Cap Meter + GM Potential + UA Dungeon Gain Boost */}
      <div className="border-b border-[#b08e52]/20 px-4 py-2.5">
        <div className="mb-1 flex items-center justify-between text-[11px] text-[#B3AB99] tabular-nums">
          <span>
            {gmCount} GM · {gmPotential} GM potential{inDungeon ? ' · +200% Dungeon Gain!' : ''}
          </span>
          <span className="font-mono">
            {uaState
              ? `STR ${uaState.stats.str} · DEX ${uaState.stats.dex} · INT ${uaState.stats.int} (${uaState.stats.str + uaState.stats.dex + uaState.stats.int}/${getStatCap(uaState.mode)})`
              : `${Math.round(capPct)}% of 700.0`}
          </span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-sm bg-[#0c0e13]">
          <div
            className="h-full bg-[#E5B24C] transition-all duration-200"
            style={{ width: `${capPct}%` }}
          />
        </div>
      </div>

      {/* Pinned Core Disciplines */}
      <div className="border-b border-[#b08e52]/25 px-4 py-2.5">
        <div className="mb-1.5 text-[10.5px] font-medium text-[#E5B24C]">
          Core Drills · Practice caps at {formatTenths(PRACTICE_DRILL_CAP)} (100.0 max each)
        </div>
        <div className="flex flex-col gap-1.5">
          {coreKeys.map((k) => {
            const entry = skills[k];
            if (!entry) return null;
            const locked = entry.lockMode === 'LOCKED';
            const down = entry.lockMode === 'DOWN';
            const atDrillCap = k !== 'focus' && entry.valueTenths >= PRACTICE_DRILL_CAP;
            return (
              <div
                key={k}
                className="flex items-center justify-between gap-2 rounded bg-[#222630]/80 px-2.5 py-1.5"
              >
                <div className="min-w-0 flex-1">
                  <div className="truncate text-xs font-semibold text-[#F4EFE2]">
                    {entry.displayName}
                  </div>
                  <div className="text-[10px] text-[#B3AB99] tabular-nums">
                    {skillTitleTier(entry.valueTenths)} · {entry.uses} uses
                  </div>
                </div>
                <div className="font-mono text-xs font-semibold tabular-nums text-[#E5B24C]">
                  {formatTenths(entry.valueTenths)}
                </div>
                <button
                  onClick={() => onCycleLock(k)}
                  title={`Lock mode: ${entry.lockMode} (click to cycle)`}
                  className={`hud-btn flex h-6 w-6 items-center justify-center rounded ${
                    down ? 'text-[#E06C65]' : locked ? 'text-[#9BA3B4]' : 'text-[#5DC489]'
                  }`}
                >
                  {down ? (
                    <ArrowDown className="h-3 w-3" />
                  ) : locked ? (
                    <Lock className="h-2.5 w-2.5" />
                  ) : (
                    <ArrowUp className="h-3 w-3" />
                  )}
                </button>
                {k === 'melee_fighting' && (
                  <button
                    onClick={onTrainDummy}
                    disabled={atDrillCap}
                    className="hud-btn flex items-center gap-1 rounded px-2 py-1 text-[10.5px] font-medium whitespace-nowrap shrink-0"
                  >
                    <Swords className="h-3 w-3" />
                    {atDrillCap ? 'Live' : 'Spar'}
                  </button>
                )}
                {k === 'magery_eval_med' && (
                  <button
                    onClick={onTrainSpell}
                    disabled={atDrillCap || mana < 8}
                    className="hud-btn flex items-center gap-1 rounded px-2 py-1 text-[10.5px] font-medium whitespace-nowrap shrink-0"
                  >
                    <Sparkles className="h-3 w-3" />
                    {atDrillCap ? 'Live' : 'Drill (8m)'}
                  </button>
                )}
                {k === 'focus' && (
                  <button
                    onClick={onMeditate}
                    disabled={meditationCooldownLeft > 0}
                    className="hud-btn flex items-center gap-1 rounded px-2 py-1 text-[10.5px] font-medium whitespace-nowrap shrink-0"
                  >
                    <Wind className="h-3 w-3" />
                    {meditationCooldownLeft > 0 ? `${Math.ceil(meditationCooldownLeft)}s` : 'Focus'}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Search & Category Filter */}
      <div className="border-b border-[#b08e52]/20 px-4 py-2">
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#9BA3B4]" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search 46 skills..."
              className="w-full rounded border border-[#b08e52]/25 bg-[#12151c] py-1 pl-7 pr-2 text-xs text-[#F4EFE2] placeholder-[#6c7380] focus:border-[#E5B24C] focus:outline-none"
            />
          </div>
          <label className="flex items-center gap-1 text-[10.5px] text-[#B3AB99] cursor-pointer whitespace-nowrap">
            <input
              type="checkbox"
              checked={trainedOnly}
              onChange={(e) => setTrainedOnly(e.target.checked)}
              className="accent-[#E5B24C]"
            />
            Trained
          </label>
        </div>
        <div className="mt-2 flex flex-wrap gap-1">
          {CATEGORY_TABS.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setCategory(tab.id)}
              className={`rounded px-2 py-0.5 text-[10px] font-medium whitespace-nowrap ${
                category === tab.id ? 'bg-[#E5B24C] text-[#14161c]' : 'hud-btn'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Filtered 46-Skill Catalog */}
      <div className="hud-scroll flex-1 overflow-y-auto px-4 py-2.5">
        {groupedCats.length === 0 ? (
          <div className="py-6 text-center text-xs text-[#9BA3B4]">
            No skills match your filter.
          </div>
        ) : (
          groupedCats.map(({ cat, items }) => (
            <div key={cat} className="mb-3.5 last:mb-0">
              <div className="mb-1 flex items-center justify-between border-b border-[#b08e52]/20 pb-0.5 text-[11px] font-semibold text-[#B3AB99]">
                <span>{catLabel(cat)}</span>
                <span className="font-mono text-[10px] font-normal">{items.length}</span>
              </div>
              <div className="flex flex-col divide-y divide-white/5">
                {items.map((def) => {
                  const entry = skills[def.skillKey];
                  if (!entry) return null;
                  const locked = entry.lockMode === 'LOCKED';
                  const down = entry.lockMode === 'DOWN';
                  const isGM = entry.valueTenths >= SINGLE_SKILL_CAP;
                  return (
                    <div
                      key={def.skillKey}
                      className="flex items-center justify-between gap-2 py-1.5"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate text-xs font-medium text-[#F4EFE2]">
                            {entry.displayName}
                          </span>
                          {def.coreHighlight && (
                            <span className="text-[10px] text-[#E5B24C]">★</span>
                          )}
                          {isGM && (
                            <span className="text-[9.5px] font-semibold text-[#FACC15]">GM</span>
                          )}
                        </div>
                        <div className="truncate text-[10px] text-[#9BA3B4]">
                          {def.role} · {entry.uses} uses
                        </div>
                      </div>
                      <span
                        className={`font-mono text-xs font-semibold tabular-nums ${
                          entry.valueTenths > 0 ? 'text-[#F4EFE2]' : 'text-[#6c7380]'
                        }`}
                      >
                        {formatTenths(entry.valueTenths)}
                      </span>
                      <button
                        onClick={() => onCycleLock(def.skillKey)}
                        title={`Lock mode: ${entry.lockMode}`}
                        className={`hud-btn flex h-6 w-6 items-center justify-center rounded ${
                          down ? 'text-[#E06C65]' : locked ? 'text-[#9BA3B4]' : 'text-[#5DC489]'
                        }`}
                      >
                        {down ? (
                          <ArrowDown className="h-3 w-3" />
                        ) : locked ? (
                          <Lock className="h-2.5 w-2.5" />
                        ) : (
                          <ArrowUp className="h-3 w-3" />
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
