import { useState } from 'react';
import { Check, Coins, Handshake, X } from 'lucide-react';
import type { InventoryItem } from '../shared/britannia';
import type { TradeSessionState } from '../shared/protocol';

interface TradeModalProps {
  trade: TradeSessionState;
  selfGold: number;
  inventory: InventoryItem[];
  equippedIds: Set<string>;
  onUpdateOffer: (gold: number, items: InventoryItem[]) => void;
  onToggleReady: (ready: boolean) => void;
  onCancel: () => void;
}

export function TradeModal({
  trade,
  selfGold,
  inventory,
  equippedIds,
  onUpdateOffer,
  onToggleReady,
  onCancel,
}: TradeModalProps) {
  const [goldInput, setGoldInput] = useState(String(trade.selfOffer.gold));

  const selectedIds = new Set(trade.selfOffer.items.map((i) => i.id));
  const tradable = inventory.filter((i) => !equippedIds.has(i.id));

  const applyGold = (raw: string) => {
    setGoldInput(raw);
    const num = Math.max(0, Math.min(selfGold, Math.floor(Number(raw) || 0)));
    onUpdateOffer(num, trade.selfOffer.items);
  };

  const toggleItem = (item: InventoryItem) => {
    if (selectedIds.has(item.id)) {
      const next = trade.selfOffer.items.filter((i) => i.id !== item.id);
      onUpdateOffer(trade.selfOffer.gold, next);
      return;
    }
    if (trade.selfOffer.items.length >= 6) return;
    const copy: InventoryItem = { ...item, quantity: 1 };
    onUpdateOffer(trade.selfOffer.gold, [...trade.selfOffer.items, copy]);
  };

  return (
    <div className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-[#090b10]/70 p-3">
      <div className="hud-panel hud-drawer-enter flex w-full max-w-[660px] max-h-[88vh] flex-col rounded-2xl text-[#F4EFE2]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
          <div className="flex items-center gap-2">
            <Handshake className="h-4 w-4 text-[#E5B24C]" />
            <h2 className="font-display text-base font-semibold tracking-wide">
              Trade with {trade.partnerName}
            </h2>
          </div>
          <button
            onClick={onCancel}
            className="hud-btn rounded-xl p-1.5 text-[#B3AB99] hover:text-[#F4EFE2]"
            aria-label="Close trade"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Two-column Offer View */}
        <div className="grid min-h-0 flex-1 grid-cols-1 gap-3 overflow-y-auto p-4 sm:grid-cols-2 hud-scroll">
          {/* Your Offer */}
          <div className="flex flex-col gap-2 rounded-xl border border-white/10 bg-[#14171f]/85 p-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[#F4EFE2]">Your Offer</span>
              <span className={trade.selfOffer.ready ? 'text-[#5DC489] font-semibold' : 'text-[#9BA3B4]'}>
                {trade.selfOffer.ready ? 'Ready' : 'Editing'}
              </span>
            </div>

            <label className="flex items-center gap-2 text-xs text-[#B3AB99]">
              <Coins className="h-3.5 w-3.5 text-[#E5B24C]" />
              <span>Gold (max {selfGold}g)</span>
            </label>
            <input
              type="number"
              min={0}
              max={selfGold}
              value={goldInput}
              onChange={(e) => applyGold(e.target.value)}
              className="rounded border border-[#b08e52]/35 bg-[#0e1016] px-2.5 py-1.5 font-mono text-xs text-[#E5B24C] outline-none focus:border-[#E5B24C]"
            />

            <div className="mt-1 text-[11px] text-[#B3AB99]">
              Select up to 6 pack items ({trade.selfOffer.items.length}/6)
            </div>
            <div className="hud-scroll flex max-h-[190px] flex-col gap-1 overflow-y-auto pr-1">
              {tradable.map((item) => {
                const picked = selectedIds.has(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => toggleItem(item)}
                    className={`flex items-center justify-between gap-2 rounded border px-2 py-1.5 text-left text-[11px] transition-colors ${
                      picked
                        ? 'border-[#E5B24C] bg-[#2a2417] text-[#F4EFE2]'
                        : 'border-white/10 bg-[#1b1f29] text-[#D8D1C2] hover:border-[#b08e52]/45'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-medium">{item.name}</div>
                      {item.craftedBy && (
                        <div className="truncate text-[9.5px] text-[#E5B24C]">
                          Crafted by {item.craftedBy}
                        </div>
                      )}
                    </div>
                    <div className="shrink-0 font-mono text-[10px] text-[#9BA3B4]">
                      {picked ? 'Offer' : `×${item.quantity}`}
                    </div>
                  </button>
                );
              })}
              {tradable.length === 0 && (
                <div className="py-3 text-center text-[11px] text-[#9BA3B4]">
                  No unequipped pack items available.
                </div>
              )}
            </div>
          </div>

          {/* Partner Offer */}
          <div className="flex flex-col gap-2 rounded-xl border border-white/10 bg-[#14171f]/85 p-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[#F4EFE2]">{trade.partnerName}&apos;s Offer</span>
              <span className={trade.partnerOffer.ready ? 'text-[#5DC489] font-semibold' : 'text-[#9BA3B4]'}>
                {trade.partnerOffer.ready ? 'Ready' : 'Waiting'}
              </span>
            </div>

            <div className="flex items-center justify-between rounded bg-[#0e1016] px-3 py-2 text-xs">
              <span className="flex items-center gap-1.5 text-[#B3AB99]">
                <Coins className="h-3.5 w-3.5 text-[#E5B24C]" />
                Gold Offered
              </span>
              <span className="font-mono font-semibold text-[#E5B24C] tabular-nums">
                {trade.partnerOffer.gold}g
              </span>
            </div>

            <div className="mt-1 text-[11px] text-[#B3AB99]">
              Items ({trade.partnerOffer.items.length}/6)
            </div>
            <div className="hud-scroll flex max-h-[210px] flex-col gap-1 overflow-y-auto pr-1">
              {trade.partnerOffer.items.map((item) => (
                <div
                  key={item.id}
                  className={`rounded border px-2.5 py-1.5 text-[11px] ${
                    item.isExceptional
                      ? 'border-[#E5B24C]/60 bg-[#2a2417]/75'
                      : 'border-white/10 bg-[#1b1f29]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate font-semibold text-[#F4EFE2]">{item.name}</span>
                    {item.isExceptional && (
                      <span className="shrink-0 text-[9.5px] font-semibold text-[#E5B24C]">
                        Exceptional
                      </span>
                    )}
                  </div>
                  <div className="flex items-center justify-between text-[10px] text-[#9BA3B4]">
                    <span>{item.craftedBy ? `Crafted by ${item.craftedBy}` : item.kind}</span>
                    <span className="font-mono">×{item.quantity}</span>
                  </div>
                </div>
              ))}
              {trade.partnerOffer.items.length === 0 && (
                <div className="py-4 text-center text-[11px] text-[#9BA3B4]">
                  No items offered yet.
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-2 border-t border-white/10 px-4 py-3">
          <div className="text-[11px] text-[#B3AB99]">
            Updating an offer resets both Ready checks.
          </div>
          <div className="flex items-center gap-2">
            <button onClick={onCancel} className="hud-btn rounded-xl px-3 py-1.5 text-xs">
              Cancel
            </button>
            <button
              onClick={() => onToggleReady(!trade.selfOffer.ready)}
              className={`flex items-center gap-1.5 rounded-xl border px-4 py-1.5 text-xs font-semibold transition-colors ${
                trade.selfOffer.ready
                  ? 'border-[#5DC489] bg-[#1e3529] text-[#5DC489]'
                  : 'border-[#E5B24C] bg-[#E5B24C] text-[#14161c]'
              }`}
            >
              <Check className="h-3.5 w-3.5" />
              {trade.selfOffer.ready ? 'Unready' : 'Lock Ready'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
