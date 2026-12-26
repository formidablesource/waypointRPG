import { Crown, Sparkles, Swords, UserCheck, Wrench, X } from 'lucide-react';
import {
  BASE_PACK_CAPACITY,
  COMBINED_SKILL_CAP,
  SINGLE_SKILL_CAP,
  calcActiveMeditation,
  calcMeleeDamage,
  calcPassiveMeditation,
  calcSpellPower,
  computeCharacterTitle,
  computeEffectiveWeaponStats,
  computePaperdollStats,
  deriveNotoriety,
  formatModValue,
  formatTenths,
  getPackUsedSlots,
  type AdventurerProfile,
  type EquipSlot,
  type InventoryItem,
  type VirtueKey,
} from '../shared/britannia';
import type { GearVisual } from '../shared/protocol';
import {
  UA_GUILDS,
  calcMaxFollowerSlots,
  deriveUaAlignmentLabel,
  getUsedFollowerSlots,
  type UaState,
} from '../shared/ultimaAdventures';
import { HeroPreview3D } from './HeroPreview3D';

const CLOAK_SWATCHES = ['#2b4f8c', '#8c2b2b', '#2b6b45', '#5b3680', '#9b6b2f', '#384152'];

const SLOT_LABELS: Record<EquipSlot, string> = {
  HELM: 'Helm',
  NECK: 'Neck',
  CLOAK: 'Cloak',
  CHEST: 'Chest',
  MAIN_HAND: 'Main Hand',
  OFF_HAND: 'Off Hand',
  HANDS: 'Hands',
  FEET: 'Feet',
};

const RARITY_BORDER: Record<InventoryItem['rarity'], string> = {
  COMMON: 'border-white/15',
  MAGIC: 'border-[#38BDF8]/55',
  RARE: 'border-[#C4B5FD]/60',
  EPIC: 'border-[#FB923C]/70',
};

const RARITY_TEXT: Record<InventoryItem['rarity'], string> = {
  COMMON: 'text-[#F4EFE2]',
  MAGIC: 'text-[#38BDF8]',
  RARE: 'text-[#C4B5FD]',
  EPIC: 'text-[#FB923C]',
};

interface CharacterSheetDrawerProps {
  profile: AdventurerProfile;
  gearVisual: GearVisual;
  uaState?: UaState;
  onUpdateName: (name: string) => void;
  onSelectCloak: (hex: string) => void;
  onUnequipSlot: (slot: EquipSlot) => void;
  onRepairGear: () => void;
  onOpenPack: () => void;
  onOpenSkills: () => void;
  onClose: () => void;
}

