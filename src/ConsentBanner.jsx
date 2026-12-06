import React, { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useMeta } from "./meta";
import { browserOptedOut, consentState, setAnalyticsEnabled, setConsent, trackPage } from "./analytics";

// Asks once, in plain words. "No thanks" is as big and as easy as "Allow". The footer link "Privacy choices" reopens it.
// Rendered only on the storefront (never on the admin panel or the shop and delivery workspaces).

export const openPrivacyChoices = () => window.dispatchEvent(new Event("pj:consent-open"));

export function PrivacyChoicesLink({ className = "" }) {
  const meta = useMeta();
  if (meta.analytics?.enabled === false) return null;
  return <button type="button" onClick={openPrivacyChoices} className={className}>Privacy choices</button>;
}

export function ConsentBanner() {
  const meta = useMeta();
  const on = meta.analytics?.enabled !== false && meta.loaded === true;
  const [state, setState] = useState(consentState());
  const [reopened, setReopened] = useState(false);
  useEffect(() => {
    const sync = () => setState(consentState());
    const open = () => setReopened(true);
    window.addEventListener("pj:consent", sync); window.addEventListener("pj:consent-open", open);
    return () => { window.removeEventListener("pj:consent", sync); window.removeEventListener("pj:consent-open", open); };
  }, []);
  const show = on && (reopened || (state === "unset" && !browserOptedOut()));
  if (!show) return null;
  return <Card state={state} optedOut={browserOptedOut()} close={() => setReopened(false)}/>;
}

function Card({ state, optedOut, close }) {
  useEffect(() => { const k = (e) => { if (e.key === "Escape") close(); }; document.addEventListener("keydown", k); return () => document.removeEventListener("keydown", k); }, [close]);
  const answer = (yes) => { setConsent(yes); close(); };
  return <section role="region" aria-labelledby="consent-title" className="fixed inset-x-0 bottom-0 z-[120] p-3 sm:p-4" style={{ paddingBottom: "calc(0.75rem + var(--safe-bottom))" }}>
    <div className="mx-auto max-w-2xl rounded-2xl border border-slate-200 bg-white p-4 shadow-2xl sm:p-5">
      <h2 id="consent-title" className="font-display text-base font-bold">Help us improve the shop?</h2>
      <p className="mt-1 text-sm leading-6 text-slate-700">With your OK we count which pages, searches and products people use, so we can fix what is hard to find. We never record your name, phone, address, or payment details, and this is not used for ads. You can change your mind any time under "Privacy choices". <Link to="/legal/privacy" className="font-semibold text-brand-700 underline">Read how it works</Link>.</p>
      {optedOut && <p className="mt-2 text-xs font-medium text-slate-600">Your browser is set to "do not track", so nothing is measured whatever you choose here.</p>}
      {state === "granted" && <p className="mt-2 text-xs font-medium text-slate-600">You currently allow it.</p>}
      {state === "denied" && <p className="mt-2 text-xs font-medium text-slate-600">You currently do not allow it.</p>}
      <div className="mt-3 grid grid-cols-2 gap-2 sm:flex sm:justify-end">
        <button type="button" onClick={() => answer(false)} className="btn-secondary h-11 px-5">No thanks</button>
        <button type="button" onClick={() => answer(true)} className="btn-secondary h-11 px-5">Allow</button>
      </div>
    </div>
  </section>;
}

/** Switches analytics on or off from the admin's setting and reports each storefront page view (only when the visitor has agreed). */
export function AnalyticsTracker() {
  const meta = useMeta();
  const loc = useLocation();
  const on = meta.analytics?.enabled !== false && meta.loaded === true;
  const [state, setState] = useState(consentState());
  useEffect(() => { setAnalyticsEnabled(on); }, [on]);
  useEffect(() => { const sync = () => setState(consentState()); window.addEventListener("pj:consent", sync); return () => window.removeEventListener("pj:consent", sync); }, []);
  useEffect(() => { if (on && state === "granted") trackPage(loc.pathname, loc.search); }, [on, state, loc.pathname, loc.search]);
  return null;
}
