import { useState, useMemo, useEffect } from 'react';
import {
  Trophy,
  Clock,
  Skull,
  Sparkles,
  X,
  Crown,
} from 'lucide-react';
import { fetchCloudLeaderboard } from '../firebase/client';
import type { DungeonSiteState } from '../shared/world';
import type { RemotePlayerState } from '../shared/protocol';

export interface SpeedrunRecord {
  id: string;
  dungeonId: string;
  dungeonName: string;
  floor: number;
  timeMs: number;
  partyMembers: { name: string; title?: string }[];
  roomId: string;
  timestamp: number;
  isPlayerRecord?: boolean;
}

export interface BossKillRecord {
  id: string;
  bossName: string;
  dungeonName: string;
  floor: number;
  killTimeMs: number;
  killerName: string;
  partyMembers: string[];
  roomId: string;
  timestamp: number;
  isPlayerRecord?: boolean;
}

const STORAGE_KEY_SPEEDRUNS = 'waypoint_leaderboard_speedruns_v1';
const LEGACY_STORAGE_KEY_SPEEDRUNS = 'shardwalk_leaderboard_speedruns_v1';
const STORAGE_KEY_BOSSKILLS = 'waypoint_leaderboard_bosskills_v1';
const LEGACY_STORAGE_KEY_BOSSKILLS = 'shardwalk_leaderboard_bosskills_v1';

const SEED_SPEEDRUNS: SpeedrunRecord[] = [
  {
    id: 'seed-sr-1',
    dungeonId: 'covetous',
    dungeonName: 'Covetous Caverns',
    floor: 3,
    timeMs: 92400, // 1m 32.4s
    partyMembers: [
      { name: 'Sir Geoffrey', title: 'Grandmaster Swordsman' },
      { name: 'Iolo Swiftbow', title: 'Ranger' },
      { name: 'Jaana', title: 'High Druid' },
    ],
    roomId: 'britannia-1',
    timestamp: Date.now() - 1000 * 60 * 60 * 5,
  },
  {
    id: 'seed-sr-2',
    dungeonId: 'istria_ruins',
    dungeonName: 'Istria Crypts',
    floor: 4,
    timeMs: 108300, // 1m 48.3s
    partyMembers: [
      { name: 'Mariah the Astute', title: 'Grandmaster Mage' },
      { name: 'Katrina', title: 'Shepherd of Magincia' },
    ],
    roomId: 'sol-sanctum',
    timestamp: Date.now() - 1000 * 60 * 60 * 12,
  },
  {
    id: 'seed-sr-3',
    dungeonId: 'despise',
    dungeonName: 'Despise Depths',
    floor: 5,
    timeMs: 135600, // 2m 15.6s
    partyMembers: [
      { name: 'Shamino Sallé Durn', title: 'Lord of the Forest' },
      { name: 'Dupre of Trinsic', title: 'Holy Paladin' },
      { name: 'Gwenno', title: 'Master Bard' },
      { name: 'Gorn the Barbarian', title: 'Berserker' },
    ],
    roomId: 'britannia-1',
    timestamp: Date.now() - 1000 * 60 * 60 * 24,
  },
  {
    id: 'seed-sr-4',
    dungeonId: 'destard',
    dungeonName: 'Destard Dragon Lair',
    floor: 3,
    timeMs: 162100, // 2m 42.1s
    partyMembers: [
      { name: 'Lord Blackthorn', title: 'Dread Lord' },
      { name: 'Mondain Legacy', title: 'Shadow Caster' },
    ],
    roomId: 'abyss-realm',
    timestamp: Date.now() - 1000 * 60 * 60 * 48,
  },
  {
    id: 'seed-sr-5',
    dungeonId: 'deceit',
    dungeonName: 'Deceit Catacombs',
    floor: 4,
    timeMs: 140800, // 2m 20.8s
    partyMembers: [
      { name: 'Geoffrey of Jhelom', title: 'Warmaster' },
      { name: 'Julia the Artificer', title: 'Tinker' },
    ],
    roomId: 'britannia-1',
    timestamp: Date.now() - 1000 * 60 * 60 * 72,
  },
];

