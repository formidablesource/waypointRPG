import React from 'react';
import {
  Anvil,
  Award,
  BookOpen,
  Compass,
  FlameKindling,
  FlaskConical,
  HeartPulse,
  ScrollText,
  Shield,
  ShoppingBag,
  Sparkles,
  Landmark,
  Wrench,
  X,
} from 'lucide-react';
import type { TownInteractable } from '../shared/dungeon';
import type { InnQuest } from '../shared/ultimaAdventures';
import type { TownNpcRole } from '../game/models';

export interface TownNpcInfo {
  id: string;
  role: TownNpcRole;
  name: string;
  title: string;
  townId: string;
  townName: string;
  x: number;
  z: number;
}

interface NpcDialogueModalProps {
  npc: TownNpcInfo | null;
  innQuest: InnQuest | null;
  ghostMode: boolean;
  playerName: string;
  nearestDungeonName: string;
  onClose: () => void;
  onTakeQuest: () => void;
  onClaimQuest: () => void;
  onAbandonQuest: () => void;
  onOpenStation: (kind: TownInteractable['kind']) => void;
  onOpenCodexTab: (tab: 'OVERVIEW' | 'QUESTS' | 'FACTIONS' | 'SURVIVAL' | 'MARKET_SETTINGS') => void;
  onOpenAtlas: () => void;
}

const ROLE_COPY: Record<
  TownNpcRole,
  {
    greeting: (townName: string, playerName: string, nearestDungeon: string) => string;
    stationKind?: TownInteractable['kind'];
    stationLabel?: string;
    secondaryStation?: { kind: TownInteractable['kind']; label: string };
    codexTab?: 'OVERVIEW' | 'QUESTS' | 'FACTIONS' | 'SURVIVAL' | 'MARKET_SETTINGS';
    codexLabel?: string;
  }
> = {
  QUESTMASTER: {
    greeting: (townName, playerName, nearestDungeon) =>
      `Well met, ${playerName}. Caravan riders out of ${townName} report fresh trouble near ${nearestDungeon}. Pick up a bounty contract or check the guild ledger.`,
    codexTab: 'QUESTS',
    codexLabel: 'Open Quest & Follower Ledger',
  },
  SMITH: {
    greeting: (townName) =>
      `Step up to the anvil! Bring ore and arcane essence from the hills around ${townName}, and I will help temper steel or mend battered armor.`,
    stationKind: 'FORGE',
    stationLabel: 'Use Anvil & Forge',
    secondaryStation: { kind: 'REPAIR' as TownInteractable['kind'], label: 'Repair Equipment' },
  },
  MERCHANT: {
    greeting: (townName) =>
      `Fine provisions, bandages, lockpicks, and reagents freshly arrived in ${townName}. Need supplies before the next delve?`,
    stationKind: 'VENDOR' as TownInteractable['kind'],
    stationLabel: 'Browse Merchant Stall',
    codexTab: 'MARKET_SETTINGS',
    codexLabel: 'Open Auction House',
  },
  ALCHEMIST: {
    greeting: (_townName, _playerName, nearestDungeon) =>
      `Mind the vapors! A few lesser cure and mana flasks can save a delve inside ${nearestDungeon}. Let us distill something potent.`,
    stationKind: 'ALCHEMY',
    stationLabel: 'Use Alchemy Bench',
  },
  COOK: {
    greeting: (townName) =>
      `Empty bellies dull the sharpest sword. Warm bread, roasted trout, and spiced stew keep your stamina steady on the roads out of ${townName}.`,
    stationKind: 'HEARTH',
    stationLabel: 'Cook at the Hearth',
    codexTab: 'SURVIVAL',
    codexLabel: 'View Buff Cuisine',
  },
  BANKER: {
    greeting: (townName) =>
      `Your bullion and spare reagents rest safely inside the ${townName} vault. Check the ledger or visit the Auction House anytime.`,
    stationKind: 'BANK',
    stationLabel: 'Open Bank Vault',
    codexTab: 'MARKET_SETTINGS',
    codexLabel: 'Open Auction House',
  },
  GUARD: {
    greeting: (townName, _playerName, nearestDungeon) =>
      `Keep your blade sheathed inside ${townName}'s stone ring. Beyond the road lies ${nearestDungeon} — light both Runic Seals inside before challenging its sanctum.`,
    codexTab: 'FACTIONS',
    codexLabel: 'Guilds & Karma Standing',
  },
  PRIEST: {
    greeting: (townName) =>
      `May the Virtues steady your stride in ${townName}. I mend fractured spirits, cleanse curses, and restore fallen wanderers without fee.`,
    stationKind: 'PRIEST',
    stationLabel: 'Receive Blessing / Resurrect',
  },
};

function renderRoleIcon(role: TownNpcRole) {
  switch (role) {
    case 'QUESTMASTER':
      return <ScrollText className="h-5 w-5 text-amber-300" />;
    case 'SMITH':
      return <Anvil className="h-5 w-5 text-orange-300" />;
    case 'MERCHANT':
      return <ShoppingBag className="h-5 w-5 text-sky-300" />;
    case 'ALCHEMIST':
      return <FlaskConical className="h-5 w-5 text-violet-300" />;
    case 'COOK':
      return <FlameKindling className="h-5 w-5 text-amber-200" />;
    case 'BANKER':
      return <Landmark className="h-5 w-5 text-emerald-300" />;
    case 'PRIEST':
      return <HeartPulse className="h-5 w-5 text-cyan-300" />;
    default:
      return <Shield className="h-5 w-5 text-slate-300" />;
  }
}

