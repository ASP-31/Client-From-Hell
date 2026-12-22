import { DAYS, getKind } from '../lib/clients';
import { briefFor, createGame, openBrief, resolveMove, scriptedMessage } from '../lib/engine';
import type { ButtonMove, GameState } from '../lib/types';

/** Same policy as the "smart-buttons" bot in scripts/simulate.ts. */
function smartMove(s: GameState): ButtonMove {
  const id = s.pending.clientId;
  const req = getKind(id, s.pending.kindId);
  const c = s.clients[id];
  const lastNextWeekDay = DAYS - 2;
  if (id === 'nextweek') {
    if (s.day > lastNextWeekDay && c.invoices.length === 0) return 'quote';
    if (c.patience >= 48 || s.scope < 55) return 'accept';
    if (c.patience >= 28) return 'quote';
    return 'accept';
  }
  if (id === 'quickcall') {
    if (s.scope >= 70) return c.patience > 30 ? 'pushback' : 'quote';
    if (c.patience <= 22) return 'accept';
    if (s.cash < 60 && c.patience >= 45) return 'quote';
    return s.scope < 30 ? 'accept' : 'pushback';
  }
  if (s.scope >= 75) return c.patience > 20 ? 'pushback' : 'accept';
  if (s.scope <= 45) return 'accept';
  return req.scopeCost >= 9 ? 'pushback' : 'accept';
}

const state = createGame('daily');
const brief = briefFor(1, state.plan[0].clientId, state.plan[0].kindId);
openBrief(state, brief, scriptedMessage(state.seed, brief), 'scripted');

const moves: ButtonMove[] = [];
let cur = state;
let guard = 0;
while (cur.status === 'playing' && guard++ < 30) {
  const m = smartMove(cur);
  moves.push(m);
  cur = resolveMove(cur, { type: m }).state;
}
console.log(
  JSON.stringify(
    {
      dailyKey: state.dailyKey,
      plan: state.plan.map((p) => `${p.clientId}:${p.kindId}`),
      moves,
      result: cur.status,
      outcome: cur.outcome,
    },
    null,
    2,
  ),
);
