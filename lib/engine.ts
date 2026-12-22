import {
  CLIENTS,
  CLIENT_ORDER,
  DAILY_COST,
  DAYS,
  FREE_TEXT_MAX,
  INVOICE_DUE_NIGHTS,
  NEXTWEEK_PAY_PATIENCE,
  REACTIONS,
  REQUEST_KINDS,
  SCOPE_MAX,
  START_CASH,
  START_SCOPE,
  getClient,
  getKind,
  quoteAmountFor,
  type ReactionKey,
  type RequestKind,
} from './clients';
import { clamp, dailyKeyFor } from './format';
import { moodFromPatience } from './mood';
import { hashString, mulberry32, pickIndex, randomSeed, roll01, shuffleWithRng } from './rng';
import { buttonReplyText } from './replies';
import type {
  AIJudgment,
  AiSource,
  ButtonMove,
  ClientId,
  ClientRuntime,
  EffectChip,
  EndReason,
  GameMode,
  GameState,
  Invoice,
  LogEntry,
  MeterState,
  Mood,
  NightItem,
  Outcome,
  PendingRequest,
  PlanDay,
  SystemIcon,
  Verdict,
} from './types';

/* ------------------------------------------------------------------ */
/* Tunables that aren't client-specific                                */
/* ------------------------------------------------------------------ */

/** Score thresholds for win ranks (calibrated with scripts/simulate.ts). */
export const WIN_RANK_THRESHOLDS = [
  { min: 960, rank: 'Underpaid Legend', blurb: 'You survived ten days, held your boundaries and still got paid. Frame this.' },
  { min: 925, rank: 'Scope Whisperer', blurb: 'You said no like a poet and still got invoices cleared. Rare air.' },
  { min: 890, rank: 'Invoice Therapist', blurb: 'You healed their chaos without losing your mind. Mostly.' },
  { min: 850, rank: 'Freelance Firefighter', blurb: 'Everything was on fire. You survived anyway.' },
  { min: -Infinity, rank: 'Barely Employed', blurb: 'You made it to Day 10. Your sanity is filing a complaint.' },
] as const;

/* ------------------------------------------------------------------ */
/* Small helpers                                                       */
/* ------------------------------------------------------------------ */

export { clamp } from './format';
export { dailyKeyFor, dailyLabelFromKey } from './format';

export function toInt(value: unknown, fallback = 0): number {
  const n = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.round(n);
}

export { moodFromPatience, moodWord } from './mood';

export function cleanText(raw: unknown, maxLen = 420): string {
  if (typeof raw !== 'string') return '';
  const collapsed = raw.replace(/\s+/g, ' ').trim();
  return collapsed.length > maxLen ? collapsed.slice(0, maxLen - 1).trimEnd() + '…' : collapsed;
}

function sum(nums: number[]): number {
  return nums.reduce((a, b) => a + b, 0);
}

/* ------------------------------------------------------------------ */
/* Briefs & plan                                                       */
/* ------------------------------------------------------------------ */

export interface Brief {
  day: number;
  clientId: ClientId;
  kindId: string;
  brief: string;
  fee: number;
  scopeCost: number;
}

export function briefKey(b: { day: number; clientId: ClientId; kindId: string }): string {
  return `${b.day}:${b.clientId}:${b.kindId}`;
}

export function briefFor(day: number, clientId: ClientId, kindId: string): Brief {
  const kind = getKind(clientId, kindId);
  return { day, clientId, kindId: kind.id, brief: kind.brief, fee: kind.fee, scopeCost: kind.scopeCost };
}

export function currentBrief(state: GameState): Brief {
  return briefFor(state.pending.day, state.pending.clientId, state.pending.kindId);
}

/** 10-day plan: 4× Mr. Logo, 3× Mrs. Next-Week, 3× Mr. Quick Call, no back-to-back repeats. */
export function buildPlan(seed: number): PlanDay[] {
  const rng = mulberry32(hashString(`cfh-plan|${seed}`));
  const base: ClientId[] = [
    'logo',
    'logo',
    'logo',
    'logo',
    'nextweek',
    'nextweek',
    'nextweek',
    'quickcall',
    'quickcall',
    'quickcall',
  ];

  let order: ClientId[] | null = null;
  for (let attempt = 0; attempt < 400; attempt++) {
    const candidate = shuffleWithRng(base, rng);
    const noAdjacent = candidate.every((c, i) => i === 0 || c !== candidate[i - 1]);
    const variedStart = candidate[0] !== candidate[candidate.length - 1];
    if (noAdjacent && variedStart) {
      order = candidate;
      break;
    }
  }
  if (!order) {
    order = ['quickcall', 'logo', 'nextweek', 'logo', 'quickcall', 'nextweek', 'logo', 'quickcall', 'nextweek', 'logo'];
  }

  const used: Record<ClientId, Set<string>> = {
    logo: new Set(),
    nextweek: new Set(),
    quickcall: new Set(),
  };

  return order.map((clientId, index) => {
    const pool = REQUEST_KINDS[clientId];
    let available = pool.filter((k) => !used[clientId].has(k.id));
    if (available.length === 0) {
      used[clientId].clear();
      available = pool;
    }
    const idx = Math.floor(rng() * available.length) % available.length;
    const kind = available[idx];
    used[clientId].add(kind.id);
    return { clientId, kindId: kind.id };
  });
}

