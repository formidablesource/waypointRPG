import { useState } from 'react';
import {
  Backpack,
  Coins,
  Crosshair,
  Crown,
  FlaskConical,
  Hammer,
  Package,
  Plus,
  ScrollText,
  Shield,
  Shirt,
  Sparkles,
  Swords,
  Trash2,
  UserCheck,
  Wand2,
  X,
} from 'lucide-react';
import {
  BASE_PACK_CAPACITY,
  MAX_PACK_CAPACITY,
  PACK_UPGRADE_STEP,
  UO_ITEM_MODS,
  computeEffectiveWeaponStats,
  formatModValue,
  getPackUpgradeCost,
  type AdventurerProfile,
  type EquipSlot,
  type InventoryItem,
  type TradeCraftSkillKey,
} from '../shared/britannia';

interface PaperdollInventoryDrawerProps {
  profile: AdventurerProfile;
  onEquipItem: (itemId: string) => void;
  onUseConsumable: (itemId: string) => void;
  onUseTool: (tradeSkill: TradeCraftSkillKey) => void;
  onSellItem: (itemId: string) => void;
  onDropItem: (itemId: string) => void;
  onExpandPack: () => void;
  onDepositGold: (amount: number) => void;
  onWithdrawGold: (amount: number) => void;
  onOpenCharacter: () => void;
  onClose: () => void;
}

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
  COMMON: 'border-white/15 bg-[#1a1e28]/90',
  MAGIC: 'border-[#38BDF8]/55 bg-[#142233]/90',
  RARE: 'border-[#C4B5FD]/65 bg-[#201933]/90',
  EPIC: 'border-[#FB923C]/75 bg-[#2b1a12]/90',
};

const RARITY_TEXT: Record<InventoryItem['rarity'], string> = {
  COMMON: 'text-[#E2E8F0]',
  MAGIC: 'text-[#38BDF8]',
  RARE: 'text-[#C4B5FD]',
  EPIC: 'text-[#FB923C]',
};

function ItemIcon({ item }: { item: InventoryItem }) {
  const cls = 'h-5 w-5';
  const low = `${item.templateId} ${item.name}`.toLowerCase();
  if (item.kind === 'WEAPON') {
    if (low.includes('bow')) return <Crosshair className={`${cls} text-[#86EFAC]`} />;
    if (low.includes('staff') || low.includes('wand')) return <Wand2 className={`${cls} text-[#7DD3FC]`} />;
    return <Swords className={`${cls} text-[#E2E8F0]`} />;
  }
  if (item.kind === 'ARMOR' || item.kind === 'CLOAK') {
    if (item.slot === 'HELM') return <Crown className={`${cls} text-[#FDE68A]`} />;
    if (low.includes('robe') || low.includes('tunic') || low.includes('jerkin') || low.includes('silk') || low.includes('linen')) {
      return <Shirt className={`${cls} text-[#C4B5FD]`} />;
    }
    return <Shield className={`${cls} text-[#93C5FD]`} />;
  }
  if (item.kind === 'TOOL') return <Hammer className={`${cls} text-[#E5B24C]`} />;
  if (item.kind === 'CONSUMABLE' || item.kind === 'TREAT') return <FlaskConical className={`${cls} text-[#5DC489]`} />;
  if (item.kind === 'SCROLL') return <ScrollText className={`${cls} text-[#C4B5FD]`} />;
  return <Package className={`${cls} text-[#B3AB99]`} />;
}