export const NpcDialogueModal: React.FC<NpcDialogueModalProps> = ({
  npc,
  innQuest,
  ghostMode,
  playerName,
  nearestDungeonName,
  onClose,
  onTakeQuest,
  onClaimQuest,
  onAbandonQuest,
  onOpenStation,
  onOpenCodexTab,
  onOpenAtlas,
}) => {
  if (!npc) return null;

  const cfg = ROLE_COPY[npc.role];
  const questComplete = !!innQuest && innQuest.progress >= innQuest.targetCount;
  const showsQuestControls =
    npc.role === 'QUESTMASTER' ||
    (innQuest && (innQuest.giverNpc === npc.name || questComplete)) ||
    npc.role === 'GUARD';

  return (
    <div className="pointer-events-auto fixed bottom-24 left-1/2 z-40 w-[min(94vw,520px)] -translate-x-1/2 rounded-xl border border-amber-500/35 bg-[#0e121a] p-4 shadow-2xl">
      <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-3">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-amber-500/35 bg-[#171d29]">
            {renderRoleIcon(npc.role)}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-['Cinzel'] text-base font-bold text-amber-100">{npc.name}</h3>
              {npc.role === 'QUESTMASTER' && !innQuest && (
                <span className="font-['JetBrains_Mono'] text-[11px] font-bold text-amber-400">! Quest Available</span>
              )}
              {questComplete && (
                <span className="font-['JetBrains_Mono'] text-[11px] font-bold text-emerald-400">? Ready to Turn In</span>
              )}
            </div>
            <p className="text-xs text-slate-400">
              {npc.title} · {npc.townName}
            </p>
          </div>
        </div>
        <button
          onClick={onClose}
          className="rounded-lg border border-slate-700/80 bg-[#171d29] p-1.5 text-slate-400 hover:border-amber-500/40 hover:text-slate-100"
          title="Close Dialogue"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <p className="mt-3 text-[13px] leading-relaxed text-slate-200">
        “{cfg.greeting(npc.townName, playerName, nearestDungeonName)}”
      </p>

      {showsQuestControls && (
        <div className="mt-3 rounded-lg border border-amber-500/25 bg-[#141925] p-3">
          {!innQuest ? (
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-xs font-semibold text-amber-200">Town Bounty Board</div>
                <div className="text-[11px] text-slate-400">
                  Accept a contract for gold, fame, and realm standing.
                </div>
              </div>
              <button
                onClick={onTakeQuest}
                className="flex shrink-0 items-center gap-1.5 rounded-lg border border-amber-500/50 bg-amber-500/15 px-3 py-1.5 text-xs font-semibold text-amber-200 hover:bg-amber-500/25"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Accept Quest
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-xs font-semibold text-amber-200">
                    {innQuest.title}
                    <span className="ml-2 font-['JetBrains_Mono'] text-[11px] text-slate-400">
                      ({innQuest.progress}/{innQuest.targetCount})
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-400">
                    {innQuest.description || `${innQuest.targetItem} · ${innQuest.dungeonName}`}
                  </div>
                </div>
                <div className="shrink-0 text-right font-['JetBrains_Mono'] text-[11px] text-amber-300">
                  +{innQuest.rewardGold}g · +{innQuest.rewardFame} Fame
                </div>
              </div>

              <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className={`h-full transition-all ${questComplete ? 'bg-emerald-400' : 'bg-amber-400'}`}
                  style={{ width: `${Math.min(100, (innQuest.progress / Math.max(1, innQuest.targetCount)) * 100)}%` }}
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-0.5">
                <button
                  onClick={onAbandonQuest}
                  className="rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1 text-[11px] text-slate-400 hover:text-slate-200"
                >
                  Abandon
                </button>
                {questComplete && (
                  <button
                    onClick={onClaimQuest}
                    className="flex items-center gap-1 rounded-md border border-emerald-400/50 bg-emerald-500/20 px-3 py-1 text-[11px] font-semibold text-emerald-200 hover:bg-emerald-500/30"
                  >
                    <Award className="h-3.5 w-3.5" />
                    Claim Reward
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-2">
        {cfg.stationKind && cfg.stationLabel && (
          <button
            onClick={() => {
              onOpenStation(cfg.stationKind!);
              onClose();
            }}
            className="flex items-center gap-1.5 rounded-lg border border-amber-500/45 bg-amber-500/15 px-3 py-1.5 text-xs font-semibold text-amber-100 hover:bg-amber-500/25"
          >
            {renderRoleIcon(npc.role)}
            <span>{npc.role === 'PRIEST' && ghostMode ? 'Resurrect Spirit (Free)' : cfg.stationLabel}</span>
          </button>
        )}

        {cfg.secondaryStation && (
          <button
            onClick={() => {
              onOpenStation(cfg.secondaryStation!.kind);
              onClose();
            }}
            className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#171d29] px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-amber-500/40"
          >
            <Wrench className="h-3.5 w-3.5 text-slate-300" />
            <span>{cfg.secondaryStation.label}</span>
          </button>
        )}

        {cfg.codexTab && cfg.codexLabel && (
          <button
            onClick={() => {
              onOpenCodexTab(cfg.codexTab!);
              onClose();
            }}
            className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#171d29] px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-amber-500/40"
          >
            <BookOpen className="h-3.5 w-3.5 text-amber-300" />
            <span>{cfg.codexLabel}</span>
          </button>
        )}

        <button
          onClick={() => {
            onOpenAtlas();
            onClose();
          }}
          className="ml-auto flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#171d29] px-3 py-1.5 text-xs font-medium text-slate-300 hover:border-sky-500/40 hover:text-sky-200"
        >
          <Compass className="h-3.5 w-3.5 text-sky-300" />
          <span>World Atlas</span>
        </button>
      </div>
    </div>
  );
};