function substituteKind(state: GameState, day: number, clientId: ClientId): string {
  const pool = REQUEST_KINDS[clientId];
  const idx = pickIndex(state.seed, pool.length, 'sub', day, clientId);
  return pool[idx].id;
}

/** Resolve plan[day-1], substituting the next available client if the planned one quit. */
export function resolvePlannedBrief(state: GameState, day: number): Brief {
  const planned = state.plan[day - 1];
  let clientId = planned.clientId;
  let kindId = planned.kindId;
  if (state.clients[clientId].left) {
    const start = CLIENT_ORDER.indexOf(clientId);
    for (let k = 1; k <= CLIENT_ORDER.length; k++) {
      const cand = CLIENT_ORDER[(start + k) % CLIENT_ORDER.length];
      if (!state.clients[cand].left) {
        clientId = cand;
        kindId = substituteKind(state, day, cand);
        break;
      }
    }
  }
  return briefFor(day, clientId, kindId);
}

/** The brief the next day *would* bring if nobody else quits. Used to pre-write the AI's next message. */
export function peekNextBrief(state: GameState): Brief | null {
  if (state.status !== 'playing') return null;
  if (state.day >= DAYS) return null;
  return resolvePlannedBrief(state, state.day + 1);
}

/* ------------------------------------------------------------------ */
/* Scripted fallbacks                                                  */
/* ------------------------------------------------------------------ */

export function scriptedMessage(seed: number, brief: { day: number; clientId: ClientId; kindId: string }): string {
  const kind = getKind(brief.clientId, brief.kindId);
  const idx = pickIndex(seed, kind.script.length, 'msg', brief.day, brief.clientId, brief.kindId);
  return kind.script[idx];
}

function scriptedReaction(clientId: ClientId, key: ReactionKey, seed: number, day: number): string {
  const pool = REACTIONS[clientId][key];
  const idx = pickIndex(seed, pool.length, 'react', day, clientId, key);
  return pool[idx];
}

/* ------------------------------------------------------------------ */
/* Meter snapshots                                                     */
/* ------------------------------------------------------------------ */

export function meterStateOf(state: GameState): MeterState {
  const clients = {} as MeterState['clients'];
  for (const id of CLIENT_ORDER) {
    const c = state.clients[id];
    clients[id] = {
      patience: c.patience,
      mood: c.mood,
      left: c.left,
      leftDay: c.leftDay,
      invoices: c.invoices.map((inv) => ({ ...inv })),
    };
  }
  return { scope: state.scope, cash: state.cash, day: state.day, clients };
}

/* ------------------------------------------------------------------ */
/* Free-text verdict bounds (the engine's clamp table)                 */
/* ------------------------------------------------------------------ */

export interface VerdictBounds {
  scope: [number, number];
  patience: [number, number];
  cash: [number, number];
}

export interface VerdictContext {
  scopeCost: number;
  freeQuoteCap: number;
  unpaidTotal: number;
}

export function verdictBounds(verdict: Verdict, ctx: VerdictContext): VerdictBounds {
  switch (verdict) {
    case 'accept':
      return { scope: [0, ctx.scopeCost], patience: [2, 10], cash: [0, 0] };
    case 'pushback':
      return { scope: [-10, -3], patience: [-12, 2], cash: [0, ctx.unpaidTotal] };
    case 'quote':
      return { scope: [-8, -2], patience: [-14, 0], cash: [0, ctx.freeQuoteCap] };
    case 'delay':
      return { scope: [-2, 4], patience: [-12, 0], cash: [0, 0] };
    case 'charm':
      return { scope: [-10, 2], patience: [1, 12], cash: [0, ctx.unpaidTotal] };
    case 'rude':
      return { scope: [0, 4], patience: [-40, -12], cash: [0, 0] };
    case 'off_topic':
      return { scope: [0, 3], patience: [-10, -2], cash: [0, 0] };
  }
}

export function defaultVerdictNumbers(verdict: Verdict, ctx: VerdictContext): { scope: number; patience: number } {
  const s = ctx.scopeCost;
  switch (verdict) {
    case 'accept':
      return { scope: Math.round(s * 0.9), patience: 5 };
    case 'pushback':
      return { scope: -6, patience: -5 };
    case 'quote':
      return { scope: -4, patience: -5 };
    case 'delay':
      return { scope: 1, patience: -5 };
    case 'charm':
      return { scope: -4, patience: 5 };
    case 'rude':
      return { scope: 2, patience: -24 };
    case 'off_topic':
      return { scope: 1, patience: -4 };
  }
}

export function verdictContextFor(state: GameState): VerdictContext {
  const clientId = state.pending.clientId;
  const req = getKind(clientId, state.pending.kindId);
  const client = state.clients[clientId];
  return {
    scopeCost: req.scopeCost,
    freeQuoteCap: getClient(clientId).freeQuoteCap,
    unpaidTotal: sum(client.invoices.map((i) => i.amount)),
  };
}

