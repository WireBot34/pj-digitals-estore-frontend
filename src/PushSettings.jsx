import React, { useCallback, useEffect, useState } from "react";
import { BellRing } from "lucide-react";
import { api } from "./api";
import { cx } from "./ui";
import { disablePush, enablePush, readPushState } from "./push";
import { ALERT_TYPES, dismissedRecently, hasQuietHours, promptFor, toggleMuted, typesFor } from "./push.core";

const NOTE = {
  unsupported: "This browser can't show alerts. The bell inside the site still works.",
  "needs-install": "On iPhone and iPad, add this site to your Home Screen first (Share, then Add to Home Screen). Open it from there and come back here.",
  "server-off": "Alerts are not available right now. The bell inside the site still works.",
  denied: "Alerts are blocked for this site. Allow notifications in your browser's site settings, then come back.",
};

const CHANGED = "pj:push-changed";

function usePush(token, tell) {
  const [state, setState] = useState(null);
  const [busy, setBusy] = useState(false);
  const refresh = useCallback(async () => setState(await readPushState()), []);
  useEffect(() => { refresh(); }, [refresh]);
  // the banner and the settings card can be on screen together: when one changes things, the other follows
  useEffect(() => { window.addEventListener(CHANGED, refresh); return () => window.removeEventListener(CHANGED, refresh); }, [refresh]);
  const settle = () => { setBusy(false); window.dispatchEvent(new Event(CHANGED)); };
  const turnOn = async () => { setBusy(true); try { await enablePush(token); tell("Alerts are on for this device."); } catch (e) { tell(e.message, "error"); } finally { settle(); } };
  const turnOff = async () => { setBusy(true); try { await disablePush(token); tell("Alerts are off for this device."); } finally { settle(); } };
  return { state, busy, turnOn, turnOff };
}

/** The full card: turn alerts on or off for this device, choose which kinds, optional quiet hours, send a test. */
export function DeviceAlerts({ token, tell, role = "user", className = "" }) {
  const { state, busy, turnOn, turnOff } = usePush(token, tell);
  const [prefs, setPrefs] = useState(null);
  const [testing, setTesting] = useState(false);
  useEffect(() => {
    if (state !== "on") return;
    (async () => { try { setPrefs((await api("/api/push/prefs", { token: await token() })).data); } catch { /* the switches simply stay hidden */ } })();
  }, [state, token]);
  const save = async (next) => {
    const before = prefs; setPrefs(next);
    try { await api("/api/push/prefs", { token: await token(), method: "PUT", body: next }); } catch (e) { setPrefs(before); tell(e.message, "error"); }
  };
  const test = async () => {
    setTesting(true);
    try { const r = await api("/api/push/test", { token: await token(), method: "POST" }); tell(r.message || "Sent."); } catch (e) { tell(e.message, "error"); } finally { setTesting(false); }
  };
  if (!state) return null;
  const quiet = prefs?.quiet;
  return <section aria-labelledby="alerts-h" className={cx("rounded-xl border border-slate-200 bg-white p-5", className)}>
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div><h2 id="alerts-h" className="flex items-center gap-2 font-semibold text-slate-900"><BellRing size={18} aria-hidden="true"/> Alerts on this device</h2>
        <p className="mt-1 max-w-md text-sm text-slate-600">{state === "on" ? "On. You will get a pop-up here even when the site is closed." : NOTE[state] || "Get a pop-up on this device even when the site is closed."}</p></div>
      {state === "ready" && <button onClick={turnOn} disabled={busy} aria-busy={busy} className="btn-primary px-4 py-2 text-sm">Turn on alerts</button>}
      {state === "on" && <div className="flex gap-2"><button onClick={test} disabled={testing} aria-busy={testing} className="btn-secondary px-3 py-2 text-xs">Send a test</button><button onClick={turnOff} disabled={busy} aria-busy={busy} className="btn-secondary px-3 py-2 text-xs">Turn off</button></div>}
    </div>
    {state === "on" && prefs && <div className="mt-4 border-t border-slate-100 pt-4">
      <fieldset><legend className="text-sm font-semibold text-slate-800">Tell me about</legend>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">{typesFor(role).map((t) => <label key={t} className="flex items-center gap-2 text-sm text-slate-700"><input type="checkbox" checked={!prefs.muted.includes(t)} onChange={(e) => save({ ...prefs, muted: toggleMuted(prefs.muted, t, e.target.checked) })}/> {ALERT_TYPES[t]}</label>)}</div></fieldset>
      {hasQuietHours(role) && quiet && <div className="mt-4">
        <label className="flex items-center gap-2 text-sm font-semibold text-slate-800"><input type="checkbox" checked={quiet.enabled} onChange={(e) => save({ ...prefs, quiet: { ...quiet, enabled: e.target.checked, tz: -new Date().getTimezoneOffset() } })}/> Quiet hours</label>
        <p className="mt-1 text-xs text-slate-600">No pop-ups in this window. They are still in your notifications.</p>
        {quiet.enabled && <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-slate-700"><label>From <input type="time" className="input ml-1" value={quiet.from} onChange={(e) => e.target.value && save({ ...prefs, quiet: { ...quiet, from: e.target.value } })}/></label><label>to <input type="time" className="input ml-1" value={quiet.to} onChange={(e) => e.target.value && save({ ...prefs, quiet: { ...quiet, to: e.target.value } })}/></label></div>}</div>}
    </div>}
  </section>;
}

const DISMISS = "pj_push_dismissed";
const dismissedAt = () => { try { return Number(localStorage.getItem(DISMISS)); } catch { return 0; } };

/** A slim banner offering to turn alerts on. Shows only when it can actually work, and stays away for two weeks after "Not now". */
export function PushPrompt({ token, tell, role = "user", className = "" }) {
  const { state, busy, turnOn } = usePush(token, tell);
  const [hidden, setHidden] = useState(() => dismissedRecently(dismissedAt()));
  if (state !== "ready" || hidden) return null;
  const [title, detail] = promptFor(role);
  const later = () => { try { localStorage.setItem(DISMISS, String(Date.now())); } catch { /* it will simply ask again next visit */ } setHidden(true); };
  return <div role="region" aria-label="Turn on alerts" className={cx("flex flex-wrap items-center justify-between gap-3 rounded-xl border border-brand-200 bg-brand-50 p-4", className)}>
    <div className="flex min-w-0 items-start gap-3"><BellRing size={20} className="mt-0.5 shrink-0 text-brand-700" aria-hidden="true"/><div><p className="text-sm font-semibold text-slate-900">{title}</p><p className="text-sm text-slate-600">{detail}</p></div></div>
    <div className="flex gap-2"><button onClick={later} className="btn-secondary px-3 py-2 text-xs">Not now</button><button onClick={turnOn} disabled={busy} aria-busy={busy} className="btn-primary px-4 py-2 text-xs">Turn on alerts</button></div>
  </div>;
}
