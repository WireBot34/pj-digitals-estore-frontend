import { useCallback, useEffect, useRef, useState } from "react";
import { api, qs } from "./api";

/** Loads a paginated list from the API and exposes reload(). A slow older answer can never replace a newer one. */
export function useList(path, params, token, tell) {
  const [state, setState] = useState({ data: [], pagination: null, loading: true });
  const key = JSON.stringify(params);
  const latest = useRef(0);
  const load = useCallback(async () => {
    const mine = ++latest.current;
    setState((s) => ({ ...s, loading: true })); // the old rows stay on screen while the new ones load
    try {
      const r = await api(path + qs(params), { token: await token() });
      if (mine === latest.current) setState({ data: r.data || [], pagination: r.pagination, loading: false });
    } catch (e) {
      if (mine !== latest.current) return;
      tell(e.message, "error");
      setState((s) => ({ ...s, loading: false }));
    }
  }, [path, key, token, tell]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { load(); }, [load]);
  return { ...state, reload: load };
}
