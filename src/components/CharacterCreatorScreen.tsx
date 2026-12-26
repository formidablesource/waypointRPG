import { useMemo, useState } from 'react';
import { Dices, LogIn, RotateCcw, Search, Shield, Sparkles, Swords, User } from 'lucide-react';
import {
  BRITANNIA_SKILLS,
  CLOAK_COLOR_SWATCHES,
  DEFAULT_HERO_APPEARANCE,
  HAIR_COLOR_SWATCHES,
  HAIR_STYLE_OPTIONS,
  RANDOM_HERO_NAMES,
  SKIN_TONE_SWATCHES,
  STARTING_SKILL_MAX_EACH,
  STARTING_TEMPLATE_CAP,
  TUNIC_COLOR_SWATCHES,
  computeCharacterTitle,
  createCustomAdventurer,
  createEmptySkills,
  formatTenths,
  type AdventurerProfile,
  type HeroAppearance,
  type SkillCategory,
  type SkillKey,
  type StarterArmorChoice,
  type StarterWeaponChoice,
} from '../shared/britannia';
import type { GearVisual } from '../shared/protocol';
import {
  HERO_BACK_OPTIONS,
  HERO_BEARD_OPTIONS,
  HERO_BUILD_OPTIONS,
  HERO_HEADWEAR_OPTIONS,
  HERO_MOVE_OPTIONS,
} from '../shared/assetPlaces';
import { calcMaxHpFromStr } from '../shared/ultimaAdventures';
import { DEFAULT_TOWN_ID, WORLD_TOWNS, getTownDef, type TownId } from '../shared/world';
import { HeroPreview3D } from './HeroPreview3D';

type CreatorTab = 'APPEARANCE' | 'STATS_GEAR' | 'SKILLS';

const STAT_POOL = 80;
const STAT_MIN = 10;
const STAT_MAX = 60;

const WEAPON_OPTIONS: { id: StarterWeaponChoice; label: string; detail: string; style: GearVisual['weaponStyle'] }[] = [
  { id: 'sword_shield', label: 'Sword & Shield', detail: 'Iron broadsword + oak kite shield', style: 'SWORD' },
  { id: 'staff', label: 'Quarterstaff', detail: 'Balanced ash staff for spellcasters', style: 'STAFF' },
  { id: 'bow', label: 'Yew Shortbow', detail: 'Nimble recurve for ranged volleys', style: 'BOW' },
  { id: 'dagger', label: 'Iron Dagger', detail: 'Swift kryss blade for agile strikes', style: 'DAGGER' },
  { id: 'unarmed', label: 'Unarmed', detail: 'Empty hands for pure martial focus', style: 'NONE' },
];

const ARMOR_OPTIONS: { id: StarterArmorChoice; label: string; detail: string; ar: number; style: GearVisual['armorStyle'] }[] = [
  { id: 'cloth', label: 'Linen Tunic', detail: 'Shows tunic hue; unhindered focus', ar: 2, style: 'CLOTH' },
  { id: 'leather', label: 'Leather Jerkin', detail: 'Balanced hide armor & boots', ar: 13, style: 'LEATHER' },
  { id: 'robe', label: 'Apprentice Robe', detail: 'Woven linen robe + arcane ward', ar: 6, style: 'ROBE' },
  { id: 'plate', label: 'Chain Hauberk', detail: 'Heavy iron rings for frontline AR', ar: 18, style: 'PLATE' },
];

const SKILL_CATS: { id: 'ALL' | SkillCategory; label: string }[] = [
  { id: 'ALL', label: 'All' },
  { id: 'COMBAT', label: 'Combat' },
  { id: 'MAGIC', label: 'Magic' },
  { id: 'COMPANIONS', label: 'Companions' },
  { id: 'WILDERNESS', label: 'Wilderness' },
  { id: 'TRADE', label: 'Trade' },
  { id: 'THIEVERY', label: 'Thievery' },
];

export interface CharacterCreationResult {
  profile: AdventurerProfile;
  appearance: HeroAppearance;
  stats: { str: number; dex: number; int: number };
  homeTownId: TownId;
}

interface CharacterCreatorScreenProps {
  initialTownId?: TownId;
  canCancel?: boolean;
  showSignIn?: boolean;
  onTownPreviewChange?: (townId: TownId) => void;
  onSignIn?: () => void;
  onCancel?: () => void;
  onComplete: (result: CharacterCreationResult) => void;
}

