import { addDatabaseChangeListener } from 'expo-sqlite';
import { useEffect, useState, type DependencyList } from 'react';

/** Runs a query and runs it again whenever the database changes. Undefined while loading. */
export function useDbQuery<T>(query: () => Promise<T>, deps: DependencyList = []) {
  const [data, setData] = useState<T>();
  const [error, setError] = useState<unknown>();

  useEffect(() => {
    let latest = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const run = () => {
      const current = ++latest;
      query().then(
        (result) => current === latest && setData(result),
        (reason) => current === latest && setError(reason)
      );
    };
    run();

    // One save touches several rows, so wait for the burst to finish.
    const subscription = addDatabaseChangeListener(() => {
      clearTimeout(timer);
      timer = setTimeout(run, 30);
    });

    return () => {
      latest = -1;
      clearTimeout(timer);
      subscription.remove();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  if (error) throw error;
  return data;
}
