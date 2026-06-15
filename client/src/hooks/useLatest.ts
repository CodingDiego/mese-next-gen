import { useRef } from 'react';

/** Always read the latest callback/value inside stable effects (avoids stale closures). */
export function useLatest<T>(value: T) {
  const ref = useRef(value);
  ref.current = value;
  return ref;
}