function formatItemSubline(item: InventoryItem): string {
  if (item.kind === 'WEAPON' && item.weaponStats) {
    const eff = computeEffectiveWeaponStats(item);
    const parts = [
      `DMG ${eff.baseDamageMin}–${eff.baseDamageMax}`,
      `SPD ${eff.effectiveSwingSpeedSec.toFixed(2).replace(/0$/, '')}s`,
      eff.isRanged ? `RNG ${eff.range}m (Ranged)` : `RNG ${eff.range}m`,
    ];
    if (item.mods && item.mods.length > 0) {
      parts.push(`${item.mods.length} mod${item.mods.length > 1 ? 's' : ''}`);
    }
    return parts.join(' · ');
  }
  if (item.slot) {
    const parts = [SLOT_LABELS[item.slot], `+${item.powerBonus}`];
    if (item.wardBonus) parts.push(`Ward +${item.wardBonus}`);
    if (item.maxDurability && item.maxDurability > 100) parts.push(`Dur ${item.maxDurability}`);
    if (item.mods && item.mods.length > 0) parts.push(`${item.mods.length} mod${item.mods.length > 1 ? 's' : ''}`);
    return parts.join(' · ');
  }
  if (item.kind === 'CONSUMABLE') {
    const restores: string[] = [];
    if (item.healAmount) restores.push(`+${item.healAmount} HP`);
    if (item.manaAmount) restores.push(`+${item.manaAmount} MP`);
    if (item.staminaAmount) restores.push(`+${item.staminaAmount} ST`);
    return restores.length > 0 ? restores.join(' · ') : item.description;
  }
  return item.description;
}