/* ------------------------------------------------------------------ */
/* Create game                                                         */
/* ------------------------------------------------------------------ */

export function createGame(mode: GameMode, opts: { now?: Date; seed?: number; dailyKey?: string } = {}): GameState {
  let dailyKey: string | null = null;
  let seed: number;
  if (mode === 'daily') {
    dailyKey = opts.dailyKey ?? dailyKeyFor(opts.now ?? new Date());
    seed = hashString(`cfh-daily|${dailyKey}`);
  } else {
    seed = (opts.seed ?? randomSeed()) >>> 0;
  }

  const plan = buildPlan(seed);
  const clients = {} as Record<ClientId, ClientRuntime>;
  for (const id of CLIENT_ORDER) {
    const cfg = getClient(id);
    clients[id] = {
      patience: cfg.startPatience,
      left: false,
      leftDay: null,
      invoices: [],
      paidTotal: 0,
      acceptedCount: 0,
      mood: moodFromPatience(cfg.startPatience),
    };
  }

  const first = plan[0];
  const pending: PendingRequest = { day: 1, clientId: first.clientId, kindId: first.kindId, message: '' };

  return {
    version: 1,
    mode,
    seed,
    dailyKey,
    day: 1,
    scope: START_SCOPE,
    cash: START_CASH,
    clients,
    plan,
    pending,
    status: 'playing',
    outcome: null,
    log: [],
    stats: {
      accepted: 0,
      pushedBack: 0,
      quoted: 0,
      quotedWon: 0,
      ghosted: 0,
      typed: 0,
      invoicesPaid: 0,
      totalEarned: 0,
    },
    seq: 0,
  };
}

function nextId(state: GameState, prefix: string): string {
  state.seq += 1;
  return `${prefix}-${state.seq}`;
}

/** Set the pending request for a day and append the divider + client message to the log. */
export function openBrief(
  state: GameState,
  brief: { day: number; clientId: ClientId; kindId: string },
  message: string,
  source: AiSource,
  beat: 1 | 2 | 3 | undefined = undefined,
): void {
  state.pending = { day: brief.day, clientId: brief.clientId, kindId: brief.kindId, message };
  state.log.push({ id: nextId(state, 'div'), kind: 'divider', day: brief.day, beat });
  state.log.push({
    id: nextId(state, 'msg'),
    kind: 'client',
    day: brief.day,
    clientId: brief.clientId,
    text: message,
    mood: state.clients[brief.clientId].mood,
    source,
    beat,
  });
}

/* ------------------------------------------------------------------ */
/* Move resolution                                                     */
/* ------------------------------------------------------------------ */

export type MoveInput =
  | { type: ButtonMove }
  | { type: 'free'; text: string };

export interface ResolveOptions {
  /** Required for free-text moves. Numbers are re-clamped by the engine. */
  judgment?: AIJudgment | null;
  /** Optional AI-written reaction. Ignored if the client quits or ghosts quietly. */
  aiReaction?: string | null;
  /** Optional AI-written next-day message, only used if it targets the exact brief we resolve. */
  aiNextMessage?: string | null;
  aiNextKey?: string | null;
  aiSource?: AiSource;
}

export interface ResolveResult {
  state: GameState;
  /** Meters right after the player's move resolves and before night-time bookkeeping. */
  stage: MeterState;
  ended: boolean;
}

function chip(key: EffectChip['key'], delta: number, text: string, tone: EffectChip['tone']): EffectChip {
  return { key, delta, text, tone };
}

function money(n: number): string {
  return `$${Math.abs(n)}`;
}

function signed(n: number): string {
  return n >= 0 ? `+${n}` : `−${Math.abs(n)}`;
}

function invoiceSum(client: ClientRuntime): number {
  return sum(client.invoices.map((i) => i.amount));
}

