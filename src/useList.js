import { useCallback, useEffect, useRef, useState } from "react";
import { api, qs } from "./api";
import { canPoll, showLoading } from "./useList.core";

/**
 * Loads a paginated list from the API and exposes reload(). A slow older answer can never replace a newer one.
 * `loading` is true only for the first load and when the search, filter or page changes: reloading after an action keeps the rows on screen.
 * `error` holds the message when the last load failed (so a page can offer "Try again"). Pass { poll: 30000 } to refresh quietly in the background.
 */
export function useList(path, params, token, tell, options = {}) {
  const [state, setState] = useState({ data: [], pagination: null, loading: true, error: "" });
  const key = JSON.stringify(params);
  const latest = useRef(0);
  const everLoaded = useRef(false);
  const lastKey = useRef(key);
  const load = useCallback(async (silent = false) => {
    const mine = ++latest.current;
    const keyChanged = lastKey.current !== key;
    lastKey.current = key;
    if (!silent) setState((s) => ({ ...s, loading: showLoading({ everLoaded: everLoaded.current, keyChanged }), error: "" }));
    try {
      const r = await api(path + qs(params), { token: await token() });
      if (mine === latest.current) { everLoaded.current = true; setState({ data: r.data || [], pagination: r.pagination, loading: false, error: "" }); }
    } catch (e) {
      if (mine !== latest.current) return;
      if (!silent) tell(e.message, "error");
      setState((s) => ({ ...s, loading: false, error: silent ? s.error : e.message || "Could not load" }));
    }
  }, [path, key, token, tell]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { load(); }, [load]);
  const poll = Number(options.poll) || 0;
  useEffect(() => {
    if (!poll) return undefined;
    const t = setInterval(() => { if (canPoll({ visible: document.visibilityState === "visible", online: navigator.onLine })) load(true); }, poll);
    return () => clearInterval(t);
  }, [poll, load]);
  return { ...state, failed: !!state.error && !state.data.length, reload: () => load() }; // failed: nothing to show and the last load errored
}
