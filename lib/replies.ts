import type { ButtonMove } from './types';
import { quoteAmountFor, type RequestKind } from './clients';

/** The exact words the freelancer "says" when a quick-reply button is used. Shared by engine + optimistic UI. */
export function buttonReplyText(move: ButtonMove, clientId: import('./types').ClientId, req: RequestKind): string {
  switch (move) {
    case 'accept':
      return "Sure — I'll take care of that.";
    case 'pushback':
      return "That's outside the scope we agreed on. I can't take that on right now.";
    case 'quote':
      return `Happy to take that on — it's outside the brief, so that's an extra $${quoteAmountFor(clientId, req)}.`;
    case 'ghost':
      return '…';
  }
}