export function CharacterCreatorScreen({
  initialTownId = DEFAULT_TOWN_ID,
  canCancel = false,
  showSignIn = false,
  onTownPreviewChange,
  onSignIn,
  onCancel,
  onComplete,
}: CharacterCreatorScreenProps) {
  const [tab, setTab] = useState<CreatorTab>('APPEARANCE');
  const [name, setName] = useState<string>('Wanderer');
  const [homeTownId, setHomeTownId] = useState<TownId>(initialTownId);
  const [appearance, setAppearance] = useState<HeroAppearance>(() => ({ ...DEFAULT_HERO_APPEARANCE }));
  const [cloakColor, setCloakColor] = useState<string>('#2b4f8c');

  const [str, setStr] = useState<number>(30);
  const [dex, setDex] = useState<number>(25);
  const [intStat, setIntStat] = useState<number>(25);

  const [starterWeapon, setStarterWeapon] = useState<StarterWeaponChoice>('sword_shield');
  const [starterArmor, setStarterArmor] = useState<StarterArmorChoice>('cloth');
  const [includeHelm, setIncludeHelm] = useState<boolean>(false);

  const [allocatedSkills, setAllocatedSkills] = useState<Partial<Record<SkillKey, number>>>({});
  const [skillCategory, setSkillCategory] = useState<'ALL' | SkillCategory>('ALL');
  const [skillSearch, setSkillSearch] = useState<string>('');

  const statRemaining = STAT_POOL - (str + dex + intStat);

  const usedSkillTenths = useMemo(
    () => Object.values(allocatedSkills).reduce((sum, v) => sum + (v || 0), 0),
    [allocatedSkills],
  );
  const remainingSkillTenths = Math.max(0, STARTING_TEMPLATE_CAP - usedSkillTenths);

  const previewSkills = useMemo(() => {
    const base = createEmptySkills();
    for (const [k, v] of Object.entries(allocatedSkills) as [SkillKey, number | undefined][]) {
      if (base[k] && typeof v === 'number') {
        base[k].valueTenths = v;
      }
    }
    return base;
  }, [allocatedSkills]);

  const titleInfo = useMemo(() => computeCharacterTitle(previewSkills), [previewSkills]);

  const previewGearVisual = useMemo<GearVisual>(() => {
    const weaponOpt = WEAPON_OPTIONS.find((w) => w.id === starterWeapon) ?? WEAPON_OPTIONS[0];
    const armorOpt = ARMOR_OPTIONS.find((a) => a.id === starterArmor) ?? ARMOR_OPTIONS[0];
    const armorColor =
      starterArmor === 'plate'
        ? '#7c8698'
        : starterArmor === 'leather'
          ? '#6e4a31'
          : starterArmor === 'robe'
            ? '#3a4b68'
            : appearance.tunicColor;
    return {
      weaponStyle: weaponOpt.style,
      weaponColor: '#d9e1ec',
      hasShield: starterWeapon === 'sword_shield',
      hasHelm: includeHelm,
      armorStyle: armorOpt.style,
      armorColor,
      cloakColor,
      skinColor: appearance.skinColor,
      hairStyle: appearance.hairStyle,
      hairColor: appearance.hairColor,
      tunicColor: appearance.tunicColor,
      buildStyle: appearance.buildStyle,
      beardStyle: appearance.beardStyle,
      headwearStyle: appearance.headwearStyle,
      backStyle: appearance.backStyle,
      moveStyle: appearance.moveStyle,
    };
  }, [appearance, cloakColor, includeHelm, starterArmor, starterWeapon]);

  const previewHp = calcMaxHpFromStr(str);
  const previewMana = Math.max(40, Math.round(45 + intStat * 1.1));
  const previewStamina = Math.max(70, Math.round(75 + dex * 1.1));
  const previewAr = (ARMOR_OPTIONS.find((a) => a.id === starterArmor)?.ar ?? 2) + (includeHelm ? 5 : 0) + (starterWeapon === 'sword_shield' ? 6 : 0);
  const townDef = getTownDef(homeTownId);

  const filteredSkills = useMemo(() => {
    const q = skillSearch.trim().toLowerCase();
    return BRITANNIA_SKILLS.filter((def) => {
      if (skillCategory !== 'ALL' && def.category !== skillCategory) return false;
      if (q && !def.displayName.toLowerCase().includes(q) && !def.role.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [skillCategory, skillSearch]);

  const adjustStat = (which: 'str' | 'dex' | 'int', delta: number) => {
    const current = which === 'str' ? str : which === 'dex' ? dex : intStat;
    const maxAllowedIncrease = Math.min(STAT_MAX - current, statRemaining);
    const maxAllowedDecrease = current - STAT_MIN;
    const applied = delta > 0 ? Math.min(delta, maxAllowedIncrease) : -Math.min(-delta, maxAllowedDecrease);
    if (applied === 0) return;
    if (which === 'str') setStr(current + applied);
    else if (which === 'dex') setDex(current + applied);
    else setIntStat(current + applied);
  };

  const adjustSkill = (key: SkillKey, deltaTenths: number) => {
    setAllocatedSkills((prev) => {
      const cur = prev[key] || 0;
      const usedOther = Object.entries(prev).reduce((sum, [k, val]) => (k === key ? sum : sum + (val || 0)), 0);
      const maxAllowed = Math.min(STARTING_SKILL_MAX_EACH, STARTING_TEMPLATE_CAP - usedOther);
      const nextVal = Math.max(0, Math.min(maxAllowed, cur + deltaTenths));
      if (nextVal === cur) return prev;
      if (nextVal === 0) {
        const copy = { ...prev };
        delete copy[key];
        return copy;
      }
      return { ...prev, [key]: nextVal };
    });
  };

  const randomizeLook = () => {
    const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];
    setName(pick(RANDOM_HERO_NAMES));
    setAppearance({
      skinColor: pick(SKIN_TONE_SWATCHES).hex,
      hairStyle: pick(HAIR_STYLE_OPTIONS).id,
      hairColor: pick(HAIR_COLOR_SWATCHES).hex,
      tunicColor: pick(TUNIC_COLOR_SWATCHES).hex,
      buildStyle: pick(HERO_BUILD_OPTIONS).id,
      beardStyle: pick(HERO_BEARD_OPTIONS).id,
      headwearStyle: pick(HERO_HEADWEAR_OPTIONS).id,
      backStyle: pick(HERO_BACK_OPTIONS).id,
      moveStyle: pick(HERO_MOVE_OPTIONS).id,
    });
    setCloakColor(pick(CLOAK_COLOR_SWATCHES).hex);
  };

  const handleSubmit = () => {
    const profile = createCustomAdventurer({
      name: name.trim() || 'Wanderer',
      homeTownId,
      cloakColor,
      str,
      dex,
      int: intStat,
      starterWeapon,
      starterArmor,
      includeHelm,
      allocatedSkills,
    });
    onComplete({
      profile,
      appearance,
      stats: { str, dex, int: intStat },
      homeTownId,
    });
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col items-center justify-center bg-gradient-to-b from-[#090c12]/80 via-[#0b0e14]/40 to-[#090c12]/90 p-3 sm:p-6">
      <div className="hud-panel pointer-events-auto flex max-h-[94vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl text-[#F4EFE2]">
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-4 py-3.5 sm:px-6">
          <div>
            <h1 className="font-display text-xl font-bold tracking-wider text-[#F4EFE2] sm:text-2xl">
              WAYPOINT
            </h1>
            <p className="font-mono text-[10.5px] tracking-[0.2em] text-[#E5B24C]">
              CREATE YOUR ADVENTURER · {townDef.name.toUpperCase()}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={randomizeLook}
              className="hud-btn flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-medium whitespace-nowrap shrink-0"
            >
              <Dices className="h-3.5 w-3.5 text-[#E5B24C]" />
              Randomize Look
            </button>
            {showSignIn && onSignIn && (
              <button
                type="button"
                onClick={onSignIn}
                className="hud-btn flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-medium whitespace-nowrap shrink-0"
              >
                <LogIn className="h-3.5 w-3.5 text-[#E5B24C]" />
                Sign In
              </button>
            )}
          </div>
        </div>

        {/* Main 2-Column Builder */}
        <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 overflow-y-auto p-4 sm:p-6 lg:grid-cols-[340px_1fr]">
          {/* Left: Live 3D Hero Preview & Summary */}
          <div className="flex flex-col gap-3">
            <div className="h-[280px] sm:h-[330px] lg:h-[350px]">
              <HeroPreview3D gearVisual={previewGearVisual} />
            </div>

            <div className="rounded-lg border border-[#b08e52]/25 bg-[#171a23]/90 px-3.5 py-2.5">
              <div className="flex items-baseline justify-between gap-2">
                <span className="truncate font-display text-base font-semibold text-[#F4EFE2]">
                  {name.trim() || 'Wanderer'}
                </span>
                <span className="text-[11px] font-medium text-[#E5B24C] whitespace-nowrap">
                  {townDef.name}
                </span>
              </div>
              <div className="mt-0.5 text-[11px] text-[#B3AB99]">
                {titleInfo.title} · {formatTenths(usedSkillTenths)}/{formatTenths(STARTING_TEMPLATE_CAP)} starting skills
              </div>
              <div className="mt-2.5 grid grid-cols-4 gap-1.5 border-t border-white/10 pt-2 font-mono text-[11px] tabular-nums">
                <div>
                  <div className="text-[9.5px] text-[#9BA3B4]">HP</div>
                  <div className="font-semibold text-[#EB7C75]">{previewHp}</div>
                </div>
                <div>
                  <div className="text-[9.5px] text-[#9BA3B4]">MANA</div>
                  <div className="font-semibold text-[#7AB3F5]">{previewMana}</div>
                </div>
                <div>
                  <div className="text-[9.5px] text-[#9BA3B4]">STAM</div>
                  <div className="font-semibold text-[#6CC490]">{previewStamina}</div>
                </div>
                <div>
                  <div className="text-[9.5px] text-[#9BA3B4]">AR</div>
                  <div className="font-semibold text-[#E5B24C]">{previewAr}</div>
                </div>
              </div>
            </div>
          </div>

          {/* Right: Tabbed Customisation Controls */}
          <div className="flex min-h-0 flex-col rounded-lg border border-[#b08e52]/25 bg-[#161922]/90">
            {/* Tabs */}
            <div className="flex items-center gap-1 border-b border-[#b08e52]/20 px-3 py-2">
              <button
                type="button"
                onClick={() => setTab('APPEARANCE')}
                className={`flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  tab === 'APPEARANCE'
                    ? 'bg-[#E5B24C] text-[#14161c]'
                    : 'text-[#B3AB99] hover:bg-white/5 hover:text-[#F4EFE2]'
                }`}
              >
                <User className="h-3.5 w-3.5" />
                Appearance
              </button>
              <button
                type="button"
                onClick={() => setTab('STATS_GEAR')}
                className={`flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  tab === 'STATS_GEAR'
                    ? 'bg-[#E5B24C] text-[#14161c]'
                    : 'text-[#B3AB99] hover:bg-white/5 hover:text-[#F4EFE2]'
                }`}
              >
                <Shield className="h-3.5 w-3.5" />
                Stats &amp; Gear
              </button>
              <button
                type="button"
                onClick={() => setTab('SKILLS')}
                className={`flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  tab === 'SKILLS'
                    ? 'bg-[#E5B24C] text-[#14161c]'
                    : 'text-[#B3AB99] hover:bg-white/5 hover:text-[#F4EFE2]'
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" />
                Starting Skills ({formatTenths(remainingSkillTenths)} left)
              </button>
            </div>

            {/* Tab Content */}
            <div className="hud-scroll flex-1 overflow-y-auto p-4">
              {tab === 'APPEARANCE' && (
                <div className="space-y-4">
                  {/* Identity & Town */}
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-[#B3AB99]">
                        Character Name
                      </label>
                      <div className="flex gap-1.5">
                        <input
                          value={name}
                          maxLength={24}
                          onChange={(e) => setName(e.target.value)}
                          placeholder="Enter hero name..."
                          className="min-w-0 flex-1 rounded border border-[#b08e52]/30 bg-[#0d1016] px-2.5 py-1.5 text-sm text-[#F4EFE2] outline-none focus:border-[#E5B24C]"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const next = RANDOM_HERO_NAMES[Math.floor(Math.random() * RANDOM_HERO_NAMES.length)];
                            setName(next);
                          }}
                          title="Random name"
                          className="hud-btn rounded px-2.5 py-1.5 text-xs whitespace-nowrap shrink-0"
                        >
                          Name
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-[#B3AB99]">
                        Starting Town
                      </label>
                      <select
                        value={homeTownId}
                        onChange={(e) => {
                          const tid = e.target.value as TownId;
                          setHomeTownId(tid);
                          onTownPreviewChange?.(tid);
                        }}
                        className="w-full rounded border border-[#b08e52]/30 bg-[#0d1016] px-2.5 py-1.5 text-sm text-[#E5B24C] outline-none focus:border-[#E5B24C]"
                      >
                        {WORLD_TOWNS.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.name} ({t.region})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Skin Tone */}
                  <div>
                    <div className="mb-1.5 text-[11px] font-medium text-[#B3AB99]">Skin Tone</div>
                    <div className="flex flex-wrap gap-2">
                      {SKIN_TONE_SWATCHES.map((s) => (
                        <button
                          key={s.hex}
                          type="button"
                          onClick={() => setAppearance((a) => ({ ...a, skinColor: s.hex }))}
                          title={s.label}
                          className={`flex items-center gap-1.5 rounded border px-2 py-1 text-[11px] transition-colors whitespace-nowrap shrink-0 ${
                            appearance.skinColor === s.hex
                              ? 'border-[#E5B24C] bg-[#262219] text-[#F4EFE2]'
                              : 'border-white/10 bg-[#1c202a] text-[#B3AB99] hover:border-white/25'
                          }`}
                        >
                          <span
                            className="h-3.5 w-3.5 rounded-full border border-white/25"
                            style={{ backgroundColor: s.hex }}
                          />
                          {s.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Hair Style */}
                  <div>
                    <div className="mb-1.5 flex items-center justify-between text-[11px]">
                      <span className="font-medium text-[#B3AB99]">Hair Style</span>
                      {includeHelm && (
                        <span className="text-[#E5B24C]">Helm currently hides hair (toggle in Stats &amp; Gear)</span>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {HAIR_STYLE_OPTIONS.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setAppearance((a) => ({ ...a, hairStyle: opt.id }))}
                          className={`rounded border px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                            appearance.hairStyle === opt.id
                              ? 'border-[#E5B24C] bg-[#E5B24C] text-[#14161c]'
                              : 'border-white/10 bg-[#1c202a] text-[#D8D1C2] hover:border-white/25'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Hair Color */}
                  {appearance.hairStyle !== 'BALD' && (
                    <div>
                      <div className="mb-1.5 text-[11px] font-medium text-[#B3AB99]">Hair Color</div>
                      <div className="flex flex-wrap gap-2">
                        {HAIR_COLOR_SWATCHES.map((s) => (
                          <button
                            key={s.hex}
                            type="button"
                            onClick={() => setAppearance((a) => ({ ...a, hairColor: s.hex }))}
                            className={`flex items-center gap-1.5 rounded border px-2 py-1 text-[11px] whitespace-nowrap shrink-0 transition-colors ${
                              appearance.hairColor === s.hex
                                ? 'border-[#E5B24C] bg-[#262219] text-[#F4EFE2]'
                                : 'border-white/10 bg-[#1c202a] text-[#B3AB99] hover:border-white/25'
                            }`}
                          >
                            <span
                              className="h-3.5 w-3.5 rounded-full border border-white/25"
                              style={{ backgroundColor: s.hex }}
                            />
                            {s.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Tunic Color & Cloak Color */}
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <div className="mb-1.5 text-[11px] font-medium text-[#B3AB99]">
                        Tunic / Garment Hue
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {TUNIC_COLOR_SWATCHES.map((s) => (
                          <button
                            key={s.hex}
                            type="button"
                            onClick={() => setAppearance((a) => ({ ...a, tunicColor: s.hex }))}
                            title={s.label}
                            className={`flex items-center gap-1.5 rounded border px-2 py-1 text-[11px] whitespace-nowrap shrink-0 ${
                              appearance.tunicColor === s.hex
                                ? 'border-[#E5B24C] bg-[#262219] text-[#F4EFE2]'
                                : 'border-white/10 bg-[#1c202a] text-[#B3AB99] hover:border-white/25'
                            }`}
                          >
                            <span
                              className="h-3 w-3 rounded-full border border-white/25"
                              style={{ backgroundColor: s.hex }}
                            />
                            {s.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <div className="mb-1.5 text-[11px] font-medium text-[#B3AB99]">
                        Cloak Color
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {CLOAK_COLOR_SWATCHES.map((s) => (
                          <button
                            key={s.hex}
                            type="button"
                            onClick={() => setCloakColor(s.hex)}
                            title={s.label}
                            className={`flex items-center gap-1.5 rounded border px-2 py-1 text-[11px] whitespace-nowrap shrink-0 ${
                              cloakColor === s.hex
                                ? 'border-[#E5B24C] bg-[#262219] text-[#F4EFE2]'
                                : 'border-white/10 bg-[#1c202a] text-[#B3AB99] hover:border-white/25'
                            }`}
                          >
                            <span
                              className="h-3 w-3 rounded-full border border-white/25"
                              style={{ backgroundColor: s.hex }}
                            />
                            {s.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Body Build & Facial Hair */}
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <div className="mb-1.5 text-[11px] font-medium text-[#B3AB99]">3D Frame &amp; Build</div>
                      <div className="flex flex-wrap gap-1.5">
                        {HERO_BUILD_OPTIONS.map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setAppearance((a) => ({ ...a, buildStyle: opt.id }))}
                            className={`rounded border px-2.5 py-1 text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors ${
                              (appearance.buildStyle || 'STANDARD') === opt.id
                                ? 'border-[#E5B24C] bg-[#E5B24C] text-[#14161c]'
                                : 'border-white/10 bg-[#1c202a] text-[#D8D1C2] hover:border-white/25'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <div className="mb-1.5 text-[11px] font-medium text-[#B3AB99]">Beard &amp; Facial Hair</div>
                      <div className="flex flex-wrap gap-1.5">
                        {HERO_BEARD_OPTIONS.map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setAppearance((a) => ({ ...a, beardStyle: opt.id }))}
                            className={`rounded border px-2.5 py-1 text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors ${
                              (appearance.beardStyle || 'NONE') === opt.id
                                ? 'border-[#E5B24C] bg-[#E5B24C] text-[#14161c]'
                                : 'border-white/10 bg-[#1c202a] text-[#D8D1C2] hover:border-white/25'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Headwear & Back Gear */}
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <div className="mb-1.5 text-[11px] font-medium text-[#B3AB99]">3D Headwear &amp; Hats</div>
                      <div className="flex flex-wrap gap-1.5">
                        {HERO_HEADWEAR_OPTIONS.map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setAppearance((a) => ({ ...a, headwearStyle: opt.id }))}
                            className={`rounded border px-2.5 py-1 text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors ${
                              (appearance.headwearStyle || 'NONE') === opt.id
                                ? 'border-[#E5B24C] bg-[#E5B24C] text-[#14161c]'
                                : 'border-white/10 bg-[#1c202a] text-[#D8D1C2] hover:border-white/25'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <div className="mb-1.5 text-[11px] font-medium text-[#B3AB99]">Back Gear &amp; Pack</div>
                      <div className="flex flex-wrap gap-1.5">
                        {HERO_BACK_OPTIONS.map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setAppearance((a) => ({ ...a, backStyle: opt.id }))}
                            className={`rounded border px-2.5 py-1 text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors ${
                              (appearance.backStyle || 'CAPE') === opt.id
                                ? 'border-[#E5B24C] bg-[#E5B24C] text-[#14161c]'
                                : 'border-white/10 bg-[#1c202a] text-[#D8D1C2] hover:border-white/25'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Movement Stance */}
                  <div>
                    <div className="mb-1.5 text-[11px] font-medium text-[#B3AB99]">Movement Animation Stance</div>
                    <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                      {HERO_MOVE_OPTIONS.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setAppearance((a) => ({ ...a, moveStyle: opt.id }))}
                          className={`rounded border px-2.5 py-1.5 text-left transition-colors ${
                            (appearance.moveStyle || 'HEROIC_STRIDE') === opt.id
                              ? 'border-[#E5B24C] bg-[#2a241a] text-[#F4EFE2]'
                              : 'border-white/10 bg-[#1c202a] text-[#B3AB99] hover:border-white/25'
                          }`}
                        >
                          <div className="text-[11px] font-semibold text-[#E5B24C]">{opt.label}</div>
                          <div className="truncate text-[9.5px] text-[#9BA3B4]">{opt.note}</div>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {tab === 'STATS_GEAR' && (
                <div className="space-y-5">
                  {/* Attributes */}
                  <div>
                    <div className="mb-2 flex items-center justify-between">
                      <div>
                        <span className="text-xs font-semibold text-[#E5B24C]">
                          Starting Attributes ({STAT_POOL} pts total)
                        </span>
                        <span className="ml-2 font-mono text-[11px] text-[#9BA3B4] tabular-nums">
                          {statRemaining} unspent
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setStr(30);
                          setDex(25);
                          setIntStat(25);
                        }}
                        className="hud-btn flex items-center gap-1 rounded px-2 py-1 text-[11px] whitespace-nowrap shrink-0"
                      >
                        <RotateCcw className="h-3 w-3" />
                        Balanced
                      </button>
                    </div>

                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                      {[
                        { key: 'str' as const, label: 'Strength', val: str, hint: `${previewHp} HP` },
                        { key: 'dex' as const, label: 'Dexterity', val: dex, hint: `${previewStamina} Stam` },
                        { key: 'int' as const, label: 'Intelligence', val: intStat, hint: `${previewMana} Mana` },
                      ].map((row) => (
                        <div
                          key={row.key}
                          className="rounded border border-white/10 bg-[#1b1f29] p-2.5"
                        >
                          <div className="flex items-baseline justify-between">
                            <span className="text-xs font-semibold text-[#F4EFE2]">{row.label}</span>
                            <span className="font-mono text-sm font-bold text-[#E5B24C] tabular-nums">
                              {row.val}
                            </span>
                          </div>
                          <div className="mb-2 text-[10px] text-[#9BA3B4] font-mono tabular-nums">{row.hint}</div>
                          <div className="flex items-center gap-1 font-mono text-[10.5px]">
                            <button
                              type="button"
                              onClick={() => adjustStat(row.key, -5)}
                              disabled={row.val <= STAT_MIN}
                              className="hud-btn flex-1 rounded py-1 disabled:opacity-40"
                            >
                              -5
                            </button>
                            <button
                              type="button"
                              onClick={() => adjustStat(row.key, -1)}
                              disabled={row.val <= STAT_MIN}
                              className="hud-btn flex-1 rounded py-1 disabled:opacity-40"
                            >
                              -1
                            </button>
                            <button
                              type="button"
                              onClick={() => adjustStat(row.key, 1)}
                              disabled={row.val >= STAT_MAX || statRemaining <= 0}
                              className="hud-btn flex-1 rounded py-1 disabled:opacity-40"
                            >
                              +1
                            </button>
                            <button
                              type="button"
                              onClick={() => adjustStat(row.key, 5)}
                              disabled={row.val >= STAT_MAX || statRemaining <= 0}
                              className="hud-btn flex-1 rounded py-1 disabled:opacity-40"
                            >
                              +5
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Starter Weapon */}
                  <div>
                    <div className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-[#E5B24C]">
                      <Swords className="h-3.5 w-3.5" />
                      Starter Weapon
                    </div>
                    <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                      {WEAPON_OPTIONS.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setStarterWeapon(opt.id)}
                          className={`rounded border px-3 py-2 text-left transition-colors ${
                            starterWeapon === opt.id
                              ? 'border-[#E5B24C] bg-[#2a241a]'
                              : 'border-white/10 bg-[#1b1f29] hover:border-white/25'
                          }`}
                        >
                          <div className="text-xs font-semibold text-[#F4EFE2]">{opt.label}</div>
                          <div className="text-[10.5px] text-[#9BA3B4]">{opt.detail}</div>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Starter Attire & Helm */}
                  <div>
                    <div className="mb-1.5 flex items-center justify-between">
                      <span className="flex items-center gap-1.5 text-xs font-semibold text-[#E5B24C]">
                        <Shield className="h-3.5 w-3.5" />
                        Starter Attire
                      </span>
                      <label className="flex cursor-pointer items-center gap-1.5 text-[11px] text-[#D8D1C2]">
                        <input
                          type="checkbox"
                          checked={includeHelm}
                          onChange={(e) => setIncludeHelm(e.target.checked)}
                          className="accent-[#E5B24C]"
                        />
                        Wear Starter Helm
                      </label>
                    </div>
                    <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                      {ARMOR_OPTIONS.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setStarterArmor(opt.id)}
                          className={`rounded border px-3 py-2 text-left transition-colors ${
                            starterArmor === opt.id
                              ? 'border-[#E5B24C] bg-[#2a241a]'
                              : 'border-white/10 bg-[#1b1f29] hover:border-white/25'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-semibold text-[#F4EFE2]">{opt.label}</span>
                            <span className="font-mono text-[10px] text-[#E5B24C] tabular-nums">AR {opt.ar}</span>
                          </div>
                          <div className="text-[10.5px] text-[#9BA3B4]">{opt.detail}</div>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {tab === 'SKILLS' && (
                <div className="flex flex-col gap-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded border border-[#b08e52]/20 bg-[#12151d] px-3 py-2">
                    <div className="text-xs">
                      <span className="font-semibold text-[#E5B24C]">Freeform Skill Points</span>
                      <span className="mx-1.5 text-[#6c7380]">·</span>
                      <span className="font-mono text-[#F4EFE2] tabular-nums">
                        {formatTenths(usedSkillTenths)} / {formatTenths(STARTING_TEMPLATE_CAP)}
                      </span>
                      <span className="ml-2 text-[10.5px] text-[#9BA3B4]">
                        (Max {formatTenths(STARTING_SKILL_MAX_EACH)} per skill)
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setAllocatedSkills({})}
                      disabled={usedSkillTenths === 0}
                      className="hud-btn flex items-center gap-1 rounded px-2.5 py-1 text-[11px] whitespace-nowrap shrink-0 disabled:opacity-40"
                    >
                      <RotateCcw className="h-3 w-3" />
                      Clear Points
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <div className="relative min-w-[180px] flex-1">
                      <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#9BA3B4]" />
                      <input
                        value={skillSearch}
                        onChange={(e) => setSkillSearch(e.target.value)}
                        placeholder="Search any of 46 skills..."
                        className="w-full rounded border border-[#b08e52]/25 bg-[#0f1218] py-1.5 pl-8 pr-2.5 text-xs text-[#F4EFE2] placeholder-[#6c7380] outline-none focus:border-[#E5B24C]"
                      />
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {SKILL_CATS.map((cat) => (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => setSkillCategory(cat.id)}
                          className={`rounded px-2 py-1 text-[10.5px] font-medium whitespace-nowrap shrink-0 ${
                            skillCategory === cat.id ? 'bg-[#E5B24C] text-[#14161c]' : 'hud-btn'
                          }`}
                        >
                          {cat.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="divide-y divide-white/5 rounded border border-white/10 bg-[#12151d]">
                    {filteredSkills.map((def) => {
                      const val = allocatedSkills[def.skillKey] || 0;
                      const canAdd5 = val < STARTING_SKILL_MAX_EACH && remainingSkillTenths > 0;
                      return (
                        <div
                          key={def.skillKey}
                          className="flex items-center justify-between gap-2 px-3 py-2"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="truncate text-xs font-medium text-[#F4EFE2]">
                              {def.displayName}
                            </div>
                            <div className="truncate text-[10px] text-[#9BA3B4]">{def.role}</div>
                          </div>
                          <span
                            className={`w-12 text-right font-mono text-xs font-semibold tabular-nums ${
                              val > 0 ? 'text-[#E5B24C]' : 'text-[#6c7380]'
                            }`}
                          >
                            {formatTenths(val)}
                          </span>
                          <div className="flex items-center gap-1 font-mono text-[10.5px] shrink-0">
                            <button
                              type="button"
                              onClick={() => adjustSkill(def.skillKey, -50)}
                              disabled={val <= 0}
                              className="hud-btn rounded px-2 py-1 whitespace-nowrap disabled:opacity-35"
                            >
                              -5
                            </button>
                            <button
                              type="button"
                              onClick={() => adjustSkill(def.skillKey, 50)}
                              disabled={!canAdd5}
                              className="hud-btn rounded px-2 py-1 whitespace-nowrap disabled:opacity-35"
                            >
                              +5
                            </button>
                            <button
                              type="button"
                              onClick={() => adjustSkill(def.skillKey, 100)}
                              disabled={!canAdd5}
                              className="hud-btn rounded px-2 py-1 whitespace-nowrap disabled:opacity-35"
                            >
                              +10
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#b08e52]/25 bg-[#101218] px-4 py-3 sm:px-6">
          <div className="text-[11px] text-[#9BA3B4]">
            Customize look, attributes, gear &amp; up to {formatTenths(STARTING_TEMPLATE_CAP)} starting skill points — train any of 46 skills in-world up to 700.0.
          </div>
          <div className="flex items-center gap-2.5 ml-auto">
            {canCancel && onCancel && (
              <button
                type="button"
                onClick={onCancel}
                className="hud-btn rounded px-4 py-2 text-xs font-medium whitespace-nowrap shrink-0"
              >
                Back
              </button>
            )}
            <button
              type="button"
              onClick={handleSubmit}
              className="rounded border border-[#E5B24C] bg-[#E5B24C] px-6 py-2 font-display text-sm font-bold tracking-wide text-[#14161c] shadow-lg transition-transform hover:scale-[1.02] active:scale-[0.98] whitespace-nowrap shrink-0"
            >
              Create Character &amp; Enter Realm
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
