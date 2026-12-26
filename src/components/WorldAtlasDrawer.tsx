import { useMemo, useState, type MouseEvent } from 'react';
import {
  Anchor,
  Compass,
  Crosshair,
  Home,
  MapPin,
  Move,
  Plus,
  Shuffle,
  Skull,
  Trash2,
  Trophy,
  X,
} from 'lucide-react';
import type { ZoneId } from '../shared/dungeon';
import {
  OVERWORLD_CAMPSITES,
  OVERWORLD_SHRINES,
  OVERWORLD_STEEP_HILLS,
  WORLD_TOWNS,
  getTownDef,
  mapToWorldCoords,
  nearestTownForCoords,
  regionFromMapCoords,
  worldToMapCoords,
  type CustomWorldSpawn,
  type DungeonSiteId,
  type DungeonSiteState,
  type SpawnArchetype,
  type TownId,
} from '../shared/world';

interface WorldAtlasDrawerProps {
  zone: ZoneId;
  playerPos: { x: number; z: number };
  currentTownId: TownId;
  homeTownId: TownId;
  activeDungeonId: DungeonSiteId;
  dungeonSites: DungeonSiteState[];
  worldSpawns: CustomWorldSpawn[];
  onTravelTown: (townId: TownId) => void;
  onWalkToCoords?: (worldX: number, worldZ: number) => void;
  onSetHomeTown: (townId: TownId) => void;
  onEnterDungeon: (dungeonId: DungeonSiteId) => void;
  onMoveDungeon: (dungeonId: DungeonSiteId, mapX: number, mapY: number) => void;
  onScatterDungeons: () => void;
  onCreateSpawn: (payload: {
    scope: 'TOWN' | 'DUNGEON';
    locationId: string;
    archetype: SpawnArchetype;
    mapX: number;
    mapY: number;
    worldX: number;
    worldZ: number;
    label: string;
  }) => void;
  onRemoveSpawn: (spawnId: string) => void;
  onOpenLeaderboard?: () => void;
  onClose: () => void;
}

type AtlasMode = 'EXPLORE' | 'MOVE_DUNGEON' | 'CREATE_SPAWN';

const ARCHETYPE_OPTIONS: { id: SpawnArchetype; label: string; defaultName: string }[] = [
  { id: 'SKELETON', label: 'Skeleton', defaultName: 'Border Skeleton' },
  { id: 'SPIDER', label: 'Spider', defaultName: 'Thicket Spider' },
  { id: 'CULTIST', label: 'Cultist', defaultName: 'Shade Acolyte' },
  { id: 'GOLEM', label: 'Golem', defaultName: 'Crag Sentinel' },
  { id: 'BANDIT', label: 'Bandit', defaultName: 'Crimson Brigand' },
  { id: 'WRAITH', label: 'Wraith', defaultName: 'Hollow Wraith' },
];

