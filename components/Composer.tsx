'use client';

import { useEffect, useRef, type FormEvent, type KeyboardEvent } from 'react';
import { BUTTON_LABELS, CLIENTS, FREE_TEXT_MAX, getKind, quoteAmountFor, type RequestKind } from '@/lib/clients';
import type { ButtonMove, ClientId } from '@/lib/types';
import { Icon, type IconName } from './Icons';

interface ComposerProps {
  clientId: ClientId;
  kindId: string;
  draft: string;
  onDraftChange: (value: string) => void;
  onMove: (move: ButtonMove) => void;
  onSend: () => void;
  disabled: boolean;
}

const MOVES: { move: ButtonMove; icon: IconName }[] = [
  { move: 'accept', icon: 'check' },
  { move: 'pushback', icon: 'hand' },
  { move: 'quote', icon: 'tag' },
  { move: 'ghost', icon: 'ghost' },
];

function hintFor(move: ButtonMove, clientId: ClientId, req: RequestKind): string {
  switch (move) {
    case 'accept':
      return 'Scope ↑ · Mood ↑';
    case 'pushback':
      return 'Scope ↓ · Mood ↓';
    case 'quote':
      return `Ask +$${quoteAmountFor(clientId, req)} · Mood ↓`;
    case 'ghost':
      return 'Gamble';
  }
}

export function Composer({ clientId, kindId, draft, onDraftChange, onMove, onSend, disabled }: ComposerProps) {
  const cfg = CLIENTS[clientId];
  const req = getKind(clientId, kindId);
  const areaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const el = areaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 116)}px`;
  }, [draft]);

  const submit = () => {
    if (!disabled && draft.trim().length > 0) onSend();
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    submit();
  };

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      submit();
    }
  };

  return (
    <div className="composer" style={{ ['--c' as string]: cfg.color, ['--c-soft' as string]: cfg.colorSoft }}>
      <div className="quick-row" role="group" aria-label="Quick replies">
        {MOVES.map(({ move, icon }) => (
          <button
            key={move}
            type="button"
            className={`quick-btn quick-${move}`}
            onClick={() => onMove(move)}
            disabled={disabled}
            title={`${BUTTON_LABELS[move]} — ${hintFor(move, clientId, req)}`}
          >
            <span className="quick-ic" aria-hidden="true">
              <Icon name={icon} size={17} />
            </span>
            <span className="quick-copy">
              <strong>{BUTTON_LABELS[move]}</strong>
              <small>{hintFor(move, clientId, req)}</small>
            </span>
          </button>
        ))}
      </div>
      <form className="type-row" onSubmit={onSubmit}>
        <div className="type-field">
          <textarea
            ref={areaRef}
            value={draft}
            onChange={(e) => onDraftChange(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder={`Reply to ${cfg.name}…`}
            rows={1}
            maxLength={FREE_TEXT_MAX}
            disabled={disabled}
            aria-label={`Type your reply to ${cfg.name}`}
            enterKeyHint="send"
            autoComplete="off"
            autoCorrect="off"
            spellCheck
          />
          {draft.length > 320 && (
            <span className="type-count">
              {draft.length}/{FREE_TEXT_MAX}
            </span>
          )}
        </div>
        <button
          type="submit"
          className="send-btn"
          disabled={disabled || draft.trim().length === 0}
          aria-label="Send reply"
          title="Send reply (Enter)"
        >
          <Icon name="send" size={20} />
        </button>
      </form>
    </div>
  );
}
