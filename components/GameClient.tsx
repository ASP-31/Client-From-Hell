'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { computeAchievements } from '@/lib/achievements';
import { CLIENT_ORDER, DAYS, FREE_TEXT_MAX, getKind, modeLabel } from '@/lib/clients';
import { dailyKeyFor, dailyLabelFromKey } from '@/lib/format';
import { snapshotMeters } from '@/lib/mood';
import { buttonReplyText } from '@/lib/replies';
import {
  loadSoundEnabled,
  playBuzz,
  playCoin,
  playLose,
  playPop,
  playWin,
  setSoundEnabled,
  syncSound,
} from '@/lib/sound';
import { clearRun, loadRun, saveRun } from '@/lib/storage';
import { loadStreak, recordDailyPlay } from '@/lib/streak';
import type {
  ButtonMove,
  ClientId,
  GameMode,
  GameState,
  MeterState,
  MoveType,
  StatusResponse,
  TurnResponse,
} from '@/lib/types';
import { Chat } from './Chat';
import { Composer } from './Composer';
import { GameOver } from './GameOver';
import { BrandMark, Icon } from './Icons';
import { Landing } from './Landing';
import { AiPill } from './Meters';
import { MobileHud } from './MobileHud';
import { Sidebar } from './Sidebar';

type Phase = 'boot' | 'landing' | 'game' | 'over';
type MoveInput = { type: ButtonMove } | { type: 'free'; text: string };

/** Keyboard shortcuts for the four quick replies. */
const SHORTCUT_MOVES: Record<string, ButtonMove> = {
  a: 'accept',
  p: 'pushback',
  q: 'quote',
  g: 'ghost',
};

interface PendingBubble {
  clientId: ClientId;
  move: MoveType;
  text: string;
}

interface Shake {
  key: number;
  level: 'soft' | 'hard';
}

/** Pacing of the staged reveal after the server answers a move. */
const BEAT_1_TO_2_MS = 1000;
const BEAT_2_TO_3_MS = 1000;
const OVERLAY_DELAY_MS = 1400;

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

function isStatusResponse(data: unknown): data is StatusResponse {
  if (!data || typeof data !== 'object') return false;
  const d = data as Record<string, unknown>;
  return d.ok === true && typeof d.dailyKey === 'string' && typeof d.dailyLabel === 'string' && !!d.providers;
}