export function resolveMove(prev: GameState, move: MoveInput, opts: ResolveOptions = {}): ResolveResult {
  const state = structuredClone(prev);
  const day = state.day;
  const clientId = state.pending.clientId;
  const kindId = state.pending.kindId;
  const cfg = getClient(clientId);
  const req: RequestKind = getKind(clientId, kindId);
  const client = state.clients[clientId];

  let scopeDelta = 0;
  let patienceDelta = 0;
  let cashDelta = 0;
  let invoiceAdded = 0;
  let reactionKey: ReactionKey = 'accept';
  let ghostQuiet = false;
  let reactionText: string | null = null;
  let replyText = '';
  let collectedInvoices: Invoice[] = [];

  if (move.type === 'free') {
    replyText = cleanText(move.text, FREE_TEXT_MAX);
    const ctx = verdictContextFor(state);
    const raw = opts.judgment;
    const verdict: Verdict = raw && isVerdict(raw.verdict) ? raw.verdict : 'off_topic';
    const bounds = verdictBounds(verdict, ctx);
    const defaults = defaultVerdictNumbers(verdict, ctx);

    scopeDelta = clamp(toInt(raw?.scopeChange, defaults.scope), bounds.scope[0], bounds.scope[1]);
    patienceDelta = clamp(toInt(raw?.patienceChange, defaults.patience), bounds.patience[0], bounds.patience[1]);

    const proposedCash = toInt(raw?.cashChange, 0);
    if (verdict === 'quote') {
      const won = clamp(proposedCash, 0, bounds.cash[1]);
      cashDelta = won;
      if (won > 0) {
        client.paidTotal += won;
        state.stats.totalEarned += won;
        state.stats.quoted += 1;
        state.stats.quotedWon += 1;
        reactionKey = 'quote_win';
      } else {
        state.stats.quoted += 1;
        reactionKey = 'quote_lose';
      }
    } else if (verdict === 'pushback' || verdict === 'charm') {
      // Collect whole unpaid invoices, oldest first, without exceeding the proposal.
      const cap = clamp(proposedCash, 0, bounds.cash[1]);
      let running = 0;
      for (const inv of client.invoices) {
        if (running + inv.amount <= cap) {
          collectedInvoices.push(inv);
          running += inv.amount;
        }
      }
      if (running > 0) {
        client.invoices = client.invoices.filter((inv) => !collectedInvoices.some((c) => c.id === inv.id));
        cashDelta = running;
        client.paidTotal += running;
        state.stats.totalEarned += running;
        state.stats.invoicesPaid += collectedInvoices.length;
      }
      reactionKey = verdict === 'pushback' ? 'pushback' : 'charm';
    } else if (verdict === 'accept') {
      // Agreeing to the ask always books the job exactly like pressing Accept: instant payers pay the fee,
      // invoice payers get an IOU. The AI cannot invent a different amount here.
      reactionKey = 'accept';
      if (cfg.payMode === 'instant') {
        cashDelta = req.fee;
        client.paidTotal += req.fee;
        state.stats.totalEarned += req.fee;
      } else {
        invoiceAdded = req.fee;
        client.invoices.push({ id: `inv-${day}-${state.seq}-${client.invoices.length}`, amount: req.fee, day });
      }
      client.acceptedCount += 1;
      state.stats.accepted += 1;
    } else {
      reactionKey = verdict === 'delay' ? 'delay' : verdict === 'rude' ? 'rude' : 'off_topic';
    }
    state.stats.typed += 1;
  } else if (move.type === 'accept') {
    replyText = buttonReplyText('accept', clientId, req);
    scopeDelta = req.scopeCost;
    patienceDelta = cfg.acceptPatience;
    if (cfg.payMode === 'instant') {
      cashDelta = req.fee;
      client.paidTotal += req.fee;
      state.stats.totalEarned += req.fee;
    } else {
      invoiceAdded = req.fee;
      client.invoices.push({ id: `inv-${day}-${state.seq}-${client.invoices.length}`, amount: req.fee, day });
    }
    client.acceptedCount += 1;
    state.stats.accepted += 1;
    reactionKey = 'accept';
  } else if (move.type === 'pushback') {
    replyText = buttonReplyText('pushback', clientId, req);
    scopeDelta = cfg.pushback.scope;
    patienceDelta = cfg.pushback.patience;
    state.stats.pushedBack += 1;
    reactionKey = 'pushback';
  } else if (move.type === 'quote') {
    replyText = buttonReplyText('quote', clientId, req);
    const amount = quoteAmountFor(clientId, req);
    const chance = clamp(cfg.quote.acceptChance + (client.patience - 50) / 250, 0.08, 0.92);
    const roll = roll01(state.seed, 'quote', day, clientId);
    state.stats.quoted += 1;
    if (roll < chance) {
      cashDelta = amount;
      client.paidTotal += amount;
      state.stats.totalEarned += amount;
      state.stats.quotedWon += 1;
      scopeDelta = cfg.quote.success.scope;
      patienceDelta = cfg.quote.success.patience;
      reactionKey = 'quote_win';
    } else {
      scopeDelta = cfg.quote.reject.scope;
      patienceDelta = cfg.quote.reject.patience;
      reactionKey = 'quote_lose';
    }
  } else if (move.type === 'ghost') {
    replyText = buttonReplyText('ghost', clientId, req);
    const g = cfg.ghost;
    const roll = roll01(state.seed, 'ghost', day, clientId);
    state.stats.ghosted += 1;
    if (roll < g.quietChance) {
      scopeDelta = g.quietScope;
      patienceDelta = 0;
      ghostQuiet = true;
    } else if (roll < g.quietChance + g.nagChance) {
      scopeDelta = g.nag.scope;
      patienceDelta = g.nag.patience;
      reactionKey = 'ghost_nag';
    } else {
      scopeDelta = g.worse.scope;
      patienceDelta = g.worse.patience;
      reactionKey = 'ghost_worse';
    }
  } else {
    throw new Error('Unknown move type');
  }

  /* ---- apply scope / patience / cash with clamps ---- */
  const newScope = clamp(state.scope + scopeDelta, 0, SCOPE_MAX);
  const appliedScope = newScope - state.scope;
  state.scope = newScope;

  const newPatience = clamp(client.patience + patienceDelta, 0, 100);
  const appliedPatience = newPatience - client.patience;
  client.patience = newPatience;

  state.cash += cashDelta;
  if (state.cash < -9999) state.cash = -9999;

  client.mood = newPatience <= 0 ? 'furious' : moodFromPatience(newPatience);

  /* ---- chips shown under the player's reply ---- */
  const chips: EffectChip[] = [];
  if (appliedScope !== 0) {
    chips.push(
      chip('scope', appliedScope, `Scope ${signed(appliedScope)} → ${newScope}`, appliedScope > 0 ? 'bad' : 'good'),
    );
  }
  if (appliedPatience !== 0) {
    chips.push(
      chip(
        'patience',
        appliedPatience,
        `Patience ${signed(appliedPatience)} → ${newPatience}`,
        appliedPatience > 0 ? 'good' : 'bad',
      ),
    );
  }
  if (cashDelta > 0) {
    chips.push(chip('cash', cashDelta, `Cash +${money(cashDelta)} → ${money(state.cash)}`, 'good'));
  }
  if (invoiceAdded > 0) chips.push(chip('invoice', invoiceAdded, `IOU +${money(invoiceAdded)}`, 'neutral'));

  state.log.push({
    id: nextId(state, 'you'),
    kind: 'player',
    day,
    clientId,
    move: move.type,
    text: replyText,
    chips,
    beat: 1,
  });

  /* ---- does the client quit? ---- */
  const leaving = !client.left && client.patience <= 0;

  const pushReaction = (text: string) => {
    state.log.push({
      id: nextId(state, 'react'),
      kind: 'reaction',
      day,
      clientId,
      text,
      mood: client.mood,
      beat: 1,
    });
  };

  if (leaving) {
    client.left = true;
    client.leftDay = day;
    client.patience = 0;
    client.mood = 'gone';

    // Scripted parting line always wins over AI text when a client quits.
    pushReaction(scriptedReaction(clientId, 'leave', state.seed, day));

    let lostText = '';
    const lostInvoices = invoiceSum(client);
    if (lostInvoices > 0) {
      client.invoices = [];
      lostText += ` Unpaid invoices worth $${lostInvoices} went up in smoke.`;
    }
    const clawback = Math.min(cfg.exitClawback, client.paidTotal);
    if (clawback > 0) {
      state.cash -= clawback;
      client.paidTotal -= clawback;
      lostText += ` They also clawed back $${clawback} of past payments on the way out.`;
    }
    if (!lostText) lostText = ' Honestly? You might feel a little lighter.';
    state.log.push({
      id: nextId(state, 'sys'),
      kind: 'system',
      day,
      text: `${cfg.name} just quit.${lostText}`,
      tone: 'bad',
      icon: 'exit',
      beat: 1,
    });
  } else if (ghostQuiet) {
    state.log.push({
      id: nextId(state, 'sys'),
      kind: 'system',
      day,
      text: cfg.ghostQuietText,
      tone: 'good',
      icon: 'ghost',
      beat: 1,
    });
  } else {
    const aiReact = cleanText(opts.aiReaction, 360);
    reactionText = aiReact || scriptedReaction(clientId, reactionKey, state.seed, day);
    pushReaction(reactionText);
  }

  if (collectedInvoices.length > 0) {
    const paid = sum(collectedInvoices.map((i) => i.amount));
    state.log.push({
      id: nextId(state, 'sys'),
      kind: 'system',
      day,
      text: `${cfg.name} settles $${paid} in unpaid invoices on the spot.`,
      tone: 'good',
      icon: 'pay',
      beat: 1,
    });
  }

  /* ---- end-of-turn snapshot (before night) ---- */
  const stage = meterStateOf(state);

  /* ---- immediate loss checks ---- */
  let endReason: EndReason | null = null;
  if (state.scope >= SCOPE_MAX) endReason = 'burnout';
  else if (state.cash <= 0) endReason = 'broke';
  else if (CLIENT_ORDER.every((id) => state.clients[id].left)) endReason = 'no_clients';

  if (endReason) {
    pushLossSystem(state, endReason, day);
    finishGame(state, 'lost', endReason, day - 1, 1);
    return { state, stage, ended: true };
  }

  /* ---- night: invoices due, then rent & food, then day advances ---- */
  const nightItems: NightItem[] = [];
  const nw = state.clients.nextweek;
  if (!nw.left) {
    const due = nw.invoices.filter((inv) => day - inv.day >= INVOICE_DUE_NIGHTS);
    if (due.length > 0) {
      const dueTotal = sum(due.map((i) => i.amount));
      if (nw.patience >= NEXTWEEK_PAY_PATIENCE) {
        nw.invoices = nw.invoices.filter((inv) => !due.some((d) => d.id === inv.id));
        state.cash += dueTotal;
        nw.paidTotal += dueTotal;
        state.stats.invoicesPaid += due.length;
        state.stats.totalEarned += dueTotal;
        const lateness = nw.patience >= 68 ? 'only slightly late' : 'finally';
        nightItems.push({
          icon: 'pay',
          tone: 'good',
          text: `Mrs. Next-Week pays $${dueTotal} — ${lateness}, as promised.`,
        });
      } else {
        nightItems.push({
          icon: 'warn',
          tone: 'bad',
          text: `Mrs. Next-Week owes $${dueTotal} but is "rethinking her cash flow". Cheer her up and she'll pay.`,
        });
      }
    }
  }

  state.cash -= DAILY_COST;
  nightItems.push({ icon: 'rent', tone: 'neutral', text: `Rent & food −$${DAILY_COST}` });

  const finishedDay = day;
  state.day = day + 1;
  state.log.push({ id: nextId(state, 'night'), kind: 'night', day: finishedDay, items: nightItems, beat: 2 });

  if (state.cash <= 0) {
    pushLossSystem(state, 'broke', finishedDay + 1);
    finishGame(state, 'lost', 'broke', finishedDay, 2);
    return { state, stage, ended: true };
  }

  if (finishedDay >= DAYS) {
    state.log.push({
      id: nextId(state, 'sys'),
      kind: 'system',
      day: state.day,
      text: 'Ten days. The inbox goes quiet. You made it out the other side.',
      tone: 'good',
      icon: 'trophy',
      beat: 2,
    });
    finishGame(state, 'won', 'survived', DAYS, 2);
    return { state, stage, ended: true };
  }

  /* ---- next day's request ---- */
  const nextDay = state.day;
  const actualBrief = resolvePlannedBrief(state, nextDay);
  let nextText: string;
  let nextSource: AiSource = 'scripted';
  const aiNext = cleanText(opts.aiNextMessage, 420);
  if (aiNext && opts.aiNextKey && opts.aiNextKey === briefKey(actualBrief)) {
    nextText = aiNext;
    nextSource = opts.aiSource && opts.aiSource !== 'scripted' ? opts.aiSource : 'scripted';
  } else {
    nextText = scriptedMessage(state.seed, actualBrief);
  }
  openBrief(state, actualBrief, nextText, nextSource, 3);

  return { state, stage, ended: false };
}

