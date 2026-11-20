import { useEffect, useState } from 'react';

const read = (key, fallback) => {
  try {
    const stored = window.localStorage.getItem(key);
    return stored ? JSON.parse(stored) : fallback;
  } catch {
    return fallback;
  }
};

/** useState that survives page reloads (cart, wishlist). Fails silently if storage is blocked. */
export function usePersistentState(key, initialValue) {
  const [value, setValue] = useState(() => read(key, initialValue));

  useEffect(() => {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch {
      /* storage unavailable (private mode, quota) — keep in-memory state */
    }
  }, [key, value]);

  return [value, setValue];
}
