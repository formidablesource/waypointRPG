import React, { useMemo, useState } from 'react';
import { Compass, Maximize2, Minimize2, ZoomIn, ZoomOut } from 'lucide-react';
import type {
  DungeonAltar,
  DungeonChest,
  DungeonLayout,
  DungeonSwitch,
  DungeonTrap,
  DungeonUrn,
  ZoneId,
} from '../shared/dungeon';
import {
  OVERWORLD_CAMPSITES,
  OVERWORLD_SHRINES,
  OVERWORLD_STEEP_HILLS,
  TOWN_WORLD_CENTER,
  WORLD_ROAD_SEGMENTS,
  WORLD_TOWNS,
  mapToWorldCoords,
  type DungeonSiteId,
  type DungeonSiteState,
} from '../shared/world';
import type { LiveEnemyState, RemotePlayerState, WorldLootDrop } from '../shared/protocol';

interface MinimapHUDProps {
  zone: ZoneId;
  townName: string;
  regionName: string;
  playerPos: { x: number; z: number; rotY: number };
  dungeonLayout: DungeonLayout | null;
  activeDungeonId: DungeonSiteId;
  dungeonFloor: number;
  dungeonSites: DungeonSiteState[];
  enemies: LiveEnemyState[];
  remotePlayers: RemotePlayerState[];
  lootDrops: WorldLootDrop[];
  chests: DungeonChest[];
  traps: DungeonTrap[];
  switches: DungeonSwitch[];
  altars: DungeonAltar[];
  urns: DungeonUrn[];
  secretRevealed: boolean;
  sanctumUnlocked: boolean;
  bossDefeated: boolean;
  onWalkToCoords: (x: number, z: number) => void;
  onOpenAtlas: () => void;
}

const SIZE = 166;
const HALF = SIZE / 2;

