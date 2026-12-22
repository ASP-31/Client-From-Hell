import type { ReactNode } from 'react';
import { CLIENTS } from '@/lib/clients';
import { moodWord } from '@/lib/mood';
import type { ClientId, Mood } from '@/lib/types';

interface AvatarProps {
  id: ClientId;
  mood?: Mood;
  size?: number;
  pop?: boolean;
  className?: string;
}

const INK = '#1C1613';

function Steam() {
  return (
    <g fill="none" stroke="#F0502A" strokeWidth="2.8" strokeLinecap="round">
      <path d="M53.4 10.6c2.2 1.2 2.9 3.4 2.2 5.6" />
      <path d="M10.6 13.2c-2.2 1.2-2.9 3.4-2.2 5.6" />
    </g>
  );
}

function XEyes({ y }: { y: number }) {
  return (
    <g fill="none" stroke={INK} strokeWidth="2.7" strokeLinecap="round">
      <path d={`M22.9 ${y - 2.6}l5.4 5.2M28.3 ${y - 2.6}l-5.4 5.2`} />
      <path d={`M35.7 ${y - 2.6}l5.4 5.2M41.1 ${y - 2.6}l-5.4 5.2`} />
    </g>
  );
}

/* ------------------------------------------------------------------ */
/* Mr. Logo — cobalt cap, big grin, endless enthusiasm                 */
/* ------------------------------------------------------------------ */

