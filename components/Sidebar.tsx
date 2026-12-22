'use client';

import { CLIENTS, CLIENT_ORDER, DAILY_COST, DAYS } from '@/lib/clients';
import { money } from '@/lib/format';
import type { ClientId, MeterState, PlanDay } from '@/lib/types';
import { Avatar } from './Avatar';
import { Icon } from './Icons';
import { DayPips, InvoiceChips, MoodTag, PatienceBar } from './Meters';
import { useDelta } from './useDelta';

export interface BoardProps {
  /** Meters currently on screen (animated in stages during a turn). */
  meters: MeterState;
  plan: PlanDay[];
  /** Client whose request is on screen; null while night bookkeeping is being revealed. */
  pendingClient: ClientId | null;
  playing: boolean;
}

function ScopeMeter({ value }: { value: number }) {
  const flash = useDelta(value, 1300);
  const danger = value >= 75;
  const critical = value >= 90;
  return (
    <div className="scope-meter" data-danger={danger} data-critical={critical}>
      <div className="meter-head">
        <span className="meter-label">
          <Icon name="scope" size={15} />
          Scope
        </span>
        <span className="meter-value-wrap">
          {flash && (
            <span key={flash.nonce} className={`delta-float ${flash.delta > 0 ? 'is-bad' : 'is-good'}`}>
              {flash.delta > 0 ? '+' : '−'}
              {Math.abs(flash.delta)}
            </span>
          )}
          <span className="meter-value">{value}</span>
          <span className="meter-max">/100</span>
        </span>
      </div>
      <div
        className="scope-track"
        role="progressbar"
        aria-label="Scope: unpaid extra work"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={value}
      >
        <div className="scope-fill" style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
        <span className="scope-tick" style={{ left: '75%' }} aria-hidden="true" />
      </div>
      <p className="meter-note">
        {critical
          ? 'Critical. One more yes and you burn out.'
          : danger
            ? 'Danger zone. At 100 you burn out.'
            : 'Unpaid extra work piling up.'}
      </p>
    </div>
  );
}

function CashMeter({ value }: { value: number }) {
  const flash = useDelta(value, 1300);
  const low = value <= DAILY_COST;
  return (
    <div className="cash-meter" data-low={low}>
      <div className="meter-head">
        <span className="meter-label">
          <Icon name="coin" size={15} />
          Cash
        </span>
        <span className="meter-value-wrap">
          {flash && (
            <span key={flash.nonce} className={`delta-float ${flash.delta > 0 ? 'is-good' : 'is-bad'}`}>
              {flash.delta > 0 ? '+' : '−'}${Math.abs(flash.delta)}
            </span>
          )}
          <span className="meter-value" data-low={low}>
            {money(value)}
          </span>
        </span>
      </div>
      <p className="meter-note">
        {low ? (
          <>Rent is ${DAILY_COST} a night. Hit $0 and you&apos;re broke.</>
        ) : (
          <>
            Rent &amp; food cost ${DAILY_COST} every night.
          </>
        )}
      </p>
    </div>
  );
}

function DayBlock({ meters, plan, pendingClient, playing }: BoardProps) {
  const day = meters.day;
  const today = Math.max(1, Math.min(day, DAYS));
  let note = `${DAYS - today} more nights after tonight.`;
  if (!playing) note = 'Run over.';
  else if (day > DAYS) note = 'Ten days done.';
  else if (today === DAYS) note = 'Last day. Make it count.';
  else if (today === 1) note = 'Nine more nights after tonight.';
  return (
    <div className="day-block">
      <div className="meter-head">
        <span className="meter-label">
          <Icon name="clock" size={15} />
          Days
        </span>
        <span className="meter-value-wrap">
          <span className="meter-value">{today}</span>
          <span className="meter-max">/ {DAYS}</span>
        </span>
      </div>
      <DayPips plan={plan} day={day} pendingClient={pendingClient} clients={meters.clients} />
      <p className="meter-note">{note}</p>
    </div>
  );
}

function PatienceNum({ value }: { value: number }) {
  const flash = useDelta(value, 1200);
  return (
    <span className="roster-pat-num" title="Patience — at 0 they quit">
      {flash && (
        <span key={flash.nonce} className={`delta-float delta-float-sm ${flash.delta > 0 ? 'is-good' : 'is-bad'}`}>
          {flash.delta > 0 ? '+' : '−'}
          {Math.abs(flash.delta)}
        </span>
      )}
      {value}
    </span>
  );
}

function Roster({ meters, pendingClient }: Pick<BoardProps, 'meters' | 'pendingClient'>) {
  const active = CLIENT_ORDER.filter((id) => !meters.clients[id].left).length;
  return (
    <section className="panel roster-panel" aria-label="Clients">
      <header className="panel-head">
        <h2>The Inbox</h2>
        <span className="panel-count">{active}/3 left</span>
      </header>
      <ul className="roster">
        {CLIENT_ORDER.map((id) => {
          const cfg = CLIENTS[id];
          const c = meters.clients[id];
          const now = pendingClient === id && !c.left;
          let note = cfg.payLine;
          if (id === 'logo') note = 'Pays instantly · $10–15 a job';
          if (id === 'quickcall') note = 'Pays instantly · $22–30 a "call"';
          if (id === 'nextweek' && c.invoices.length === 0) note = 'Pays 2 nights late · only while patience is 40+';
          return (
            <li
              key={id}
              className="roster-row"
              data-now={now}
              data-left={c.left}
              style={{ ['--c' as string]: cfg.color, ['--c-ink' as string]: cfg.colorInk, ['--c-soft' as string]: cfg.colorSoft }}
            >
              <Avatar id={id} mood={c.mood} size={46} pop />
              <div className="roster-main">
                <div className="roster-top">
                  <span className="roster-name">{cfg.name}</span>
                  {now && <span className="now-tag">Now</span>}
                  <MoodTag mood={c.mood} />
                </div>
                {c.left ? (
                  <p className="roster-note roster-quit">Walked out on Day {c.leftDay}. Gone for good.</p>
                ) : (
                  <>
                    <div className="roster-pat">
                      <PatienceBar patience={c.patience} left={c.left} />
                      <PatienceNum value={c.patience} />
                    </div>
                    {id === 'nextweek' && c.invoices.length > 0 ? (
                      <div className="roster-invoices">
                        <InvoiceChips invoices={c.invoices} day={meters.day} left={c.left} />
                      </div>
                    ) : (
                      <p className="roster-note">{note}</p>
                    )}
                  </>
                )}
              </div>
            </li>
          );
        })}
      </ul>
      <p className="panel-foot">
        Patience 0 and they quit — taking unpaid invoices and a little severance with them.
      </p>
    </section>
  );
}

export function Sidebar(props: BoardProps) {
  return (
    <aside className="sidebar" aria-label="Meters and clients">
      <section className="panel meters-panel" aria-label="Meters">
        <ScopeMeter value={props.meters.scope} />
        <div className="panel-rule" />
        <CashMeter value={props.meters.cash} />
        <div className="panel-rule" />
        <DayBlock {...props} />
      </section>
      <Roster meters={props.meters} pendingClient={props.pendingClient} />
    </aside>
  );
}