export function PaperdollInventoryDrawer({
  profile,
  onEquipItem,
  onUseConsumable,
  onUseTool,
  onSellItem,
  onDropItem,
  onExpandPack,
  onDepositGold,
  onWithdrawGold,
  onOpenCharacter,
  onClose,
}: PaperdollInventoryDrawerProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const equippedIds = new Set(Object.values(profile.equipment).filter(Boolean));
  const packItems = profile.inventory.filter((item) => !equippedIds.has(item.id));
  const capacity = profile.packCapacity ?? BASE_PACK_CAPACITY;
  const upgradeCost = getPackUpgradeCost(capacity);
  const used = packItems.length;
  const isFull = used >= capacity;
  const nearFull = used >= Math.max(1, capacity - 2);

  const selected = packItems.find((i) => i.id === selectedId) ?? packItems[0] ?? null;
  const emptyCount = Math.max(0, capacity - used);

  return (
    <div className="hud-panel hud-drawer-enter pointer-events-auto flex h-full w-full max-w-[94vw] sm:max-w-[430px] flex-col rounded-2xl text-[#F4EFE2]">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-white/10 px-4 py-3.5">
        <div className="flex items-center gap-2.5">
          <Backpack className="h-4 w-4 text-[#E5B24C]" />
          <div>
            <h2 className="font-display text-lg font-semibold leading-tight tracking-wide">
              Backpack
            </h2>
            <div className={`text-xs font-mono tabular-nums ${isFull ? 'text-[#F87171]' : nearFull ? 'text-[#FBBF24]' : 'text-[#B3AB99]'}`}>
              {used} / {capacity} slots {isFull ? '· FULL' : ''}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            onClick={onOpenCharacter}
            className="hud-btn flex items-center gap-1 rounded-xl px-2.5 py-1 text-[11px]"
          >
            <UserCheck className="h-3.5 w-3.5 text-[#E5B24C]" />
            Sheet
          </button>
          <button
            onClick={onClose}
            className="hud-btn rounded-xl p-1.5 text-[#B3AB99] hover:text-[#F4EFE2]"
            aria-label="Close pack"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Capacity bar + Upgrade */}
      <div className="flex items-center gap-2.5 border-b border-[#b08e52]/20 px-4 py-2.5">
        <div className="flex-1">
          <div className="h-2 w-full overflow-hidden rounded-full bg-[#0b0d12]">
            <div
              className={`h-full transition-all duration-200 ${
                isFull ? 'bg-[#EF4444]' : nearFull ? 'bg-[#F59E0B]' : 'bg-[#5DC489]'
              }`}
              style={{ width: `${Math.min(100, (used / Math.max(1, capacity)) * 100)}%` }}
            />
          </div>
          <div className="mt-1 text-[10px] text-[#9BA3B4]">
            Equipped gear rests on your Character Sheet (0 pack slots).
          </div>
        </div>
        {upgradeCost !== null ? (
          <button
            onClick={onExpandPack}
            disabled={profile.gold < upgradeCost}
            className="hud-btn flex shrink-0 items-center gap-1 rounded px-2.5 py-1.5 text-[11px] text-[#E5B24C] whitespace-nowrap"
          >
            <Plus className="h-3 w-3" />
            +{PACK_UPGRADE_STEP} ({upgradeCost}g)
          </button>
        ) : (
          <span className="shrink-0 text-[10px] font-semibold text-[#5DC489]">Max ({MAX_PACK_CAPACITY})</span>
        )}
      </div>

      {/* Gold & Bank */}
      <div className="flex items-center justify-between gap-2 border-b border-[#b08e52]/20 px-4 py-2">
        <div className="flex items-center gap-2 text-xs tabular-nums">
          <Coins className="h-4 w-4 text-[#E5B24C]" />
          <div>
            <div className="font-mono text-[#E5B24C]">{profile.gold}g Pack</div>
            <div className="font-mono text-[10.5px] text-[#B3AB99]">{profile.bankGold}g Bank</div>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => onDepositGold(50)}
            disabled={profile.gold <= 0}
            className="hud-btn rounded px-2 py-1 text-[10.5px] whitespace-nowrap"
          >
            Deposit 50g
          </button>
          <button
            onClick={() => onWithdrawGold(50)}
            disabled={profile.bankGold <= 0}
            className="hud-btn rounded px-2 py-1 text-[10.5px] whitespace-nowrap"
          >
            Withdraw 50g
          </button>
        </div>
      </div>

      {/* Fixed-Space Visual Backpack Grid */}
      <div className="hud-scroll flex-1 overflow-y-auto px-4 py-3">
        <div className="grid grid-cols-5 gap-1.5">
          {packItems.map((item) => {
            const isSel = selected?.id === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelectedId(item.id)}
                title={item.name}
                className={`relative flex aspect-square flex-col items-center justify-center rounded-md border p-1 transition-all ${
                  item.isExceptional ? 'border-[#FACC15]/80 bg-[#2a2414]/90' : RARITY_BORDER[item.rarity]
                } ${isSel ? 'ring-2 ring-[#E5B24C] scale-[1.03]' : 'hover:border-[#E5B24C]/65'}`}
              >
                <ItemIcon item={item} />
                <span className="mt-0.5 w-full truncate text-center text-[8.5px] leading-tight text-[#D8D1C2]">
                  {item.name.split(' ')[0]}
                </span>
                {item.quantity > 1 && (
                  <span className="absolute right-1 top-0.5 font-mono text-[9px] font-bold text-[#F4EFE2]">
                    {item.quantity}
                  </span>
                )}
                {item.isExceptional && (
                  <Sparkles className="absolute left-0.5 top-0.5 h-2.5 w-2.5 text-[#FACC15]" />
                )}
              </button>
            );
          })}

          {Array.from({ length: emptyCount }).map((_, idx) => (
            <div
              key={`empty_${idx}`}
              className="flex aspect-square items-center justify-center rounded-md border border-dashed border-white/12 bg-[#0d1016]/55 text-[9px] text-[#454b57]"
            >
              ·
            </div>
          ))}
        </div>
      </div>

      {/* Selected Item Inspector & Actions */}
      <div className="border-t border-[#b08e52]/30 bg-[#12151d]/95 px-4 py-3">
        {selected ? (
          <div className="flex flex-col gap-2">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className={`truncate text-xs font-semibold ${selected.isExceptional ? 'text-[#FACC15]' : RARITY_TEXT[selected.rarity]}`}>
                    {selected.name}
                  </span>
                  {selected.quantity > 1 && (
                    <span className="font-mono text-[10.5px] text-[#B3AB99]">×{selected.quantity}</span>
                  )}
                </div>
                <div className="text-[10.5px] text-[#9BA3B4] tabular-nums">{formatItemSubline(selected)}</div>
                {selected.kind === 'WEAPON' && selected.weaponStats && (
                  <div className="mt-1 grid grid-cols-4 gap-1 rounded border border-white/10 bg-[#0d1017] px-2 py-1 text-[10px] font-mono tabular-nums">
                    <div>
                      <span className="text-[#9BA3B4]">Base </span>
                      <span className="text-[#F4EFE2]">{selected.weaponStats.baseDamageMin}-{selected.weaponStats.baseDamageMax}</span>
                    </div>
                    <div>
                      <span className="text-[#9BA3B4]">Spd </span>
                      <span className="text-[#E5B24C]">{computeEffectiveWeaponStats(selected).effectiveSwingSpeedSec}s</span>
                    </div>
                    <div>
                      <span className="text-[#9BA3B4]">Rng </span>
                      <span className="text-[#86EFAC]">{computeEffectiveWeaponStats(selected).range}m</span>
                    </div>
                    <div>
                      <span className="text-[#9BA3B4]">DPS </span>
                      <span className="text-[#38BDF8]">{computeEffectiveWeaponStats(selected).dps}</span>
                    </div>
                  </div>
                )}
                {selected.mods && selected.mods.length > 0 && (
                  <div className="mt-1.5 flex flex-col gap-0.5 border-l-2 border-[#38BDF8]/50 pl-2 text-[10px]">
                    {selected.mods.map((mod, idx) => {
                      const def = UO_ITEM_MODS[mod.modId];
                      return (
                        <div key={`${mod.modId}_${idx}`} className="flex items-center justify-between gap-2 tabular-nums">
                          <span className="text-[#7DD3FC]">{formatModValue(mod)}</span>
                          <span className="text-[9px] uppercase tracking-wide text-[#7c8391]">
                            {def?.type === 'ON_HIT' ? 'On Hit' : def?.type === 'PERMANENT' ? 'Perm' : 'Pers'}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
                {selected.craftedBy && (
                  <div className="mt-1 text-[10px] text-[#E5B24C]">Crafted by {selected.craftedBy}</div>
                )}
              </div>
              <span className="shrink-0 font-mono text-[11px] text-[#E5B24C]">{selected.goldValue}g</span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {selected.slot && (
                <button
                  onClick={() => onEquipItem(selected.id)}
                  className="hud-btn rounded border-[#E5B24C]/60 px-2.5 py-1 text-[11px] font-medium text-[#E5B24C]"
                >
                  Equip
                </button>
              )}
              {selected.kind === 'TOOL' && selected.toolForSkill && (
                <button
                  onClick={() => onUseTool(selected.toolForSkill!)}
                  className="hud-btn flex items-center gap-1 rounded px-2.5 py-1 text-[11px] text-[#E5B24C]"
                >
                  <Hammer className="h-3 w-3" />
                  Craft
                </button>
              )}
              {selected.kind === 'CONSUMABLE' && (
                <button
                  onClick={() => onUseConsumable(selected.id)}
                  className="hud-btn rounded px-2.5 py-1 text-[11px] text-[#5DC489]"
                >
                  Use
                </button>
              )}
              <button
                onClick={() => onSellItem(selected.id)}
                className="hud-btn rounded px-2.5 py-1 text-[11px] text-[#E5B24C]"
              >
                Sell {selected.goldValue}g
              </button>
              <button
                onClick={() => onDropItem(selected.id)}
                className="hud-btn ml-auto flex items-center gap-1 rounded px-2 py-1 text-[11px] text-[#F87171]"
              >
                <Trash2 className="h-3 w-3" />
                Drop
              </button>
            </div>
          </div>
        ) : (
          <div className="py-2 text-center text-[11px] text-[#9BA3B4]">
            Pack is empty. Loot chests, gather nodes, or visit the Provisioner.
          </div>
        )}
      </div>
    </div>
  );
}
