import { useState } from 'react';
import {
  Archive,
  Droplets,
  Flame,
  Hammer,
  Home,
  Sprout,
  Sparkles,
  X,
} from 'lucide-react';
import type { AdventurerProfile, InventoryItem } from '../shared/britannia';
import {
  CROPS,
  HOMESTEAD_FURNITURE_CATALOG,
  HOMESTEAD_TIERS,
  type CropId,
  type HomesteadState,
  type WeatherKind,
} from '../shared/homestead';
import { HOMESTEAD_HOUSE_STYLES, type HomesteadHouseStyle } from '../shared/assetPlaces';

interface HomesteadDrawerProps {
  profile: AdventurerProfile;
  homestead: HomesteadState;
  inHomesteadZone: boolean;
  weatherKind: WeatherKind;
  onClose: () => void;
  onToggleZone: () => void;
  onPlantCrop: (plotIndex: number, cropId: CropId, buySeedIfMissing: boolean) => void;
  onWaterPlot: (plotIndex: number) => void;
  onWaterAll: () => void;
  onHarvestPlot: (plotIndex: number) => void;
  onHarvestAll: () => void;
  onBuySeed: (cropId: CropId) => void;
  onUpgradeHomestead: () => void;
  onBuildFurniture: (furnitureId: string) => void;
  onSelectHouseStyle?: (style: HomesteadHouseStyle) => void;
  onMoveFurniture?: (furnitureId: string, dx: number, dz: number, dRot: number) => void;
  onStashDeposit: (itemId: string) => void;
  onStashWithdraw: (itemId: string) => void;
}

