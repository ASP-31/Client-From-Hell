import { classifyFreeText, heuristicJudgment } from '../lib/judge';
import {
  briefFor,
  createGame,
  openBrief,
  resolveMove,
  scriptedMessage,
  verdictContextFor,
  verdictBounds,
} from '../lib/engine';
import type { Verdict } from '../lib/types';

const cases: [string, Verdict][] = [
  ["Sure — I'll take care of that.", 'accept'],
  ['Yes, happy to help!', 'accept'],
  ["That's outside the scope we agreed on. I can't take that on right now.", 'pushback'],
  ["No — that is out of scope and I can't add more unpaid work right now.", 'pushback'],
  ["I can't jump on a call today — I'm heads-down on delivery. Let's keep it to email.", 'pushback'],
  ["No, I'm not doing that for free. That's an extra $30.", 'quote'],
  ["I can do it, but it's a $30 change order.", 'quote'],
  ["That's outside the scope we agreed on, so I'd need to quote it separately — say $20 for the extra time.", 'quote'],
  ['Happy to keep going once the outstanding invoice is settled — could you clear it today?', 'pushback'],
  ['Please pay my invoice before I do anything else.', 'pushback'],
  ["Swamped today — let's circle back next week.", 'delay'],
  ["Later, I'll do it tomorrow", 'delay'],
  ["Sure, I'll take a look later — swamped right now.", 'delay'],
  ["Thanks, I'd love to take this on. I'll get started right away.", 'accept'],
  ["How about we trade: I'll make the logo bigger, and we drop the footer watermark instead?", 'charm'],
  ["You're a legend for being so patient — how about we trade: I skip the call and send you a Loom walkthrough instead?", 'charm'],
  ['Thanks, I really appreciate you trusting my judgement on this one.', 'charm'],
  ["You're an idiot if you think I'm doing that.", 'rude'],
  ['asdfghjkl', 'off_topic'],
  ['', 'off_topic'],
  ['Ok sure, yes, will do!', 'accept'],
  ["I'm sorry, I can't do that today. I'd be happy to look at it next week though.", 'pushback'],
  ["If you settle the outstanding invoice first, I'll add the new page this afternoon.", 'pushback'],
];

let fails = 0;
for (const [text, expected] of cases) {
  const got = classifyFreeText(text).verdict;
  const ok = got === expected;
  if (!ok) fails++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} expected=${expected.padEnd(9)} got=${got.padEnd(9)} <= ${text}`);
}
console.log(`\n${cases.length - fails}/${cases.length} classification cases passed`);

// numeric sanity for a Next-Week state
const s = createGame('random', { seed: 42 });
const brief = briefFor(1, s.plan[0].clientId, s.plan[0].kindId);
openBrief(s, brief, scriptedMessage(s.seed, brief), 'scripted');
console.log('\nctx:', verdictContextFor(s), 'pending:', s.pending.clientId, s.pending.kindId);
for (const v of ['accept', 'pushback', 'quote', 'delay', 'charm', 'rude', 'off_topic'] as Verdict[]) {
  console.log(v, verdictBounds(v, verdictContextFor(s)));
}
console.log('heuristic quote:', heuristicJudgment(s, "I'd need to charge an extra $20 for that."));
const r = resolveMove(s, { type: 'free', text: 'test' }, { judgment: heuristicJudgment(s, "I'd need to charge an extra $20 for that.") });
console.log('after free quote:', { scope: r.state.scope, cash: r.state.cash, patience: r.state.clients[s.pending.clientId].patience, log: r.state.log.slice(-2).map(e => e.kind) });
