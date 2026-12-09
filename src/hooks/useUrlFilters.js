import { useCallback } from 'react';
import { useSearchParams } from 'react-router';

/**
 * List filters kept in the URL (?q=…&status=…&page=2), so Back and refresh keep them.
 * Each change starts from the browser's *current* address, so two quick changes in a row
 * (e.g. two dropdowns) never undo each other.
 *
 * @param defaults  value of each filter that doesn't need to appear in the URL, e.g. { sort: 'newest' }.
 *                  Pass a constant defined outside the component.
 */
export function useUrlFilters(defaults = {}) {
  const [searchParams, setSearchParams] = useSearchParams();

  /** updateParams({ status: 'shipped' }) — any change except `page` goes back to page 1. */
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