function MrLogo({ mood }: { mood: Mood }) {
  const gone = mood === 'gone';
  let brows: ReactNode = null;
  if (mood === 'happy') {
    brows = <path d="M21 30.6c2-1.7 5-1.9 7-.7M43 30.6c-2-1.7-5-1.9-7-.7" />;
  } else if (mood === 'neutral') {
    brows = <path d="M21.4 30.6h6.6M36 30.6h6.6" />;
  } else if (mood === 'annoyed') {
    brows = <path d="M21 29.8l7 2M43 29.8l-7 2" />;
  } else if (mood === 'furious') {
    brows = <path d="M20.4 28.8l7.4 3.2M43.6 28.8l-7.4 3.2" />;
  }

  let mouth: ReactNode;
  if (mood === 'happy') {
    mouth = (
      <path
        d="M24.6 41c2.2 3.8 4.9 5.5 7.4 5.5s5.2-1.7 7.4-5.5c-2.4.9-4.9 1.3-7.4 1.3s-5-.4-7.4-1.3z"
        fill={INK}
        stroke={INK}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    );
  } else if (mood === 'neutral') {
    mouth = <path d="M27.6 43.2c2.8 1.1 6 1.1 8.8 0" />;
  } else if (mood === 'annoyed') {
    mouth = <path d="M26.6 44.4c1.9-1.9 4-1.6 5.4-.3 1.4-1.3 3.5-1.6 5.4.3" />;
  } else if (mood === 'furious') {
    mouth = (
      <g>
        <path d="M26 41.6c3.6-1.5 8.4-1.5 12 0 .3 4.4-2.5 6.9-6 6.9s-6.3-2.5-6-6.9z" fill={INK} />
        <path d="M27.6 41.9h8.8v1.8h-8.8z" fill="#FFF6E6" />
      </g>
    );
  } else {
    mouth = <path d="M27.6 43.4h8.8" />;
  }

  return (
    <>
      <circle cx="10.5" cy="14.5" r="2.2" fill="var(--av-c)" opacity="0.22" />
      <circle cx="55" cy="13.5" r="1.6" fill="var(--av-c)" opacity="0.22" />
      {/* shirt */}
      <path d="M8 66c1-11 10-15 24-15s23 4 24 15z" fill="var(--av-c)" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
      <path d="M25 51.6c2 2.6 4.5 3.8 7 3.8s5-1.2 7-3.8" fill="none" stroke={INK} strokeWidth="2.2" strokeLinecap="round" />
      {/* head */}
      <ellipse cx="32" cy="32.5" rx="15" ry="14.8" fill="#FFD3B0" stroke={INK} strokeWidth="2.6" />
      <circle cx="16.6" cy="34" r="3.2" fill="#FFD3B0" stroke={INK} strokeWidth="2.4" />
      <circle cx="47.4" cy="34" r="3.2" fill="#FFD3B0" stroke={INK} strokeWidth="2.4" />
      {mood === 'happy' && (
        <>
          <ellipse cx="20.2" cy="40.4" rx="2.6" ry="1.8" fill="#FF8A73" opacity="0.65" />
          <ellipse cx="43.8" cy="40.4" rx="2.6" ry="1.8" fill="#FF8A73" opacity="0.65" />
        </>
      )}
      {mood === 'furious' && (
        <>
          <ellipse cx="20.4" cy="39.6" rx="3" ry="2" fill="#F0502A" opacity="0.5" />
          <ellipse cx="43.6" cy="39.6" rx="3" ry="2" fill="#F0502A" opacity="0.5" />
        </>
      )}
      {/* cap dome */}
      <path
        d="M15.8 24.4C15.8 13.2 22.6 6.2 32 6.2s16.2 7 16.2 18.2z"
        fill="var(--av-c)"
        stroke={INK}
        strokeWidth="2.6"
        strokeLinejoin="round"
      />
      {/* L monogram */}
      <path d="M29.2 11h3.2v7h4.4v2.6h-7.6z" fill="#FFF6E6" stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
      {/* brim */}
      <path
        d="M11 23.2h42c2 1.8 1.4 4.6-1.2 4.6H12.2c-2.6 0-3.2-2.8-1.2-4.6z"
        fill="var(--av-ink)"
        stroke={INK}
        strokeWidth="2.6"
        strokeLinejoin="round"
      />
      {/* frown lines on the cap when furious */}
      {mood === 'furious' && <path d="M22 16.6l4 2.4M42 16.6l-4 2.4" fill="none" stroke={INK} strokeWidth="2.2" strokeLinecap="round" />}
      {/* brows */}
      {brows && (
        <g fill="none" stroke={INK} strokeWidth="2.8" strokeLinecap="round">
          {brows}
        </g>
      )}
      {/* eyes */}
      {gone ? (
        <XEyes y={35.2} />
      ) : mood === 'annoyed' ? (
        <g>
          <ellipse cx="25.6" cy="35" rx="3.7" ry="4" fill="#FFFDF8" stroke={INK} strokeWidth="2.2" />
          <ellipse cx="38.4" cy="35" rx="3.7" ry="4" fill="#FFFDF8" stroke={INK} strokeWidth="2.2" />
          <path d="M21.9 35h7.4M34.7 35h7.4" fill="none" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="26.2" cy="36" r="1.7" fill={INK} />
          <circle cx="37.8" cy="36" r="1.7" fill={INK} />
        </g>
      ) : (
        <g>
          <ellipse cx="25.6" cy="35" rx="3.7" ry="4.1" fill="#FFFDF8" stroke={INK} strokeWidth="2.2" />
          <ellipse cx="38.4" cy="35" rx="3.7" ry="4.1" fill="#FFFDF8" stroke={INK} strokeWidth="2.2" />
          <circle cx="25.6" cy={mood === 'happy' ? 34.4 : 35.2} r={mood === 'furious' ? 1.5 : 1.8} fill={INK} />
          <circle cx="38.4" cy={mood === 'happy' ? 34.4 : 35.2} r={mood === 'furious' ? 1.5 : 1.8} fill={INK} />
        </g>
      )}
      {/* mouth */}
      <g fill="none" stroke={INK} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        {mouth}
      </g>
      {mood === 'furious' && <Steam />}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Mrs. Next-Week — plum bob, pearl earrings, dangerous smile          */
/* ------------------------------------------------------------------ */

function MrsNextWeek({ mood }: { mood: Mood }) {
  const gone = mood === 'gone';
  let brows: ReactNode = null;
  if (mood === 'happy') {
    brows = <path d="M22 27.6c2-1.5 4.6-1.7 6.6-.7M42 27.6c-2-1.5-4.6-1.7-6.6-.7" />;
  } else if (mood === 'neutral') {
    brows = <path d="M22.4 28.2c2-1.1 4.4-1.1 6.2-.2M35.4 28.2c2-1.1 4.4-1.1 6.2-.2" />;
  } else if (mood === 'annoyed') {
    brows = <path d="M21.6 26.6c2.2-1.5 4.8-1.3 6.8.1M35.6 28.6c2.2-1.2 4.6-1 6.8.2" />;
  } else if (mood === 'furious') {
    brows = <path d="M21 27.6l7 2.4M43 27.6l-7 2.4" />;
  }

  let eyes: ReactNode;
  if (gone) {
    eyes = <XEyes y={35.2} />;
  } else if (mood === 'happy') {
    eyes = (
      <g fill="none" stroke={INK} strokeWidth="2.7" strokeLinecap="round">
        <path d="M22.8 35c1.6-2.7 4.6-2.7 6.2 0" />
        <path d="M35 35c1.6-2.7 4.6-2.7 6.2 0" />
        <path d="M22.4 33.6l-1.8-1.2M41.6 33.6l1.8-1.2" strokeWidth="1.9" />
      </g>
    );
  } else if (mood === 'annoyed') {
    eyes = (
      <g>
        <ellipse cx="25.8" cy="35.2" rx="3" ry="3.4" fill="#FFFDF8" stroke={INK} strokeWidth="2.1" />
        <ellipse cx="38.2" cy="35.2" rx="3" ry="3.4" fill="#FFFDF8" stroke={INK} strokeWidth="2.1" />
        <circle cx="27" cy="35.6" r="1.6" fill={INK} />
        <circle cx="36.6" cy="35.6" r="1.6" fill={INK} />
        <path d="M22.4 34.2h6.6M35 34.2h6.6" fill="none" stroke={INK} strokeWidth="2.2" strokeLinecap="round" />
        <path d="M22.6 32.8l-1.8-1M41.4 32.8l1.8-1" fill="none" stroke={INK} strokeWidth="1.8" strokeLinecap="round" />
      </g>
    );
  } else {
    eyes = (
      <g>
        <ellipse cx="25.8" cy="35.2" rx="3" ry="3.4" fill="#FFFDF8" stroke={INK} strokeWidth="2.1" />
        <ellipse cx="38.2" cy="35.2" rx="3" ry="3.4" fill="#FFFDF8" stroke={INK} strokeWidth="2.1" />
        <circle cx="26.2" cy={mood === 'furious' ? 35.6 : 35.2} r={mood === 'furious' ? 1.4 : 1.65} fill={INK} />
        <circle cx="37.8" cy={mood === 'furious' ? 35.6 : 35.2} r={mood === 'furious' ? 1.4 : 1.65} fill={INK} />
        <path d="M22.8 32.8l-1.8-1.1M41.2 32.8l1.8-1.1" fill="none" stroke={INK} strokeWidth="1.9" strokeLinecap="round" />
        {mood === 'furious' && (
          <path d="M22.8 33.6h6M35.2 33.6h6" fill="none" stroke={INK} strokeWidth="2.3" strokeLinecap="round" />
        )}
      </g>
    );
  }

  let mouth: ReactNode;
  if (mood === 'happy') {
    mouth = (
      <g>
        <path
          d="M25.6 40c2.4-1.2 4.6-1.2 6.4-.2 1.8-1 4-1 6.4.2-1.6 3.6-4 5.4-6.4 5.4s-4.8-1.8-6.4-5.4z"
          fill="#C8306B"
          stroke={INK}
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <path d="M26.8 40.7c3.2 1.3 7.2 1.3 10.4 0l-1.4 2c-2.4.9-5.2.9-7.6 0z" fill="#FFF6E6" />
      </g>
    );
  } else if (mood === 'neutral') {
    mouth = (
      <path
        d="M26.4 40.8c3.6 3.3 7.6 3.3 11.2 0-3.6 1.5-7.6 1.5-11.2 0z"
        fill="#C8306B"
        stroke={INK}
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
    );
  } else if (mood === 'annoyed') {
    mouth = <path d="M28.2 43.2c2.4-2.2 5.2-2.2 7.6 0" />;
  } else if (mood === 'furious') {
    mouth = <path d="M26 44.2c3.2-2.8 8.8-2.8 12 0" stroke="#C8306B" strokeWidth="3" />;
  } else {
    mouth = <path d="M27.4 42.6h9.2" />;
  }

  return (
    <>
      <path d="M53 12.4l1 2.2 2.2 1-2.2 1-1 2.2-1-2.2-2.2-1 2.2-1z" fill="var(--av-c)" opacity="0.3" />
      <circle cx="10.5" cy="15" r="2" fill="var(--av-c)" opacity="0.25" />
      {/* blouse */}
      <path d="M8 66c1-11 10-15 24-15s23 4 24 15z" fill="var(--av-c)" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
      {/* hair back */}
      <path
        d="M13 35c0-14 8-23 19-23s19 9 19 23c0 7-1.6 11.4-4.4 14.6H17.4C14.6 46.4 13 42 13 35z"
        fill="#3F1A36"
        stroke={INK}
        strokeWidth="2.6"
        strokeLinejoin="round"
      />
      {/* neck */}
      <path d="M27.2 41h9.6v10.2h-9.6z" fill="#FFDCC5" stroke={INK} strokeWidth="2.3" />
      {/* pearls */}
      <g fill="#FFF6E6" stroke={INK} strokeWidth="1.6">
        <circle cx="26.2" cy="52.6" r="2.1" />
        <circle cx="32" cy="54.2" r="2.1" />
        <circle cx="37.8" cy="52.6" r="2.1" />
      </g>
      {/* face */}
      <ellipse cx="32" cy="32.4" rx="12.4" ry="13.4" fill="#FFDCC5" stroke={INK} strokeWidth="2.5" />
      {/* earrings */}
      <g>
        <circle cx="16.4" cy="40" r="1.3" fill={INK} />
        <circle cx="16.4" cy="43.4" r="2.5" fill="#FFF6E6" stroke={INK} strokeWidth="1.7" />
        <circle cx="47.6" cy="40" r="1.3" fill={INK} />
        <circle cx="47.6" cy="43.4" r="2.5" fill="#FFF6E6" stroke={INK} strokeWidth="1.7" />
      </g>
      {/* bangs */}
      <path
        d="M18.6 27.2c.9-7.4 6-12.6 13.4-12.6s12.5 5.2 13.4 12.6c-2.6-2.8-5.6-4.4-9-4.8-2.6 2-6.4 3.2-10.2 3.6-2.6.3-5.2 1-7.6 1.2z"
        fill="#3F1A36"
        stroke={INK}
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      {mood === 'happy' && (
        <>
          <ellipse cx="21.4" cy="40.6" rx="2.5" ry="1.6" fill="#FF8A73" opacity="0.55" />
          <ellipse cx="42.6" cy="40.6" rx="2.5" ry="1.6" fill="#FF8A73" opacity="0.55" />
        </>
      )}
      {brows && (
        <g fill="none" stroke={INK} strokeWidth="2.4" strokeLinecap="round">
          {brows}
        </g>
      )}
      {eyes}
      {/* nose */}
      <path d="M31.2 38c.8 1.2 1 2.1.2 2.7" fill="none" stroke={INK} strokeWidth="1.7" strokeLinecap="round" opacity="0.55" />
      {/* beauty mark */}
      <circle cx="35.4" cy="39" r="0.95" fill={INK} />
      {/* mouth */}
      <g fill="none" stroke={INK} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        {mouth}
      </g>
      {mood === 'furious' && <Steam />}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Mr. Quick Call — headset, hoodie, permanent state of urgency        */
/* ------------------------------------------------------------------ */

function MrQuickCall({ mood }: { mood: Mood }) {
  const gone = mood === 'gone';
  let brows: ReactNode = null;
  if (mood === 'happy') {
    brows = <path d="M20.8 29.4c2.2-1.8 5.2-2 7.2-.8M43.2 29.4c-2.2-1.8-5.2-2-7.2-.8" />;
  } else if (mood === 'neutral') {
    brows = <path d="M21.2 29.8c2-1 4.6-1 6.6 0M36.2 29.8c2-1 4.6-1 6.6 0" />;
  } else if (mood === 'annoyed') {
    brows = <path d="M20.8 28.8l7 2M43.2 28.8l-7 2" />;
  } else if (mood === 'furious') {
    brows = <path d="M20.2 28l7.6 3M43.8 28l-7.6 3" />;
  }

  let mouth: ReactNode;
  if (mood === 'happy') {
    mouth = (
      <g>
        <path d="M25 40.2h14c-.7 3.8-3.4 5.8-7 5.8s-6.3-2-7-5.8z" fill={INK} />
        <path d="M26.2 40.9h11.6v1.9H26.2z" fill="#FFF6E6" />
      </g>
    );
  } else if (mood === 'neutral') {
    mouth = <path d="M27.4 42.4c2.8 2 6.4 2 9.2 0" />;
  } else if (mood === 'annoyed') {
    mouth = <path d="M26.6 43.9c1.8-1.7 3.8-1.7 5.4 0s3.6 1.7 5.4 0" />;
  } else if (mood === 'furious') {
    mouth = (
      <g>
        <rect x="25" y="40.4" width="14" height="6.2" rx="2.2" fill="#FFF6E6" stroke={INK} strokeWidth="2.2" />
        <path d="M29.6 40.4v6.2M34.4 40.4v6.2M25 43.5h14" fill="none" stroke={INK} strokeWidth="1.8" />
      </g>
    );
  } else {
    mouth = <path d="M27.6 43h8.8" />;
  }

  return (
    <>
      <circle cx="11" cy="13" r="2" fill="var(--av-c)" opacity="0.25" />
      <circle cx="54" cy="13.5" r="1.7" fill="var(--av-c)" opacity="0.25" />
      {/* hoodie */}
      <path d="M8 66c1-11 10-15 24-15s23 4 24 15z" fill="var(--av-c)" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
      <path d="M27.4 55.4v4.8M36.6 55.4v4.8" fill="none" stroke="#FFF6E6" strokeWidth="2" strokeLinecap="round" />
      <path d="M22.6 52.6c2.4 3 5.6 4.4 9.4 4.4s7-1.4 9.4-4.4" fill="none" stroke={INK} strokeWidth="2.2" strokeLinecap="round" />
      {/* neck */}
      <path d="M27.4 42h9.2v9.6h-9.2z" fill="#EAB68E" stroke={INK} strokeWidth="2.3" />
      {/* head */}
      <ellipse cx="32" cy="32.4" rx="13.2" ry="14" fill="#EAB68E" stroke={INK} strokeWidth="2.6" />
      {/* hair tuft */}
      <path
        d="M18.8 28.6c-.6-8.2 4.6-14 13.2-14 6.6 0 11 2.6 13.2 8-3.8-1.4-7.2-1-9.8.6-2.4-2.2-5.8-2.6-9.2-1.4-2.8.9-5.4 3-7.4 6.8z"
        fill="#2E1C12"
        stroke={INK}
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      {/* headset band */}
      <path d="M16.2 31.6C16.2 19.8 23.2 12.6 32 12.6s15.8 7.2 15.8 19" fill="none" stroke={INK} strokeWidth="5" strokeLinecap="round" />
      <path d="M16.2 31.6C16.2 19.8 23.2 12.6 32 12.6s15.8 7.2 15.8 19" fill="none" stroke="var(--av-c)" strokeWidth="2.2" strokeLinecap="round" />
      {/* ear cups */}
      <rect x="9.8" y="27.8" width="8.6" height="13.8" rx="4.3" fill="var(--av-c)" stroke={INK} strokeWidth="2.6" />
      <rect x="12.2" y="30.6" width="3.8" height="8.2" rx="1.9" fill={INK} opacity="0.75" />
      <rect x="45.6" y="27.8" width="8.6" height="13.8" rx="4.3" fill="var(--av-c)" stroke={INK} strokeWidth="2.6" />
      <rect x="48" y="30.6" width="3.8" height="8.2" rx="1.9" fill={INK} opacity="0.75" />
      {/* mic boom */}
      <path d="M49.8 41.2c.4 5.2-3.6 8.8-8.8 9.4" fill="none" stroke={INK} strokeWidth="2.8" strokeLinecap="round" />
      <circle cx="40.2" cy="50.8" r="3" fill="var(--av-c)" stroke={INK} strokeWidth="2.2" />
      {mood === 'happy' && (
        <>
          <ellipse cx="20.6" cy="40" rx="2.5" ry="1.7" fill="#FF8A73" opacity="0.55" />
          <ellipse cx="43.4" cy="40" rx="2.5" ry="1.7" fill="#FF8A73" opacity="0.55" />
        </>
      )}
      {mood === 'annoyed' && (
        <path
          d="M54 19.6c2 2.8 2.8 4.3 2.8 5.6a2.8 2.8 0 0 1-5.6 0c0-1.3.8-2.8 2.8-5.6z"
          fill="#8FD9FF"
          stroke={INK}
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
      )}
      {brows && (
        <g fill="none" stroke={INK} strokeWidth="2.8" strokeLinecap="round">
          {brows}
        </g>
      )}
      {/* eyes */}
      {gone ? (
        <XEyes y={36} />
      ) : (
        <g>
          <ellipse cx="25.6" cy="35.4" rx="3.8" ry="4.1" fill="#FFFDF8" stroke={INK} strokeWidth="2.2" />
          <ellipse cx="38.4" cy="35.4" rx="3.8" ry="4.1" fill="#FFFDF8" stroke={INK} strokeWidth="2.2" />
          <circle cx="25.6" cy={mood === 'happy' ? 34.8 : 35.6} r={mood === 'furious' ? 1.5 : 1.9} fill={INK} />
          <circle cx="38.4" cy={mood === 'happy' ? 34.8 : 35.6} r={mood === 'furious' ? 1.5 : 1.9} fill={INK} />
        </g>
      )}
      {/* mouth */}
      <g fill="none" stroke={INK} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        {mouth}
      </g>
      {mood === 'furious' && <Steam />}
    </>
  );
}

export function Avatar({ id, mood = 'neutral', size = 44, pop = false, className = '' }: AvatarProps) {
  const cfg = CLIENTS[id];
  return (
    <span
      key={mood}
      className={`avatar${pop ? ' avatar-pop' : ''}${className ? ` ${className}` : ''}`}
      data-client={id}
      data-mood={mood}
      style={{ width: size, height: size }}
      title={`${cfg.name} · ${moodWord(mood)}`}
    >
      <svg viewBox="0 0 64 64" width={size} height={size} role="img" aria-label={`${cfg.name}: ${moodWord(mood)}`}>
        {id === 'logo' ? <MrLogo mood={mood} /> : id === 'nextweek' ? <MrsNextWeek mood={mood} /> : <MrQuickCall mood={mood} />}
      </svg>
    </span>
  );
}
