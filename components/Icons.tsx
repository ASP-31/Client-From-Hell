import type { ReactNode, SVGProps } from 'react';
import type { SystemIcon } from '@/lib/types';

export type IconName =
  | 'flame'
  | 'sparkle'
  | 'script'
  | 'scope'
  | 'coin'
  | 'moon'
  | 'home'
  | 'banknote'
  | 'warn'
  | 'exit'
  | 'ghost'
  | 'trophy'
  | 'skull'
  | 'clock'
  | 'check'
  | 'x'
  | 'send'
  | 'share'
  | 'refresh'
  | 'smile'
  | 'receipt'
  | 'hand'
  | 'tag'
  | 'heart'
  | 'plus'
  | 'arrowUp'
  | 'arrowDown'
  | 'arrowRight'
  | 'bolt'
  | 'xSocial'
  | 'door'
  | 'volume'
  | 'volumeOff';

interface IconProps extends Omit<SVGProps<SVGSVGElement>, 'name'> {
  name: IconName;
  size?: number;
}

const STROKE_PATHS: Partial<Record<IconName, ReactNode>> = {
  flame: (
    <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z" />
  ),
  script: (
    <>
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <path d="M14 2v6h6M8 13h8M8 17h5" />
    </>
  ),
  scope: (
    <>
      <path d="M12 2 2 7l10 5 10-5-10-5z" />
      <path d="M2 12l10 5 10-5M2 17l10 5 10-5" />
    </>
  ),
  coin: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 6.5v11M15.4 9.4c-.6-.9-1.9-1.4-3.4-1.4-1.9 0-3.3.9-3.3 2.2 0 1.5 1.5 1.9 3.3 2.3 1.8.4 3.5.8 3.5 2.3 0 1.3-1.6 2.2-3.5 2.2-1.6 0-2.9-.5-3.5-1.4" />
    </>
  ),
  moon: <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />,
  home: (
    <>
      <path d="M3 10.5 12 3l9 7.5" />
      <path d="M5 9.5V21h14V9.5M10 21v-6h4v6" />
    </>
  ),
  banknote: (
    <>
      <rect x="2" y="6" width="20" height="12" rx="2" />
      <circle cx="12" cy="12" r="2.5" />
      <path d="M6 12h.01M18 12h.01" />
    </>
  ),
  warn: (
    <>
      <path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z" />
      <path d="M12 9v4M12 17h.01" />
    </>
  ),
  exit: (
    <>
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <path d="M16 17l5-5-5-5M21 12H9" />
    </>
  ),
  ghost: (
    <path d="M9 10h.01M15 10h.01M12 2a8 8 0 0 0-8 8v12l3-3 2.5 2.5L12 19l2.5 2.5L17 19l3 3V10a8 8 0 0 0-8-8z" />
  ),
  trophy: (
    <>
      <path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4z" />
      <path d="M7 6H4a2 2 0 0 0 0 4h3M17 6h3a2 2 0 0 1 0 4h-3" />
    </>
  ),
  skull: (
    <>
      <path d="M12 2a8 8 0 0 0-8 8c0 2.5 1.2 4.3 3 5.5V19a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2v-3.5c1.8-1.2 3-3 3-5.5a8 8 0 0 0-8-8z" />
      <circle cx="9" cy="12.5" r="1.4" />
      <circle cx="15" cy="12.5" r="1.4" />
      <path d="M10 18v3M14 18v3" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </>
  ),
  check: <path d="M20 6 9 17l-5-5" />,
  x: <path d="M18 6 6 18M6 6l12 12" />,
  send: <path d="M12 19V5M5 12l7-7 7 7" />,
  share: (
    <>
      <circle cx="18" cy="5" r="3" />
      <circle cx="6" cy="12" r="3" />
      <circle cx="18" cy="19" r="3" />
      <path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4" />
    </>
  ),
  refresh: (
    <>
      <path d="M3 12a9 9 0 0 1 15-6.7L21 8" />
      <path d="M21 3v5h-5" />
      <path d="M21 12a9 9 0 0 1-15 6.7L3 16" />
      <path d="M3 21v-5h5" />
    </>
  ),
  smile: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M8 14s1.5 2 4 2 4-2 4-2M9 9h.01M15 9h.01" />
    </>
  ),
  receipt: (
    <>
      <path d="M6 2h12a1 1 0 0 1 1 1v19l-2.5-1.6L14 22l-2-1.6L10 22l-2.5-1.6L5 22V3a1 1 0 0 1 1-1z" />
      <path d="M9 7h6M9 11h6M9 15h4" />
    </>
  ),
  hand: (
    <>
      <path d="M18 11V6a2 2 0 0 0-4 0v5" />
      <path d="M14 10V4a2 2 0 0 0-4 0v6" />
      <path d="M10 10.5V6a2 2 0 0 0-4 0v8" />
      <path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15" />
    </>
  ),
  tag: (
    <>
      <path d="M12.6 2.6A2 2 0 0 0 11.2 2H4a2 2 0 0 0-2 2v7.2a2 2 0 0 0 .6 1.4l8.7 8.7a2.4 2.4 0 0 0 3.4 0l6.6-6.6a2.4 2.4 0 0 0 0-3.4z" />
      <circle cx="7.5" cy="7.5" r="1.2" />
    </>
  ),
  heart: <path d="M19 14c1.5-1.5 3-3.2 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.8 0-3 .5-4.5 2-1.5-1.5-2.7-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4 3 5.5l7 7z" />,
  plus: <path d="M12 5v14M5 12h14" />,
  arrowUp: <path d="M12 19V5M5 12l7-7 7 7" />,
  arrowDown: <path d="M12 5v14M5 12l7 7 7-7" />,
  arrowRight: <path d="M5 12h14M13 6l6 6-6 6" />,
  bolt: <path d="M13 2 4 14h7l-1 8 9-12h-7l1-8z" />,
  door: (
    <>
      <path d="M13 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3" />
      <path d="M10 17l5-5-5-5M15 12H3" />
    </>
  ),
  volume: (
    <>
      <path d="M11 5 6 9H2v6h4l5 4V5z" />
      <path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" />
    </>
  ),
  volumeOff: (
    <>
      <path d="M11 5 6 9H2v6h4l5 4V5z" />
      <path d="m22 9-6 6M16 9l6 6" />
    </>
  ),
};