export function HomesteadDrawer(props: HomesteadDrawerProps) {
  const { profile, homestead } = props;
  const [tab, setTab] = useState<'FARM' | 'BUILD' | 'STASH'>('FARM');
  const [selectedCrop, setSelectedCrop] = useState<CropId>('wheat');

  const tierDef = HOMESTEAD_TIERS[homestead.tier - 1];
  const nextTierDef = homestead.tier < 3 ? HOMESTEAD_TIERS[homestead.tier] : null;
  const isRaining = props.weatherKind === 'RAIN' || props.weatherKind === 'STORM';

  const countTemplate = (tplId: string) =>
    profile.inventory
      .filter((i) => i.templateId === tplId)
      .reduce((acc, i) => acc + i.quantity, 0);

  const timberCount = countTemplate('oak_wood');
  const oreCount = countTemplate('iron_ore');

  const equippedIds = new Set(Object.values(profile.equipment).filter(Boolean));
  const packDepositable: InventoryItem[] = profile.inventory.filter((i) => !equippedIds.has(i.id));

  const ripeCount = homestead.plots
    .slice(0, tierDef.plotCount)
    .filter((p) => p.cropId && p.stage === 'RIPE').length;

  return (
    <div className="hud-panel pointer-events-auto flex h-full w-full max-w-[460px] flex-col rounded-xl border border-[#b08e52]/40 bg-[#0d1017] text-[#F4EFE2] shadow-2xl">
      <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#E5B24C]/40 bg-[#1a1f2b] text-[#E5B24C]">
            <Home className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <h2 className="truncate font-serif text-sm font-bold tracking-wide text-[#E5B24C]">
              {homestead.name}
            </h2>
            <p className="truncate text-[10.5px] text-[#9BA3B4]">
              Tier {homestead.tier} · {tierDef.name} · {homestead.totalHarvested} harvested
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            onClick={props.onToggleZone}
            className="hud-btn whitespace-nowrap shrink-0 rounded px-2.5 py-1 text-[11px] font-semibold text-[#E5B24C]"
          >
            {props.inHomesteadZone ? 'Exit Estate' : 'Enter 3D Estate'}
          </button>
          <button
            onClick={props.onClose}
            className="rounded p-1 text-[#9BA3B4] hover:bg-white/10 hover:text-white"
            aria-label="Close homestead"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Weather / Hearth Aura summary */}
      <div className="flex items-center justify-between gap-2 border-b border-white/10 bg-[#131822] px-4 py-2 text-[11px]">
        <div className="flex items-center gap-1.5 text-[#F4EFE2]">
          <Flame className="h-3.5 w-3.5 text-[#fb923c]" />
          <span>{tierDef.restBonusLabel}</span>
        </div>
        {isRaining && (
          <span className="flex items-center gap-1 text-[10.5px] font-medium text-[#38BDF8]">
            <Droplets className="h-3.5 w-3.5" /> Rain auto-watering
          </span>
        )}
      </div>

      {/* Tabs */}
      <div className="grid grid-cols-3 gap-1 border-b border-white/10 bg-[#11151f] p-1.5">
        <button
          onClick={() => setTab('FARM')}
          className={`flex items-center justify-center gap-1.5 rounded py-1.5 text-xs font-semibold transition ${
            tab === 'FARM' ? 'bg-[#E5B24C]/20 text-[#E5B24C] border border-[#E5B24C]/40' : 'text-[#9BA3B4] hover:bg-white/5'
          }`}
        >
          <Sprout className="h-3.5 w-3.5" /> Farm Plots
        </button>
        <button
          onClick={() => setTab('BUILD')}
          className={`flex items-center justify-center gap-1.5 rounded py-1.5 text-xs font-semibold transition ${
            tab === 'BUILD' ? 'bg-[#E5B24C]/20 text-[#E5B24C] border border-[#E5B24C]/40' : 'text-[#9BA3B4] hover:bg-white/5'
          }`}
        >
          <Hammer className="h-3.5 w-3.5" /> Estate &amp; Craft
        </button>
        <button
          onClick={() => setTab('STASH')}
          className={`flex items-center justify-center gap-1.5 rounded py-1.5 text-xs font-semibold transition ${
            tab === 'STASH' ? 'bg-[#E5B24C]/20 text-[#E5B24C] border border-[#E5B24C]/40' : 'text-[#9BA3B4] hover:bg-white/5'
          }`}
        >
          <Archive className="h-3.5 w-3.5" /> Vault ({homestead.stash.length}/{tierDef.stashCapacity})
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-3.5 space-y-3">
        {tab === 'FARM' && (
          <>
            {/* Active seed selector */}
            <div className="rounded-lg border border-white/10 bg-[#141925] p-2.5 space-y-2">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-semibold text-[#E5B24C]">Select Crop to Plant</span>
                <span className="font-mono text-[#9BA3B4]">Gold: {profile.gold.toLocaleString()}g</span>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {(Object.keys(CROPS) as CropId[]).map((cid) => {
                  const def = CROPS[cid];
                  const ownedSeeds = countTemplate(def.seedTemplateId);
                  const active = selectedCrop === cid;
                  return (
                    <button
                      key={cid}
                      onClick={() => setSelectedCrop(cid)}
                      className={`flex items-center justify-between rounded border px-2 py-1.5 text-left transition ${
                        active
                          ? 'border-[#E5B24C] bg-[#E5B24C]/15 text-[#F4EFE2]'
                          : 'border-white/10 bg-[#0d1017] text-[#B3AB99] hover:border-white/25'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="truncate text-[11px] font-semibold" style={{ color: def.color }}>
                          {def.name}
                        </div>
                        <div className="text-[9.5px] text-[#9BA3B4]">
                          {def.growSec}s · ×{def.yieldQty} yield
                        </div>
                      </div>
                      <span className="ml-1 shrink-0 font-mono text-[10px] text-[#E5B24C]">
                        {ownedSeeds > 0 ? `${ownedSeeds} bag` : `${def.seedPrice}g`}
                      </span>
                    </button>
                  );
                })}
              </div>
              <div className="flex items-center justify-between gap-2 pt-0.5 text-[10px] text-[#9BA3B4]">
                <span className="truncate">{CROPS[selectedCrop].description}</span>
                <button
                  onClick={() => props.onBuySeed(selectedCrop)}
                  disabled={profile.gold < CROPS[selectedCrop].seedPrice}
                  className="hud-btn whitespace-nowrap shrink-0 rounded px-2 py-1 text-[10px] font-semibold text-[#E5B24C]"
                >
                  Buy Seed ({CROPS[selectedCrop].seedPrice}g)
                </button>
              </div>
            </div>

            {/* Bulk actions */}
            <div className="flex gap-2">
              <button
                onClick={props.onWaterAll}
                className="hud-btn flex flex-1 items-center justify-center gap-1.5 rounded py-1.5 text-[11px] text-[#38BDF8]"
              >
                <Droplets className="h-3.5 w-3.5" /> Water All Plots
              </button>
              <button
                onClick={props.onHarvestAll}
                disabled={ripeCount === 0}
                className="hud-btn flex flex-1 items-center justify-center gap-1.5 rounded py-1.5 text-[11px] text-[#4ADE80]"
              >
                <Sparkles className="h-3.5 w-3.5" /> Harvest Ripe ({ripeCount})
              </button>
            </div>

            {/* 9 Plots Grid */}
            <div className="grid grid-cols-3 gap-2">
              {homestead.plots.map((plot, idx) => {
                const unlocked = idx < tierDef.plotCount;
                const def = plot.cropId ? CROPS[plot.cropId] : null;
                const pct = def ? Math.min(100, Math.round((plot.progressSec / def.growSec) * 100)) : 0;
                return (
                  <div
                    key={idx}
                    className={`flex flex-col justify-between rounded-lg border p-2 ${
                      !unlocked
                        ? 'border-white/5 bg-[#0a0c12] opacity-55'
                        : plot.stage === 'RIPE'
                          ? 'border-[#4ADE80]/60 bg-[#13241c]'
                          : 'border-white/10 bg-[#151a26]'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[10px] text-[#9BA3B4]">
                      <span>Bed #{idx + 1}</span>
                      {unlocked && plot.cropId && (
                        <span className={plot.watered ? 'text-[#38BDF8]' : 'text-[#fbbf24]'}>
                          {plot.watered ? 'Wet' : 'Dry'}
                        </span>
                      )}
                    </div>
                    {!unlocked ? (
                      <div className="my-3 text-center text-[10px] text-[#7c8496]">
                        {idx < 6 ? 'Tier 2 Manor' : 'Tier 3 Estate'}
                      </div>
                    ) : !def ? (
                      <button
                        onClick={() => props.onPlantCrop(idx, selectedCrop, true)}
                        className="my-2 rounded border border-dashed border-[#E5B24C]/40 py-2.5 text-[10.5px] font-semibold text-[#E5B24C] hover:bg-[#E5B24C]/10"
                      >
                        + Plant
                      </button>
                    ) : (
                      <div className="my-1.5 space-y-1">
                        <div className="truncate text-[10.5px] font-semibold" style={{ color: def.color }}>
                          {def.name}
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-black/50">
                          <div
                            className="h-full transition-all"
                            style={{ width: `${pct}%`, backgroundColor: plot.stage === 'RIPE' ? '#4ADE80' : def.color }}
                          />
                        </div>
                        <div className="flex justify-between text-[9.5px] text-[#9BA3B4]">
                          <span>{plot.stage}</span>
                          <span>{pct}%</span>
                        </div>
                      </div>
                    )}
                    {unlocked && def && (
                      plot.stage === 'RIPE' ? (
                        <button
                          onClick={() => props.onHarvestPlot(idx)}
                          className="rounded bg-[#22c55e]/20 border border-[#4ADE80]/50 py-1 text-[10px] font-bold text-[#4ADE80] hover:bg-[#22c55e]/30"
                        >
                          Harvest ×{def.yieldQty}
                        </button>
                      ) : (
                        <button
                          onClick={() => props.onWaterPlot(idx)}
                          disabled={plot.watered}
                          className="rounded border border-white/10 bg-white/5 py-1 text-[10px] text-[#38BDF8] disabled:opacity-40"
                        >
                          {plot.watered ? 'Growing…' : 'Water'}
                        </button>
                      )
                    )}
                  </div>
                );
              })}
            </div>
          </>
        )}

        {tab === 'BUILD' && (
          <>
            <div className="rounded-lg border border-[#b08e52]/35 bg-[#141925] p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-xs text-[#E5B24C]">Homestead Charter &amp; Expansion</span>
                <span className="font-mono text-[10.5px] text-[#9BA3B4]">
                  Timber {timberCount} · Ore {oreCount}
                </span>
              </div>
              {nextTierDef ? (
                <div className="space-y-2">
                  <div className="text-[11px] text-[#F4EFE2]">
                    Next: <strong>Tier {nextTierDef.tier} — {nextTierDef.name}</strong>
                  </div>
                  <div className="text-[10.5px] text-[#9BA3B4]">{nextTierDef.restBonusLabel}</div>
                  <div className="flex items-center justify-between text-[10.5px] font-mono text-[#E5B24C]">
                    <span>
                      Cost: {nextTierDef.upgradeGold}g · {nextTierDef.upgradeTimber} Oak Timber · {nextTierDef.upgradeOre} Iron Ore
                    </span>
                  </div>
                  <button
                    onClick={props.onUpgradeHomestead}
                    disabled={
                      profile.gold < nextTierDef.upgradeGold ||
                      timberCount < nextTierDef.upgradeTimber ||
                      oreCount < nextTierDef.upgradeOre
                    }
                    className="hud-btn w-full rounded py-1.5 text-xs font-semibold text-[#E5B24C]"
                  >
                    Upgrade Estate to Tier {nextTierDef.tier}
                  </button>
                </div>
              ) : (
                <div className="text-[11px] text-[#4ADE80]">
                  Grand Britannia Estate complete — all 9 garden plots &amp; 50 vault slots unlocked!
                </div>
              )}
            </div>

            {/* 3D House Architecture Selector */}
            <div className="rounded-lg border border-[#b08e52]/35 bg-[#141925] p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-xs text-[#E5B24C]">3D House Architecture Style</span>
                <span className="text-[10px] text-[#9BA3B4]">Live in 3D Estate</span>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {HOMESTEAD_HOUSE_STYLES.map((style) => {
                  const active = (homestead.houseStyle || 'COTTAGE') === style.id;
                  return (
                    <button
                      key={style.id}
                      type="button"
                      onClick={() => props.onSelectHouseStyle?.(style.id)}
                      className={`rounded border px-2.5 py-2 text-left transition ${
                        active
                          ? 'border-[#E5B24C] bg-[#E5B24C]/15 text-[#F4EFE2]'
                          : 'border-white/10 bg-[#0d1017] text-[#B3AB99] hover:border-white/25'
                      }`}
                    >
                      <div className="text-[11px] font-semibold text-[#E5B24C]">{style.label}</div>
                      <div className="text-[9.5px] leading-snug text-[#9BA3B4]">{style.note}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-semibold text-[#E5B24C]">Courtyard Furniture &amp; Stations</div>
              {HOMESTEAD_FURNITURE_CATALOG.map((item) => {
                const placedItem = homestead.furniture.find(
                  (f) => f.id === item.id || f.templateId === item.templateId,
                );
                const placed = Boolean(placedItem);
                const canAfford =
                  profile.gold >= item.goldCost &&
                  timberCount >= item.timberCost &&
                  oreCount >= item.oreCost;
                return (
                  <div
                    key={item.id}
                    className="space-y-1.5 rounded-lg border border-white/10 bg-[#141925] px-3 py-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-[#F4EFE2]">{item.name}</div>
                        <div className="text-[10px] text-[#9BA3B4]">{item.description}</div>
                        <div className="mt-0.5 font-mono text-[10px] text-[#E5B24C]">
                          {item.goldCost}g
                          {item.timberCost > 0 ? ` · ${item.timberCost} Timber` : ''}
                          {item.oreCost > 0 ? ` · ${item.oreCost} Ore` : ''}
                        </div>
                      </div>
                      <button
                        onClick={() => props.onBuildFurniture(item.id)}
                        disabled={placed || !canAfford}
                        className="hud-btn whitespace-nowrap shrink-0 rounded px-2.5 py-1.5 text-[10.5px] font-semibold"
                      >
                        {placed ? 'Placed' : 'Build'}
                      </button>
                    </div>
                    {placedItem && props.onMoveFurniture && (
                      <div className="flex flex-wrap items-center justify-between gap-1 border-t border-white/10 pt-1.5 text-[10px]">
                        <span className="font-mono text-[#9BA3B4] tabular-nums">
                          Pos ({placedItem.x.toFixed(1)}, {placedItem.z.toFixed(1)})
                        </span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => props.onMoveFurniture?.(placedItem.id, -0.6, 0, 0)}
                            title="Move West"
                            className="hud-btn rounded px-2 py-0.5 font-mono text-[10px]"
                          >
                            ←
                          </button>
                          <button
                            type="button"
                            onClick={() => props.onMoveFurniture?.(placedItem.id, 0, -0.6, 0)}
                            title="Move North"
                            className="hud-btn rounded px-2 py-0.5 font-mono text-[10px]"
                          >
                            ↑
                          </button>
                          <button
                            type="button"
                            onClick={() => props.onMoveFurniture?.(placedItem.id, 0, 0.6, 0)}
                            title="Move South"
                            className="hud-btn rounded px-2 py-0.5 font-mono text-[10px]"
                          >
                            ↓
                          </button>
                          <button
                            type="button"
                            onClick={() => props.onMoveFurniture?.(placedItem.id, 0.6, 0, 0)}
                            title="Move East"
                            className="hud-btn rounded px-2 py-0.5 font-mono text-[10px]"
                          >
                            →
                          </button>
                          <button
                            type="button"
                            onClick={() => props.onMoveFurniture?.(placedItem.id, 0, 0, Math.PI / 4)}
                            title="Rotate 45°"
                            className="hud-btn rounded px-2 py-0.5 font-mono text-[10px] text-[#E5B24C]"
                          >
                            ↻
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </>
        )}

        {tab === 'STASH' && (
          <>
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-semibold text-[#E5B24C]">
                <span>Stored in Vault Chest</span>
                <span className="font-mono text-[10.5px] text-[#9BA3B4]">
                  {homestead.stash.length} / {tierDef.stashCapacity}
                </span>
              </div>
              {homestead.stash.length === 0 ? (
                <div className="rounded border border-dashed border-white/10 py-4 text-center text-[11px] text-[#9BA3B4]">
                  Vault chest is empty. Deposit items from your pack below.
                </div>
              ) : (
                <div className="space-y-1 max-h-48 overflow-y-auto pr-1">
                  {homestead.stash.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-2 rounded border border-white/10 bg-[#141925] px-2.5 py-1.5"
                    >
                      <div className="min-w-0">
                        <div className="truncate text-[11px] font-semibold text-[#F4EFE2]">
                          {item.quantity > 1 ? `${item.quantity}x ` : ''}{item.name}
                        </div>
                        <div className="text-[9.5px] text-[#9BA3B4]">{item.rarity}</div>
                      </div>
                      <button
                        onClick={() => props.onStashWithdraw(item.id)}
                        className="hud-btn whitespace-nowrap shrink-0 rounded px-2 py-1 text-[10px] text-[#4ADE80]"
                      >
                        Withdraw
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-1.5 pt-2 border-t border-white/10">
              <div className="text-xs font-semibold text-[#E5B24C]">Deposit from Adventurer Pack</div>
              <div className="space-y-1 max-h-56 overflow-y-auto pr-1">
                {packDepositable.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-2 rounded border border-white/10 bg-[#11151d] px-2.5 py-1.5"
                  >
                    <div className="min-w-0">
                      <div className="truncate text-[11px] font-medium text-[#F4EFE2]">
                        {item.quantity > 1 ? `${item.quantity}x ` : ''}{item.name}
                      </div>
                      <div className="text-[9.5px] text-[#9BA3B4]">{item.kind} · {item.rarity}</div>
                    </div>
                    <button
                      onClick={() => props.onStashDeposit(item.id)}
                      disabled={homestead.stash.length >= tierDef.stashCapacity}
                      className="hud-btn whitespace-nowrap shrink-0 rounded px-2 py-1 text-[10px] text-[#E5B24C]"
                    >
                      Deposit
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
