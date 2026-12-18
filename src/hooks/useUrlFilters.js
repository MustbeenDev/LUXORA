import { useCallback } from 'react';
import { useSearchParams } from 'react-router';

export function useUrlFilters(defaults = {}) {
  const [searchParams, setSearchParams] = useSearchParams();

  const updateParams = useCallback(
    (changes) => {
      const next = new URLSearchParams(window.location.search);
      Object.entries(changes).forEach(([key, value]) => {
        if (value && value !== defaults[key]) next.set(key, value);
        else next.delete(key);
      });
      if (!('page' in changes)) next.delete('page');
      setSearchParams(next, { replace: true });
    },
    [defaults, setSearchParams],
  );

  const clearParams = useCallback(() => setSearchParams({}, { replace: true }), [setSearchParams]);

  return { searchParams, updateParams, clearParams };
}