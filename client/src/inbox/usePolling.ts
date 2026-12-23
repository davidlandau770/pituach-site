import { useCallback, useEffect, useRef, useState } from "react";
import { ApiError } from "./api";

const EVERY_MS = 10_000;

/**
 * Loads now, then again every few seconds while the page is visible. `load` must be stable (useCallback): when it
 * changes, the old answer is dropped, so a slow one never replaces a newer one.
 */
export const usePolling = <T>(load: () => Promise<T>, onSignedOut: () => void) => {
  const [state, setState] = useState<{ load: () => Promise<T>; data?: T; error: string }>({ load, error: "" });
  const latest = useRef(0);

  const refresh = useCallback(async () => {
    const turn = ++latest.current;
    try {
      const data = await load();
      if (turn === latest.current) setState({ load, data, error: "" });
    } catch (err) {
      if (turn !== latest.current) return;
      if (err instanceof ApiError && err.status === 401) return onSignedOut();
      const error = err instanceof Error ? err.message : "משהו השתבש";
      setState((old) => ({ load, data: old.load === load ? old.data : undefined, error }));
    }
  }, [load, onSignedOut]);

  // Whatever is still loading is no longer wanted
  const drop = useCallback(() => {
    latest.current++;
  }, []);

  useEffect(() => {
    const whenVisible = () => {
      if (document.visibilityState === "visible") void refresh();
    };
    const first = setTimeout(() => void refresh(), 0);
    const timer = setInterval(whenVisible, EVERY_MS);
    document.addEventListener("visibilitychange", whenVisible);
    return () => {
      drop();
      clearTimeout(first);
      clearInterval(timer);
      document.removeEventListener("visibilitychange", whenVisible);
    };
  }, [refresh, drop]);

  const current = state.load === load;
  return { data: current ? state.data : undefined, error: current ? state.error : "", refresh };
};