const FILLED_PATHS: Partial<Record<IconName, ReactNode>> = {
  sparkle: (
    <>
      <path d="M11 3l1.9 5.1L18 10l-5.1 1.9L11 17l-1.9-5.1L4 10l5.1-1.9L11 3z" />
      <path d="M19 14.5l.9 2.1 2.1.9-2.1.9-.9 2.1-.9-2.1-2.1-.9 2.1-.9.9-2.1z" />
    </>
  ),
  bolt: <path d="M13 2 4 14h7l-1 8 9-12h-7l1-8z" />,
  xSocial: (
    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
  ),
};

const SYSTEM_ICON_MAP: Record<SystemIcon, IconName> = {
  moon: 'moon',
  pay: 'banknote',
  rent: 'home',
  exit: 'exit',
  flame: 'flame',
  warn: 'warn',
  invoice: 'receipt',
  ghost: 'ghost',
  trophy: 'trophy',
  skull: 'skull',
  check: 'check',
};

export function systemIconName(icon: SystemIcon): IconName {
  return SYSTEM_ICON_MAP[icon] ?? 'warn';
}

export function Icon({ name, size = 18, ...rest }: IconProps) {
  const filled = FILLED_PATHS[name];
  if (filled) {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="currentColor"
        aria-hidden="true"
        {...rest}
      >
        {filled}
      </svg>
    );
  }
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...rest}
    >
      {STROKE_PATHS[name]}
    </svg>
  );
}

/** The little angry-cute flame mascot used as the game logo and favicon. */
export function BrandFlame({ size = 36, ...rest }: { size?: number } & SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true" {...rest}>
      <rect x="2" y="2" width="44" height="44" rx="13" fill="#F0502A" stroke="#1C1613" strokeWidth="3" />
      <path
        d="M24 8.6c1.5 6.6 9.6 10.2 9.6 19.5 0 6.4-4.2 10.8-9.6 10.8s-9.6-4.4-9.6-10.8c0-3 1.2-5.6 3-7.7.5 1.9 1.7 3.3 3.5 4C21 19.2 21.6 13.2 24 8.6z"
        fill="#FFF6E6"
        stroke="#1C1613"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <circle cx="20.7" cy="29.4" r="1.9" fill="#1C1613" />
      <circle cx="27.3" cy="29.4" r="1.9" fill="#1C1613" />
      <path d="M20.4 34.2c1.9-1.5 5.3-1.5 7.2 0" fill="none" stroke="#1C1613" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

export function BrandMark({
  compact = false,
  onClick,
  label,
  big = false,
}: {
  compact?: boolean;
  onClick?: () => void;
  label?: string;
  big?: boolean;
}) {
  const content = (
    <>
      <BrandFlame size={big ? 64 : compact ? 30 : 38} />
      <span className="brand-name">
        Client <span className="brand-hell">From Hell</span>
      </span>
    </>
  );
  const className = `brand${compact ? ' brand-compact' : ''}${big ? ' brand-big' : ''}${onClick ? ' brand-btn' : ''}`;
  if (onClick) {
    return (
      <button
        type="button"
        className={className}
        onClick={onClick}
        title={label ?? 'Back to start'}
        aria-label={label ?? 'Client From Hell — back to start'}
      >
        {content}
      </button>
    );
  }
  return <span className={className}>{content}</span>;
}
