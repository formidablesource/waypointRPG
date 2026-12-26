import { useMemo, useState } from 'react';
import { ArrowLeftRight, Coins, History, Search, ShoppingBag, Tag, X } from 'lucide-react';
import { computeEffectiveWeaponStats, formatModValue, type AdventurerProfile, type InventoryItem } from '../shared/britannia';
import type { MarketListing, MarketSaleRecord, RemotePlayerState } from '../shared/protocol';

interface MarketplaceModalProps {
  profile: AdventurerProfile;
  listings: MarketListing[];
  history: MarketSaleRecord[];
  escrowGold: number;
  onlinePlayers: RemotePlayerState[];
  selfId: string | null;
  connected: boolean;
  onClose: () => void;
  onListItem: (item: InventoryItem, price: number) => void;
  onBuyListing: (listingId: string) => void;
  onCancelListing: (listingId: string) => void;
  onClaimEscrow: () => void;
  onRequestDirectTrade: (playerId: string) => void;
}

export function MarketplaceModal(props: MarketplaceModalProps) {
  const { profile, listings, history, escrowGold } = props;
  const [tab, setTab] = useState<'BROWSE' | 'SELL' | 'HISTORY'>('BROWSE');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [selectedSellId, setSelectedSellId] = useState<string>('');
  const [sellQty, setSellQty] = useState<number>(1);
  const [sellPrice, setSellPrice] = useState<number>(120);

  const equippedIds = useMemo(() => new Set(Object.values(profile.equipment).filter(Boolean)), [profile.equipment]);
  const sellableItems = useMemo(
    () => profile.inventory.filter((i) => !equippedIds.has(i.id)),
    [profile.inventory, equippedIds],
  );
  const selectedItem = sellableItems.find((i) => i.id === selectedSellId) ?? sellableItems[0] ?? null;

  const filteredListings = useMemo(() => {
    const q = search.trim().toLowerCase();
    return listings.filter((l) => {
      if (categoryFilter !== 'ALL' && l.item.kind !== categoryFilter) return false;
      if (!q) return true;
      return (
        l.item.name.toLowerCase().includes(q) ||
        l.sellerName.toLowerCase().includes(q) ||
        l.item.rarity.toLowerCase().includes(q)
      );
    });
  }, [listings, search, categoryFilter]);

  const myNameLower = profile.name.trim().toLowerCase();

  const handleSubmitListing = () => {
    if (!selectedItem || sellPrice < 1) return;
    const clampedQty = Math.max(1, Math.min(selectedItem.quantity, Math.floor(sellQty || 1)));
    props.onListItem({ ...selectedItem, quantity: clampedQty }, Math.floor(sellPrice));
    setSelectedSellId('');
    setSellQty(1);
    setTab('BROWSE');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
      <div className="hud-panel flex max-h-[86vh] w-full max-w-3xl flex-col rounded-xl border border-[#b08e52]/45 bg-[#0d1017] text-[#F4EFE2] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E5B24C]/40 bg-[#181d28] text-[#E5B24C]">
              <ShoppingBag className="h-4 w-4" />
            </div>
            <div>
              <h2 className="font-serif text-base font-bold tracking-wide text-[#E5B24C]">
                Britannia Shard Marketplace
              </h2>
              <p className="text-[11px] text-[#9BA3B4]">
                Live player-to-player exchange · {listings.length} active listings · Gold: {profile.gold.toLocaleString()}g
              </p>
            </div>
          </div>
          <button
            onClick={props.onClose}
            className="rounded p-1.5 text-[#9BA3B4] hover:bg-white/10 hover:text-white"
            aria-label="Close marketplace"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Escrow Gold Claim Bar */}
        {escrowGold > 0 && (
          <div className="flex items-center justify-between border-b border-[#4ADE80]/30 bg-[#12261c] px-5 py-2.5">
            <div className="flex items-center gap-2 text-xs text-[#86EFAC]">
              <Coins className="h-4 w-4 text-[#E5B24C]" />
              <span>
                You have <strong className="font-mono text-[#E5B24C]">{escrowGold.toLocaleString()}g</strong> waiting from completed shard sales!
              </span>
            </div>
            <button
              onClick={props.onClaimEscrow}
              className="hud-btn whitespace-nowrap shrink-0 rounded px-3 py-1 text-xs font-semibold text-[#4ADE80]"
            >
              Claim Gold
            </button>
          </div>
        )}

        {/* Navigation Tabs */}
        <div className="grid grid-cols-3 gap-1.5 border-b border-white/10 bg-[#11151f] px-5 py-2">
          <button
            onClick={() => setTab('BROWSE')}
            className={`flex items-center justify-center gap-1.5 rounded py-1.5 text-xs font-semibold ${
              tab === 'BROWSE' ? 'bg-[#E5B24C]/20 text-[#E5B24C] border border-[#E5B24C]/40' : 'text-[#9BA3B4] hover:bg-white/5'
            }`}
          >
            <Search className="h-3.5 w-3.5" /> Browse Exchange ({listings.length})
          </button>
          <button
            onClick={() => setTab('SELL')}
            className={`flex items-center justify-center gap-1.5 rounded py-1.5 text-xs font-semibold ${
              tab === 'SELL' ? 'bg-[#E5B24C]/20 text-[#E5B24C] border border-[#E5B24C]/40' : 'text-[#9BA3B4] hover:bg-white/5'
            }`}
          >
            <Tag className="h-3.5 w-3.5" /> List Item for Sale
          </button>
          <button
            onClick={() => setTab('HISTORY')}
            className={`flex items-center justify-center gap-1.5 rounded py-1.5 text-xs font-semibold ${
              tab === 'HISTORY' ? 'bg-[#E5B24C]/20 text-[#E5B24C] border border-[#E5B24C]/40' : 'text-[#9BA3B4] hover:bg-white/5'
            }`}
          >
            <History className="h-3.5 w-3.5" /> Direct Trade &amp; Sales
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-3">
          {!props.connected && (
            <div className="rounded-lg border border-amber-400/35 bg-amber-950/30 px-3 py-2 text-xs text-amber-200">
              Sign in with Google or connect to a live shard server to post, buy, and claim Marketplace listings.
            </div>
          )}

          {tab === 'BROWSE' && (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-[#9BA3B4]" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search item, seller, or rarity..."
                    className="w-full rounded border border-white/15 bg-[#141925] py-1.5 pl-8 pr-3 text-xs text-[#F4EFE2] outline-none focus:border-[#E5B24C]"
                  />
                </div>
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="rounded border border-white/15 bg-[#141925] px-2.5 py-1.5 text-xs text-[#F4EFE2] outline-none focus:border-[#E5B24C]"
                >
                  <option value="ALL">All Categories</option>
                  <option value="WEAPON">Weapons</option>
                  <option value="ARMOR">Armor &amp; Shields</option>
                  <option value="MATERIAL">Materials &amp; Herbs</option>
                  <option value="CONSUMABLE">Consumables</option>
                  <option value="SCROLL">Scrolls &amp; Tomes</option>
                  <option value="TOOL">Tools</option>
                </select>
              </div>

              {filteredListings.length === 0 ? (
                <div className="rounded-lg border border-dashed border-white/10 py-10 text-center text-xs text-[#9BA3B4]">
                  No player listings match your filter yet. Switch to <strong>List Item for Sale</strong> to post goods for other players!
                </div>
              ) : (
                <div className="space-y-2">
                  {filteredListings.map((l) => {
                    const isMine =
                      (props.selfId ? l.sellerId === props.selfId : false) ||
                      l.sellerName.trim().toLowerCase() === myNameLower;
                    return (
                      <div
                        key={l.id}
                        className="flex items-center justify-between gap-3 rounded-lg border border-white/10 bg-[#141925] px-3.5 py-2.5"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="truncate text-sm font-semibold text-[#F4EFE2]">
                              {l.item.quantity > 1 ? `${l.item.quantity}x ` : ''}{l.item.name}
                            </span>
                            <span className="text-[10px] font-mono text-[#9BA3B4]">{l.item.rarity}</span>
                          </div>
                          <div className="mt-0.5 truncate text-[11px] text-[#9BA3B4] tabular-nums">
                            Seller: <span className="text-[#F4EFE2]">{l.sellerName}</span> · {l.item.kind}
                            {l.item.weaponStats
                              ? ` · DMG ${l.item.weaponStats.baseDamageMin}-${l.item.weaponStats.baseDamageMax} · Spd ${computeEffectiveWeaponStats(l.item).effectiveSwingSpeedSec}s${l.item.weaponStats.isRanged ? ` · Rng ${computeEffectiveWeaponStats(l.item).range}m` : ''}`
                              : l.item.powerBonus > 0
                                ? ` · +${l.item.powerBonus} Pwr`
                                : ''}
                          </div>
                          {l.item.mods && l.item.mods.length > 0 && (
                            <div className="mt-0.5 truncate text-[10px] font-mono text-[#7DD3FC]">
                              {l.item.mods.map((m) => formatModValue(m)).join(' · ')}
                            </div>
                          )}
                        </div>
                        <div className="flex shrink-0 items-center gap-3">
                          <span className="font-mono text-sm font-bold text-[#E5B24C]">
                            {l.unitPrice.toLocaleString()}g
                          </span>
                          {isMine ? (
                            <button
                              onClick={() => props.onCancelListing(l.id)}
                              className="hud-btn whitespace-nowrap rounded px-3 py-1.5 text-xs text-[#fca5a5]"
                            >
                              Cancel
                            </button>
                          ) : (
                            <button
                              onClick={() => props.onBuyListing(l.id)}
                              disabled={profile.gold < l.unitPrice}
                              className="hud-btn whitespace-nowrap rounded px-3 py-1.5 text-xs font-semibold text-[#4ADE80]"
                            >
                              Buy Now
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {tab === 'SELL' && (
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <div className="text-xs font-semibold text-[#E5B24C]">1. Choose Unequipped Pack Item</div>
                <div className="max-h-72 space-y-1 overflow-y-auto pr-1">
                  {sellableItems.length === 0 ? (
                    <div className="text-xs text-[#9BA3B4]">Your pack has no unequipped items to list.</div>
                  ) : (
                    sellableItems.map((item) => {
                      const active = selectedItem?.id === item.id;
                      return (
                        <button
                          key={item.id}
                          onClick={() => {
                            setSelectedSellId(item.id);
                            setSellQty(1);
                            setSellPrice(Math.max(10, item.goldValue * 2));
                          }}
                          className={`flex w-full items-center justify-between rounded border px-2.5 py-2 text-left text-xs ${
                            active
                              ? 'border-[#E5B24C] bg-[#E5B24C]/15 text-[#F4EFE2]'
                              : 'border-white/10 bg-[#141925] text-[#B3AB99] hover:border-white/25'
                          }`}
                        >
                          <span className="truncate font-medium">
                            {item.quantity > 1 ? `${item.quantity}x ` : ''}{item.name}
                          </span>
                          <span className="ml-2 shrink-0 font-mono text-[10.5px] text-[#9BA3B4]">
                            {item.rarity}
                          </span>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>

              <div className="rounded-lg border border-[#b08e52]/30 bg-[#141925] p-4 space-y-3 h-fit">
                <div className="text-xs font-semibold text-[#E5B24C]">2. Listing Terms</div>
                {selectedItem ? (
                  <>
                    <div>
                      <div className="text-sm font-bold text-[#F4EFE2]">{selectedItem.name}</div>
                      <div className="text-[11px] text-[#9BA3B4]">{selectedItem.description}</div>
                      {selectedItem.weaponStats && (
                        <div className="mt-1 text-[10.5px] font-mono text-[#E5B24C] tabular-nums">
                          DMG {selectedItem.weaponStats.baseDamageMin}-{selectedItem.weaponStats.baseDamageMax} · Spd {computeEffectiveWeaponStats(selectedItem).effectiveSwingSpeedSec}s{selectedItem.weaponStats.isRanged ? ` · Rng ${computeEffectiveWeaponStats(selectedItem).range}m` : ''}
                        </div>
                      )}
                      {selectedItem.mods && selectedItem.mods.length > 0 && (
                        <div className="mt-1 flex flex-wrap gap-x-2.5 gap-y-0.5 text-[10px] font-mono text-[#7DD3FC]">
                          {selectedItem.mods.map((m, idx) => (
                            <span key={`${m.modId}_${idx}`}>{formatModValue(m)}</span>
                          ))}
                        </div>
                      )}
                    </div>
                    {selectedItem.quantity > 1 && (
                      <div>
                        <label className="mb-1 block text-[11px] text-[#9BA3B4]">
                          Quantity (1 – {selectedItem.quantity})
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={selectedItem.quantity}
                          value={sellQty}
                          onChange={(e) =>
                            setSellQty(Math.max(1, Math.min(selectedItem.quantity, Number(e.target.value) || 1)))
                          }
                          className="w-full rounded border border-white/15 bg-[#0d1017] px-3 py-1.5 font-mono text-xs text-[#F4EFE2]"
                        />
                      </div>
                    )}
                    <div>
                      <label className="mb-1 block text-[11px] text-[#9BA3B4]">Asking Price (Gold)</label>
                      <input
                        type="number"
                        min={1}
                        max={9999999}
                        value={sellPrice}
                        onChange={(e) => setSellPrice(Math.max(1, Number(e.target.value) || 1))}
                        className="w-full rounded border border-white/15 bg-[#0d1017] px-3 py-1.5 font-mono text-xs text-[#E5B24C]"
                      />
                    </div>
                    <button
                      onClick={handleSubmitListing}
                      disabled={!props.connected}
                      className="hud-btn w-full rounded py-2 text-xs font-bold text-[#E5B24C]"
                    >
                      Post Listing on Shard Market
                    </button>
                  </>
                ) : (
                  <div className="text-xs text-[#9BA3B4]">Select an item to set its price.</div>
                )}
              </div>
            </div>
          )}

          {tab === 'HISTORY' && (
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <div className="text-xs font-semibold text-[#E5B24C]">Online Adventurers (Direct P2P Trade)</div>
                {props.onlinePlayers.filter((p) => p.id !== props.selfId).length === 0 ? (
                  <div className="rounded border border-dashed border-white/10 py-6 text-center text-xs text-[#9BA3B4]">
                    No other players currently in this shard.
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    {props.onlinePlayers
                      .filter((p) => p.id !== props.selfId)
                      .map((p) => (
                        <div
                          key={p.id}
                          className="flex items-center justify-between gap-2 rounded border border-white/10 bg-[#141925] px-3 py-2"
                        >
                          <div className="min-w-0">
                            <div className="truncate text-xs font-semibold text-[#F4EFE2]">{p.name}</div>
                            <div className="text-[10px] text-[#9BA3B4]">
                              {p.zone} · {p.title}
                            </div>
                          </div>
                          <button
                            onClick={() => {
                              props.onRequestDirectTrade(p.id);
                              props.onClose();
                            }}
                            className="hud-btn flex items-center gap-1 whitespace-nowrap shrink-0 rounded px-2.5 py-1 text-[11px] text-[#E5B24C]"
                          >
                            <ArrowLeftRight className="h-3 w-3" /> Trade
                          </button>
                        </div>
                      ))}
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <div className="text-xs font-semibold text-[#E5B24C]">Recent Shard Market Sales</div>
                {history.length === 0 ? (
                  <div className="rounded border border-dashed border-white/10 py-6 text-center text-xs text-[#9BA3B4]">
                    No market sales recorded on this shard yet.
                  </div>
                ) : (
                  <div className="space-y-1.5 max-h-72 overflow-y-auto pr-1">
                    {history.map((s) => (
                      <div key={s.id} className="rounded border border-white/10 bg-[#141925] px-3 py-2 text-xs">
                        <div className="flex items-center justify-between font-semibold text-[#F4EFE2]">
                          <span>
                            {s.quantity > 1 ? `${s.quantity}x ` : ''}{s.itemName}
                          </span>
                          <span className="font-mono text-[#E5B24C]">{s.price.toLocaleString()}g</span>
                        </div>
                        <div className="text-[10px] text-[#9BA3B4]">
                          {s.sellerName} → {s.buyerName}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
