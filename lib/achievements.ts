import type { GameStats, Outcome } from './types';

export interface Achievement {
  id: string;
  label: string;
}

const EMPTY_STATS: GameStats = {
  accepted: 0,
  pushedBack: 0,
  quoted: 0,
  quotedWon: 0,
  ghosted: 0,
  typed: 0,
  invoicesPaid: 0,
  totalEarned: 0,
};

/** Small funny stickers for the game over card, built from the run's own stats. */
export function computeAchievements(input: {
  stats: GameStats | undefined;
  outcome: Outcome;
  cash: number;
  clients: { left: boolean }[];
}): Achievement[] {
  const s = input.stats ?? EMPTY_STATS;
  const replies = s.accepted + s.pushedBack + s.quoted + s.ghosted + s.typed;
  const out: Achievement[] = [];

  if (s.ghosted >= 5) out.push({ id: 'ghosted', label: `Ghosted ${s.ghosted} times` });
  if (input.outcome.result === 'won' && input.cash <= 5) {
    out.push({ id: 'lowcash', label: `Survived with $${Math.max(0, input.cash)} left` });
  }
  if (replies > 0 && s.pushedBack === 0) out.push({ id: 'nopushback', label: 'Never pushed back' });
  if (s.pushedBack >= 5) out.push({ id: 'pushback', label: `Pushed back ${s.pushedBack} times` });
  if (s.typed >= 5) out.push({ id: 'typed', label: `Typed ${s.typed} replies by hand` });
  if (s.quoted >= 3) out.push({ id: 'quoted', label: `Quoted extra ${s.quoted} times` });
  if (s.invoicesPaid >= 3) out.push({ id: 'invoices', label: `Chased ${s.invoicesPaid} invoices down` });
  if (input.outcome.result === 'won' && input.clients.length > 0 && input.clients.every((c) => !c.left)) {
    out.push({ id: 'keptall', label: 'Kept every client' });
  }

  return out.slice(0, 6);
}