export function WorldAtlasDrawer({
  zone,
  playerPos,
  currentTownId,
  homeTownId,
  activeDungeonId,
  dungeonSites,
  worldSpawns,
  onTravelTown,
  onWalkToCoords,
  onSetHomeTown,
  onEnterDungeon,
  onMoveDungeon,
  onScatterDungeons,
  onCreateSpawn,
  onRemoveSpawn,
  onOpenLeaderboard,
  onClose,
}: WorldAtlasDrawerProps) {
  const [mode, setMode] = useState<AtlasMode>('EXPLORE');
  const [selectedTownId, setSelectedTownId] = useState<TownId>(currentTownId);
  const [selectedDungeonId, setSelectedDungeonId] = useState<DungeonSiteId>(activeDungeonId);
  const [inspectedKind, setInspectedKind] = useState<'TOWN' | 'DUNGEON'>(
    zone === 'DUNGEON' ? 'DUNGEON' : 'TOWN',
  );

  // Spawn creator settings
  const [spawnScope, setSpawnScope] = useState<'TOWN' | 'DUNGEON'>('TOWN');
  const [spawnArchetype, setSpawnArchetype] = useState<SpawnArchetype>('SKELETON');
  const [spawnLabel, setSpawnLabel] = useState('');

  const selectedTown = useMemo(() => getTownDef(selectedTownId), [selectedTownId]);
  const selectedDungeon = useMemo(
    () => dungeonSites.find((d) => d.id === selectedDungeonId) ?? dungeonSites[0],
    [dungeonSites, selectedDungeonId],
  );
  const playerMapPos = useMemo(() => worldToMapCoords(playerPos.x, playerPos.z), [playerPos.x, playerPos.z]);

  const handleMapClick = (e: MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const mapX = Math.max(2, Math.min(98, Number((((e.clientX - rect.left) / rect.width) * 100).toFixed(1))));
    const mapY = Math.max(4, Math.min(97, Number((((e.clientY - rect.top) / rect.height) * 100).toFixed(1))));

    if (mode === 'MOVE_DUNGEON' && selectedDungeon) {
      onMoveDungeon(selectedDungeon.id, mapX, mapY);
      return;
    }

    if (mode === 'CREATE_SPAWN') {
      const archMeta = ARCHETYPE_OPTIONS.find((a) => a.id === spawnArchetype) ?? ARCHETYPE_OPTIONS[0];
      const finalLabel = spawnLabel.trim() || archMeta.defaultName;

      if (spawnScope === 'TOWN') {
        const nearest = nearestTownForCoords(mapX, mapY);
        const world = mapToWorldCoords(mapX, mapY);
        setSelectedTownId(nearest.id);
        setInspectedKind('TOWN');
        onCreateSpawn({
          scope: 'TOWN',
          locationId: 'overworld',
          archetype: spawnArchetype,
          mapX,
          mapY,
          worldX: world.x,
          worldZ: world.z,
          label: finalLabel,
        });
      } else if (selectedDungeon) {
        const angle = Math.atan2(mapY - selectedDungeon.mapY, mapX - selectedDungeon.mapX);
        const worldX = Number((Math.cos(angle) * 7.5).toFixed(1));
        const worldZ = Number((Math.sin(angle) * 7.5).toFixed(1));
        onCreateSpawn({
          scope: 'DUNGEON',
          locationId: selectedDungeon.id,
          archetype: spawnArchetype,
          mapX,
          mapY,
          worldX,
          worldZ,
          label: finalLabel,
        });
      }
      return;
    }

    if (mode === 'EXPLORE' && onWalkToCoords) {
      const world = mapToWorldCoords(mapX, mapY);
      onWalkToCoords(world.x, world.z);
    }
  };

  return (
    <div className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-black/65 p-2 sm:p-5">
      <div className="hud-panel hud-drawer-enter flex max-h-[94vh] w-full max-w-[1040px] flex-col overflow-hidden rounded-2xl text-[#F4EFE2]">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-4 py-3">
          <div>
            <h2 className="font-display text-lg font-semibold tracking-wide text-[#F4EFE2]">
              Watershed Atlas · Britannia
            </h2>
            <p className="text-xs text-[#B3AB99]">
              Seamless Open World · 12 Towns · 6 Movable Dungeons · Custom Spawns
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setMode('EXPLORE')}
              className={`hud-btn flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs whitespace-nowrap shrink-0 ${
                mode === 'EXPLORE' ? 'border-[#E5B24C] bg-[#2a2419] text-[#E5B24C]' : ''
              }`}
            >
              <Compass className="h-3.5 w-3.5" />
              <span>Explore & Travel</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('MOVE_DUNGEON')}
              className={`hud-btn flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs whitespace-nowrap shrink-0 ${
                mode === 'MOVE_DUNGEON' ? 'border-[#E5B24C] bg-[#2a2419] text-[#E5B24C]' : ''
              }`}
            >
              <Move className="h-3.5 w-3.5" />
              <span>Move Dungeons</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('CREATE_SPAWN')}
              className={`hud-btn flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs whitespace-nowrap shrink-0 ${
                mode === 'CREATE_SPAWN' ? 'border-[#E5B24C] bg-[#2a2419] text-[#E5B24C]' : ''
              }`}
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Place Spawns</span>
            </button>
            <button
              type="button"
              onClick={onScatterDungeons}
              title="Randomly relocate all 6 dungeons across Orveth, Halden, Selvara, and Istria"
              className="hud-btn flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs text-[#C4A0F0] whitespace-nowrap shrink-0"
            >
              <Shuffle className="h-3.5 w-3.5" />
              <span>Scatter Dungeons</span>
            </button>
            {onOpenLeaderboard && (
              <button
                type="button"
                onClick={onOpenLeaderboard}
                title="View Cooperative Dungeon Speedrun & Boss Kill Leaderboards"
                className="hud-btn flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs text-[#E5B24C] whitespace-nowrap shrink-0"
              >
                <Trophy className="h-3.5 w-3.5" />
                <span>Leaderboards</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close world atlas"
              className="hud-btn rounded-xl p-1.5 text-[#B3AB99] hover:text-[#F4EFE2]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Body: Map + Side Inspector */}
        <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
          {/* Interactive Map Canvas */}
          <div className="flex min-h-0 flex-1 flex-col items-center justify-center bg-[#0f131b] p-3 overflow-auto">
            {mode !== 'EXPLORE' && (
              <div className="mb-2 flex w-full items-center justify-between rounded-lg border border-[#d8b268]/40 bg-[#241f16]/90 px-3 py-1.5 text-xs text-[#F1ECE0]">
                {mode === 'MOVE_DUNGEON' ? (
                  <span>
                    Click anywhere on the map to relocate{' '}
                    <strong className="text-[#E5B24C]">{selectedDungeon?.name}</strong>.
                  </span>
                ) : (
                  <span>
                    Click anywhere on the open world to create a{' '}
                    <strong className="text-[#E5B24C]">{spawnArchetype}</strong> spawn ({spawnScope === 'TOWN' ? 'Open World' : selectedDungeon?.name}).
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => setMode('EXPLORE')}
                  className="text-[11px] text-[#B3AB99] hover:text-[#F4EFE2] underline ml-2 whitespace-nowrap shrink-0"
                >
                  Done
                </button>
              </div>
            )}

            <div
              onClick={handleMapClick}
              title={mode === 'EXPLORE' && onWalkToCoords ? 'Click any location on the map to walk there' : undefined}
              className={`relative w-full max-w-[660px] select-none overflow-hidden rounded-lg border border-[#b08e52]/40 shadow-2xl ${
                mode === 'EXPLORE' ? (onWalkToCoords ? 'cursor-pointer' : 'cursor-default') : 'cursor-crosshair'
              }`}
              style={{ aspectRatio: '1024 / 738' }}
            >
              <img
                src="/assets/aistudio/Field_Notes_II___Watershed_atlas_61c5db2e.png"
                alt="Watershed Atlas of Britannia"
                referrerPolicy="no-referrer"
                draggable={false}
                className="h-full w-full object-cover"
              />

              {/* Subtle Road Links between connected towns */}
              <svg
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                className="pointer-events-none absolute inset-0 h-full w-full opacity-45"
              >
                {WORLD_TOWNS.flatMap((t) =>
                  t.connectedTowns
                    .filter((cid) => t.id < cid)
                    .map((cid) => {
                      const other = getTownDef(cid);
                      return (
                        <line
                          key={`${t.id}-${cid}`}
                          x1={t.mapX}
                          y1={t.mapY}
                          x2={other.mapX}
                          y2={other.mapY}
                          stroke="#2b2116"
                          strokeWidth="0.45"
                          strokeDasharray="1.2 1.1"
                        />
                      );
                    }),
                )}
              </svg>

              {/* 12 Town Pins */}
              {WORLD_TOWNS.map((t) => {
                const isCurrent = zone === 'TOWN' && t.id === currentTownId;
                const isHome = t.id === homeTownId;
                const isSelected = inspectedKind === 'TOWN' && selectedTownId === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (mode !== 'EXPLORE') return;
                      setSelectedTownId(t.id);
                      setInspectedKind('TOWN');
                    }}
                    title={`${t.name} (${t.region} · ${t.settlementKind})`}
                    style={{ left: `${t.mapX}%`, top: `${t.mapY}%` }}
                    className={`group absolute -translate-x-1/2 -translate-y-1/2 transition-transform hover:scale-110 ${
                      mode !== 'EXPLORE' ? 'pointer-events-none opacity-80' : ''
                    }`}
                  >
                    <div
                      className={`flex h-5 w-5 items-center justify-center rounded-full border shadow-md ${
                        isCurrent
                          ? 'border-[#F4EFE2] bg-[#3b82f6] text-white ring-2 ring-[#60a5fa]/60'
                          : isSelected
                            ? 'border-[#14161c] bg-[#E5B24C] text-[#14161c]'
                            : 'border-[#E5B24C]/85 bg-[#1b202b]/92 text-[#F4EFE2]'
                      }`}
                    >
                      {isHome ? (
                        <Home className="h-2.5 w-2.5" />
                      ) : t.settlementKind === 'Harbor' ? (
                        <Anchor className="h-2.5 w-2.5" />
                      ) : (
                        <MapPin className="h-2.5 w-2.5" />
                      )}
                    </div>
                    <span
                      className={`pointer-events-none absolute left-1/2 top-full mt-0.5 -translate-x-1/2 rounded px-1 py-0.2 text-[9px] font-semibold whitespace-nowrap shadow ${
                        isCurrent || isSelected
                          ? 'bg-[#14171f]/95 text-[#E5B24C] border border-[#E5B24C]/45'
                          : 'bg-[#14171f]/80 text-[#F4EFE2]'
                      }`}
                    >
                      {t.name}
                    </span>
                  </button>
                );
              })}

              {/* 6 Movable Dungeon Pins */}
              {dungeonSites.map((d) => {
                const isActive = zone === 'DUNGEON' && d.id === activeDungeonId;
                const isSelected = inspectedKind === 'DUNGEON' && selectedDungeonId === d.id;
                return (
                  <button
                    key={d.id}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedDungeonId(d.id);
                      setInspectedKind('DUNGEON');
                    }}
                    title={`${d.name} (Tier ${d.tier} · Floor ${d.floor})`}
                    style={{ left: `${d.mapX}%`, top: `${d.mapY}%` }}
                    className={`group absolute -translate-x-1/2 -translate-y-1/2 transition-transform hover:scale-110 ${
                      mode === 'CREATE_SPAWN' && spawnScope === 'TOWN' ? 'pointer-events-none opacity-75' : ''
                    }`}
                  >
                    <div
                      className={`flex h-6 w-6 items-center justify-center rounded-md border shadow-md ${
                        isActive
                          ? 'border-[#F4EFE2] bg-[#dc2626] text-white ring-2 ring-[#f87171]/60'
                          : isSelected
                            ? 'border-[#F4EFE2] bg-[#9333ea] text-white'
                            : 'border-[#c084fc]/80 bg-[#231530]/92 text-[#e9d5ff]'
                      }`}
                    >
                      <Skull className="h-3.5 w-3.5" />
                    </div>
                    <span
                      className={`pointer-events-none absolute left-1/2 bottom-full mb-0.5 -translate-x-1/2 rounded px-1 py-0.2 text-[9px] font-semibold whitespace-nowrap shadow ${
                        isActive || isSelected
                          ? 'bg-[#1c1026]/95 text-[#e9d5ff] border border-[#c084fc]/50'
                          : 'bg-[#181220]/85 text-[#d8b4fe]'
                      }`}
                    >
                      {d.name}
                    </span>
                  </button>
                );
              })}

              {/* Custom Spawn Markers */}
              {worldSpawns.map((sp) => (
                <div
                  key={sp.id}
                  title={`Spawn: ${sp.label} (${sp.archetype})`}
                  style={{ left: `${sp.mapX}%`, top: `${sp.mapY}%` }}
                  className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
                >
                  <div className="flex h-3.5 w-3.5 items-center justify-center rounded-full border border-[#F4EFE2]/80 bg-[#ea580c] shadow">
                    <Crosshair className="h-2 w-2 text-white" />
                  </div>
                </div>
              ))}

              {/* Wilderness Steep Hills / Impassable Crags */}
              {OVERWORLD_STEEP_HILLS.map((sh) => (
                <div
                  key={sh.id}
                  title={`${sh.name} (Steep Impassable Crag)`}
                  style={{ left: `${sh.mapX}%`, top: `${sh.mapY}%` }}
                  className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
                >
                  <div
                    className="h-0 w-0 border-x-[4px] border-b-[7px] border-x-transparent border-b-[#64748b] drop-shadow"
                  />
                </div>
              ))}

              {/* Wilderness Campsites (Safe Wayfarer & Raider Stockades) */}
              {OVERWORLD_CAMPSITES.map((camp) => (
                <div
                  key={camp.id}
                  title={`${camp.name} (${camp.kind === 'WAYFARER' ? 'Wayfarer Camp' : 'Bandit Camp'})`}
                  style={{ left: `${camp.mapX}%`, top: `${camp.mapY}%` }}
                  className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
                >
                  <div
                    className={`h-2.5 w-2.5 rounded-full border border-[#F4EFE2]/80 shadow ${
                      camp.kind === 'WAYFARER' ? 'bg-[#f59e0b]' : 'bg-[#b91c1c]'
                    }`}
                  />
                </div>
              ))}

              {/* Wilderness Virtue Shrines */}
              {OVERWORLD_SHRINES.map((sh) => (
                <div
                  key={sh.id}
                  title={sh.label}
                  style={{ left: `${sh.mapX}%`, top: `${sh.mapY}%` }}
                  className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
                >
                  <div className="h-2.5 w-2.5 rotate-45 border border-[#F4EFE2]/85 bg-[#38bdf8] shadow" />
                </div>
              ))}

              {/* Live Player Marker & View-Distance Radius */}
              {zone === 'TOWN' && (
                <div
                  style={{ left: `${playerMapPos.mapX}%`, top: `${playerMapPos.mapY}%` }}
                  title={`Your Position (${playerMapPos.mapX}, ${playerMapPos.mapY})`}
                  className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 z-10"
                >
                  <div className="h-14 w-14 rounded-full border border-dashed border-[#34d399]/55 bg-[#34d399]/8" />
                  <div className="absolute left-1/2 top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-[#10b981] shadow-[0_0_10px_#34d399]" />
                </div>
              )}
            </div>

            {/* Compact Legend */}
            <div className="mt-2 flex flex-wrap items-center justify-center gap-3 text-[11px] text-[#B3AB99]">
              <span className="flex items-center gap-1.5">
                <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#10b981] ring-1 ring-white/70" />
                You (View Range)
              </span>
              <span className="flex items-center gap-1.5">
                <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#3b82f6]" />
                Nearest Town
              </span>
              <span className="flex items-center gap-1.5">
                <span className="inline-block h-2.5 w-2.5 rotate-45 bg-[#38bdf8]" />
                Wild Shrine
              </span>
              <span className="flex items-center gap-1.5">
                <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#f59e0b]" />
                Wayfarer Camp
              </span>
              <span className="flex items-center gap-1.5">
                <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#b91c1c]" />
                Bandit Camp
              </span>
              <span className="flex items-center gap-1.5">
                <span className="inline-block h-0 w-0 border-x-[4px] border-b-[7px] border-x-transparent border-b-[#64748b]" />
                Steep Crag
              </span>
              <span className="flex items-center gap-1.5">
                <span className="inline-block h-2.5 w-2.5 rounded-sm bg-[#9333ea]" />
                Movable Dungeon
              </span>
              <span className="flex items-center gap-1.5">
                <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#ea580c]" />
                Enemy Spawn
              </span>
            </div>
          </div>

          {/* Right Inspector & Controls */}
          <div className="hud-scroll flex w-full shrink-0 flex-col gap-3 border-t border-white/10 bg-[#141821] p-3.5 lg:w-[325px] lg:border-l lg:border-t-0 overflow-y-auto">
            {mode === 'MOVE_DUNGEON' && selectedDungeon && (
              <div className="rounded-lg border border-[#b08e52]/35 bg-[#1b202b] p-3">
                <div className="text-xs font-semibold text-[#E5B24C]">Select Dungeon to Move</div>
                <div className="mt-2 grid grid-cols-1 gap-1.5">
                  {dungeonSites.map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => {
                        setSelectedDungeonId(d.id);
                        setInspectedKind('DUNGEON');
                      }}
                      className={`flex items-center justify-between rounded-md border px-2.5 py-1.5 text-left text-xs transition-colors ${
                        selectedDungeonId === d.id
                          ? 'border-[#c084fc] bg-[#2a1b3d] text-[#F4EFE2]'
                          : 'border-white/10 bg-[#12161f] text-[#B3AB99] hover:border-white/25'
                      }`}
                    >
                      <span className="font-medium truncate">{d.name}</span>
                      <span className="text-[10px] font-mono text-[#c084fc] shrink-0">
                        {d.region} · T{d.tier}
                      </span>
                    </button>
                  ))}
                </div>
                <p className="mt-2 text-[11px] text-[#B3AB99]">
                  Now click anywhere on the Watershed Atlas to move the highlighted dungeon there.
                </p>
              </div>
            )}

            {mode === 'CREATE_SPAWN' && (
              <div className="rounded-lg border border-[#b08e52]/35 bg-[#1b202b] p-3 space-y-2.5">
                <div className="text-xs font-semibold text-[#E5B24C]">New World Spawn</div>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setSpawnScope('TOWN')}
                    className={`rounded-md border px-2 py-1.5 text-xs ${
                      spawnScope === 'TOWN'
                        ? 'border-[#E5B24C] bg-[#2a2419] text-[#E5B24C]'
                        : 'border-white/10 bg-[#12161f] text-[#B3AB99]'
                    }`}
                  >
                    Open World
                  </button>
                  <button
                    type="button"
                    onClick={() => setSpawnScope('DUNGEON')}
                    className={`rounded-md border px-2 py-1.5 text-xs ${
                      spawnScope === 'DUNGEON'
                        ? 'border-[#c084fc] bg-[#2a1b3d] text-[#e9d5ff]'
                        : 'border-white/10 bg-[#12161f] text-[#B3AB99]'
                    }`}
                  >
                    Active Dungeon
                  </button>
                </div>

                {spawnScope === 'DUNGEON' && (
                  <select
                    value={selectedDungeonId}
                    onChange={(e) => setSelectedDungeonId(e.target.value as DungeonSiteId)}
                    className="w-full rounded-md border border-white/12 bg-[#0f1218] px-2.5 py-1.5 text-xs text-[#F4EFE2] outline-none"
                  >
                    {dungeonSites.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name} ({d.region})
                      </option>
                    ))}
                  </select>
                )}

                <div className="grid grid-cols-2 gap-1.5">
                  {ARCHETYPE_OPTIONS.map((a) => (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() => setSpawnArchetype(a.id)}
                      className={`rounded-md border px-2 py-1.5 text-xs ${
                        spawnArchetype === a.id
                          ? 'border-[#E5B24C] bg-[#2a2419] text-[#F4EFE2]'
                          : 'border-white/10 bg-[#12161f] text-[#B3AB99]'
                      }`}
                    >
                      {a.label}
                    </button>
                  ))}
                </div>

                <input
                  value={spawnLabel}
                  onChange={(e) => setSpawnLabel(e.target.value)}
                  maxLength={24}
                  placeholder="Custom mob name (optional)"
                  className="w-full rounded-md border border-white/12 bg-[#0f1218] px-2.5 py-1.5 text-xs text-[#F4EFE2] outline-none focus:border-[#E5B24C]"
                />
                <p className="text-[11px] text-[#B3AB99]">
                  Click anywhere on the map to place a persistent open-world spawn outside town gates.
                </p>
              </div>
            )}

            {/* Selected Town or Dungeon Detail Card */}
            {inspectedKind === 'TOWN' ? (
              <div className="rounded-lg border border-white/10 bg-[#1b202b] p-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-display text-base font-semibold text-[#F4EFE2]">
                      {selectedTown.name}
                    </h3>
                    <div className="text-[11px] text-[#E5B24C]">
                      {selectedTown.region} · {selectedTown.settlementKind} · {selectedTown.biome}
                    </div>
                  </div>
                  {selectedTown.id === homeTownId && (
                    <span className="text-[10.5px] font-medium text-[#6CC490] whitespace-nowrap">
                      Home Spawn
                    </span>
                  )}
                </div>
                <p className="mt-2 text-xs text-[#B3AB99] leading-relaxed">
                  {selectedTown.description}
                </p>
                <div className="mt-2 text-[11px] text-[#9FA7B5]">
                  Roads: {selectedTown.connectedTowns.map((id) => getTownDef(id).name).join(', ')}
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => onTravelTown(selectedTown.id)}
                    className="hud-btn flex-1 rounded-lg border-[#E5B24C]/60 bg-[#2a2419] px-3 py-1.5 text-xs font-medium text-[#E5B24C] whitespace-nowrap shrink-0"
                  >
                    {zone === 'TOWN' && currentTownId === selectedTown.id ? 'Here Now' : 'Fast Travel'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onSetHomeTown(selectedTown.id)}
                    disabled={selectedTown.id === homeTownId}
                    className="hud-btn rounded-lg px-3 py-1.5 text-xs text-[#F4EFE2] disabled:opacity-45 whitespace-nowrap shrink-0"
                  >
                    Set Home Spawn
                  </button>
                </div>
              </div>
            ) : (
              selectedDungeon && (
                <div className="rounded-lg border border-[#c084fc]/30 bg-[#1c1726] p-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-display text-base font-semibold text-[#F4EFE2]">
                        {selectedDungeon.name}
                      </h3>
                      <div className="text-[11px] text-[#c084fc]">
                        {selectedDungeon.region} · Tier {selectedDungeon.tier} · Floor {selectedDungeon.floor}
                      </div>
                    </div>
                    <span className="text-[10.5px] font-mono text-[#9FA7B5]">
                      {Math.round(selectedDungeon.mapX)},{Math.round(selectedDungeon.mapY)}
                    </span>
                  </div>
                  <p className="mt-2 text-xs text-[#B3AB99] leading-relaxed">
                    {selectedDungeon.description}
                  </p>
                  <div className="mt-2 text-[11px] text-[#9FA7B5]">
                    Boss: {selectedDungeon.preferredBoss === 'BOSS_WYRM' ? 'Elder Wyrm Ashfang' : 'Lich Archon Malakor'} ·{' '}
                    {selectedDungeon.bossDefeated ? 'Slain on current floor' : 'Active'}
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => onEnterDungeon(selectedDungeon.id)}
                      className="hud-btn flex-1 rounded-lg border-[#c084fc]/60 bg-[#2a1b3d] px-3 py-1.5 text-xs font-medium text-[#e9d5ff] whitespace-nowrap shrink-0"
                    >
                      Enter Dungeon
                    </button>
                    <button
                      type="button"
                      onClick={() => setMode('MOVE_DUNGEON')}
                      className="hud-btn rounded-lg px-3 py-1.5 text-xs text-[#F4EFE2] whitespace-nowrap shrink-0"
                    >
                      Move Site
                    </button>
                  </div>
                </div>
              )
            )}

            {/* Quick Town Directory */}
            <div>
              <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#9FA7B5]">
                All Towns ({WORLD_TOWNS.length})
              </div>
              <div className="grid grid-cols-2 gap-1">
                {WORLD_TOWNS.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      setSelectedTownId(t.id);
                      setInspectedKind('TOWN');
                    }}
                    className={`flex items-center justify-between rounded px-2 py-1 text-left text-[11px] transition-colors ${
                      inspectedKind === 'TOWN' && selectedTownId === t.id
                        ? 'bg-[#2a2419] text-[#E5B24C]'
                        : 'bg-[#1a1e28] text-[#D7D1C3] hover:bg-[#222734]'
                    }`}
                  >
                    <span className="truncate">{t.name}</span>
                    <span className="text-[9.5px] text-[#9FA7B5] ml-1 shrink-0">{t.region}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Active Custom Spawns */}
            <div>
              <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#9FA7B5]">
                World Spawns ({worldSpawns.length})
              </div>
              {worldSpawns.length === 0 ? (
                <div className="rounded bg-[#1a1e28] px-2.5 py-2 text-[11px] text-[#9FA7B5]">
                  Britannia&apos;s roads, wilds, and dungeon gates already host roaming packs. Use Place Spawns to add custom mobs anywhere.
                </div>
              ) : (
                <div className="flex flex-col gap-1">
                  {worldSpawns.map((sp) => {
                    const locName =
                      sp.scope === 'TOWN'
                        ? sp.locationId === 'overworld'
                          ? `Near ${nearestTownForCoords(sp.mapX, sp.mapY).name}`
                          : getTownDef(sp.locationId).name
                        : dungeonSites.find((d) => d.id === sp.locationId)?.name || sp.locationId;
                    return (
                      <div
                        key={sp.id}
                        className="flex items-center justify-between gap-2 rounded bg-[#1a1e28] px-2.5 py-1.5 text-[11px]"
                      >
                        <div className="min-w-0">
                          <div className="truncate font-medium text-[#F4EFE2]">{sp.label}</div>
                          <div className="truncate text-[10px] text-[#9FA7B5]">
                            {locName} · {regionFromMapCoords(sp.mapX, sp.mapY)} · {sp.archetype}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onRemoveSpawn(sp.id)}
                          title="Remove spawn"
                          className="rounded p-1 text-[#9FA7B5] hover:bg-white/10 hover:text-[#EB7C75] shrink-0"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
