'use client';

import { useEffect, useRef, useState } from 'react';

/**
 * Watches a number and reports a short-lived delta whenever it changes,
 * so meters can flash and float "+9" / "−$28" badges.
 */
export function useDelta(value: number, ms = 1200): { delta: number; nonce: number } | null {
  const prevRef = useRef(value);
  const nonceRef = useRef(0);
  const [flash, setFlash] = useState<{ delta: number; nonce: number } | null>(null);

  useEffect(() => {
    const diff = value - prevRef.current;
    if (diff === 0) return;
    prevRef.current = value;
    nonceRef.current += 1;
    setFlash({ delta: diff, nonce: nonceRef.current });
    const timer = setTimeout(() => setFlash(null), ms);
    return () => clearTimeout(timer);
  }, [value, ms]);

  return flash;
}