export const MinimapHUD: React.FC<MinimapHUDProps> = ({
  zone,
  townName,
  regionName,
  playerPos,
  dungeonLayout,
  activeDungeonId,
  dungeonFloor,
  dungeonSites,
  enemies,
  remotePlayers,
  lootDrops,
  chests,
  traps,
  switches,
  altars,
  urns,
  secretRevealed,
  sanctumUnlocked,
  bossDefeated,
  onWalkToCoords,
  onOpenAtlas,
}) => {
  const [collapsed, setCollapsed] = useState(false);
  const [wideZoom, setWideZoom] = useState(false);

  // Overworld radar span in meters from center to edge
  const worldSpan = wideZoom ? 145 : 78;
  // Dungeon view is fixed around [-28..28] x [-30..24] or scaled to fit cleanly
  const dungeonSpan = 30;

  const toMinimapXY = (wx: number, wz: number) => {
    const cx = zone === 'TOWN' ? playerPos.x : 0;
    const cz = zone === 'TOWN' ? playerPos.z : -2;
    const span = zone === 'TOWN' ? worldSpan : dungeonSpan;
    const sx = HALF + ((wx - cx) / span) * HALF;
    const sy = HALF + ((wz - cz) / span) * HALF;
    return { x: sx, y: sy };
  };

  const handleSvgClick = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / Math.max(1, rect.width)) * SIZE;
    const py = ((e.clientY - rect.top) / Math.max(1, rect.height)) * SIZE;
    const cx = zone === 'TOWN' ? playerPos.x : 0;
    const cz = zone === 'TOWN' ? playerPos.z : -2;
    const span = zone === 'TOWN' ? worldSpan : dungeonSpan;
    const wx = cx + ((px - HALF) / HALF) * span;
    const wz = cz + ((py - HALF) / HALF) * span;
    onWalkToCoords(wx, wz);
  };

  const nearbyRoads = useMemo(() => {
    if (zone !== 'TOWN') return [];
    const maxD = worldSpan * 2.2;
    return WORLD_ROAD_SEGMENTS.filter((seg) => {
      const mx = (seg.x1 + seg.x2) / 2;
      const mz = (seg.z1 + seg.z2) / 2;
      return Math.hypot(mx - playerPos.x, mz - playerPos.z) <= maxD;
    });
  }, [zone, worldSpan, playerPos.x, playerPos.z]);

  const nearbyHills = useMemo(() => {
    if (zone !== 'TOWN') return [];
    return OVERWORLD_STEEP_HILLS.filter(
      (h) => Math.hypot(h.x - playerPos.x, h.z - playerPos.z) <= worldSpan + Math.max(h.radiusX, h.radiusZ) + 8,
    );
  }, [zone, worldSpan, playerPos.x, playerPos.z]);

  const nearbyTowns = useMemo(() => {
    if (zone !== 'TOWN') return [];
    return WORLD_TOWNS.filter((t) => {
      const c = TOWN_WORLD_CENTER[t.id];
      return Math.hypot(c.x - playerPos.x, c.z - playerPos.z) <= worldSpan + 28;
    });
  }, [zone, worldSpan, playerPos.x, playerPos.z]);

  const nearbyGates = useMemo(() => {
    if (zone !== 'TOWN') return [];
    return dungeonSites
      .map((s) => ({ site: s, pos: mapToWorldCoords(s.mapX, s.mapY) }))
      .filter((g) => Math.hypot(g.pos.x - playerPos.x, g.pos.z - playerPos.z) <= worldSpan + 16);
  }, [zone, worldSpan, dungeonSites, playerPos.x, playerPos.z]);

  const nearbyShrines = useMemo(() => {
    if (zone !== 'TOWN') return [];
    return OVERWORLD_SHRINES.filter((s) => Math.hypot(s.x - playerPos.x, s.z - playerPos.z) <= worldSpan + 12);
  }, [zone, worldSpan, playerPos.x, playerPos.z]);

  const nearbyCamps = useMemo(() => {
    if (zone !== 'TOWN') return [];
    return OVERWORLD_CAMPSITES.filter((c) => Math.hypot(c.x - playerPos.x, c.z - playerPos.z) <= worldSpan + 12);
  }, [zone, worldSpan, playerPos.x, playerPos.z]);

  const visibleEnemies = useMemo(
    () =>
      enemies.filter((e) => {
        if (!e.alive) return false;
        if (zone === 'DUNGEON') return e.zone === 'DUNGEON' && e.locationId === activeDungeonId;
        return e.zone === 'TOWN' && Math.hypot(e.x - playerPos.x, e.z - playerPos.z) <= worldSpan;
      }),
    [enemies, zone, activeDungeonId, playerPos.x, playerPos.z, worldSpan],
  );

  const visiblePlayers = useMemo(
    () =>
      remotePlayers.filter((p) => {
        if (p.zone !== zone) return false;
        if (zone === 'DUNGEON') return p.dungeonId === activeDungeonId;
        return Math.hypot(p.x - playerPos.x, p.z - playerPos.z) <= worldSpan;
      }),
    [remotePlayers, zone, activeDungeonId, playerPos.x, playerPos.z, worldSpan],
  );

  const visibleLoot = useMemo(
    () =>
      lootDrops.filter((l) => {
        if (l.zone !== zone) return false;
        if (zone === 'DUNGEON') return l.locationId === activeDungeonId;
        return Math.hypot(l.x - playerPos.x, l.z - playerPos.z) <= worldSpan;
      }),
    [lootDrops, zone, activeDungeonId, playerPos.x, playerPos.z, worldSpan],
  );

  const playerScreen = toMinimapXY(playerPos.x, playerPos.z);
  // Three.js rotY = atan2(dx, dz): 0 faces +Z (down on SVG), PI faces -Z (up on SVG), +PI/2 faces +X (right)
  const headingDeg = (-playerPos.rotY * 180) / Math.PI + 180;

  return (
    <div className="pointer-events-auto relative flex flex-col rounded-xl border border-amber-500/35 bg-[#0b0e15] shadow-2xl">
      <div className="flex items-center justify-between gap-2 border-b border-slate-800/90 px-2.5 py-1.5">
        <div className="min-w-0">
          <div className="truncate font-['Cinzel'] text-[11px] font-bold text-amber-100">
            {zone === 'TOWN' ? townName : `${dungeonLayout?.name ?? 'Dungeon'} · F${dungeonFloor}`}
          </div>
          <div className="font-['JetBrains_Mono'] text-[9.5px] text-slate-400">
            {zone === 'TOWN'
              ? `${regionName} · ${Math.round(playerPos.x)}, ${Math.round(playerPos.z)}`
              : sanctumUnlocked
                ? 'Sanctum Unlocked'
                : 'Seals Locked'}
          </div>
        </div>
        <div className="flex items-center gap-1">
          {zone === 'TOWN' && (
            <button
              onClick={() => setWideZoom((z) => !z)}
              title={wideZoom ? 'Zoom In Radar' : 'Zoom Out Radar'}
              className="rounded border border-slate-700/80 bg-[#151a26] p-1 text-slate-300 hover:border-amber-500/40 hover:text-amber-200"
            >
              {wideZoom ? <ZoomIn className="h-3 w-3" /> : <ZoomOut className="h-3 w-3" />}
            </button>
          )}
          <button
            onClick={onOpenAtlas}
            title="Open Full World Atlas"
            className="rounded border border-slate-700/80 bg-[#151a26] p-1 text-sky-300 hover:border-sky-500/40"
          >
            <Compass className="h-3 w-3" />
          </button>
          <button
            onClick={() => setCollapsed((c) => !c)}
            title={collapsed ? 'Expand Minimap' : 'Minimize Minimap'}
            className="rounded border border-slate-700/80 bg-[#151a26] p-1 text-slate-300 hover:border-amber-500/40"
          >
            {collapsed ? <Maximize2 className="h-3 w-3" /> : <Minimize2 className="h-3 w-3" />}
          </button>
        </div>
      </div>

      {!collapsed && (
        <div className="p-2">
          <div className="relative overflow-hidden rounded-lg border border-slate-800 bg-[#080b11]">
            <svg
              width={SIZE}
              height={SIZE}
              viewBox={`0 0 ${SIZE} ${SIZE}`}
              onClick={handleSvgClick}
              className="block cursor-crosshair select-none"
            >
              <defs>
                <radialGradient id="minimapBg" cx="50%" cy="50%" r="70%">
                  <stop offset="0%" stopColor={zone === 'TOWN' ? '#131d19' : '#12131f'} />
                  <stop offset="100%" stopColor="#090c12" />
                </radialGradient>
              </defs>
              <rect x={0} y={0} width={SIZE} height={SIZE} fill="url(#minimapBg)" />

              {/* Subtle radar grid */}
              <circle cx={HALF} cy={HALF} r={HALF * 0.48} fill="none" stroke="rgba(148,163,184,0.09)" strokeDasharray="3 3" />
              <circle cx={HALF} cy={HALF} r={HALF * 0.9} fill="none" stroke="rgba(148,163,184,0.08)" />
              <line x1={HALF} y1={0} x2={HALF} y2={SIZE} stroke="rgba(148,163,184,0.06)" />
              <line x1={0} y1={HALF} x2={SIZE} y2={HALF} stroke="rgba(148,163,184,0.06)" />

              {zone === 'TOWN' ? (
                <>
                  {/* Overworld Roads */}
                  {nearbyRoads.map((seg) => {
                    const p1 = toMinimapXY(seg.x1, seg.z1);
                    const p2 = toMinimapXY(seg.x2, seg.z2);
                    return (
                      <line
                        key={seg.id}
                        x1={p1.x}
                        y1={p1.y}
                        x2={p2.x}
                        y2={p2.y}
                        stroke="rgba(176, 138, 84, 0.45)"
                        strokeWidth={wideZoom ? 1.8 : 2.6}
                        strokeLinecap="round"
                      />
                    );
                  })}

                  {/* Steep Hills / Ridges */}
                  {nearbyHills.map((h) => {
                    const pt = toMinimapXY(h.x, h.z);
                    const rx = (h.radiusX / worldSpan) * HALF;
                    const ry = (h.radiusZ / worldSpan) * HALF;
                    return (
                      <ellipse
                        key={h.id}
                        cx={pt.x}
                        cy={pt.y}
                        rx={Math.max(2, rx)}
                        ry={Math.max(2, ry)}
                        transform={`rotate(${(-h.rotY * 180) / Math.PI} ${pt.x} ${pt.y})`}
                        fill={h.kind === 'STEEP' ? 'rgba(100,116,139,0.55)' : 'rgba(54,83,59,0.35)'}
                        stroke={h.kind === 'STEEP' ? 'rgba(203,213,225,0.42)' : 'none'}
                        strokeWidth={0.8}
                      />
                    );
                  })}

                  {/* Town Safe Circles */}
                  {nearbyTowns.map((t) => {
                    const c = TOWN_WORLD_CENTER[t.id];
                    const pt = toMinimapXY(c.x, c.z);
                    const r = (23 / worldSpan) * HALF;
                    return (
                      <g key={t.id}>
                        <circle
                          cx={pt.x}
                          cy={pt.y}
                          r={r}
                          fill="rgba(245, 198, 92, 0.14)"
                          stroke="rgba(245, 198, 92, 0.65)"
                          strokeWidth={1.1}
                        />
                        <text
                          x={pt.x}
                          y={pt.y - r - 2}
                          textAnchor="middle"
                          fontSize="7.5"
                          fontWeight="600"
                          fill="#f6dca3"
                        >
                          {t.name}
                        </text>
                      </g>
                    );
                  })}

                  {/* Campsites */}
                  {nearbyCamps.map((c) => {
                    const pt = toMinimapXY(c.x, c.z);
                    return (
                      <circle
                        key={c.id}
                        cx={pt.x}
                        cy={pt.y}
                        r={2.4}
                        fill={c.kind === 'WAYFARER' ? '#fb923c' : '#ef4444'}
                        stroke="#090c12"
                        strokeWidth={0.6}
                      />
                    );
                  })}

                  {/* Virtue Shrines */}
                  {nearbyShrines.map((s) => {
                    const pt = toMinimapXY(s.x, s.z);
                    return (
                      <polygon
                        key={s.id}
                        points={`${pt.x},${pt.y - 3.4} ${pt.x + 3.1},${pt.y} ${pt.x},${pt.y + 3.4} ${pt.x - 3.1},${pt.y}`}
                        fill="#67e8f9"
                        stroke="#082f49"
                        strokeWidth={0.7}
                      />
                    );
                  })}

                  {/* Dungeon Gates */}
                  {nearbyGates.map((g) => {
                    const pt = toMinimapXY(g.pos.x, g.pos.z);
                    return (
                      <g key={g.site.id}>
                        <rect
                          x={pt.x - 3.2}
                          y={pt.y - 3.2}
                          width={6.4}
                          height={6.4}
                          rx={1}
                          fill="#7c3aed"
                          stroke="#ddd6fe"
                          strokeWidth={0.8}
                        />
                      </g>
                    );
                  })}
                </>
              ) : (
                dungeonLayout && (
                  <>
                    {/* Dungeon Connecting Corridors */}
                    {(() => {
                      const spineTL = toMinimapXY(-3.9, -18.5);
                      const spineBR = toMinimapXY(3.9, 19.5);
                      const wingsTL = toMinimapXY(-15.5, 0.4);
                      const wingsBR = toMinimapXY(15.5, 7.6);
                      return (
                        <>
                          <rect
                            x={spineTL.x}
                            y={spineTL.y}
                            width={spineBR.x - spineTL.x}
                            height={spineBR.y - spineTL.y}
                            fill="#1b2232"
                          />
                          <rect
                            x={wingsTL.x}
                            y={wingsTL.y}
                            width={wingsBR.x - wingsTL.x}
                            height={wingsBR.y - wingsTL.y}
                            fill="#1b2232"
                          />
                        </>
                      );
                    })()}

                    {/* Dungeon Rooms */}
                    {dungeonLayout.rooms.map((r, idx) => {
                      if (r.kind === 'SECRET' && !secretRevealed) return null;
                      const tl = toMinimapXY(r.x - r.w / 2, r.z - r.h / 2);
                      const br = toMinimapXY(r.x + r.w / 2, r.z + r.h / 2);
                      return (
                        <rect
                          key={r.id || `room_${idx}`}
                          x={tl.x}
                          y={tl.y}
                          width={Math.max(2, br.x - tl.x)}
                          height={Math.max(2, br.y - tl.y)}
                          fill={r.kind === 'SANCTUM' ? '#251a33' : r.kind === 'SECRET' ? '#2d2415' : '#20283a'}
                          stroke={r.kind === 'SANCTUM' ? 'rgba(168,85,247,0.45)' : 'rgba(148,163,184,0.28)'}
                          strokeWidth={0.8}
                        />
                      );
                    })}

                    {/* Sanctum Barrier Line */}
                    {!sanctumUnlocked && (() => {
                      const p1 = toMinimapXY(-3.9, dungeonLayout.sanctumBarrierZ);
                      const p2 = toMinimapXY(3.9, dungeonLayout.sanctumBarrierZ);
                      return (
                        <line
                          x1={p1.x}
                          y1={p1.y}
                          x2={p2.x}
                          y2={p2.y}
                          stroke="#a855f7"
                          strokeWidth={2.2}
                          strokeDasharray="2.5 1.5"
                        />
                      );
                    })()}

                    {/* Return & Descend Portals */}
                    {(() => {
                      const ret = toMinimapXY(dungeonLayout.entryX, dungeonLayout.entryZ + 3.8);
                      const ext = toMinimapXY(dungeonLayout.exitX, dungeonLayout.exitZ);
                      return (
                        <>
                          <circle cx={ret.x} cy={ret.y} r={3.2} fill="#38bdf8" stroke="#0f172a" strokeWidth={0.7} />
                          {bossDefeated && (
                            <circle cx={ext.x} cy={ext.y} r={3.5} fill="#10b981" stroke="#064e3b" strokeWidth={0.8} />
                          )}
                        </>
                      );
                    })()}

                    {/* Runic Ward Switches */}
                    {switches.map((sw) => {
                      const pt = toMinimapXY(sw.x, sw.z);
                      return (
                        <polygon
                          key={sw.id}
                          points={`${pt.x},${pt.y - 3.6} ${pt.x + 3.3},${pt.y} ${pt.x},${pt.y + 3.6} ${pt.x - 3.3},${pt.y}`}
                          fill={sw.activated ? '#22d3ee' : '#f59e0b'}
                          stroke="#0b0e15"
                          strokeWidth={0.7}
                        />
                      );
                    })}

                    {/* Dungeon Altars */}
                    {altars.map((al) => {
                      if (al.used) return null;
                      const pt = toMinimapXY(al.x, al.z);
                      return (
                        <rect
                          key={al.id}
                          x={pt.x - 2.3}
                          y={pt.y - 2.3}
                          width={4.6}
                          height={4.6}
                          fill={al.kind === 'RENEWAL' ? '#34d399' : '#f43f5e'}
                          stroke="#0b0e15"
                          strokeWidth={0.6}
                        />
                      );
                    })}

                    {/* Relic Urns */}
                    {urns.map((u) => {
                      if (u.smashed) return null;
                      const pt = toMinimapXY(u.x, u.z);
                      return <circle key={u.id} cx={pt.x} cy={pt.y} r={1.6} fill="#a8764c" />;
                    })}

                    {/* Chests */}
                    {chests.map((c) => {
                      if (c.opened || (c.isSecret && !secretRevealed)) return null;
                      const pt = toMinimapXY(c.x, c.z);
                      return (
                        <rect
                          key={c.id}
                          x={pt.x - 2}
                          y={pt.y - 1.6}
                          width={4}
                          height={3.2}
                          fill={c.isSecret ? '#fde047' : '#f59e0b'}
                        />
                      );
                    })}

                    {/* Revealed Traps */}
                    {traps.map((t) => {
                      if (!t.revealed || t.disarmed) return null;
                      const pt = toMinimapXY(t.x, t.z);
                      return (
                        <circle
                          key={t.id}
                          cx={pt.x}
                          cy={pt.y}
                          r={2.1}
                          fill="none"
                          stroke={t.kind === 'FROST_RUNE' ? '#38bdf8' : t.kind === 'POISON_VENT' ? '#4ade80' : '#ef4444'}
                          strokeWidth={1.1}
                        />
                      );
                    })}
                  </>
                )
              )}

              {/* Loot drops */}
              {visibleLoot.map((l) => {
                const pt = toMinimapXY(l.x, l.z);
                return <circle key={l.id} cx={pt.x} cy={pt.y} r={1.7} fill="#facc15" />;
              })}

              {/* Enemies */}
              {visibleEnemies.map((e) => {
                const pt = toMinimapXY(e.x, e.z);
                return (
                  <circle
                    key={e.id}
                    cx={pt.x}
                    cy={pt.y}
                    r={e.isBoss ? 3.5 : (e as any).isElite ? 2.6 : 1.9}
                    fill={e.isBoss ? '#e879f9' : '#f87171'}
                    stroke="#090c12"
                    strokeWidth={0.5}
                  />
                );
              })}

              {/* Party / Remote Players */}
              {visiblePlayers.map((p) => {
                const pt = toMinimapXY(p.x, p.z);
                return (
                  <circle
                    key={p.id}
                    cx={pt.x}
                    cy={pt.y}
                    r={2.7}
                    fill="#38bdf8"
                    stroke="#090c12"
                    strokeWidth={0.7}
                  />
                );
              })}

              {/* Self Heading Triangle */}
              <g transform={`translate(${playerScreen.x}, ${playerScreen.y}) rotate(${headingDeg})`}>
                <polygon
                  points="0,-5 3.6,3.8 0,2 -3.6,3.8"
                  fill="#fde68a"
                  stroke="#090c12"
                  strokeWidth={0.8}
                />
              </g>

              {/* North indicator */}
              <text x={HALF} y={10} textAnchor="middle" fontSize="8" fontWeight="700" fill="rgba(251,191,36,0.75)">
                N
              </text>
            </svg>
          </div>

          <div className="mt-1.5 flex items-center justify-between px-0.5 font-['JetBrains_Mono'] text-[9px] text-slate-400">
            <span>Click radar to walk</span>
            {zone === 'DUNGEON' ? (
              <span className="text-amber-300">
                Seals {switches.filter((s) => s.activated).length}/{switches.length}
              </span>
            ) : (
              <span>{wideZoom ? '145m' : '78m'} span</span>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
