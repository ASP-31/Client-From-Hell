export type ClientId = 'logo' | 'nextweek' | 'quickcall';

export type Mood = 'happy' | 'neutral' | 'annoyed' | 'furious' | 'gone';

export type ButtonMove = 'accept' | 'pushback' | 'quote' | 'ghost';
export type MoveType = ButtonMove | 'free';

export type GameMode = 'daily' | 'random';
export type GameStatus = 'playing' | 'won' | 'lost';

export type EndReason = 'survived' | 'burnout' | 'broke' | 'no_clients';

export type Verdict =
  | 'accept'
  | 'pushback'
  | 'quote'
  | 'delay'
  | 'charm'
  | 'rude'
  | 'off_topic';

export type AiSource = 'gemini' | 'scripted';

export interface AiProviders {
  gemini: boolean;
}

export interface Invoice {
  id: string;
  amount: number;
  day: number;
}

export interface ClientRuntime {
  patience: number;
  left: boolean;
  leftDay: number | null;
  invoices: Invoice[];
  paidTotal: number;
  acceptedCount: number;
  mood: Mood;
}

export interface PlanDay {
  clientId: ClientId;
  kindId: string;
}

export interface PendingRequest {
  day: number;
  clientId: ClientId;
  kindId: string;
  message: string;
}

export interface Outcome {
  result: 'won' | 'lost';
  reason: EndReason;
  headline: string;
  subline: string;
  score: number;
  rank: string;
  rankBlurb: string;
  daysSurvived: number;
  breakdown: { label: string; value: string; tone?: 'good' | 'bad' | 'neutral' }[];
}

export interface EffectChip {
  key: 'scope' | 'patience' | 'cash' | 'invoice';
  delta: number;
  text: string;
  tone: 'good' | 'bad' | 'neutral';
}

export type SystemIcon =
  | 'moon'
  | 'pay'
  | 'rent'
  | 'exit'
  | 'flame'
  | 'warn'
  | 'invoice'
  | 'ghost'
  | 'trophy'
  | 'skull'
  | 'check';

export interface NightItem {
  icon: SystemIcon;
  text: string;
  tone: 'good' | 'bad' | 'neutral';
}

export type LogEntry =
  | { id: string; kind: 'divider'; day: number; beat?: 1 | 2 | 3 }
  | {
      id: string;
      kind: 'client';
      day: number;
      clientId: ClientId;
      text: string;
      mood: Mood;
      source: AiSource;
      beat?: 1 | 2 | 3;
    }
  | {
      id: string;
      kind: 'player';
      day: number;
      clientId: ClientId;
      move: MoveType;
      text: string;
      chips: EffectChip[];
      beat?: 1 | 2 | 3;
    }
  | {
      id: string;
      kind: 'reaction';
      day: number;
      clientId: ClientId;
      text: string;
      mood: Mood;
      beat?: 1 | 2 | 3;
    }
  | {
      id: string;
      kind: 'night';
      day: number;
      items: NightItem[];
      beat?: 1 | 2 | 3;
    }
  | {
      id: string;
      kind: 'system';
      day: number;
      text: string;
      tone: 'good' | 'bad' | 'neutral';
      icon: SystemIcon;
      beat?: 1 | 2 | 3;
    };

export interface GameStats {
  accepted: number;
  pushedBack: number;
  quoted: number;
  quotedWon: number;
  ghosted: number;
  typed: number;
  invoicesPaid: number;
  totalEarned: number;
}

export interface GameState {
  version: 1;
  mode: GameMode;
  seed: number;
  dailyKey: string | null;
  day: number;
  scope: number;
  cash: number;
  clients: Record<ClientId, ClientRuntime>;
  plan: PlanDay[];
  pending: PendingRequest;
  status: GameStatus;
  outcome: Outcome | null;
  log: LogEntry[];
  stats: GameStats;
  seq: number;
}

/** Lightweight meter snapshot used to animate the HUD in stages. */
export interface MeterState {
  scope: number;
  cash: number;
  day: number;
  clients: Record<
    ClientId,
    { patience: number; mood: Mood; left: boolean; leftDay: number | null; invoices: Invoice[] }
  >;
}

export interface AIJudgment {
  verdict: Verdict;
  scopeChange: number;
  patienceChange: number;
  cashChange: number;
  mood?: Mood;
  reaction?: string;
  nextMessage?: string;
  source: AiSource;
}

/** What the route sends back to the browser for one `move` call. */
export interface TurnResponse {
  ok: true;
  state: GameState;
  stage: MeterState;
  source: AiSource;
  providers: AiProviders;
}

export type GeminiCheck = 'ok' | 'invalid' | 'unreachable' | 'off';

export interface StatusResponse {
  ok: true;
  providers: AiProviders;
  geminiCheck?: GeminiCheck;
  dailyKey: string;
  dailyLabel: string;
  fallbackNote: string | null;
}
