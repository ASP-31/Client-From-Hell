import { CLIENTS, DAYS, INVOICE_DUE_NIGHTS } from '@/lib/clients';
import { moodFromPatience, moodTone, moodWord } from '@/lib/mood';
import type { ClientId, MeterState, Mood, PlanDay, StatusResponse } from '@/lib/types';
import { Icon } from './Icons';

/* ------------------------------------------------------------------ */
/* AI status pill                                                      */
/* ------------------------------------------------------------------ */

export function aiSummary(status: StatusResponse | null, failed: boolean): { label: string; live: boolean; title: string } {
  if (!status) {
    return {
      label: failed ? 'AI status unknown' : 'Checking AI…',
      live: false,
      title: failed ? 'Could not reach the game server.' : 'Checking which AI providers are configured…',
    };
  }
  if (status.providers.gemini) {
    const check = status.geminiCheck ?? 'ok';
    if (check === 'ok') {
      return { label: 'AI live · Gemini', live: true, title: 'Client messages and free-text judging are written by Gemini. The key was checked with Google.' };
    }
    if (check === 'invalid') {
      return {
        label: 'AI key invalid · Scripted',
        live: false,
        title: 'GEMINI_API_KEY is set, but Google rejected it. The game uses the built-in scripted lines and keyword judge. Fix the key and redeploy.',
      };
    }
    if (check === 'unreachable') {
      return {
        label: 'AI check failed · Scripted',
        live: false,
        title: 'Could not reach Gemini to check the key. If Gemini calls fail, the game falls back to the scripted lines and keyword judge.',
      };
    }
  }
  return {
    label: 'Scripted mode',
    live: false,
    title: 'No AI keys configured on the server — clients are using the built-in scripted lines and keyword judge.',
  };
}

export function AiPill({ status, failed = false }: { status: StatusResponse | null; failed?: boolean }) {
  const { label, live, title } = aiSummary(status, failed);
  return (
    <span className="ai-pill" data-live={live ? 'true' : 'false'} title={title}>
      <span className="ai-dot" aria-hidden="true" />
      <Icon name={live ? 'sparkle' : 'script'} size={13} />
      <span>{label}</span>
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Mood tag                                                            */
/* ------------------------------------------------------------------ */

export function MoodTag({ mood, label }: { mood: Mood; label?: string }) {
  return (
    <span className="mood-tag" data-tone={moodTone(mood)}>
      {label ?? moodWord(mood)}
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Patience bar                                                        */
/* ------------------------------------------------------------------ */

export function PatienceBar({ patience, left }: { patience: number; left: boolean }) {
  const mood = left ? 'gone' : moodFromPatience(patience);
  return (
    <span className="pat-track" data-gone={left ? 'true' : 'false'} aria-hidden="true">
      <span className="pat-fill" data-mood={mood} style={{ width: `${left ? 0 : Math.max(0, Math.min(100, patience))}%` }} />
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Day pips — 10 days coloured by who is planned to visit               */
/* ------------------------------------------------------------------ */

interface DayPipsProps {
  plan: PlanDay[];
  day: number;
  /** Client whose message is currently on screen (null while night is being revealed). */
  pendingClient: ClientId | null;
  clients: MeterState['clients'];
}

export function DayPips({ plan, day, pendingClient, clients }: DayPipsProps) {
  const today = Math.min(day, DAYS);
  return (
    <div className="pips" role="img" aria-label={`Day ${today} of ${DAYS}`}>
      {plan.slice(0, DAYS).map((p, i) => {
        const d = i + 1;
        const isToday = d === day && day <= DAYS;
        const planned = CLIENTS[p.clientId];
        const todayClient = isToday && pendingClient ? CLIENTS[pendingClient] : planned;
        const gonePlan = !isToday && clients[p.clientId].left && clients[p.clientId].leftDay !== null && d >= (clients[p.clientId].leftDay as number);
        const future = d > today;
        const state = isToday ? 'now' : future ? 'future' : gonePlan ? 'gone' : 'past';
        const cfg = isToday ? todayClient : planned;
        return (
          <span
            key={d}
            className="pip"
            data-state={state}
            style={{ ['--pip-c' as string]: cfg.color, ['--pip-soft' as string]: cfg.colorSoft }}
            title={`Day ${d} · ${cfg.name}`}
          >
            <span className="pip-dot" />
            <span className="pip-num">{d}</span>
          </span>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Invoice chips (Mrs. Next-Week)                                      */
/* ------------------------------------------------------------------ */

export function InvoiceChips({
  invoices,
  day,
  left,
  compact = false,
}: {
  invoices: { id: string; amount: number; day: number }[];
  day: number;
  left: boolean;
  compact?: boolean;
}) {
  if (left || invoices.length === 0) return null;
  return (
    <span className={`inv-chips${compact ? ' inv-chips-compact' : ''}`}>
      {invoices.map((inv) => {
        const dueNight = inv.day + INVOICE_DUE_NIGHTS;
        const nightsLeft = dueNight - day;
        const due = nightsLeft <= 0;
        return (
          <span
            key={inv.id}
            className="inv-chip"
            data-due={due ? 'true' : 'false'}
            title={`Invoice for $${inv.amount} from Day ${inv.day}. ${
              due ? 'Due now — she pays at night while her patience is 40+.' : `Due on night ${dueNight}.`
            }`}
          >
            <Icon name="receipt" size={11} />
            ${inv.amount}
            {!compact && <em>{due ? 'due now' : nightsLeft === 1 ? 'due tmrw' : `due n${dueNight}`}</em>}
          </span>
        );
      })}
    </span>
  );
}
