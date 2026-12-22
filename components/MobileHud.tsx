'use client';

import { CLIENTS, CLIENT_ORDER, DAILY_COST, DAYS } from '@/lib/clients';
import { money } from '@/lib/format';
import type { BoardProps } from './Sidebar';
import { Avatar } from './Avatar';
import { Icon } from './Icons';
import { PatienceBar } from './Meters';

/** Compact sticky HUD shown instead of the sidebar on narrow screens. */
export function MobileHud({ meters, plan, pendingClient }: BoardProps) {
  const today = Math.max(1, Math.min(meters.day, DAYS));
  const scope = Math.max(0, Math.min(100, meters.scope));
  const danger = scope >= 75;
  const lowCash = meters.cash <= DAILY_COST;
  return (
    <div className="mobile-hud">
      <div className="mh-top">
        <div className="mh-scope" data-danger={danger}>
          <div className="mh-scope-head">
            <span className="mh-label">
              <Icon name="scope" size={13} />
              Scope
            </span>
            <span className="mh-scope-num">
              <strong>{scope}</strong>
              <small>/100</small>
            </span>
          </div>
          <div className="mh-track" role="progressbar" aria-label="Scope" aria-valuemin={0} aria-valuemax={100} aria-valuenow={scope}>
            <div className="mh-fill" style={{ width: `${scope}%` }} />
            <span className="mh-tick" style={{ left: '75%' }} />
          </div>
        </div>
        <div className="mh-stat mh-cash" data-low={lowCash} title={`Rent and food cost $${DAILY_COST} every night`}>
          <span className="mh-label">
            <Icon name="coin" size={13} />
            Cash
          </span>
          <strong>{money(meters.cash)}</strong>
        </div>
        <div className="mh-stat mh-day" title="Day of 10">
          <span className="mh-label">
            <Icon name="clock" size={13} />
            Day
          </span>
          <strong>
            {today}
            <small>/{DAYS}</small>
          </strong>
        </div>
      </div>
      <div className="mh-pips" aria-hidden="true">
        {plan.slice(0, DAYS).map((p, i) => {
          const d = i + 1;
          const cfg = CLIENTS[p.clientId];
          const isToday = d === meters.day && meters.day <= DAYS;
          const gone = !isToday && meters.clients[p.clientId].left && meters.clients[p.clientId].leftDay !== null && d >= (meters.clients[p.clientId].leftDay as number);
          return (
            <span
              key={d}
              className="mh-pip"
              data-now={isToday}
              data-future={d > meters.day}
              data-gone={gone}
              style={{ ['--pip-c' as string]: cfg.color }}
            />
          );
        })}
      </div>
      <div className="mh-clients">
        {CLIENT_ORDER.map((id) => {
          const cfg = CLIENTS[id];
          const c = meters.clients[id];
          const now = pendingClient === id && !c.left;
          const unpaid = id === 'nextweek' && !c.left ? c.invoices.reduce((a, inv) => a + inv.amount, 0) : 0;
          return (
            <div
              key={id}
              className="mh-client"
              data-now={now}
              data-left={c.left}
              style={{ ['--c' as string]: cfg.color, ['--c-soft' as string]: cfg.colorSoft }}
            >
              <Avatar id={id} mood={c.mood} size={28} />
              <div className="mh-client-main">
                <span className="mh-client-head">
                  <span className="mh-client-name">{cfg.shortName}</span>
                  {unpaid > 0 && <em className="mh-owed">owed ${unpaid}</em>}
                </span>
                {c.left ? (
                  <span className="mh-quit">Quit Day {c.leftDay}</span>
                ) : (
                  <span className="mh-pat-row">
                    <PatienceBar patience={c.patience} left={c.left} />
                    <b>{c.patience}</b>
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