export function CharacterSheetDrawer({
  profile,
  gearVisual,
  uaState,
  onUpdateName,
  onSelectCloak,
  onUnequipSlot,
  onRepairGear,
  onOpenPack,
  onOpenSkills,
  onClose,
}: CharacterSheetDrawerProps) {
  const stats = computePaperdollStats(profile);
  const titleInfo = computeCharacterTitle(profile.skills);
  const notoriety = deriveNotoriety(profile);
  const packCap = profile.packCapacity ?? BASE_PACK_CAPACITY;
  const packUsed = getPackUsedSlots(profile);
  const companionBonus = profile.companions.reduce((a, c) => a + c.powerBonus, 0);

  const equippedWeapon = profile.equipment.MAIN_HAND
    ? profile.inventory.find((i) => i.id === profile.equipment.MAIN_HAND)
    : undefined;
  const effWeapon = computeEffectiveWeaponStats(equippedWeapon, stats.mods);

  const meleeEst = calcMeleeDamage({
    weaponPower: stats.weaponAttack,
    weaponStats: equippedWeapon?.weaponStats,
    mods: stats.mods,
    weaponSkillTenths: profile.skills.melee_fighting.valueTenths,
    tacticsTenths: profile.skills.armslore.valueTenths,
    anatomyTenths: profile.skills.focus.valueTenths,
    companionBonus,
    weaponDurability: profile.weaponDurability,
  });
  const spellEst = calcSpellPower({
    basePower: 22,
    mageryTenths: profile.skills.magery_eval_med.valueTenths,
    synergyTenths: profile.skills.focus.valueTenths,
    isHeal: false,
    mods: stats.mods,
  });
  const medActive = calcActiveMeditation({
    meditationTenths: profile.skills.magery_eval_med.valueTenths,
    armorRating: stats.totalArmorRating,
    mageArmor: stats.mods.mageArmor,
  });
  const medPassive = calcPassiveMeditation(
    profile.skills.magery_eval_med.valueTenths,
    profile.skills.focus.valueTenths,
    stats.mods,
  );
  const repairCost = Math.max(
    0,
    Math.round((100 - profile.weaponDurability + (100 - profile.armorDurability)) * 0.4),
  );

  const topSkills = Object.values(profile.skills)
    .filter((s) => s.valueTenths > 0)
    .sort((a, b) => b.valueTenths - a.valueTenths)
    .slice(0, 6);

  const slotBtn = (slot: EquipSlot) => {
    const id = profile.equipment[slot];
    const item = id ? profile.inventory.find((i) => i.id === id) : undefined;
    const border = item ? (item.isExceptional ? 'border-[#FACC15]/70' : RARITY_BORDER[item.rarity]) : 'border-dashed border-white/15';
    return (
      <button
        key={slot}
        type="button"
        onClick={() => item && onUnequipSlot(slot)}
        disabled={!item}
        title={item ? `Click to unequip ${item.name} to pack` : `${SLOT_LABELS[slot]} (empty)`}
        className={`flex min-h-[54px] w-full flex-col items-start justify-center rounded border bg-[#191d26]/90 px-2 py-1 text-left transition-colors hover:border-[#E5B24C]/70 hover:bg-[#242936] disabled:cursor-default disabled:opacity-65 ${border}`}
      >
        <span className="text-[9px] uppercase tracking-wider text-[#9BA3B4]">{SLOT_LABELS[slot]}</span>
        <span className={`w-full truncate text-[11px] font-semibold ${item ? (item.isExceptional ? 'text-[#FACC15]' : RARITY_TEXT[item.rarity]) : 'text-[#5b6270]'}`}>
          {item ? item.name : 'Empty'}
        </span>
        {item && (
          <span className="text-[9px] font-mono text-[#B3AB99]">
            +{item.powerBonus}{item.wardBonus ? ` · W${item.wardBonus}` : ''}
          </span>
        )}
      </button>
    );
  };

  return (
    <div className="hud-panel hud-drawer-enter pointer-events-auto flex h-full w-full max-w-[94vw] sm:max-w-[440px] flex-col rounded-2xl text-[#F4EFE2]">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-white/10 px-4 py-3.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <UserCheck className="h-4 w-4 shrink-0 text-[#E5B24C]" />
          <div className="min-w-0">
            <h2 className="truncate font-display text-lg font-semibold leading-tight tracking-wide">
              Character Sheet
            </h2>
            <div className="truncate text-[11px] text-[#B3AB99]">
              {titleInfo.title} ·{' '}
              <span
                className={
                  notoriety === 'SPIRIT'
                    ? 'text-[#60A5FA]'
                    : notoriety === 'MURDERER'
                      ? 'text-[#F87171]'
                      : notoriety === 'CRIMINAL'
                        ? 'text-[#FBBF24]'
                        : 'text-[#5DC489]'
                }
              >
                {notoriety}
              </span>
            </div>
          </div>
        </div>
        <button
          onClick={onClose}
          className="hud-btn rounded-xl p-1.5 text-[#B3AB99] hover:text-[#F4EFE2]"
          aria-label="Close character sheet"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="hud-scroll flex-1 space-y-3 overflow-y-auto px-4 py-3">
        {/* Identity & Cloak */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded border border-[#b08e52]/25 bg-[#151821]/85 px-3 py-2">
          <label className="flex items-center gap-2 text-[11px] text-[#B3AB99]">
            <span>Name</span>
            <input
              value={profile.name}
              maxLength={24}
              onChange={(e) => onUpdateName(e.target.value)}
              className="w-32 rounded border border-[#b08e52]/30 bg-[#0d1016] px-2 py-1 text-xs font-semibold text-[#F4EFE2] outline-none focus:border-[#E5B24C]"
            />
          </label>
          <div className="flex items-center gap-1">
            {CLOAK_SWATCHES.map((hex) => (
              <button
                key={hex}
                type="button"
                onClick={() => onSelectCloak(hex)}
                aria-label={`Cloak color ${hex}`}
                className={`h-4 w-4 rounded-full border-2 transition-transform hover:scale-110 ${
                  (profile.cloakColor || '#2b4f8c') === hex ? 'border-[#E5B24C] scale-110' : 'border-white/25'
                }`}
                style={{ backgroundColor: hex }}
              />
            ))}
          </div>
        </div>

        {/* Interactive Character View & 8-Slot Paperdoll */}
        <div className="rounded border border-[#b08e52]/25 bg-[#13161e]/85 p-3">
          <div className="mb-2 flex items-center justify-between text-[11px]">
            <span className="font-semibold text-[#E5B24C]">Character View ({stats.equippedCount}/8)</span>
            <button onClick={onOpenPack} className="text-[#38BDF8] hover:underline">
              Pack {packUsed}/{packCap}
            </button>
          </div>
          <div className="grid grid-cols-[1fr_1.28fr_1fr] items-stretch gap-1.5">
            <div className="flex flex-col gap-1.5">
              {slotBtn('HELM')}
              {slotBtn('CLOAK')}
              {slotBtn('CHEST')}
              {slotBtn('MAIN_HAND')}
            </div>
            <div className="flex flex-col gap-1.5">
              <HeroPreview3D gearVisual={gearVisual} ghostMode={profile.ghostMode} />
              <div className="flex items-center justify-around rounded border border-[#b08e52]/20 bg-[#0e1118] px-1.5 py-1 font-mono text-[10px] tabular-nums">
                <span className="text-[#E5B24C]">AR {stats.totalArmorRating}</span>
                <span className="text-[#D8D1C2]">ATK {stats.weaponAttack}</span>
                <span className="text-[#7DD3FC]">WRD {stats.cloakWard}</span>
              </div>
            </div>
            <div className="flex flex-col gap-1.5">
              {slotBtn('NECK')}
              {slotBtn('HANDS')}
              {slotBtn('FEET')}
              {slotBtn('OFF_HAND')}
            </div>
          </div>
          <div className="mt-2 flex items-center justify-between text-[10.5px] text-[#B3AB99]">
            <span className={profile.weaponDurability <= 15 || profile.armorDurability <= 15 ? 'text-[#F87171]' : ''}>
              Durability: Wpn {profile.weaponDurability}% · Arm {profile.armorDurability}%
            </span>
            <button
              onClick={onRepairGear}
              disabled={repairCost === 0 || profile.gold < repairCost}
              className="hud-btn flex items-center gap-1 rounded px-2 py-0.5 text-[10.5px]"
            >
              <Wrench className="h-3 w-3" />
              Repair {repairCost}g
            </button>
          </div>
        </div>

        {/* Live Combat & Vital Readouts */}
        <div className="grid grid-cols-2 gap-2 text-[11px] font-mono tabular-nums">
          <div className="rounded border border-white/10 bg-[#171b24]/90 p-2.5">
            <div className="mb-1 flex items-center gap-1 font-sans text-[10.5px] font-semibold text-[#E5B24C]">
              <Swords className="h-3 w-3" />
              Weapon &amp; Offense
            </div>
            <div className="flex justify-between text-[#D8D1C2]"><span>Base DMG</span><span>{effWeapon.baseDamageMin}-{effWeapon.baseDamageMax}</span></div>
            <div className="flex justify-between text-[#D8D1C2]"><span>Speed</span><span>{effWeapon.effectiveSwingSpeedSec}s</span></div>
            <div className="flex justify-between text-[#D8D1C2]"><span>{effWeapon.isRanged ? 'Bow Range' : 'Reach'}</span><span>{effWeapon.range}m</span></div>
            <div className="flex justify-between text-[#D8D1C2]"><span>Est. Strike</span><span>{meleeEst} ({effWeapon.dps} DPS)</span></div>
          </div>
          <div className="rounded border border-white/10 bg-[#171b24]/90 p-2.5">
            <div className="mb-1 flex items-center gap-1 font-sans text-[10.5px] font-semibold text-[#38BDF8]">
              <Sparkles className="h-3 w-3" />
              Spell &amp; Regen
            </div>
            <div className="flex justify-between text-[#D8D1C2]"><span>Spell Est.</span><span>{spellEst}</span></div>
            <div className="flex justify-between text-[#D8D1C2]"><span>Focus</span><span>+{medActive.manaRestored} MP</span></div>
            <div className="flex justify-between text-[#D8D1C2]"><span>Passive</span><span>+{medPassive.mana}M / +{medPassive.stamina}S</span></div>
            <div className="flex justify-between text-[#D8D1C2]"><span>Deepest</span><span>Floor {profile.highestFloor || 1}</span></div>
          </div>
        </div>

        {/* Equipped UO Item Mods & Character Caps */}
        <div className="rounded border border-white/10 bg-[#151821]/85 p-3">
          <div className="mb-2 flex items-center justify-between text-[11px]">
            <span className="font-semibold text-[#E5B24C]">Equipped UO Item Mods &amp; Caps</span>
            <span className="font-mono text-[10px] text-[#7DD3FC] tabular-nums">Luck {stats.mods.luck}</span>
          </div>
          <div className="grid grid-cols-3 gap-1.5 font-mono text-[10px] tabular-nums">
            <div className="rounded bg-[#0f1219] px-2 py-1">
              <div className="text-[9px] text-[#9BA3B4]">DI / HCI / DCI</div>
              <div className="text-[#F4EFE2]">{stats.mods.damageIncrease}% / {stats.mods.hitChanceIncrease}% / {stats.mods.defenseChanceIncrease}%</div>
            </div>
            <div className="rounded bg-[#0f1219] px-2 py-1">
              <div className="text-[9px] text-[#9BA3B4]">SSI / SDI / LMC</div>
              <div className="text-[#F4EFE2]">{stats.mods.swingSpeedIncrease}% / {stats.mods.spellDamageIncrease}% / {stats.mods.lowerManaCost}%</div>
            </div>
            <div className="rounded bg-[#0f1219] px-2 py-1">
              <div className="text-[9px] text-[#9BA3B4]">Resists P/F/C/Po/E</div>
              <div className="text-[#86EFAC]">{stats.mods.physicalResist}/{stats.mods.fireResist}/{stats.mods.coldResist}/{stats.mods.poisonResist}/{stats.mods.energyResist}</div>
            </div>
          </div>
          {equippedWeapon?.mods && equippedWeapon.mods.length > 0 && (
            <div className="mt-2 border-t border-white/10 pt-1.5">
              <div className="mb-1 text-[10px] font-semibold text-[#B3AB99]">{equippedWeapon.name} Mods</div>
              <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-[10px] font-mono text-[#7DD3FC] tabular-nums">
                {equippedWeapon.mods.map((m, idx) => (
                  <span key={`${m.modId}_${idx}`}>{formatModValue(m)}</span>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* UA Vitals, Balance & Guild */}
        {uaState ? (
          <div className="rounded border border-white/10 bg-[#151821]/85 p-3">
            <div className="mb-2 flex items-center justify-between text-[11px]">
              <span className="flex items-center gap-1.5 font-semibold text-[#E5B24C]">
                <Crown className="h-3.5 w-3.5" />
                Adventurer Vitals &amp; Balance
              </span>
              <span className="font-mono text-[10.5px]" style={{ color: deriveUaAlignmentLabel(uaState.karma, profile.murderCounts).color }}>
                {deriveUaAlignmentLabel(uaState.karma, profile.murderCounts).label}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1.5 font-mono text-[10.5px] tabular-nums">
              <div className="rounded bg-[#0f1219] px-2 py-1">
                <div className="text-[9.5px] text-[#9BA3B4]">STR / DEX / INT</div>
                <div className="text-[#F4EFE2]">{uaState.stats.str} / {uaState.stats.dex} / {uaState.stats.int}</div>
              </div>
              <div className="rounded bg-[#0f1219] px-2 py-1">
                <div className="text-[9.5px] text-[#9BA3B4]">Hunger / Thirst</div>
                <div className="text-[#FBBF24]">{Math.round(uaState.hunger)}% / {Math.round(uaState.thirst)}%</div>
              </div>
              <div className="rounded bg-[#0f1219] px-2 py-1">
                <div className="text-[9.5px] text-[#9BA3B4]">Karma / Fame</div>
                <div className="text-[#5DC489]">{uaState.karma} / {uaState.fame}</div>
              </div>
            </div>
            <div className="mt-1.5 flex items-center justify-between text-[10px] text-[#B3AB99]">
              <span>
                Guild: {UA_GUILDS.find((g) => g.id === uaState.guild)?.name ?? 'None'} · Pledge: {uaState.balancePledge}
              </span>
              <span className="font-mono text-[#7DD3FC]">
                Slots {getUsedFollowerSlots(uaState.followers)}/
                {calcMaxFollowerSlots({
                  intVal: uaState.stats.int,
                  herdingTenths: profile.skills.herding?.valueTenths ?? 0,
                  animalLoreTenths: profile.skills.animal_lore?.valueTenths ?? 0,
                  animalTamingTenths: profile.skills.animal_taming?.valueTenths ?? 0,
                  veterinaryTenths: profile.skills.veterinary?.valueTenths ?? 0,
                  extraDeeds: uaState.extraPetSlotDeeds,
                })}
              </span>
            </div>
          </div>
        ) : (
          <div className="rounded border border-white/10 bg-[#151821]/85 p-3">
            <div className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold text-[#E5B24C]">
              <Crown className="h-3.5 w-3.5" />
              <span>Balance &amp; Shrines</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {(['COMPASSION', 'HONESTY', 'VALOR', 'SACRIFICE'] as VirtueKey[]).map((k) => {
                const v = profile.virtues[k];
                return (
                  <div key={k} className="rounded bg-[#0f1219] px-2 py-1.5">
                    <div className="flex items-center justify-between text-[10.5px]">
                      <span className="font-medium text-[#F4EFE2]">{v.name}</span>
                      <span className="font-mono text-[#E5B24C]">R{v.rank}</span>
                    </div>
                    <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                      <div
                        className="h-full bg-[#E5B24C]"
                        style={{ width: `${Math.min(100, (v.progress / Math.max(1, v.target)) * 100)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Top Skills Snapshot */}
        <div className="rounded border border-white/10 bg-[#151821]/85 p-3">
          <div className="mb-2 flex items-center justify-between text-[11px]">
            <span className="font-semibold text-[#F4EFE2]">
              Top Skills ({formatTenths(profile.totalSkillTenths)}/{formatTenths(COMBINED_SKILL_CAP)})
            </span>
            <button onClick={onOpenSkills} className="text-[#38BDF8] hover:underline">
              All 46 Skills
            </button>
          </div>
          <div className="space-y-1.5">
            {topSkills.map((s) => (
              <div key={s.skillKey}>
                <div className="flex items-center justify-between text-[10.5px]">
                  <span className="truncate pr-2 text-[#D8D1C2]">{s.displayName}</span>
                  <span className="font-mono text-[#E5B24C] tabular-nums">{formatTenths(s.valueTenths)}</span>
                </div>
                <div className="mt-0.5 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full bg-[#5DC489]"
                    style={{ width: `${Math.min(100, (s.valueTenths / SINGLE_SKILL_CAP) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