function pushLossSystem(state: GameState, reason: EndReason, day: number): void {
  let text = '';
  let icon: SystemIcon = 'skull';
  if (reason === 'burnout') {
    text = 'Scope overload. You said yes one time too many and the candle burned to nothing.';
    icon = 'flame';
  } else if (reason === 'broke') {
    text = 'The rent came due and your bank app stopped making eye contact. You are officially broke.';
    icon = 'skull';
  } else if (reason === 'no_clients') {
    text = 'Every client has walked. Your inbox has never been quieter.';
    icon = 'ghost';
  }
  // Beat is assigned by finishGame() so the line reveals together with the rest of this instant's events.
  state.log.push({ id: nextId(state, 'sys'), kind: 'system', day, text, tone: 'bad', icon });
}

function finishGame(
  state: GameState,
  result: 'won' | 'lost',
  reason: EndReason,
  daysSurvived: number,
  beats: 1 | 2,
): void {
  state.status = result;
  state.outcome = computeOutcome(state, result, reason, daysSurvived);
  // tag system entries created above with the right beat
  for (let i = state.log.length - 1; i >= 0; i--) {
    const e = state.log[i];
    if (e.beat === undefined) e.beat = beats;
    if (e.kind === 'player') break;
  }
}

/* ------------------------------------------------------------------ */
/* Scoring & ranks                                                     */
/* ------------------------------------------------------------------ */

