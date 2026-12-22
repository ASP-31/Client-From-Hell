import { CLIENT_ORDER, DAYS, getClient, getKind } from '../lib/clients';
import {
  briefFor,
  createGame,
  openBrief,
  resolveMove,
  scriptedMessage,
} from '../lib/engine';
import { heuristicJudgment } from '../lib/judge';
import type { ButtonMove, GameState, Verdict } from '../lib/types';

type Action = { type: ButtonMove } | { type: 'free'; text: string };
type Bot = (s: GameState) => Action;

function startGame(seed: number): GameState {
  const state = createGame('random', { seed });
  const brief = briefFor(1, state.plan[0].clientId, state.plan[0].kindId);
  openBrief(state, brief, scriptedMessage(state.seed, brief), 'scripted');
  return state;
}

function runGame(seed: number, bot: Bot): GameState {
  let s = startGame(seed);
  let turns = 0;
  while (s.status === 'playing' && turns < 40) {
    const action = bot(s);
    if (action.type === 'free') {
      s = resolveMove(s, action, { judgment: heuristicJudgment(s, action.text) }).state;
    } else {
      s = resolveMove(s, action).state;
    }
    turns++;
  }
  return s;
}

const rngFor = (seed: number, salt: string) => {
  let a = (seed ^ 0x9e3779b9) >>> 0;
  for (const ch of salt) a = Math.imul(a ^ ch.charCodeAt(0), 2654435761) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

const pick = (seed: number, choices: ButtonMove[]): Action => {
  const r = rngFor(seed, 'rand')();
  return { type: choices[Math.floor(r * choices.length)] };
};

/* ------------------------------ Bots ------------------------------ */

const acceptAll: Bot = () => ({ type: 'accept' });
const pushbackAll: Bot = () => ({ type: 'pushback' });
const ghostAll: Bot = () => ({ type: 'ghost' });
const quoteAll: Bot = () => ({ type: 'quote' });
const randomBot: Bot = (s) => pick(s.seed * 31 + s.day * 17, ['accept', 'pushback', 'quote', 'ghost']);

/** A sensible human-ish policy. */
const smartBot: Bot = (s) => {
  const id = s.pending.clientId;
  const req = getKind(id, s.pending.kindId);
  const c = s.clients[id];
  const lastNextWeekDay = DAYS - 2; // day 8 is the last day an invoice can be paid by night 10

  if (id === 'nextweek') {
    if (s.day > lastNextWeekDay && c.invoices.length === 0) return { type: 'quote' };
    if (c.patience >= 48 || s.scope < 55) return { type: 'accept' };
    if (c.patience >= 28) return { type: 'quote' };
    return { type: 'accept' };
  }
  if (id === 'quickcall') {
    if (s.scope >= 70) return c.patience > 30 ? { type: 'pushback' } : { type: 'quote' };
    if (c.patience <= 22) return { type: 'accept' };
    if (s.cash < 60 && c.patience >= 45) return { type: 'quote' };
    return s.scope < 30 ? { type: 'accept' } : { type: 'pushback' };
  }
  // Mr. Logo
  if (s.scope >= 75) return c.patience > 20 ? { type: 'pushback' } : { type: 'accept' };
  if (s.scope <= 45) return { type: 'accept' };
  return req.scopeCost >= 9 ? { type: 'pushback' } : { type: 'accept' };
};

/** Mirrors the smart button policy but only ever types free text (runs through the offline heuristic judge). */
const typedBot: Bot = (s) => {
  const id = s.pending.clientId;
  const req = getKind(id, s.pending.kindId);
  const c = s.clients[id];
  const acceptText = { type: 'free' as const, text: "Sure — happy to take that on. I'll get started right away." };
  const pushText = { type: 'free' as const, text: "I can't take that on — it's outside the scope we agreed on. Let's keep it to what's in the brief." };
  const quoteText = (amount: number) => ({
    type: 'free' as const,
    text: `That's outside the brief, so I'd need to charge an extra $${amount} for the time.`,
  });
  const charmTexts = [
    "How about we trade: I'll make the logo bigger, and we drop the footer watermark instead?",
    "You have a brilliant eye for this — how about I send a short walkthrough instead of a call?",
  ];
  const charmText = { type: 'free' as const, text: charmTexts[(s.day + s.seed) % 2] };

  if (id === 'nextweek') {
    const unpaid = c.invoices.reduce((a, i) => a + i.amount, 0);
    if (unpaid > 0 && c.patience < 48) {
      return {
        type: 'free' as const,
        text: `Happy to keep going once the outstanding invoice of $${unpaid} is settled — could you clear it today?`,
      };
    }
    if (s.day > 8 && c.invoices.length === 0) return quoteText(Math.round(req.fee * 0.5));
    if (c.patience >= 48 || s.scope < 55) return acceptText;
    if (c.patience >= 28) return quoteText(Math.round(req.fee * 0.55));
    return acceptText;
  }
  if (id === 'quickcall') {
    if (s.scope >= 70) return c.patience > 30 ? pushText : quoteText(20);
    if (c.patience <= 22) return { type: 'free' as const, text: 'Yes, happy to help — send the invite over.' };
    if (s.cash < 60 && c.patience >= 45) return quoteText(20);
    return s.scope < 30 ? acceptText : pushText;
  }
  // Logo
  if (s.scope >= 75) return c.patience > 20 ? pushText : acceptText;
  if (s.scope <= 45) return acceptText;
  if (req.scopeCost >= 9) return pushText;
  return charmText;
};

const rudeBot: Bot = () => ({ type: 'free', text: "You're an idiot. Shut up and send the money." });

/** Steps on Mr. Quick Call's toes and nobody else's. */
const quickcallHaterBot: Bot = (s) => {
  if (s.pending.clientId !== 'quickcall') return { type: 'accept' };
  const c = s.clients.quickcall;
  return c.patience > 34 ? { type: 'pushback' } : { type: 'quote' };
};

/** Tries to get everybody to quit. */
const scorchedEarthBot: Bot = (s) => ({
  type: 'free',
  text: "You're useless, this is garbage. Figure it out yourself, I don't care.",
});

/** Mixes buttons + typed for a realistic "good player". */
const mixedBot: Bot = (s) => {
  const id = s.pending.clientId;
  const c = s.clients[id];
  if (id === 'nextweek') {
    const unpaid = c.invoices.reduce((a, i) => a + i.amount, 0);
    if (unpaid > 0 && c.patience < 48) {
      return {
        type: 'free',
        text: `Happy to keep going once the outstanding invoice of $${unpaid} is settled — could you clear it today?`,
      };
    }
  }
  if (id === 'logo' && s.scope > 45 && s.scope < 75) {
    return { type: 'free', text: "How about we trade: I'll make the logo bigger, and we drop the footer watermark instead?" };
  }
  if (id === 'quickcall' && c.patience < 25) {
    return { type: 'free', text: "You're a legend for being so patient — how about I send a Loom walkthrough instead of a call?" };
  }
  return smartBot(s);
};

/* --------------------------- Sim runner --------------------------- */

interface Summary {
  label: string;
  n: number;
  win: number;
  burnout: number;
  broke: number;
  noClients: number;
  avgScore: number;
  avgDays: number;
  avgScope: number;
  avgCash: number;
  ranks: Map<string, number>;
  verdicts: Map<string, number>;
  winScores: number[];
  lostClients: number;
}

function simulate(label: string, bot: Bot, n = 3000): Summary {
  const ranks = new Map<string, number>();
  const verdicts = new Map<string, number>();
  const winScores: number[] = [];
  let win = 0, burnout = 0, broke = 0, noClients = 0, score = 0, days = 0, scope = 0, cash = 0, lostClients = 0;
  for (let i = 0; i < n; i++) {
    let s = startGame(1000 + i * 7919);
    let turns = 0;
    while (s.status === 'playing' && turns < 40) {
      const action = bot(s);
      if (action.type === 'free') {
        const j = heuristicJudgment(s, action.text);
        verdicts.set(j.verdict, (verdicts.get(j.verdict) ?? 0) + 1);
        s = resolveMove(s, action, { judgment: j }).state;
      } else {
        s = resolveMove(s, action).state;
      }
      turns++;
    }
    const o = s.outcome!;
    ranks.set(o.rank, (ranks.get(o.rank) ?? 0) + 1);
    score += o.score;
    days += o.daysSurvived;
    scope += s.scope;
    cash += s.cash;
    lostClients += CLIENT_ORDER.filter((id) => s.clients[id].left).length;
    if (o.result === 'won') { win++; winScores.push(o.score); }
    else if (o.reason === 'burnout') burnout++;
    else if (o.reason === 'broke') broke++;
    else noClients++;
  }
  return {
    label, n,
    win: (win / n) * 100, burnout: (burnout / n) * 100, broke: (broke / n) * 100, noClients: (noClients / n) * 100,
    avgScore: score / n, avgDays: days / n, avgScope: scope / n, avgCash: cash / n, ranks, verdicts, winScores, lostClients: lostClients / n,
  };
}

function pct(arr: number[], p: number): number {
  if (!arr.length) return 0;
  const sorted = [...arr].sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.max(0, Math.round((p / 100) * (sorted.length - 1))))];
}