const SEED_BOSSKILLS: BossKillRecord[] = [
  {
    id: 'seed-bk-1',
    bossName: 'Bone Lich',
    dungeonName: 'Istria Crypts',
    floor: 3,
    killTimeMs: 44200,
    killerName: 'Mariah the Astute',
    partyMembers: ['Mariah the Astute', 'Katrina', 'Jaana'],
    roomId: 'sol-sanctum',
    timestamp: Date.now() - 1000 * 60 * 60 * 3,
  },
  {
    id: 'seed-bk-2',
    bossName: 'Shadow Wyrm',
    dungeonName: 'Destard Dragon Lair',
    floor: 3,
    killTimeMs: 78500,
    killerName: 'Dupre of Trinsic',
    partyMembers: ['Dupre of Trinsic', 'Shamino Sallé Durn', 'Sir Geoffrey'],
    roomId: 'britannia-1',
    timestamp: Date.now() - 1000 * 60 * 60 * 18,
  },
  {
    id: 'seed-bk-3',
    bossName: 'Ancient Earth Golem',
    dungeonName: 'Covetous Caverns',
    floor: 3,
    killTimeMs: 51200,
    killerName: 'Iolo Swiftbow',
    partyMembers: ['Iolo Swiftbow', 'Gorn the Barbarian'],
    roomId: 'britannia-1',
    timestamp: Date.now() - 1000 * 60 * 60 * 36,
  },
];

export function getStoredSpeedruns(): SpeedrunRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_SPEEDRUNS) ?? localStorage.getItem(LEGACY_STORAGE_KEY_SPEEDRUNS);
    if (!raw) return SEED_SPEEDRUNS;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : SEED_SPEEDRUNS;
  } catch {
    return SEED_SPEEDRUNS;
  }
}

export function saveSpeedrunRecord(record: SpeedrunRecord): void {
  try {
    const existing = getStoredSpeedruns();
    const filtered = existing.filter((r) => r.id !== record.id);
    const updated = [record, ...filtered].sort((a, b) => a.timeMs - b.timeMs).slice(0, 50);
    localStorage.setItem(STORAGE_KEY_SPEEDRUNS, JSON.stringify(updated));
  } catch {
    // ignore
  }
}

export function getStoredBossKills(): BossKillRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_BOSSKILLS) ?? localStorage.getItem(LEGACY_STORAGE_KEY_BOSSKILLS);
    if (!raw) return SEED_BOSSKILLS;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : SEED_BOSSKILLS;
  } catch {
    return SEED_BOSSKILLS;
  }
}

export function saveBossKillRecord(record: BossKillRecord): void {
  try {
    const existing = getStoredBossKills();
    const updated = [record, ...existing.filter((r) => r.id !== record.id)].slice(0, 50);
    localStorage.setItem(STORAGE_KEY_BOSSKILLS, JSON.stringify(updated));
  } catch {
    // ignore
  }
}

function formatDuration(ms: number): string {
  const totalSec = Math.floor(ms / 1000);
  const minutes = Math.floor(totalSec / 60);
  const seconds = totalSec % 60;
  const tenths = Math.floor((ms % 1000) / 100);
  return `${minutes}m ${seconds.toString().padStart(2, '0')}.${tenths}s`;
}

function formatRelativeTime(ts: number): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHrs = Math.floor(diffMin / 60);
  if (diffHrs < 24) return `${diffHrs}h ago`;
  const diffDays = Math.floor(diffHrs / 24);
  return `${diffDays}d ago`;
}

interface LeaderboardModalProps {
  currentFloor: number;
  highestFloor: number;
  playerName: string;
  roomId: string;
  dungeonSites: DungeonSiteState[];
  remotePlayers: RemotePlayerState[];
  onClose: () => void;
}

