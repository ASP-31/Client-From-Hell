'use client';

import { useRef, useState } from 'react';
import { CLIENTS, CLIENT_ORDER, DAYS, modeLabel } from '@/lib/clients';
import { dailyLabelFromKey } from '@/lib/format';
import { playPop } from '@/lib/sound';
import type { GameMode, Mood, StatusResponse } from '@/lib/types';
import { Avatar } from './Avatar';
import { AiPill, aiSummary } from './Meters';
import { BrandMark, Icon, type IconName } from './Icons';

interface LandingProps {
  status: StatusResponse | null;
  statusFailed: boolean;
  starting: GameMode | null;
  error: string | null;
  streak: number;
  onStart: (mode: GameMode) => void;
}

const CAST_MOODS: Record<string, Mood> = { logo: 'happy', nextweek: 'neutral', quickcall: 'happy' };

const MOVES: { name: string; icon: IconName; hint: string; tone: string; key: string }[] = [
  { name: 'Accept', icon: 'check', hint: 'Scope up, mood up', tone: 'accept', key: 'A' },
  { name: 'Push back', icon: 'hand', hint: 'Scope down, mood down', tone: 'pushback', key: 'P' },
  { name: 'Quote extra', icon: 'tag', hint: 'Risk it for cash', tone: 'quote', key: 'Q' },
  { name: 'Ghost', icon: 'ghost', hint: 'A gamble', tone: 'ghost', key: 'G' },
];