export function scoreRun(state: Pick<GameState, 'cash' | 'scope' | 'clients' | 'stats'>, daysSurvived: number): number {
  const active = CLIENT_ORDER.filter((id) => !state.clients[id].left);
  const patienceSum = sum(active.map((id) => state.clients[id].patience));
  const raw =
    daysSurvived * 25 +
    Math.max(0, state.cash) * 2 +
    (SCOPE_MAX - state.scope) * 3 +
    active.length * 60 +
    patienceSum * 0.5 +
    state.stats.invoicesPaid * 10;
  return Math.max(0, Math.round(raw));
}

export function computeOutcome(
  state: GameState,
  result: 'won' | 'lost',
  reason: EndReason,
  daysSurvived: number,
): Outcome {
  // Finishing the 10 days is worth a flat bonus so survivors always outrank quitters on the scoreboard.
  const score = scoreRun(state, daysSurvived) + (result === 'won' ? 150 : 0);
  const active = CLIENT_ORDER.filter((id) => !state.clients[id].left);

  let headline: string;
  let subline: string;
  let rank: string;
  let rankBlurb: string;

  if (result === 'won') {
    headline = 'YOU SURVIVED.';
    subline = 'Ten days, three impossible clients, one inbox still standing. Take the win.';
    const tier = WIN_RANK_THRESHOLDS.find((t) => score >= t.min) ?? WIN_RANK_THRESHOLDS[WIN_RANK_THRESHOLDS.length - 1];
    rank = tier.rank;
    rankBlurb = tier.blurb;
  } else if (reason === 'burnout') {
    headline = 'BURNT OUT.';
    subline = 'Scope hit 100. You said yes one time too many and the unpaid work swallowed you whole.';
    rank = 'Certified Doormat';
    rankBlurb = 'You said yes to everything. Everything said no to you.';
  } else if (reason === 'broke') {
    headline = 'BROKE.';
    subline = 'The rent came due and your bank app stopped making eye contact.';
    rank = 'Starving Artist, LLC';
    rankBlurb = 'Great portfolio. Shame about the rent.';
  } else {
    headline = 'ALL CLIENTS GONE.';
    subline = 'Every single one walked. You held your ground so hard the phone stopped ringing.';
    rank = 'Professionally Unbookable';
    rankBlurb = 'You stood up for yourself so hard there is nobody left to stand up to.';
  }

  const breakdown: Outcome['breakdown'] = [
    { label: 'Days survived', value: `${daysSurvived}/${DAYS}`, tone: daysSurvived >= 10 ? 'good' : 'neutral' },
    {
      label: 'Cash left',
      value: state.cash < 0 ? `−$${Math.abs(state.cash)}` : `$${state.cash}`,
      tone: state.cash > 0 ? 'good' : 'bad',
    },
    {
      label: 'Final scope',
      value: `${state.scope}/100`,
      tone: state.scope >= SCOPE_MAX ? 'bad' : state.scope >= 75 ? 'neutral' : 'good',
    },
    {
      label: 'Clients kept',
      value: `${active.length}/3`,
      tone: active.length === 3 ? 'good' : active.length > 0 ? 'neutral' : 'bad',
    },
    { label: 'Invoices paid', value: `${state.stats.invoicesPaid}`, tone: 'neutral' },
  ];

  return { result, reason, headline, subline, score, rank, rankBlurb, daysSurvived, breakdown };
}

