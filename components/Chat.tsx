'use client';

import { useEffect, useRef } from 'react';
import { CLIENTS, DAYS } from '@/lib/clients';
import type { ClientId, LogEntry, MoveType, Mood } from '@/lib/types';
import { Avatar } from './Avatar';
import { Icon, systemIconName } from './Icons';
import { MoodTag } from './Meters';

interface ChatProps {
  log: LogEntry[];
  /** Optimistic bubble shown while the server is judging a move. */
  pendingBubble: { clientId: ClientId; move: MoveType; text: string } | null;
  /** Client shown with typing dots while we wait for the AI. */
  typingClient: ClientId | null;
  typingLabel?: string;
}

const SOURCE_LABEL: Record<string, string> = { gemini: 'Gemini', groq: 'Groq' };

function Speaking({ clientId, mood, reaction, badge }: { clientId: ClientId; mood: Mood; reaction?: boolean; badge?: string }) {
  return (
    <div className="msg-meta">
      <span className="msg-name">{CLIENTS[clientId].name}</span>
      {!reaction && <span className="msg-role">{CLIENTS[clientId].role}</span>}
      <MoodTag mood={mood} />
      {badge && (
        <span className="msg-ai" title="Written by AI, in character">
          <Icon name="sparkle" size={10} />
          {badge}
        </span>
      )}
    </div>
  );
}

function ClientRow({
  clientId,
  mood,
  text,
  reaction = false,
  badge,
  beat,
}: {
  clientId: ClientId;
  mood: Mood;
  text: string;
  reaction?: boolean;
  badge?: string;
  beat?: 1 | 2 | 3;
}) {
  const cfg = CLIENTS[clientId];
  return (
    <div
      className={`msg-row msg-client${reaction ? ' is-reaction' : ''}`}
      style={{ ['--c' as string]: cfg.color, ['--c-ink' as string]: cfg.colorInk, ['--c-soft' as string]: cfg.colorSoft }}
      data-beat={beat}
    >
      <Avatar id={clientId} mood={mood} size={40} />
      <div className="msg-body">
        <Speaking clientId={clientId} mood={mood} reaction={reaction} badge={badge} />
        <div className="bubble bubble-client">{text}</div>
      </div>
    </div>
  );
}

function PlayerRow({
  clientId,
  move,
  text,
  chips,
  optimistic = false,
}: {
  clientId: ClientId;
  move: MoveType;
  text: string;
  chips: { key: string; delta: number; text: string; tone: 'good' | 'bad' | 'neutral' }[];
  optimistic?: boolean;
}) {
  return (
    <div className={`msg-row msg-player${optimistic ? ' is-optimistic' : ''}`} data-move={move}>
      <div className="msg-body">
        <div className="bubble bubble-player">
          {move === 'ghost' ? <span className="ghosted">…left on read</span> : text}
        </div>
        {chips.length > 0 && (
          <div className="chips">
            {chips.map((c, i) => (
              <span
                key={`${c.key}-${i}`}
                className={`chip chip-${c.tone}`}
                style={{ ['--i' as string]: i }}
                title={c.key === 'invoice' ? 'IOU — Mrs. Next-Week pays two nights later if her patience is 40+' : undefined}
              >
                <Icon name={c.key === 'scope' ? 'scope' : c.key === 'patience' ? 'heart' : c.key === 'cash' ? 'coin' : 'receipt'} size={12} />
                {c.text}
              </span>
            ))}
          </div>
        )}
      </div>
      <span className="you-badge" aria-hidden="true">
        You
      </span>
    </div>
  );
}

