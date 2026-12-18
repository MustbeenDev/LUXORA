import { useCallback, useEffect, useState } from 'react';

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