export function GameClient() {
  const [phase, setPhase] = useState<Phase>('boot');
  const [status, setStatus] = useState<StatusResponse | null>(null);
  const [statusFailed, setStatusFailed] = useState(false);
  const [state, setState] = useState<GameState | null>(null);
  const [visibleCount, setVisibleCount] = useState(0);
  const [meters, setMeters] = useState<MeterState | null>(null);
  const [pendingShown, setPendingShown] = useState(true);
  const [awaiting, setAwaiting] = useState(false);
  const [pendingBubble, setPendingBubble] = useState<PendingBubble | null>(null);
  const [typingClient, setTypingClient] = useState<ClientId | null>(null);
  const [draft, setDraft] = useState('');
  const [starting, setStarting] = useState<GameMode | null>(null);
  const [landingError, setLandingError] = useState<string | null>(null);
  const [overError, setOverError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [shake, setShake] = useState<Shake | null>(null);
  const [confirmAbandon, setConfirmAbandon] = useState<'back' | 'newrun' | null>(null);
  const [soundOn, setSoundOn] = useState(false);
  const [showSoundHint, setShowSoundHint] = useState(false);
  const [showKeyHint, setShowKeyHint] = useState(false);
  const [streak, setStreak] = useState(0);

  const flowRef = useRef(0);
  const shakeTimer = useRef<number | null>(null);
  const shakeNonce = useRef(0);
  const soundHintDismissed = useRef(false);
  const keyHintDismissed = useRef(false);
  /* Browser Back guard: one extra history entry while a run is active. */
  const historyGuard = useRef(false);
  const playingRef = useRef(false);

  const triggerShake = useCallback((level: 'soft' | 'hard') => {
    shakeNonce.current += 1;
    setShake({ key: shakeNonce.current, level });
    if (shakeTimer.current) window.clearTimeout(shakeTimer.current);
    shakeTimer.current = window.setTimeout(() => setShake(null), level === 'hard' ? 640 : 480);
  }, []);

  const refreshStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/turn', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'status' }),
      });
      const data: unknown = await res.json().catch(() => null);
      if (res.ok && isStatusResponse(data)) {
        setStatus(data);
        setStatusFailed(false);
      } else {
        setStatusFailed(true);
      }
    } catch {
      setStatusFailed(true);
    }
  }, []);

  /* ---------------- boot: load saved run + AI status ---------------- */
  useEffect(() => {
    void refreshStatus();
    const sound = loadSoundEnabled();
    syncSound(sound);
    setSoundOn(sound);
    setStreak(loadStreak(dailyKeyFor()));
    const saved = loadRun();
    if (saved) {
      setState(saved);
      setVisibleCount(saved.log.length);
      setMeters(snapshotMeters(saved));
      setPendingShown(true);
      setPhase('game');
    } else {
      setPhase('landing');
    }
    return () => {
      if (shakeTimer.current) window.clearTimeout(shakeTimer.current);
    };
  }, [refreshStatus]);

  /* ---------------- close the abandon dialog with Escape ---------------- */
  useEffect(() => {
    if (confirmAbandon === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setConfirmAbandon(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [confirmAbandon]);

  /* ---------------- browser Back: ask before leaving a run ---------------- */
  useEffect(() => {
    playingRef.current = phase === 'game' && state?.status === 'playing';
  }, [phase, state?.status]);

  useEffect(() => {
    if (phase !== 'game' || state?.status !== 'playing' || historyGuard.current) return;
    historyGuard.current = true;
    window.history.pushState({ cfh: 'game' }, '');
  }, [phase, state?.status]);

  useEffect(() => {
    const onPop = () => {
      if (!historyGuard.current) return;
      if (playingRef.current) {
        // Put the guard entry back so the next Back press is caught too.
        window.history.pushState({ cfh: 'game' }, '');
        setConfirmAbandon('back');
      } else {
        // The guard entry was already used up. Do not step back again on leave.
        historyGuard.current = false;
      }
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const toggleSound = useCallback(() => {
    const next = !soundOn;
    setSoundEnabled(next);
    setSoundOn(next);
    soundHintDismissed.current = true;
    setShowSoundHint(false);
    if (next) playPop();
  }, [soundOn]);

  const dismissSoundHint = useCallback(() => {
    soundHintDismissed.current = true;
    setShowSoundHint(false);
  }, []);

  /* Point at the Sound off button when a run starts, then get out of the way. */
  useEffect(() => {
    if (phase !== 'game' || soundOn || soundHintDismissed.current) return;
    setShowSoundHint(true);
    const timer = window.setTimeout(() => {
      soundHintDismissed.current = true;
      setShowSoundHint(false);
    }, 9000);
    return () => window.clearTimeout(timer);
  }, [phase, soundOn]);

  const dismissKeyHint = useCallback(() => {
    keyHintDismissed.current = true;
    setShowKeyHint(false);
  }, []);

  /* Show the A / P / Q / G keys when a run starts, until the first reply or a few seconds. */
  useEffect(() => {
    if (phase !== 'game' || keyHintDismissed.current) return;
    setShowKeyHint(true);
    const timer = window.setTimeout(() => {
      keyHintDismissed.current = true;
      setShowKeyHint(false);
    }, 12000);
    return () => window.clearTimeout(timer);
  }, [phase]);

  const adoptProviders = useCallback((providers: TurnResponse['providers']) => {
    setStatus((prev) => {
      if (prev) return { ...prev, providers };
      const key = dailyKeyFor();
      return { ok: true, providers, dailyKey: key, dailyLabel: dailyLabelFromKey(key), fallbackNote: null };
    });
    setStatusFailed(false);
  }, []);

  /* ------------------------------ start ------------------------------ */
  const startGame = useCallback(
    async (mode: GameMode) => {
      if (starting) return;
      flowRef.current += 1;
      setStarting(mode);
      setLandingError(null);
      setOverError(null);
      try {
        const res = await fetch('/api/turn', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'start', mode }),
        });
        const data = (await res.json().catch(() => null)) as (TurnResponse | { ok: false; error?: string }) | null;
        if (!res.ok || !data || data.ok !== true) {
          const msg = data && 'error' in data && data.error ? data.error : 'Could not open your inbox. Try again.';
          throw new Error(msg);
        }
        const turn = data as TurnResponse;
        adoptProviders(turn.providers);
        setState(turn.state);
        setVisibleCount(turn.state.log.length);
        setMeters(snapshotMeters(turn.state));
        setPendingShown(true);
        setPendingBubble(null);
        setTypingClient(null);
        setAwaiting(false);
        setDraft('');
        setError(null);
        setShake(null);
        setConfirmAbandon(null);
        saveRun(turn.state);
        if (mode === 'daily') setStreak(recordDailyPlay(turn.state.dailyKey ?? dailyKeyFor()));
        setPhase('game');
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Could not open your inbox. Try again.';
        setLandingError(msg);
        setOverError(msg);
      } finally {
        setStarting(null);
      }
    },
    [adoptProviders, starting],
  );

  /* ------------------------------ submit a move ------------------------------ */
  const submitMove = useCallback(
    async (move: MoveInput) => {
      const prev = state;
      const prevMeters = meters;
      if (!prev || !prevMeters || prev.status !== 'playing' || awaiting || phase !== 'game' || !pendingShown) return;

      const clientId = prev.pending.clientId;
      const kindId = prev.pending.kindId;
      const cleanFree = move.type === 'free' ? move.text.replace(/\s+/g, ' ').trim().slice(0, FREE_TEXT_MAX) : '';
      if (move.type === 'free' && !cleanFree) return;

      const text =
        move.type === 'free' ? cleanFree : buttonReplyText(move.type, clientId, getKind(clientId, kindId));
      const payloadMove: MoveInput = move.type === 'free' ? { type: 'free', text: cleanFree } : { type: move.type };

      const flow = ++flowRef.current;
      setError(null);
      setAwaiting(true);
      if (!keyHintDismissed.current) {
        keyHintDismissed.current = true;
        setShowKeyHint(false);
      }
      setPendingBubble({ clientId, move: move.type, text });
      setTypingClient(clientId);
      playPop();
      if (move.type === 'free') setDraft('');

      let turn: TurnResponse;
      try {
        const res = await fetch('/api/turn', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'move', state: prev, move: payloadMove }),
        });
        const data = (await res.json().catch(() => null)) as (TurnResponse | { ok: false; error?: string }) | null;
        if (!res.ok || !data || data.ok !== true) {
          const msg = data && 'error' in data && data.error ? data.error : 'Your reply did not go through. Try again.';
          throw new Error(msg);
        }
        turn = data as TurnResponse;
      } catch (err) {
        if (flowRef.current !== flow) return;
        const raw = err instanceof Error ? err.message : '';
        const friendly =
          !raw || /failed to fetch|load failed|networkerror|fetch failed/i.test(raw)
            ? 'Connection hiccup — your reply was not sent. Try again.'
            : raw;
        setAwaiting(false);
        setPendingBubble(null);
        setTypingClient(null);
        if (move.type === 'free') setDraft((d) => d || cleanFree);
        setError(friendly);
        return;
      }
      if (flowRef.current !== flow) return;

      const next = turn.state;
      const newEntries = next.log.slice(prev.log.length);
      const beat1 = newEntries.filter((e) => (e.beat ?? 1) === 1).length;
      const beat2 = newEntries.filter((e) => e.beat === 2).length;
      const beat3 = newEntries.filter((e) => e.beat === 3).length;
      const ended = next.status !== 'playing';
      const afterNight = snapshotMeters(next);
      const base = prev.log.length;

      /* ---- beat 1: the reply, the reaction, the chips ---- */
      setPendingBubble(null);
      setTypingClient(null);
      setState(next);
      setMeters(turn.stage);
      setVisibleCount(base + beat1);
      setPendingShown(false);
      if (turn.providers) adoptProviders(turn.providers);
      if (ended) clearRun();
      else saveRun(next);

      const scopeDiff = turn.stage.scope - prevMeters.scope;
      const patienceDiff = turn.stage.clients[clientId].patience - prevMeters.clients[clientId].patience;
      const quitNow = turn.stage.clients[clientId].left && !prevMeters.clients[clientId].left;
      const cashDiff1 = turn.stage.cash - prevMeters.cash;
      const patienceDrop1 = CLIENT_ORDER.some(
        (id) => turn.stage.clients[id].patience < prevMeters.clients[id].patience,
      );
      if (cashDiff1 > 0) playCoin();
      if (patienceDrop1) playBuzz();
      if (turn.stage.scope >= 100 || quitNow || turn.stage.cash <= 0 || patienceDiff <= -18) triggerShake('hard');
      else if (scopeDiff >= 8 || patienceDiff <= -10 || Math.abs(cashDiff1) >= 25) triggerShake('soft');

      /* ---- beat 2: night falls ---- */
      await sleep(beat2 > 0 ? BEAT_1_TO_2_MS : 500);
      if (flowRef.current !== flow) return;
      if (beat2 > 0) {
        setVisibleCount(base + beat1 + beat2);
        setMeters(afterNight);
        const cashDiff2 = afterNight.cash - turn.stage.cash;
        const patienceDrop2 = CLIENT_ORDER.some(
          (id) => afterNight.clients[id].patience < turn.stage.clients[id].patience,
        );
        if (cashDiff2 > 0) playCoin();
        if (patienceDrop2) playBuzz();
        if (ended && afterNight.cash <= 0) triggerShake('hard');
        else if (!ended && afterNight.cash - turn.stage.cash <= -25) triggerShake('soft');
      }

      if (ended) {
        await sleep(OVERLAY_DELAY_MS);
        if (flowRef.current !== flow) return;
        if (next.outcome?.result === 'won') playWin();
        else playLose();
        setAwaiting(false);
        setPhase('over');
        return;
      }

      /* ---- beat 3: the next client starts typing, then their message lands ---- */
      if (beat3 > 0) {
        setTypingClient(next.pending.clientId);
        await sleep(beat2 > 0 ? BEAT_2_TO_3_MS : 450);
        if (flowRef.current !== flow) return;
        setVisibleCount(base + beat1 + beat2 + beat3);
        setTypingClient(null);
      }
      setPendingShown(true);
      setAwaiting(false);
    },
    [state, meters, awaiting, phase, pendingShown, adoptProviders, triggerShake],
  );

  const onSendDraft = useCallback(() => {
    void submitMove({ type: 'free', text: draft });
  }, [draft, submitMove]);

  const onQuickMove = useCallback(
    (m: ButtonMove) => {
      void submitMove({ type: m });
    },
    [submitMove],
  );

  /* Keyboard shortcuts: A = accept, P = push back, Q = quote, G = ghost. */
  useEffect(() => {
    if (phase !== 'game' || !state || state.status !== 'playing' || awaiting || !pendingShown || confirmAbandon !== null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target instanceof HTMLElement ? e.target : null;
      if (target) {
        if (target.isContentEditable) return;
        const tag = target.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      }
      const move = SHORTCUT_MOVES[e.key.toLowerCase()];
      if (!move) return;
      e.preventDefault();
      void submitMove({ type: move });
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, state, awaiting, pendingShown, confirmAbandon, submitMove]);

  /* ------------------------------ abandon / home ------------------------------ */
  const resetToLanding = useCallback(() => {
    flowRef.current += 1;
    if (historyGuard.current) {
      historyGuard.current = false;
      playingRef.current = false;
      window.history.back();
    }
    clearRun();
    setState(null);
    setMeters(null);
    setVisibleCount(0);
    setPendingBubble(null);
    setTypingClient(null);
    setPendingShown(true);
    setAwaiting(false);
    setDraft('');
    setError(null);
    setOverError(null);
    setLandingError(null);
    setShake(null);
    setConfirmAbandon(null);
    setPhase('landing');
    void refreshStatus();
  }, [refreshStatus]);

  /* --------------------------------- render --------------------------------- */

  if (phase === 'boot') {
    return (
      <div className="boot">
        <BrandMark />
        <span className="boot-note">Opening the inbox…</span>
      </div>
    );
  }

  if (phase === 'landing' || !state || !meters) {
    return (
      <Landing
        status={status}
        statusFailed={statusFailed}
        starting={starting}
        error={landingError}
        streak={streak}
        onStart={(mode) => void startGame(mode)}
      />
    );
  }

  const playing = state.status === 'playing';
  const shownPendingClient = playing && pendingShown ? state.pending.clientId : null;
  const dailyLabel = state.dailyKey ? dailyLabelFromKey(state.dailyKey) : status?.dailyLabel ?? '';
  const modeBadge =
    state.mode === 'daily' ? `Daily Client${dailyLabel ? ` · ${dailyLabel}` : ''}` : modeLabel(state.mode);
  const typingLabel = pendingBubble?.move === 'free' ? 'reading your reply…' : 'typing…';
  const shellInert = phase === 'over' || confirmAbandon !== null;

  return (
    <div
      className={`app-shell${shake ? ` shake-${shake.level}` : ''}`}
      data-shake={shake ? shake.key : undefined}
    >
      <header className="topbar" inert={shellInert ? true : undefined}>
        <div className="topbar-left">
          <BrandMark
            compact
            onClick={() => {
              if (playing) setConfirmAbandon('back');
              else resetToLanding();
            }}
            label={playing ? 'Back to start — asks before abandoning this run' : 'Back to start'}
          />
          <span className="mode-tag" data-mode={state.mode} title={state.mode === 'daily' ? 'Everyone gets the same run today' : 'A fresh randomised run'}>
            <Icon name={state.mode === 'daily' ? 'clock' : 'refresh'} size={12} />
            {modeBadge}
          </span>
          <span className="day-tag" title="How far you are in the run">
            <Icon name="clock" size={12} />
            Day {Math.max(1, Math.min(state.day, DAYS))} of {DAYS}
          </span>
        </div>
        <div className="topbar-right">
          <AiPill status={status} failed={statusFailed} />
          <div className="sound-wrap">
            <button
              type="button"
              className="newrun-btn sound-btn"
              onClick={toggleSound}
              aria-pressed={soundOn}
              aria-label={soundOn ? 'Sound on. Mute sound.' : 'Sound off. Turn sound on.'}
              title={soundOn ? 'Sound on' : 'Sound off'}
            >
              <Icon name={soundOn ? 'volume' : 'volumeOff'} size={14} />
              <span>{soundOn ? 'Sound on' : 'Sound off'}</span>
            </button>
            {showSoundHint && !soundOn && (
              <div className="sound-hint" role="status">
                <span className="sound-hint-arrow" aria-hidden="true" />
                <span>Sound is off. Click the speaker to turn it on.</span>
                <button
                  type="button"
                  className="sound-hint-x"
                  onClick={dismissSoundHint}
                  aria-label="Dismiss sound tip"
                >
                  <Icon name="x" size={11} />
                </button>
              </div>
            )}
          </div>
          <button
            type="button"
            className="newrun-btn"
            onClick={() => setConfirmAbandon('newrun')}
            disabled={awaiting || !playing}
            title="Abandon this run and start over"
          >
            <Icon name="refresh" size={14} />
            <span>New run</span>
          </button>
        </div>
      </header>

      <div className="mobile-hud-wrap" inert={shellInert ? true : undefined}>
        <MobileHud meters={meters} plan={state.plan} pendingClient={shownPendingClient} playing={playing} />
      </div>

      <div className="game-grid" inert={shellInert ? true : undefined}>
        <section className="chat-panel" aria-label="Client chat">
          <Chat
            log={state.log.slice(0, visibleCount)}
            pendingBubble={pendingBubble}
            typingClient={typingClient}
            typingLabel={typingLabel}
          />
          {error && (
            <div className="game-error" role="alert">
              <Icon name="warn" size={15} />
              <span>{error}</span>
              <button type="button" onClick={() => setError(null)} aria-label="Dismiss error">
                <Icon name="x" size={14} />
              </button>
            </div>
          )}
          <Composer
            clientId={state.pending.clientId}
            kindId={state.pending.kindId}
            draft={draft}
            onDraftChange={setDraft}
            onMove={onQuickMove}
            onSend={onSendDraft}
            disabled={awaiting || !pendingShown || !playing}
            showKeyHint={showKeyHint}
            onDismissKeyHint={dismissKeyHint}
          />
        </section>

        <Sidebar meters={meters} plan={state.plan} pendingClient={shownPendingClient} playing={playing} />
      </div>

      {phase === 'over' && state.outcome && (
        <GameOver
          outcome={state.outcome}
          mode={state.mode}
          dailyKey={state.dailyKey ?? status?.dailyKey ?? null}
          cash={state.cash}
          scope={state.scope}
          clients={CLIENT_ORDER.map((id) => ({
            id,
            left: state.clients[id].left,
            leftDay: state.clients[id].leftDay,
          }))}
          streak={streak}
          achievements={computeAchievements({
            stats: state.stats,
            outcome: state.outcome,
            cash: state.cash,
            clients: CLIENT_ORDER.map((id) => ({ left: state.clients[id].left })),
          })}
          status={status}
          statusFailed={statusFailed}
          busy={starting !== null}
          error={overError}
          onPlayAgain={() => void startGame(state.mode)}
          onPlayOtherMode={() => void startGame(state.mode === 'daily' ? 'random' : 'daily')}
          onHome={resetToLanding}
        />
      )}

      {confirmAbandon !== null && playing && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="abandon-title" onClick={() => setConfirmAbandon(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <span className="modal-kicker">
              <Icon name="warn" size={14} /> Day {Math.max(1, Math.min(state.day, DAYS))} of {DAYS}
            </span>
            <h2 id="abandon-title">{confirmAbandon === 'back' ? 'Leave this game?' : 'Abandon this run?'}</h2>
            <p>
              {confirmAbandon === 'back'
                ? 'You will go back to the home screen. Your progress this run will be gone.'
                : 'Your progress will be gone. The clients will pretend they never met you.'}
            </p>
            <div className="modal-actions">
              <button type="button" className="btn btn-primary" onClick={() => setConfirmAbandon(null)} autoFocus>
                Keep playing
              </button>
              <button type="button" className="btn btn-danger" onClick={resetToLanding}>
                {confirmAbandon === 'back' ? 'Leave game' : 'Abandon run'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