function print(s: Summary) {
  console.log(`\n=== ${s.label} (n=${s.n}) ===`);
  console.log(`win ${s.win.toFixed(1)}% | burnout ${s.burnout.toFixed(1)}% | broke ${s.broke.toFixed(1)}% | no-clients ${s.noClients.toFixed(1)}%`);
  console.log(`avg score ${s.avgScore.toFixed(0)} | avg days ${s.avgDays.toFixed(1)} | avg final scope ${s.avgScope.toFixed(0)} | avg cash $${s.avgCash.toFixed(0)} | avg clients lost ${s.lostClients.toFixed(2)}`);
  if (s.winScores.length) {
    console.log(`win score p10 ${pct(s.winScores, 10)} | p25 ${pct(s.winScores, 25)} | p50 ${pct(s.winScores, 50)} | p75 ${pct(s.winScores, 75)} | p90 ${pct(s.winScores, 90)} | max ${pct(s.winScores, 100)}`);
  }
  const ranks = [...s.ranks.entries()].sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${((v / s.n) * 100).toFixed(1)}%`);
  console.log('ranks: ' + ranks.join(' | '));
  if (s.verdicts.size) {
    console.log('verdicts: ' + [...s.verdicts.entries()].sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', '));
  }
}

const N = Number(process.argv[2] ?? 2000);
for (const [label, bot] of [
  ['accept-all', acceptAll],
  ['pushback-all', pushbackAll],
  ['quote-all', quoteAll],
  ['ghost-all', ghostAll],
  ['random', randomBot],
  ['smart-buttons', smartBot],
  ['smart-typed', typedBot],
  ['mixed', mixedBot],
  ['quickcall-hater', quickcallHaterBot],
  ['scorched-earth', scorchedEarthBot],
  ['rude-typed', rudeBot],
] as [string, Bot][]) {
  print(simulate(label, bot, N));
}

/* --------------------- Daily seed sanity check -------------------- */
{
  function dailyState(key: string) {
    return createGame('daily', { dailyKey: key });
  }
  const labels = ['2026-12-22', '2026-12-23', '2026-12-24', '2026-12-25', '2026-12-26'];
  for (const key of labels) {
    const s = dailyState(key);
    const order = s.plan.map((p) => `${p.clientId}:${p.kindId}`).join(' → ');
    console.log(`\nDAILY ${key} seed=${s.seed}\n  ${order}`);
  }
  // determinism
  const a = dailyState('2026-12-22');
  const b = dailyState('2026-12-22');
  console.log('\ndaily deterministic:', JSON.stringify(a.plan) === JSON.stringify(b.plan) && a.seed === b.seed);
}

/* ----------------------- Daily bot check -------------------------- */
{
  for (const key of ['2026-12-22', '2026-12-23', '2026-12-24', '2026-12-25', '2026-12-26']) {
    let s = createGame('daily', { dailyKey: key });
    const brief = briefFor(1, s.plan[0].clientId, s.plan[0].kindId);
    openBrief(s, brief, scriptedMessage(s.seed, brief), 'scripted');
    let turns = 0;
    while (s.status === 'playing' && turns < 40) {
      const a = smartBot(s);
      s = resolveMove(s, a).state;
      turns++;
    }
    console.log(`smart-buttons on ${key}:`, s.outcome?.result, s.outcome?.reason, s.outcome?.rank, 'score', s.outcome?.score, 'days', s.outcome?.daysSurvived, 'scope', s.scope, 'cash', s.cash);
  }
}

void CLIENT_ORDER;
void getClient;
void (null as unknown as Verdict);