function NightCard({ entry }: { entry: Extract<LogEntry, { kind: 'night' }> }) {
  return (
    <div className="night-card">
      <div className="night-head">
        <span className="night-moon">
          <Icon name="moon" size={16} />
        </span>
        <span className="night-title">Night falls</span>
        <span className="night-days">
          Day {entry.day} → {Math.min(entry.day + 1, DAYS)}
        </span>
      </div>
      <ul className="night-items">
        {entry.items.map((item, i) => (
          <li key={i} className={`night-item tone-${item.tone}`}>
            <span className="night-item-icon">
              <Icon name={systemIconName(item.icon)} size={15} />
            </span>
            <span>{item.text}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function SystemNotice({ entry }: { entry: Extract<LogEntry, { kind: 'system' }> }) {
  const big = entry.icon === 'exit' || entry.icon === 'skull' || entry.icon === 'flame' || entry.icon === 'trophy';
  return (
    <div className={`notice tone-${entry.tone}${big ? ' notice-big' : ''}`} data-icon={entry.icon}>
      <span className="notice-icon">
        <Icon name={systemIconName(entry.icon)} size={big ? 20 : 15} />
      </span>
      <span className="notice-text">{entry.text}</span>
    </div>
  );
}

function LogItem({ entry }: { entry: LogEntry }) {
  switch (entry.kind) {
    case 'divider':
      return (
        <div className="day-divider">
          <span className="day-divider-pill">
            Day {entry.day}
            <em>of {DAYS}</em>
          </span>
        </div>
      );
    case 'client':
      return (
        <ClientRow
          clientId={entry.clientId}
          mood={entry.mood}
          text={entry.text}
          badge={SOURCE_LABEL[entry.source]}
        />
      );
    case 'reaction':
      return <ClientRow clientId={entry.clientId} mood={entry.mood} text={entry.text} reaction />;
    case 'player':
      return <PlayerRow clientId={entry.clientId} move={entry.move} text={entry.text} chips={entry.chips} />;
    case 'night':
      return <NightCard entry={entry} />;
    case 'system':
      return <SystemNotice entry={entry} />;
  }
}

function TypingRow({ clientId, label, mood }: { clientId: ClientId; label: string; mood?: Mood }) {
  const cfg = CLIENTS[clientId];
  return (
    <div
      className="msg-row msg-client typing-row"
      style={{ ['--c' as string]: cfg.color, ['--c-ink' as string]: cfg.colorInk, ['--c-soft' as string]: cfg.colorSoft }}
      role="status"
      aria-live="polite"
    >
      <Avatar id={clientId} mood={mood ?? 'neutral'} size={40} />
      <div className="msg-body">
        <div className="msg-meta">
          <span className="msg-name">{cfg.name}</span>
          <span className="typing-label">{label}</span>
        </div>
        <div className="bubble bubble-client bubble-typing" aria-label={`${cfg.name} is typing`}>
          <span className="dot" />
          <span className="dot" />
          <span className="dot" />
        </div>
      </div>
    </div>
  );
}

export function Chat({ log, pendingBubble, typingClient, typingLabel = 'typing…' }: ChatProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const firstScroll = useRef(true);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const behavior: ScrollBehavior = firstScroll.current || reduce ? 'auto' : 'smooth';
    firstScroll.current = false;
    el.scrollTo({ top: el.scrollHeight, behavior });
  }, [log.length, pendingBubble, typingClient]);

  // If a scope/patience change reveals a beat, the bottom entry may grow; keep pinned on resize too.
  useEffect(() => {
    const el = scrollRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    let pinned = true;
    const onScroll = () => {
      pinned = el.scrollHeight - el.scrollTop - el.clientHeight < 90;
    };
    el.addEventListener('scroll', onScroll, { passive: true });
    const ro = new ResizeObserver(() => {
      if (pinned) el.scrollTop = el.scrollHeight;
    });
    ro.observe(el);
    return () => {
      el.removeEventListener('scroll', onScroll);
      ro.disconnect();
    };
  }, []);

  const pendingClientCfg = pendingBubble ? CLIENTS[pendingBubble.clientId] : null;

  return (
    <div className="chat-scroll" ref={scrollRef} aria-live="polite" aria-label="Client chat">
      <div className="chat-inner">
        {log.map((entry) => (
          <LogItem key={entry.id} entry={entry} />
        ))}

        {pendingBubble && pendingClientCfg && (
          <PlayerRow clientId={pendingBubble.clientId} move={pendingBubble.move} text={pendingBubble.text} chips={[]} optimistic />
        )}

        {typingClient && <TypingRow clientId={typingClient} label={pendingBubble ? typingLabel : 'typing…'} />}

        <div className="chat-end" aria-hidden="true" />
      </div>
    </div>
  );
}