/* ------------------------------------------------------------------ */
/* Validation / sanitization of client-supplied state                  */
/* ------------------------------------------------------------------ */

function isVerdict(v: unknown): v is Verdict {
  return (
    v === 'accept' ||
    v === 'pushback' ||
    v === 'quote' ||
    v === 'delay' ||
    v === 'charm' ||
    v === 'rude' ||
    v === 'off_topic'
  );
}

function isClientId(v: unknown): v is ClientId {
  return v === 'logo' || v === 'nextweek' || v === 'quickcall';
}

function isMood(v: unknown): v is Mood {
  return v === 'happy' || v === 'neutral' || v === 'annoyed' || v === 'furious' || v === 'gone';
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function validKind(clientId: ClientId, kindId: unknown): string {
  const pool = REQUEST_KINDS[clientId];
  return typeof kindId === 'string' && pool.some((k) => k.id === kindId) ? kindId : pool[0].id;
}

function sanitizeLog(raw: unknown): LogEntry[] {
  if (!Array.isArray(raw)) return [];
  const out: LogEntry[] = [];
  for (const item of raw.slice(-260)) {
    if (!isRecord(item) || typeof item.kind !== 'string' || typeof item.id !== 'string') continue;
    const id = item.id.slice(0, 48);
    const day = clamp(toInt(item.day, 1), 1, DAYS + 1);
    const beat = item.beat === 1 || item.beat === 2 || item.beat === 3 ? item.beat : undefined;
    if (item.kind === 'divider') {
      out.push({ id, kind: 'divider', day, beat });
    } else if (item.kind === 'client' || item.kind === 'reaction') {
      if (!isClientId(item.clientId)) continue;
      const text = cleanText(item.text, 800);
      if (!text) continue;
      const mood = isMood(item.mood) ? item.mood : 'neutral';
      if (item.kind === 'client') {
        const source: AiSource = item.source === 'gemini' ? 'gemini' : 'scripted';
        out.push({ id, kind: 'client', day, clientId: item.clientId, text, mood, source, beat });
      } else {
        out.push({ id, kind: 'reaction', day, clientId: item.clientId, text, mood, beat });
      }
    } else if (item.kind === 'player') {
      if (!isClientId(item.clientId)) continue;
      const mv = item.move;
      const moveType = mv === 'accept' || mv === 'pushback' || mv === 'quote' || mv === 'ghost' || mv === 'free' ? mv : 'free';
      const chips: EffectChip[] = Array.isArray(item.chips)
        ? item.chips.slice(0, 6).map((c) => {
            const r = isRecord(c) ? c : {};
            const key = r.key === 'scope' || r.key === 'patience' || r.key === 'cash' || r.key === 'invoice' ? r.key : 'scope';
            const delta = clamp(toInt(r.delta, 0), -100000, 100000);
            const tone = r.tone === 'good' || r.tone === 'bad' || r.tone === 'neutral' ? r.tone : 'neutral';
            return { key, delta, text: cleanText(r.text, 60) || key, tone };
          })
        : [];
      out.push({
        id,
        kind: 'player',
        day,
        clientId: item.clientId,
        move: moveType,
        text: cleanText(item.text, FREE_TEXT_MAX + 20) || '…',
        chips,
        beat,
      });
    } else if (item.kind === 'night') {
      const items: NightItem[] = Array.isArray(item.items)
        ? item.items.slice(0, 8).map((it) => {
            const r = isRecord(it) ? it : {};
            const icon: SystemIcon =
              r.icon === 'pay' || r.icon === 'rent' || r.icon === 'warn' || r.icon === 'moon' ? r.icon : 'moon';
            const tone = r.tone === 'good' || r.tone === 'bad' || r.tone === 'neutral' ? r.tone : 'neutral';
            return { icon, text: cleanText(r.text, 240) || 'Night falls.', tone };
          })
        : [];
      out.push({ id, kind: 'night', day, items, beat });
    } else if (item.kind === 'system') {
      const icon: SystemIcon = typeof item.icon === 'string' ? (item.icon as SystemIcon) : 'warn';
      const tone = item.tone === 'good' || item.tone === 'bad' || item.tone === 'neutral' ? item.tone : 'neutral';
      const text = cleanText(item.text, 300);
      if (text) out.push({ id, kind: 'system', day, text, tone, icon, beat });
    }
  }
  return out;
}

/** Validate everything the browser sends back before the engine touches it. */
export function sanitizeState(raw: unknown): GameState | null {
  if (!isRecord(raw)) return null;
  if (raw.version !== 1) return null;
  if (raw.mode !== 'daily' && raw.mode !== 'random') return null;
  if (typeof raw.seed !== 'number' || !Number.isFinite(raw.seed)) return null;
  if (raw.status !== 'playing') return null;

  const dailyKey = typeof raw.dailyKey === 'string' ? raw.dailyKey.slice(0, 20) : null;
  const day = clamp(toInt(raw.day, 1), 1, DAYS);
  const scope = clamp(toInt(raw.scope, 0), 0, SCOPE_MAX);
  const cash = clamp(toInt(raw.cash, 0), -9999, 1_000_000);

  if (!isRecord(raw.clients)) return null;
  const clients = {} as Record<ClientId, ClientRuntime>;
  for (const id of CLIENT_ORDER) {
    const c = raw.clients[id];
    if (!isRecord(c)) return null;
    const invoices: Invoice[] = Array.isArray(c.invoices)
      ? c.invoices.slice(0, 20).map((inv, i) => {
          const r = isRecord(inv) ? inv : {};
          return {
            id: typeof r.id === 'string' ? r.id.slice(0, 48) : `inv-${i}`,
            amount: clamp(toInt(r.amount, 0), 0, 10000),
            day: clamp(toInt(r.day, 1), 1, DAYS),
          };
        })
      : [];
    const left = c.left === true;
    const patience = left ? 0 : clamp(toInt(c.patience, 50), 0, 100);
    clients[id] = {
      patience,
      left,
      leftDay: c.leftDay === null || c.leftDay === undefined ? null : clamp(toInt(c.leftDay, 1), 1, DAYS),
      invoices,
      paidTotal: clamp(toInt(c.paidTotal, 0), 0, 1_000_000),
      acceptedCount: clamp(toInt(c.acceptedCount, 0), 0, 100),
      mood: left ? 'gone' : isMood(c.mood) ? c.mood : moodFromPatience(patience),
    };
  }

  if (!Array.isArray(raw.plan) || raw.plan.length !== DAYS) return null;
  const plan: PlanDay[] = [];
  for (const p of raw.plan) {
    if (!isRecord(p) || !isClientId(p.clientId)) return null;
    plan.push({ clientId: p.clientId, kindId: validKind(p.clientId, p.kindId) });
  }

  if (!isRecord(raw.pending) || !isClientId(raw.pending.clientId)) return null;
  const pendingClient = raw.pending.clientId;
  const pending: PendingRequest = {
    day: clamp(toInt(raw.pending.day, day), 1, DAYS),
    clientId: pendingClient,
    kindId: validKind(pendingClient, raw.pending.kindId),
    message: cleanText(raw.pending.message, 800),
  };

  const s = isRecord(raw.stats) ? raw.stats : {};
  const stats = {
    accepted: clamp(toInt(s.accepted, 0), 0, 100),
    pushedBack: clamp(toInt(s.pushedBack, 0), 0, 100),
    quoted: clamp(toInt(s.quoted, 0), 0, 100),
    quotedWon: clamp(toInt(s.quotedWon, 0), 0, 100),
    ghosted: clamp(toInt(s.ghosted, 0), 0, 100),
    typed: clamp(toInt(s.typed, 0), 0, 100),
    invoicesPaid: clamp(toInt(s.invoicesPaid, 0), 0, 100),
    totalEarned: clamp(toInt(s.totalEarned, 0), 0, 1_000_000),
  };

  const state: GameState = {
    version: 1,
    mode: raw.mode,
    seed: raw.seed >>> 0,
    dailyKey,
    day,
    scope,
    cash,
    clients,
    plan,
    pending,
    status: 'playing',
    outcome: null,
    log: sanitizeLog(raw.log),
    stats,
    seq: clamp(toInt(raw.seq, 0), 0, 100000),
  };

  // Pending client must still be with us.
  if (state.clients[state.pending.clientId].left) return null;
  return state;
}