export function Landing({ status, statusFailed, starting, error, streak, onStart }: LandingProps) {
  const dailyKey = status?.dailyKey ?? null;
  const dailyLabel = status?.dailyLabel ?? (dailyKey ? dailyLabelFromKey(dailyKey) : null);
  const ai = aiSummary(status, statusFailed);
  const busy = starting !== null;

  /* Easter egg: five quick clicks on the logo make it bigger. Mr. Logo would approve. */
  const [logoBig, setLogoBig] = useState(false);
  const logoTaps = useRef<number[]>([]);
  const onLogoTap = () => {
    if (logoBig) return;
    const now = Date.now();
    const taps = [...logoTaps.current.filter((t) => now - t < 2500), now];
    logoTaps.current = taps;
    if (taps.length >= 5) {
      logoTaps.current = [];
      setLogoBig(true);
      playPop();
    }
  };

  return (
    <main className="landing">
      <header className="landing-top">
        <div className="landing-top-left">
          <BrandMark
            onClick={onLogoTap}
            big={logoBig}
            label={logoBig ? 'Mr. Logo approves' : 'Client From Hell logo'}
          />
          {logoBig && <span className="logo-big-note">Make the logo bigger, they said.</span>}
        </div>
        <div className="landing-top-right">
          {streak > 0 && (
            <span className="streak-pill" title="You played the Daily Client on back-to-back days">
              <Icon name="flame" size={12} />
              {streak}-day streak
            </span>
          )}
          <AiPill status={status} failed={statusFailed} />
        </div>
      </header>

      <section className="hero">
        <div className="hero-copy">
          <p className="eyebrow">
            <span className="eyebrow-pill">
              <Icon name="bolt" size={12} />
              Freelance survival game
            </span>
            <span className="eyebrow-plain">2 minutes · no login · no tutorial</span>
          </p>
          <h1 className="hero-title">
            Three clients.
            <br />
            Ten days.
            <br />
            <span className="hero-title-mark">One inbox from hell.</span>
          </h1>
          <p className="hero-sub">
            They&apos;ll add &ldquo;one tiny thing&rdquo;, promise to pay next week and book a &ldquo;5-minute call&rdquo;.
            Say yes and you burn out. Say no and you go broke. Reply however you like —{' '}
            <strong>they read it and react.</strong>
          </p>

          <div className="hero-cta">
            <button
              type="button"
              className="btn btn-primary btn-hero"
              onClick={() => onStart('daily')}
              disabled={busy}
            >
              <span className="btn-hero-main">
                <span>{starting === 'daily' ? 'Opening your inbox…' : "Start today's Daily Client"}</span>
                <Icon name="arrowRight" size={20} />
              </span>
              <span className="btn-hero-sub">
                {dailyLabel ? `Same run for everyone · ${dailyLabel}` : 'Same run for everyone today'}
              </span>
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-hero-alt"
              onClick={() => onStart('random')}
              disabled={busy}
            >
              <span className="btn-hero-main">
                <span>{starting === 'random' ? 'Shuffling clients…' : 'Random run'}</span>
                <Icon name="refresh" size={17} />
              </span>
              <span className="btn-hero-sub">Fresh requests every run</span>
            </button>
          </div>

          {error && (
            <p className="landing-error" role="alert">
              <Icon name="warn" size={15} />
              {error}
            </p>
          )}

          <p className="hero-foot">
            <Icon name="sparkle" size={13} />
            {ai.live
              ? 'AI writes every client and judges what you type. Game code clamps every number.'
              : 'Clients run on built-in scripted lines and a keyword judge until AI keys are added.'}
          </p>
        </div>

        <div className="cast" aria-label="The clients">
          {CLIENT_ORDER.map((id, i) => {
            const cfg = CLIENTS[id];
            return (
              <article
                key={id}
                className="cast-card"
                data-client={id}
                style={{
                  ['--c' as string]: cfg.color,
                  ['--c-ink' as string]: cfg.colorInk,
                  ['--c-soft' as string]: cfg.colorSoft,
                  ['--rot' as string]: i === 0 ? '-2.2deg' : i === 1 ? '1.6deg' : '-1.2deg',
                  ['--shift' as string]: i === 0 ? '0px' : i === 1 ? '18px' : '6px',
                }}
              >
                <span className="cast-tape" aria-hidden="true" />
                <div className="cast-top">
                  <Avatar id={id} mood={CAST_MOODS[id] ?? 'neutral'} size={84} pop />
                  <div className="cast-id">
                    <h3>{cfg.name}</h3>
                    <p className="cast-role">{cfg.role}</p>
                  </div>
                </div>
                <p className="cast-tagline">&ldquo;{cfg.tagline}&rdquo;</p>
                <p className="cast-pay">
                  <Icon name={cfg.payMode === 'instant' ? 'coin' : 'receipt'} size={13} />
                  {cfg.payLine}
                </p>
              </article>
            );
          })}
        </div>
      </section>

      <section className="landing-moves" aria-label="How you reply">
        <div className="moves-head">
          <h2>Four ways to reply. Or just type.</h2>
          <p>
            Every day one client asks for something unreasonable. Survive {DAYS} days with cash above $0 and scope under
            100. Hit $0, hit 100 scope, or lose all three clients and you&apos;re done.
          </p>
        </div>
        <ul className="moves-list">
          {MOVES.map((m) => (
            <li key={m.name} className="move-item" data-tone={m.tone}>
              <span className="move-ic">
                <Icon name={m.icon} size={17} />
              </span>
              <span className="move-copy">
                <strong>{m.name}</strong>
                <small>{m.hint}</small>
              </span>
              <kbd className="move-key" title={`Keyboard shortcut: ${m.key}`}>
                {m.key}
              </kbd>
            </li>
          ))}
          <li className="move-item move-type" data-tone="type">
            <span className="move-ic">
              <Icon name="send" size={16} />
            </span>
            <span className="move-copy">
              <strong>Type anything</strong>
              <small>They read it. They react.</small>
            </span>
          </li>
        </ul>
      </section>

      <footer className="landing-foot">
        <span>Client From Hell · a {modeLabel('daily')} every day</span>
        <span>
          AI writes the clients · <strong>game code</strong> clamps every number and owns every rule
        </span>
      </footer>
    </main>
  );
}
