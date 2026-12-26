import { useState } from 'react';
import { RefreshCw, Send, Trophy, Users, X } from 'lucide-react';
import type { ChatMessage, RemotePlayerState } from '../shared/protocol';
import { getTownDef } from '../shared/world';

interface PartyDrawerProps {
  roomId: string;
  selfId: string | null;
  connected: boolean;
  floor: number;
  bossDefeated: boolean;
  players: RemotePlayerState[];
  chat: ChatMessage[];
  onSwitchRoom: (roomId: string) => void;
  onSendChat: (text: string) => void;
  onReviveAlly: (playerId: string) => void;
  onRequestTrade: (playerId: string) => void;
  onResetDungeon: () => void;
  onOpenLeaderboard?: () => void;
  onClose: () => void;
}

export function PartyDrawer({
  roomId,
  selfId,
  connected,
  floor,
  bossDefeated,
  players,
  chat,
  onSwitchRoom,
  onSendChat,
  onReviveAlly,
  onRequestTrade,
  onResetDungeon,
  onOpenLeaderboard,
  onClose,
}: PartyDrawerProps) {
  const [roomInput, setRoomInput] = useState(roomId);
  const [chatInput, setChatInput] = useState('');

  const handleJoin = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = roomInput.trim();
    if (cleaned) onSwitchRoom(cleaned);
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    const text = chatInput.trim();
    if (!text) return;
    onSendChat(text);
    setChatInput('');
  };

  return (
    <div className="hud-panel hud-drawer-enter pointer-events-auto flex h-full w-full max-w-[94vw] sm:max-w-[390px] flex-col rounded-2xl text-[#F4EFE2]">
      <div className="flex items-center justify-between border-b border-white/10 px-4 py-3.5">
        <div>
          <h2 className="font-display text-lg font-semibold tracking-wide">
            Shard & Party
          </h2>
          <div className="text-xs text-[#B3AB99]">
            <span>{connected ? 'Synced' : 'Reconnecting'}</span>
            <span className="mx-1.5">·</span>
            <span>Floor {floor}</span>
            {bossDefeated && (
              <>
                <span className="mx-1.5">·</span>
                <span className="text-[#5DC489]">Boss Slain</span>
              </>
            )}
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          {onOpenLeaderboard && (
            <button
              type="button"
              onClick={onOpenLeaderboard}
              title="Open Cooperative Leaderboards"
              className="hud-btn flex items-center gap-1 rounded-xl px-2.5 py-1 text-xs text-[#E5B24C]"
            >
              <Trophy className="h-3.5 w-3.5" />
              <span>Records</span>
            </button>
          )}
          <button
            onClick={onClose}
            className="hud-btn rounded-xl p-1.5 text-[#B3AB99] hover:text-[#F4EFE2]"
            aria-label="Close party drawer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Room Instance Switcher */}
      <form onSubmit={handleJoin} className="flex items-center gap-2 border-b border-[#b08e52]/20 px-4 py-2.5">
        <input
          value={roomInput}
          onChange={(e) => setRoomInput(e.target.value)}
          placeholder="Shard room ID"
          className="min-w-0 flex-1 rounded border border-[#b08e52]/30 bg-[#0f1117] px-2.5 py-1.5 font-mono text-xs text-[#F4EFE2] outline-none focus:border-[#E5B24C]"
        />
        <button type="submit" className="hud-btn rounded px-2.5 py-1.5 text-xs font-medium whitespace-nowrap">
          Join
        </button>
        <button
          type="button"
          onClick={onResetDungeon}
          title="Reset dungeon to Floor 1"
          className="hud-btn rounded p-1.5 text-[#B3AB99] hover:text-[#F4EFE2]"
        >
          <RefreshCw className="h-3.5 w-3.5" />
        </button>
      </form>

      {/* Active Players */}
      <div className="border-b border-[#b08e52]/20 px-4 py-2.5">
        <div className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-[#B3AB99]">
          <Users className="h-3.5 w-3.5" />
          <span>Adventurers ({players.length})</span>
        </div>
        <div className="flex max-h-[140px] flex-col gap-1.5 overflow-y-auto hud-scroll">
          {players.map((p) => (
            <div key={p.id} className="flex items-center justify-between gap-2 rounded bg-[#222630]/80 px-2.5 py-1.5">
              <div className="min-w-0 flex-1">
                <div className="truncate text-xs font-semibold text-[#F4EFE2]">
                  {p.name} {p.id === selfId ? '(You)' : ''}
                </div>
                <div className="text-[10px] text-[#9BA3B4] tabular-nums">
                  {p.zone === 'TOWN' ? getTownDef(p.townId).name : `Dungeon F${floor}`} · {p.notoriety} · {p.hp}/{p.maxHp} HP
                </div>
              </div>
              {p.id !== selfId && (
                <div className="flex shrink-0 items-center gap-1">
                  {p.ghostMode && (
                    <button
                      onClick={() => onReviveAlly(p.id)}
                      className="hud-btn rounded px-2 py-1 text-[11px] text-[#5DC489]"
                    >
                      Revive
                    </button>
                  )}
                  <button
                    onClick={() => onRequestTrade(p.id)}
                    className="hud-btn rounded px-2 py-1 text-[11px] text-[#E5B24C]"
                  >
                    Trade
                  </button>
                </div>
              )}
            </div>
          ))}
          {players.length === 0 && (
            <div className="text-xs text-[#9BA3B4]">Waiting for shard snapshot…</div>
          )}
        </div>
      </div>

      {/* Co-op Chat */}
      <div className="hud-scroll flex-1 overflow-y-auto px-4 py-2.5">
        <div className="flex flex-col gap-1.5">
          {chat.map((m) => (
            <div key={m.id} className={`text-xs ${m.system ? 'text-[#E5B24C]' : 'text-[#E2E8F0]'}`}>
              <span className="font-semibold">{m.senderName}: </span>
              <span>{m.text}</span>
            </div>
          ))}
        </div>
      </div>

      <form onSubmit={handleSend} className="flex items-center gap-2 border-t border-[#b08e52]/20 px-4 py-2.5">
        <input
          value={chatInput}
          onChange={(e) => setChatInput(e.target.value)}
          placeholder="Message shard…"
          maxLength={160}
          className="min-w-0 flex-1 rounded border border-[#b08e52]/30 bg-[#0f1117] px-2.5 py-1.5 text-xs text-[#F4EFE2] outline-none focus:border-[#E5B24C]"
        />
        <button type="submit" className="hud-btn rounded p-1.5 text-[#E5B24C]" aria-label="Send message">
          <Send className="h-3.5 w-3.5" />
        </button>
      </form>
    </div>
  );
}
