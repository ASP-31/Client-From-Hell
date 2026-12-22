import {
  clamp,
  defaultVerdictNumbers,
  toInt,
  verdictBounds,
  verdictContextFor,
} from './engine';
import { hashString, roll01 } from './rng';
import type { AIJudgment, GameState, Verdict } from './types';

/**
 * Offline "judge" for typed replies, used when no AI provider is available (or both fail).
 * It is a transparent keyword heuristic, and its output passes through the exact same
 * engine clamp table as the AI so the rules never change.
 */

const HARD_RUDE =
  /\b(idiot|stupid|moron|shut up|stfu|fuck\w*|f\*+\w*|shit\w*|screw you|useless|loser|trash|garbage|hate you|wtf|piss off|dumb|incompetent|clown|asshole|bastard)\b/i;

const SOFT_RUDE =
  /\b(whatever|don'?t care|not my problem|figure it out|stop (bothering|emailing|messaging)|leave me alone|get lost|go away|not interested in helping)\b/i;

const QUOTE_SIGNALS =
  /\b(extra|additional|more money|charge|quote|fee|costs?|price|pricing|change order|not free|paid separately|separately|retainer|deposit|upfront|advance|my rate|hourly|billable|surcharge|rush fee)\b/i;

const MONEY_AMOUNT = /(\$\s*\d+)|(\b\d+\s*(bucks|dollars|usd)\b)/i;

const COLLECT_SIGNALS =
  /\b(invoice|invoices|unpaid|outstanding|overdue|settl\w*|payment|pay me|pay my|pay the|payout|transfer|owed|owe me|clear the balance)\b/i;

const PUSHBACK_SIGNALS =
  /\b(nope|cannot|can'?t|won'?t|not (possible|included|doable|free|happening|a priority|now|today|doing|taking|touching|adding|building|writing|redoing|interested|in (the )?(brief|scope|contract))|out of scope|beyond (the )?scope|outside (the )?scope|already agreed|agreed scope|unable to|have to (pass|decline)|pass on|decline|hold off|postpone|push back|what we agreed|not in the contract|extra work|no way|no thanks|no thank you)\b/i;

/** Sentence-initial "No" (but not "No problem", "No worries", "No rush"...). */
const EXPLICIT_NO =
  /(^|[.!?;]\s*)(no|nope)(?=\s*[,\.!?]|$|\s+(i|we|you|that|this|sorry|but|way|chance|it|can|cannot|won'?t|thanks|thank|i'?m|im)\b)/i;

const DELAY_SIGNALS =
  /\b(later|busy|swamped|stacked|tied up|circle back|tomorrow|maybe|not sure|can'?t talk|away from (my )?(desk|phone|computer)|offline|ping me|get back|no time|after the weekend|next week|monday|tuesday|wednesday|thursday|friday|end of (the )?day|in a bit|bed|sleep)\b/i;

const TRADE_SIGNALS =
  /\b(how about|what if|instead|trade|swap|trade-?off|win-?win|compromise|in exchange|on one condition|swap out|drop the .{1,30} instead)\b/i;

const ACCEPT_SIGNALS =
  /\b(yes|yeah|yep|yup|sure|ok(ay)?|fine|will do|on it|no problem|sounds good|happy to (do|help|take|jump|get|handle|sort|look|make|add|fix|send)|absolutely|consider it done|of course|leave it with me|i'?ll (do|take|handle|sort|get|make|add|fix|jump|look)|can do|sure thing|got it|deal|alright|all right|let'?s do it|count me in|i'?m on it)\b/i;

const CHARM_SIGNALS =
  /\b(appreciate|appreciated|thank|thanks|love (working|the|your)|understand|totally get|fair enough|value|partner|partnership|team|excited|brilliant|respect|you'?re (a )?(legend|genius|star|the best)|great (idea|vision|energy|point)|how about|what if|instead|trade|swap|trade-?off|win-?win|compromise|in exchange|on one condition|i value|i love)\b/i;

const POLITE_SIGNALS =
  /\b(please|thanks|thank you|appreciate|happy to|understand|totally get|fair|of course|glad to|sorry|love to|i hear you|no worries)\b/i;

function countMatches(text: string, re: RegExp): number {
  const global = new RegExp(re.source, re.flags.includes('g') ? re.flags : re.flags + 'g');
  return (text.match(global) ?? []).length;
}

export function classifyFreeText(text: string): { verdict: Verdict; polite: boolean; softRude: boolean; collect: boolean } {
  const t = text.replace(/\s+/g, ' ').trim();
  const polite = POLITE_SIGNALS.test(t);
  const softRude = SOFT_RUDE.test(t);
  const collect = COLLECT_SIGNALS.test(t);

  if (HARD_RUDE.test(t)) {
    return { verdict: 'rude', polite: false, softRude, collect };
  }

  const hasPushback = PUSHBACK_SIGNALS.test(t) || EXPLICIT_NO.test(t);
  const hasDelay = DELAY_SIGNALS.test(t);
  const hasAccept = ACCEPT_SIGNALS.test(t);
  const hasCharm = CHARM_SIGNALS.test(t);
  const hasTrade = TRADE_SIGNALS.test(t);
  const hasQuoteWord = QUOTE_SIGNALS.test(t);
  const hasAmount = MONEY_AMOUNT.test(t);

  // Asking for money (a change order, an extra fee, a price) is a quote.
  // Mentioning the outstanding invoice amount while chasing payment is not a new quote.
  if (hasQuoteWord || (hasAmount && !collect)) {
    return { verdict: 'quote', polite, softRude, collect };
  }

  // Standing firm (or following up) about an unpaid invoice is a pushback that may collect cash.
  if (collect && (hasPushback || hasAmount || /\b(first|before|once|until|when|then|today|now)\b/i.test(t))) {
    return { verdict: 'pushback', polite, softRude, collect };
  }

  // Explicit boundary / refusal.
  if (hasPushback) {
    return { verdict: 'pushback', polite, softRude, collect };
  }

  // Stalling (unless it is also a trade/reframe like "how about I send a Loom instead of a call?").
  if (hasDelay && !hasTrade) {
    return { verdict: 'delay', polite, softRude, collect };
  }

  // A clever trade or reframe ("How about we trade X for Y?") is charm, even if it says "I'll make…".
  if (hasTrade) {
    return { verdict: 'charm', polite, softRude, collect };
  }

  // Charm / reframe that isn't simply agreeing.
  if (hasCharm && !hasAccept) {
    return { verdict: 'charm', polite, softRude, collect };
  }

  if (hasAccept) {
    return { verdict: 'accept', polite, softRude, collect };
  }

  // Soft charm without explicit agreement keywords.
  if (hasCharm) {
    return { verdict: 'charm', polite, softRude, collect };
  }

  return { verdict: 'off_topic', polite, softRude, collect };
}

export function heuristicJudgment(state: GameState, text: string): AIJudgment {
  const ctx = verdictContextFor(state);
  const { verdict, polite, softRude, collect } = classifyFreeText(text);
  const b = verdictBounds(verdict, ctx);
  const d = defaultVerdictNumbers(verdict, ctx);
  const clientId = state.pending.clientId;

  let scopeChange = d.scope;
  let patienceChange = d.patience;
  let cashChange = 0;

  if (verdict === 'accept') {
    scopeChange = d.scope;
    patienceChange = d.patience + (polite ? 1 : 0);
  } else if (verdict === 'pushback') {
    scopeChange = polite ? -5 : -6;
    patienceChange = polite ? -3 : -6;
    if (collect && ctx.unpaidTotal > 0) {
      cashChange = ctx.unpaidTotal;
      patienceChange += 1;
    }
  } else if (verdict === 'quote') {
    const chance = clamp(0.52 + (polite ? 0.14 : 0) - (softRude ? 0.2 : 0), 0.1, 0.85);
    const roll = roll01(state.seed, 'hq', state.day, clientId, hashString(text));
    if (roll < chance) {
      scopeChange = -5;
      patienceChange = -4;
      cashChange = Math.max(1, Math.round(ctx.freeQuoteCap * (polite ? 0.8 : 0.65)));
    } else {
      scopeChange = -3;
      patienceChange = polite ? -8 : -10;
      cashChange = 0;
    }
  } else if (verdict === 'charm') {
    scopeChange = -4;
    patienceChange = countMatches(text, CHARM_SIGNALS) >= 2 ? 6 : 4;
    if (collect && ctx.unpaidTotal > 0) cashChange = ctx.unpaidTotal;
  } else if (verdict === 'delay') {
    scopeChange = 1;
    patienceChange = -5;
  } else if (verdict === 'rude') {
    scopeChange = 2;
    patienceChange = -24 - (softRude ? 4 : 0);
  } else {
    scopeChange = 1;
    patienceChange = -4;
  }

  if (softRude && verdict !== 'rude') {
    patienceChange -= 4;
  }

  return {
    verdict,
    scopeChange: clamp(toInt(scopeChange, d.scope), b.scope[0], b.scope[1]),
    patienceChange: clamp(toInt(patienceChange, d.patience), b.patience[0], b.patience[1]),
    cashChange: clamp(toInt(cashChange, 0), b.cash[0], b.cash[1]),
    source: 'scripted',
  };
}
