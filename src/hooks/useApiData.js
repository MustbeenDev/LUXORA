import { useCallback, useEffect, useState } from 'react';

/**
 * Loads data from the API and reloads whenever `key` changes (pass a string built from
 * the request's inputs, e.g. JSON.stringify(filters)).
 *
 * While a new request is running the previous data stays visible and `loading` is true,
 * so lists don't flash empty when a filter changes.
 */
export function useApiData(loader, key = '') {
  const [state, setState] = useState({ requestKey: null, data: null, error: '' });
  const [tick, setTick] = useState(0);
  const requestKey = `${key}#${tick}`;

  useEffect(() => {
    let active = true;
    loader().then(
      (data) => {
        if (active) setState({ requestKey, data, error: '' });
      },
      (error) => {
        if (active) {
          setState((current) => ({
            requestKey,
            data: current.data,
            error: error?.message || 'Could not load data.',
          }));
        }
      },
    );
    return () => {
      active = false;
    };
    // `loader` is a new function on every render; `requestKey` already captures its inputs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [requestKey]);

  const reload = useCallback(() => setTick((value) => value + 1), []);
  const setData = useCallback((data) => setState((current) => ({ ...current, data })), []);

  return {
    data: state.data,
    loading: state.requestKey !== requestKey,
    error: state.requestKey === requestKey ? state.error : '',
    reload,
    setData,
  };
}
