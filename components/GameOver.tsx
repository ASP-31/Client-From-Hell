'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import type { Achievement } from '@/lib/achievements';
import { CLIENTS, CLIENT_ORDER, DAYS, modeLabel } from '@/lib/clients';
import { dailyLabelFromKey } from '@/lib/format';
import type { Outcome, StatusResponse } from '@/lib/types';
import { Icon } from './Icons';
import { aiSummary } from './Meters';

interface GameOverProps {
  outcome: Outcome;
  mode: 'daily' | 'random';
  dailyKey: string | null;
  cash: number;
  scope: number;
  clients: { id: (typeof CLIENT_ORDER)[number]; left: boolean; leftDay: number | null }[];
  streak: number;
  achievements: Achievement[];
  status: StatusResponse | null;
  statusFailed: boolean;
  busy: boolean;
  error: string | null;
  onPlayAgain: () => void;
  onPlayOtherMode: () => void;
  onHome: () => void;
}

function useCountUp(target: number, duration = 1100): number {
  const [value, setValue] = useState(0);
  useEffect(() => {
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduce) {
      setValue(target);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setValue(Math.round(target * eased));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);
  return value;
}

function shareBaseText(outcome: Outcome, mode: 'daily' | 'random', dailyKey: string | null, cash: number): string {
  const daily = mode === 'daily' && dailyKey ? `Daily Client, ${dailyLabelFromKey(dailyKey)}` : '';
  if (outcome.result === 'won') {
    return [
      `I survived all ${DAYS} days of Client From Hell${daily ? ` (${daily})` : ''} — rank: ${outcome.rank}, ${outcome.score} pts, $${Math.max(0, cash)} left.`,
      'Three impossible clients, one inbox. Think you can outlast me?',
    ].join(' ');
  }
  return [
    `Client From Hell got me${daily ? ` in ${daily}` : ''}: ${outcome.rank} on Day ${outcome.daysSurvived}, ${outcome.score} pts.`,
    'Three impossible clients, one inbox. Think you can survive all 10 days?',
  ].join(' ');
}

function shareUrl(): string {
  if (typeof window === 'undefined') return 'https://client-from-hell.vercel.app';
  return `${window.location.origin}/`;
}

const CONFETTI_COLORS = ['#F0502A', '#FFC53D', '#2F6BFF', '#B23A7E', '#0E9D8A', '#FFF6E6'];

function Confetti() {
  const pieces = useMemo(
    () =>
      Array.from({ length: 28 }, (_, i) => {
        const r1 = ((i * 73) % 100) / 100;
        const r2 = ((i * 37 + 11) % 100) / 100;
        const r3 = ((i * 53 + 7) % 100) / 100;
        return {
          left: `${Math.round(r1 * 100)}%`,
          delay: `${(r2 * 0.9).toFixed(2)}s`,
          duration: `${(2.6 + r3 * 1.8).toFixed(2)}s`,
          color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
          width: 7 + Math.round(r3 * 7),
          height: 10 + Math.round(r2 * 8),
          tilt: Math.round(r1 * 360),
          round: i % 4 === 0,
        };
      }),
    [],
  );
  return (
    <div className="confetti" aria-hidden="true">
      {pieces.map((p, i) => (
        <span
          key={i}
          style={{
            left: p.left,
            width: p.width,
            height: p.height,
            background: p.color,
            borderRadius: p.round ? '50%' : '2px',
            animationDelay: p.delay,
            animationDuration: p.duration,
            ['--tilt' as string]: `${p.tilt}deg`,
          }}
        />
      ))}
    </div>
  );
}

export function GameOver({
  outcome,
  mode,
  dailyKey,
  cash,
  clients,
  streak,
  achievements,
  status,
  statusFailed,
  busy,
  error,
  onPlayAgain,
  onPlayOtherMode,
  onHome,
}: GameOverProps) {
  const won = outcome.result === 'won';
  const counted = useCountUp(outcome.score);
  const [shareState, setShareState] = useState<'idle' | 'copied' | 'shared' | 'failed'>('idle');
  const timerRef = useRef<number | null>(null);
  const shareBtnRef = useRef<HTMLButtonElement>(null);
  const fallbackRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    shareBtnRef.current?.focus({ preventScroll: true });
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  useEffect(() => {
    if (shareState === 'failed' && fallbackRef.current) {
      fallbackRef.current.focus({ preventScroll: true });
      fallbackRef.current.select();
    }
  }, [shareState]);

  const text = shareBaseText(outcome, mode, dailyKey, cash);
  const url = typeof window !== 'undefined' ? shareUrl() : '';
  const shareRows = Math.min(7, Math.max(3, Math.ceil((text.length + url.length + 2) / 36)));
  const xHref = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`;
  const ai = aiSummary(status, statusFailed);
  const dayLabel = mode === 'daily' && dailyKey ? `Daily Client · ${dailyLabelFromKey(dailyKey)}` : modeLabel(mode);

  async function handleShare() {
    const full = `${text} ${url}`;
    if (timerRef.current) window.clearTimeout(timerRef.current);
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        await navigator.share({ title: 'Client From Hell', text, url });
        setShareState('shared');
        timerRef.current = window.setTimeout(() => setShareState('idle'), 2400);
        return;
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
    }
    let copied = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(full);
        copied = true;
      }
    } catch {
      copied = false;
    }
    if (!copied) {
      try {
        const ta = document.createElement('textarea');
        ta.value = full;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.top = '-1000px';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        copied = document.execCommand('copy');
        document.body.removeChild(ta);
      } catch {
        copied = false;
      }
    }
    if (copied) {
      setShareState('copied');
      timerRef.current = window.setTimeout(() => setShareState('idle'), 2600);
    } else {
      setShareState('failed');
    }
  }

  return (
    <div className="over-backdrop" role="dialog" aria-modal="true" aria-labelledby="over-headline">
      {won && <Confetti />}
      <div className="over-card" data-result={outcome.result} data-reason={outcome.reason}>
        <div className="over-top">
          <span className="over-kicker">
            <span className="over-kicker-dot" aria-hidden="true" />
            {dayLabel} · {outcome.daysSurvived}/{DAYS} days survived
          </span>
          <h2 id="over-headline" className="over-headline">
            {outcome.headline}
          </h2>
          <p className="over-sub">{outcome.subline}</p>
        </div>

        <div className="rank-sticker" data-result={outcome.result}>
          <span className="rank-kicker">Your rank</span>
          <strong className="rank-name">{outcome.rank}</strong>
          <span className="rank-blurb">{outcome.rankBlurb}</span>
        </div>

        <div className="over-stats">
          <div className="score-tile">
            <span className="score-label">Final score</span>
            <strong className="score-value">{counted}</strong>
            <span className="score-unit">points</span>
          </div>
          <ul className="breakdown" aria-label="Score breakdown">
            {outcome.breakdown.map((b) => (
              <li key={b.label}>
                <span>{b.label}</span>
                <b data-tone={b.tone ?? 'neutral'}>{b.value}</b>
              </li>
            ))}
          </ul>
        </div>

        <div className="over-clients" aria-label="Where the clients ended up">
          {clients.map((c) => {
            const cfg = CLIENTS[c.id];
            return (
              <span key={c.id} className="over-client" data-left={c.left} style={{ ['--c' as string]: cfg.color, ['--c-soft' as string]: cfg.colorSoft }}>
                <AvatarDot id={c.id} />
                {cfg.name}
                <em>{c.left ? `quit day ${c.leftDay}` : 'still on speaking terms'}</em>
              </span>
            );
          })}
          {mode === 'daily' && streak > 0 && (
            <span className="streak-pill over-streak" title="Your Daily Client streak">
              <Icon name="flame" size={12} />
              {streak}-day streak
            </span>
          )}
        </div>

        {achievements.length > 0 && (
          <div className="over-stickers" aria-label="Stickers earned this run">
            <span className="over-stickers-title">Stickers earned</span>
            <ul className="stickers-list">
              {achievements.map((a) => (
                <li key={a.id} className="sticker">
                  {a.label}
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="over-actions">
          <button ref={shareBtnRef} type="button" className="btn btn-primary btn-lg over-share" onClick={handleShare}>
            <Icon name={shareState === 'copied' || shareState === 'shared' ? 'check' : 'share'} size={18} />
            {shareState === 'copied'
              ? 'Copied — go brag'
              : shareState === 'shared'
                ? 'Shared!'
                : shareState === 'failed'
                  ? 'Share score again'
                  : 'Share score'}
          </button>
          <button type="button" className="btn btn-secondary btn-lg" onClick={onPlayAgain} disabled={busy}>
            {busy ? 'Dealing…' : mode === 'daily' ? "Replay today's Daily" : 'Run it back'}
          </button>
          <button type="button" className="btn btn-ghost btn-lg" onClick={onPlayOtherMode} disabled={busy}>
            {mode === 'daily' ? 'Try a Random run' : "Play today's Daily"}
          </button>
          <a className="btn btn-ghost btn-lg over-x" href={xHref} target="_blank" rel="noopener noreferrer">
            <Icon name="xSocial" size={14} />
            Post on X
          </a>
        </div>

        {shareState === 'failed' && (
          <div className="share-fallback">
            <p>Clipboard is blocked here — your score text is selected below. Press Ctrl/⌘ + C to copy it.</p>
            <textarea
              ref={fallbackRef}
              readOnly
              rows={shareRows}
              value={`${text} ${url}`}
              onFocus={(e) => e.currentTarget.select()}
              aria-label="Share text to copy"
            />
          </div>
        )}

        {error && (
          <p className="over-error" role="alert">
            {error}
          </p>
        )}

        <div className="over-foot">
          <button type="button" className="link-btn" onClick={onHome}>
            ← Back to start
          </button>
          <span className="over-foot-note">
            AI: {ai.label.replace(/^AI live · /, '')} · rules enforced by game code
          </span>
        </div>
      </div>
    </div>
  );
}

/** Tiny coloured dot with the client's initial, used in the client summary row. */
function AvatarDot({ id }: { id: (typeof CLIENT_ORDER)[number] }) {
  const cfg = CLIENTS[id];
  return (
    <span className="over-client-dot" aria-hidden="true">
      {cfg.shortName.charAt(0)}
    </span>
  );
}
