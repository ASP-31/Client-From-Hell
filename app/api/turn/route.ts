import { aiProviders, generateTurn, summarizeMoveForNarrate, verifyGeminiKey } from '@/lib/ai';
import { FREE_TEXT_MAX } from '@/lib/clients';
import {
  briefFor,
  briefKey,
  cleanText,
  createGame,
  currentBrief,
  dailyKeyFor,
  dailyLabelFromKey,
  meterStateOf,
  openBrief,
  peekNextBrief,
  resolveMove,
  sanitizeState,
  scriptedMessage,
  type MoveInput,
} from '@/lib/engine';
import { heuristicJudgment } from '@/lib/judge';
import type {
  AIJudgment,
  AiSource,
  ButtonMove,
  GameMode,
  GameState,
  StatusResponse,
  TurnResponse,
} from '@/lib/types';

export const runtime = 'nodejs';
export const maxDuration = 20;

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function bad(error: string, status = 400): Response {
  return Response.json({ ok: false, error }, { status });
}

/**
 * The single game endpoint.
 *  - { action: 'status' }                          -> provider availability + today's daily key
 *  - { action: 'start', mode }                     -> new run + first client message
 *  - { action: 'move', state, move }               -> resolves one reply, returns new state + effects
 */
export async function POST(req: Request): Promise<Response> {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return bad('Request body must be JSON.');
  }
  if (!isRecord(body)) return bad('Request body must be an object.');

  const providers = aiProviders();
  const action = body.action;

  /* ---------------------------- status ---------------------------- */
  if (action === 'status') {
    const dailyKey = dailyKeyFor();
    const geminiCheck = await verifyGeminiKey();
    const fallbackNote =
      geminiCheck === 'ok'
        ? null
        : geminiCheck === 'invalid'
          ? 'Gemini rejected the API key — running on built-in scripted clients.'
          : geminiCheck === 'unreachable'
            ? 'Could not reach Gemini to check the key — turns fall back to scripted clients if calls fail.'
            : 'No AI keys detected — running on built-in scripted clients.';
    const payload: StatusResponse = {
      ok: true,
      providers,
      geminiCheck,
      dailyKey,
      dailyLabel: dailyLabelFromKey(dailyKey),
      fallbackNote,
    };
    return Response.json(payload);
  }

  /* ---------------------------- start ----------------------------- */
  if (action === 'start') {
    const mode: GameMode = body.mode === 'random' ? 'random' : 'daily';
    const state = createGame(mode);
    const brief = briefFor(1, state.plan[0].clientId, state.plan[0].kindId);

    let message = '';
    let source: AiSource = 'scripted';
    if (providers.gemini) {
      const ai = await generateTurn({
        mode: 'opening',
        state,
        currentBrief: null,
        nextBrief: brief,
      });
      if (ai?.nextMessage) {
        message = ai.nextMessage;
        source = ai.source;
      }
    }
    if (!message) message = scriptedMessage(state.seed, brief);

    openBrief(state, brief, message, source);
    const payload: TurnResponse = {
      ok: true,
      state,
      stage: meterStateOf(state),
      source,
      providers,
    };
    return Response.json(payload);
  }

  /* ---------------------------- move ------------------------------ */
  if (action === 'move') {
    const state = sanitizeState(body.state);
    if (!state) return bad('That game state is not valid.');

    const rawMove = body.move;
    if (!isRecord(rawMove)) return bad('Missing move.');

    let move: MoveInput;
    const moveType = rawMove.type;
    if (moveType === 'free') {
      const text = typeof rawMove.text === 'string' ? cleanText(rawMove.text, FREE_TEXT_MAX) : '';
      if (!text) return bad('Type a reply first.');
      move = { type: 'free', text };
    } else if (moveType === 'accept' || moveType === 'pushback' || moveType === 'quote' || moveType === 'ghost') {
      move = { type: moveType as ButtonMove };
    } else {
      return bad('Unknown move type.');
    }

    let finalState: GameState;
    let stage: ReturnType<typeof meterStateOf>;
    let source: AiSource = 'scripted';
    const hasAi = providers.gemini;

    if (move.type === 'free') {
      const nextBrief = peekNextBrief(state);
      let judgment: AIJudgment;
      let aiReaction: string | null = null;
      let aiNextMessage: string | null = null;
      let aiSource: AiSource = 'scripted';

      if (hasAi) {
        const ai = await generateTurn({
          mode: 'judge',
          state,
          currentBrief: currentBrief(state),
          nextBrief,
          playerText: move.text,
        });
        if (ai?.judgment) {
          judgment = ai.judgment;
          aiReaction = ai.reaction || null;
          aiNextMessage = ai.nextMessage || null;
          aiSource = ai.source;
          source = ai.source;
        } else {
          judgment = heuristicJudgment(state, move.text);
        }
      } else {
        judgment = heuristicJudgment(state, move.text);
      }

      const res = resolveMove(state, move, {
        judgment,
        aiReaction: aiSource !== 'scripted' ? aiReaction : null,
        aiNextMessage: aiSource !== 'scripted' ? aiNextMessage : null,
        aiNextKey: aiSource !== 'scripted' && nextBrief ? briefKey(nextBrief) : null,
        aiSource,
      });
      finalState = res.state;
      stage = res.stage;
    } else {
      // Buttons are resolved by the engine first (deterministic). Then the AI only narrates.
      const draft = resolveMove(state, move);
      let aiReaction: string | null = null;
      let aiNextMessage: string | null = null;
      let aiNextKey: string | null = null;
      let aiSource: AiSource = 'scripted';

      if (hasAi) {
        const nextBrief = draft.ended
          ? null
          : briefFor(draft.state.pending.day, draft.state.pending.clientId, draft.state.pending.kindId);
        const { summary, quitting } = summarizeMoveForNarrate(state, draft.state, move.type);
        const ai = await generateTurn({
          mode: 'narrate',
          state,
          currentBrief: currentBrief(state),
          nextBrief,
          moveType: move.type,
          moveSummary: summary,
          quitting,
        });
        if (ai) {
          aiReaction = ai.reaction || null;
          aiNextMessage = ai.nextMessage || null;
          aiNextKey = nextBrief ? briefKey(nextBrief) : null;
          aiSource = ai.source;
        }
      }

      if (aiSource !== 'scripted') {
        const withNarration = resolveMove(state, move, {
          aiReaction,
          aiNextMessage,
          aiNextKey,
          aiSource,
        });
        finalState = withNarration.state;
        stage = withNarration.stage;
        source = aiSource;
      } else {
        finalState = draft.state;
        stage = draft.stage;
      }
    }

    const payload: TurnResponse = {
      ok: true,
      state: finalState,
      stage,
      source,
      providers,
    };
    return Response.json(payload);
  }

  return bad('Unknown action.');
}