export function LeaderboardModal({
  currentFloor,
  highestFloor,
  playerName,
  roomId,
  dungeonSites,
  remotePlayers,
  onClose,
}: LeaderboardModalProps) {
  const [activeTab, setActiveTab] = useState<'SPEEDRUNS' | 'BOSSES' | 'PERSONAL'>('SPEEDRUNS');
  const [selectedDungeonFilter, setSelectedDungeonFilter] = useState<string>('ALL');
  const [speedruns, setSpeedruns] = useState<SpeedrunRecord[]>([]);
  const [bossKills, setBossKills] = useState<BossKillRecord[]>([]);

  useEffect(() => {
    let active = true;
    const localRuns = getStoredSpeedruns();
    const localKills = getStoredBossKills();
    setSpeedruns(localRuns);
    setBossKills(localKills);

    Promise.allSettled([
      fetchCloudLeaderboard('SPEEDRUN'),
      fetchCloudLeaderboard('BOSS_KILL'),
    ]).then(([srRes, bkRes]) => {
      if (!active) return;
      if (srRes.status === 'fulfilled' && srRes.value.length > 0) {
        const cloudRuns: SpeedrunRecord[] = srRes.value.map((r) => ({
          id: r.id,
          dungeonId: r.dungeonId,
          dungeonName: r.dungeonName,
          floor: r.floor,
          timeMs: r.timeMs,
          partyMembers: (r.partyMembers.length > 0 ? r.partyMembers : [r.playerName]).map((name) => ({
            name,
          })),
          roomId: r.roomId,
          timestamp: r.timestamp,
          isPlayerRecord: r.playerName === playerName,
        }));
        const seen = new Set(cloudRuns.map((r) => `${r.dungeonId}:${r.floor}:${r.timeMs}:${r.partyMembers[0]?.name || ''}`));
        const merged = [
          ...cloudRuns,
          ...localRuns.filter((r) => !seen.has(`${r.dungeonId}:${r.floor}:${r.timeMs}:${r.partyMembers[0]?.name || ''}`)),
        ].sort((a, b) => a.timeMs - b.timeMs);
        setSpeedruns(merged);
      }
      if (bkRes.status === 'fulfilled' && bkRes.value.length > 0) {
        const cloudKills: BossKillRecord[] = bkRes.value.map((r) => ({
          id: r.id,
          bossName: r.bossName || 'Dungeon Boss',
          dungeonName: r.dungeonName,
          floor: r.floor,
          killTimeMs: r.timeMs,
          killerName: r.playerName,
          partyMembers: r.partyMembers.length > 0 ? r.partyMembers : [r.playerName],
          roomId: r.roomId,
          timestamp: r.timestamp,
          isPlayerRecord: r.playerName === playerName,
        }));
        const seen = new Set(cloudKills.map((k) => `${k.bossName}:${k.floor}:${k.killTimeMs}:${k.killerName}`));
        const merged = [
          ...cloudKills,
          ...localKills.filter((k) => !seen.has(`${k.bossName}:${k.floor}:${k.killTimeMs}:${k.killerName}`)),
        ].sort((a, b) => b.timestamp - a.timestamp);
        setBossKills(merged);
      }
    });

    return () => {
      active = false;
    };
  }, [playerName]);

  const filteredSpeedruns = useMemo(() => {
    let list = [...speedruns];
    if (selectedDungeonFilter !== 'ALL') {
      list = list.filter((r) => r.dungeonId === selectedDungeonFilter);
    }
    return list.sort((a, b) => a.timeMs - b.timeMs);
  }, [speedruns, selectedDungeonFilter]);

  const bossStats = useMemo(() => {
    const counts: Record<string, { total: number; fastestMs: number; bestKiller: string; lastKillTs: number }> = {};
    for (const bk of bossKills) {
      if (!counts[bk.bossName]) {
        counts[bk.bossName] = {
          total: 0,
          fastestMs: bk.killTimeMs,
          bestKiller: bk.killerName,
          lastKillTs: bk.timestamp,
        };
      }
      counts[bk.bossName].total += 1;
      if (bk.killTimeMs < counts[bk.bossName].fastestMs) {
        counts[bk.bossName].fastestMs = bk.killTimeMs;
        counts[bk.bossName].bestKiller = bk.killerName;
      }
      if (bk.timestamp > counts[bk.bossName].lastKillTs) {
        counts[bk.bossName].lastKillTs = bk.timestamp;
      }
    }
    return counts;
  }, [bossKills]);

  const personalRuns = useMemo(() => {
    return speedruns.filter((r) => r.isPlayerRecord || r.partyMembers.some((m) => m.name === playerName));
  }, [speedruns, playerName]);

  const personalKills = useMemo(() => {
    return bossKills.filter((b) => b.isPlayerRecord || b.killerName === playerName || b.partyMembers.includes(playerName));
  }, [bossKills, playerName]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Cooperative Shard Leaderboard"
      className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-[#090b10]/78 p-3 sm:p-5"
    >
      <div className="hud-panel hud-drawer-enter relative flex flex-col w-full max-w-4xl max-h-[88vh] rounded-2xl text-[#F4EFE2] overflow-hidden">
        {/* Header Bar */}
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4 bg-[#121622]/90">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#E5B24C]/55 bg-[#2b2214] text-[#E5B24C] shadow-inner shadow-[#E5B24C]/20">
              <Trophy className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-display text-lg font-bold tracking-wide text-[#F5EED9]">
                  Cooperative Shard Leaderboards
                </h2>
                <span className="rounded-md bg-[#E5B24C]/15 border border-[#E5B24C]/30 px-2 py-0.5 text-[10px] font-mono font-bold tracking-widest uppercase text-[#E5B24C]">
                  Live
                </span>
              </div>
              <p className="text-xs text-[#9FA7B5]">
                Dungeon speedruns, legendary boss slayers & realm records across Britannia
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close leaderboards"
            className="hud-btn rounded-xl p-2 text-[#9FA7B5] hover:text-[#F4EFE2]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Tab Selection & Filter Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-5 py-2.5 bg-[#10141f]">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setActiveTab('SPEEDRUNS')}
              className={`flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-xs font-medium transition-all ${
                activeTab === 'SPEEDRUNS'
                  ? 'border border-[#E5B24C] bg-[#2a2316] text-[#E5B24C] shadow-sm shadow-[#E5B24C]/20'
                  : 'border border-transparent bg-transparent text-[#9FA7B5] hover:bg-white/5 hover:text-[#F4EFE2]'
              }`}
            >
              <Clock className="h-3.5 w-3.5" />
              <span>Speedruns</span>
              <span className="ml-1 rounded-full bg-white/10 px-1.5 py-0.2 text-[10px] font-mono">
                {speedruns.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('BOSSES')}
              className={`flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-xs font-medium transition-all ${
                activeTab === 'BOSSES'
                  ? 'border border-[#EB7C75] bg-[#2e1919] text-[#EB7C75] shadow-sm shadow-[#EB7C75]/20'
                  : 'border border-transparent bg-transparent text-[#9FA7B5] hover:bg-white/5 hover:text-[#F4EFE2]'
              }`}
            >
              <Skull className="h-3.5 w-3.5" />
              <span>Boss Slayers</span>
              <span className="ml-1 rounded-full bg-white/10 px-1.5 py-0.2 text-[10px] font-mono">
                {bossKills.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('PERSONAL')}
              className={`flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-xs font-medium transition-all ${
                activeTab === 'PERSONAL'
                  ? 'border border-[#7BD499] bg-[#16291e] text-[#7BD499] shadow-sm shadow-[#7BD499]/20'
                  : 'border border-transparent bg-transparent text-[#9FA7B5] hover:bg-white/5 hover:text-[#F4EFE2]'
              }`}
            >
              <Crown className="h-3.5 w-3.5" />
              <span>Personal Records</span>
            </button>
          </div>

          {activeTab === 'SPEEDRUNS' && (
            <div className="flex items-center gap-2">
              <span className="text-[11px] text-[#9FA7B5]">Filter:</span>
              <select
                value={selectedDungeonFilter}
                onChange={(e) => setSelectedDungeonFilter(e.target.value)}
                className="rounded-md border border-white/15 bg-[#0a0d14] px-2.5 py-1 text-xs text-[#E5B24C] outline-none"
              >
                <option value="ALL">All Dungeons ({speedruns.length})</option>
                {dungeonSites.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="flex items-center gap-2 text-xs text-[#9FA7B5] font-mono">
            <span>Shard: <strong className="text-[#F4EFE2]">{roomId}</strong></span>
            <span>·</span>
            <span>Party: <strong className="text-[#7BD499]">{remotePlayers.length + 1} heroes</strong></span>
          </div>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {/* TAB 1: SPEEDRUNS */}
          {activeTab === 'SPEEDRUNS' && (
            <div className="space-y-3">
              <div className="grid grid-cols-12 text-[11px] font-semibold uppercase tracking-wider text-[#9FA7B5] px-3">
                <div className="col-span-1">Rank</div>
                <div className="col-span-3">Dungeon & Floor</div>
                <div className="col-span-2">Time</div>
                <div className="col-span-4">Party Members</div>
                <div className="col-span-2 text-right">Shard & Date</div>
              </div>

              {filteredSpeedruns.length === 0 ? (
                <div className="flex flex-col items-center justify-center p-12 text-center border border-dashed border-white/15 rounded-xl bg-[#121622]">
                  <Clock className="h-10 w-10 text-[#9FA7B5]/50 mb-2" />
                  <div className="text-sm font-semibold text-[#F4EFE2]">No speedruns recorded yet</div>
                  <p className="text-xs text-[#9FA7B5] mt-1 max-w-sm">
                    Descend through dungeon sanctums and slay bosses with your party to set new shard records.
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  {filteredSpeedruns.map((run, idx) => {
                    const isTop1 = idx === 0;
                    const isTop2 = idx === 1;
                    const isTop3 = idx === 2;

                    return (
                      <div
                        key={run.id}
                        className={`grid grid-cols-12 items-center gap-2 rounded-lg border p-3 transition-all ${
                          isTop1
                            ? 'border-[#E5B24C]/60 bg-gradient-to-r from-[#292215] to-[#161a25] shadow-md shadow-[#E5B24C]/10'
                            : isTop2
                              ? 'border-[#C4CDD5]/40 bg-[#171b26]'
                              : isTop3
                                ? 'border-[#CD7F32]/40 bg-[#171b26]'
                                : 'border-white/8 bg-[#121622]/80 hover:bg-[#161c2a]'
                        }`}
                      >
                        {/* Rank */}
                        <div className="col-span-1 flex items-center">
                          {isTop1 ? (
                            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#E5B24C] text-[#14120c] font-black text-xs shadow-md">
                              1
                            </span>
                          ) : isTop2 ? (
                            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#C4CDD5] text-[#141822] font-black text-xs">
                              2
                            </span>
                          ) : isTop3 ? (
                            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#CD7F32] text-[#1a120c] font-black text-xs">
                              3
                            </span>
                          ) : (
                            <span className="flex h-7 w-7 items-center justify-center font-mono text-xs text-[#9FA7B5]">
                              #{idx + 1}
                            </span>
                          )}
                        </div>

                        {/* Dungeon & Floor */}
                        <div className="col-span-3 min-w-0">
                          <div className="font-semibold text-sm text-[#F4EFE2] truncate">
                            {run.dungeonName}
                          </div>
                          <div className="flex items-center gap-1.5 text-xs text-[#9FA7B5]">
                            <span className="font-mono text-[#E5B24C]">Floor {run.floor}</span>
                            <span>·</span>
                            <span>{run.partyMembers.length} {run.partyMembers.length === 1 ? 'Hero' : 'Heroes'}</span>
                          </div>
                        </div>

                        {/* Time */}
                        <div className="col-span-2">
                          <div className="font-mono text-sm font-bold text-[#E5B24C] tracking-wide">
                            {formatDuration(run.timeMs)}
                          </div>
                          <div className="text-[10px] text-[#9FA7B5]">Clear Time</div>
                        </div>

                        {/* Party Members */}
                        <div className="col-span-4 min-w-0">
                          <div className="flex flex-wrap gap-1">
                            {run.partyMembers.map((m, mIdx) => (
                              <span
                                key={mIdx}
                                className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-medium ${
                                  m.name === playerName
                                    ? 'bg-[#7BD499]/20 text-[#7BD499] border border-[#7BD499]/40'
                                    : 'bg-white/5 text-[#D7D1C3]'
                                }`}
                                title={m.title || m.name}
                              >
                                {m.name}
                              </span>
                            ))}
                          </div>
                        </div>

                        {/* Shard & Date */}
                        <div className="col-span-2 text-right">
                          <div className="font-mono text-xs text-[#F4EFE2]">{run.roomId}</div>
                          <div className="text-[10px] text-[#9FA7B5]">{formatRelativeTime(run.timestamp)}</div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB 2: BOSS SLAYERS */}
          {activeTab === 'BOSSES' && (
            <div className="space-y-4">
              {/* Boss cards overview */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {[
                  {
                    name: 'Bone Lich',
                    title: 'Lord of Necromancy',
                    icon: '💀',
                    gradient: 'from-[#2e1c3b] to-[#121622]',
                    border: 'border-[#c084fc]/40',
                    color: 'text-[#c084fc]',
                  },
                  {
                    name: 'Shadow Wyrm',
                    title: 'Bane of Destard',
                    icon: '🐉',
                    gradient: 'from-[#3b1c1c] to-[#121622]',
                    border: 'border-[#f87171]/40',
                    color: 'text-[#f87171]',
                  },
                  {
                    name: 'Ancient Earth Golem',
                    title: 'Crag Titan of Istria',
                    icon: '🗿',
                    gradient: 'from-[#3b2e1c] to-[#121622]',
                    border: 'border-[#fbbf24]/40',
                    color: 'text-[#fbbf24]',
                  },
                ].map((boss) => {
                  const stat = bossStats[boss.name];
                  return (
                    <div
                      key={boss.name}
                      className={`rounded-xl border ${boss.border} bg-gradient-to-b ${boss.gradient} p-4 shadow-lg`}
                    >
                      <div className="flex items-start justify-between">
                        <div>
                          <div className="text-2xl mb-1">{boss.icon}</div>
                          <div className={`font-display font-bold text-base ${boss.color}`}>
                            {boss.name}
                          </div>
                          <div className="text-[11px] text-[#9FA7B5]">{boss.title}</div>
                        </div>
                        <div className="text-right">
                          <div className="text-lg font-bold font-mono text-[#F4EFE2]">
                            {stat?.total ?? 0}
                          </div>
                          <div className="text-[10px] uppercase tracking-wider text-[#9FA7B5]">World Kills</div>
                        </div>
                      </div>

                      <div className="mt-4 pt-3 border-t border-white/10 space-y-1 text-xs">
                        <div className="flex justify-between text-[#9FA7B5]">
                          <span>Fastest Slay:</span>
                          <span className="font-mono font-bold text-[#E5B24C]">
                            {stat ? formatDuration(stat.fastestMs) : '—'}
                          </span>
                        </div>
                        <div className="flex justify-between text-[#9FA7B5]">
                          <span>Champion:</span>
                          <span className="text-[#F4EFE2] truncate max-w-[140px]">
                            {stat?.bestKiller || 'Unconquered'}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Boss Kill Log */}
              <div className="space-y-2">
                <div className="text-xs font-semibold uppercase tracking-wider text-[#9FA7B5]">
                  Recent Boss Defeat Log ({bossKills.length})
                </div>

                {bossKills.length === 0 ? (
                  <div className="p-8 text-center border border-dashed border-white/10 rounded-lg text-xs text-[#9FA7B5]">
                    No boss defeats recorded yet. Enter a dungeon sanctum to confront the horrors.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {bossKills.map((kill) => (
                      <div
                        key={kill.id}
                        className="flex items-center justify-between gap-3 rounded-lg border border-white/10 bg-[#121622] p-3 text-xs"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-red-950/60 border border-red-500/30 text-red-400">
                            <Skull className="h-4 w-4" />
                          </div>
                          <div className="min-w-0">
                            <div className="font-semibold text-sm text-[#F4EFE2] truncate">
                              {kill.bossName} slain in {kill.dungeonName} (Floor {kill.floor})
                            </div>
                            <div className="text-[11px] text-[#9FA7B5] truncate">
                              Final Strike by <strong className="text-[#E5B24C]">{kill.killerName}</strong> with {kill.partyMembers.length} heroes
                            </div>
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          <div className="font-mono font-bold text-[#7BD499]">
                            {formatDuration(kill.killTimeMs)}
                          </div>
                          <div className="text-[10px] text-[#9FA7B5]">{formatRelativeTime(kill.timestamp)}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 3: PERSONAL RECORDS */}
          {activeTab === 'PERSONAL' && (
            <div className="space-y-4">
              {/* Hero Banner */}
              <div className="rounded-xl border border-[#7BD499]/40 bg-gradient-to-r from-[#14261b] to-[#10141f] p-5 shadow-lg">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-display text-xl font-bold text-[#F4EFE2]">{playerName}</h3>
                      <span className="rounded bg-[#7BD499]/20 border border-[#7BD499]/40 px-2.5 py-0.5 text-xs font-semibold text-[#7BD499]">
                        Current Hero
                      </span>
                    </div>
                    <div className="text-xs text-[#9FA7B5] mt-0.5">
                      Shard: <span className="font-mono text-[#F4EFE2]">{roomId}</span> · Active Floor: <span className="text-[#E5B24C] font-bold">Floor {currentFloor}</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-3 text-center">
                    <div className="rounded-lg bg-black/40 border border-white/10 px-3 py-2">
                      <div className="font-mono text-lg font-bold text-[#E5B24C]">Floor {highestFloor}</div>
                      <div className="text-[10px] uppercase text-[#9FA7B5]">Highest Floor</div>
                    </div>
                    <div className="rounded-lg bg-black/40 border border-white/10 px-3 py-2">
                      <div className="font-mono text-lg font-bold text-[#7BD499]">{personalRuns.length}</div>
                      <div className="text-[10px] uppercase text-[#9FA7B5]">Speedruns</div>
                    </div>
                    <div className="rounded-lg bg-black/40 border border-white/10 px-3 py-2">
                      <div className="font-mono text-lg font-bold text-[#EB7C75]">{personalKills.length}</div>
                      <div className="text-[10px] uppercase text-[#9FA7B5]">Boss Slayings</div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Personal speedruns list */}
              <div>
                <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#9FA7B5]">
                  Your Speedruns & Dungeon Clears ({personalRuns.length})
                </div>

                {personalRuns.length === 0 ? (
                  <div className="p-8 text-center border border-dashed border-white/10 rounded-lg text-xs text-[#9FA7B5]">
                    No personal speedruns saved yet. Clear any dungeon floor to record your fastest time!
                  </div>
                ) : (
                  <div className="space-y-2">
                    {personalRuns.map((run) => (
                      <div
                        key={run.id}
                        className="flex items-center justify-between gap-3 rounded-lg border border-white/10 bg-[#121622] p-3 text-xs"
                      >
                        <div>
                          <div className="font-semibold text-sm text-[#F4EFE2]">
                            {run.dungeonName} · Floor {run.floor}
                          </div>
                          <div className="text-[11px] text-[#9FA7B5]">
                            Party of {run.partyMembers.length} heroes in {run.roomId}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="font-mono text-sm font-bold text-[#E5B24C]">
                            {formatDuration(run.timeMs)}
                          </div>
                          <div className="text-[10px] text-[#9FA7B5]">{formatRelativeTime(run.timestamp)}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer info bar */}
        <div className="border-t border-white/10 bg-[#10131d] px-5 py-3 flex items-center justify-between text-xs text-[#9FA7B5]">
          <div className="flex items-center gap-2">
            <Sparkles className="h-3.5 w-3.5 text-[#E5B24C]" />
            <span>Records sync across all cooperative shard sessions automatically.</span>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[#b08e52]/40 bg-[#241e15] px-4 py-1.5 font-medium text-[#E5B24C] hover:bg-[#342b1e] transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
