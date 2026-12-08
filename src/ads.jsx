import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { api, sized } from "./api";
import { cx, Img } from "./ui";
import { impressionTracker, shouldRotate, stepIndex } from "./ads.core";

const reducedMotion = () => typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

const linkOf = (ad) => (ad.product ? `/product/${ad.product}` : `/shop?shop=${ad.shop?._id || ""}`);

/** Loads the ads for one placement and reports impressions once per page view. */
function useAds(placement, { shop, limit = 8 } = {}) {
  const [ads, setAds] = useState([]);
  const track = useRef(null);
  useEffect(() => {
    let live = true;
    track.current = impressionTracker((id) => { api("/api/ads/impressions", { method: "POST", body: { ids: [id] } }).catch(() => {}); });
    api(`/api/ads?placement=${placement}&limit=${limit}${shop ? `&shop=${shop}` : ""}`)
      .then((r) => { if (live) setAds(r.data || []); })
      .catch(() => {});
    return () => { live = false; };
  }, [placement, shop, limit]);
  // an ad is counted when it is really on screen (see AdHero and AdCard), once per page view
  const shown = (ad) => track.current?.(ad?._id);
  const click = (ad) => api(`/api/ads/${ad._id}/click`, { method: "POST" }).catch(() => {});
  return { ads, click, shown };
}

/** Full-width rotating banner (home page). */
export function AdHero({ placement = "home" }) {
  const { ads, click, shown } = useAds(placement, { limit: 6 });
  const [i, setI] = useState(0);
  const [held, setHeld] = useState(false);   // pointer or keyboard focus is on the banner
  const [stopped, setStopped] = useState(false); // the visitor pressed pause
  const still = held || stopped;
  useEffect(() => {
    if (!shouldRotate({ count: ads.length, reducedMotion: reducedMotion(), paused: still })) return undefined;
    const id = setInterval(() => setI((n) => stepIndex(n, 1, ads.length)), 6000);
    return () => clearInterval(id);
  }, [ads.length, still]);
  const ad = ads.length ? ads[Math.min(i, ads.length - 1)] : null;
  useEffect(() => { if (ad) shown(ad); }); // eslint-disable-line react-hooks/exhaustive-deps
  if (!ad) return null;
  return <section className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 sm:pt-8" aria-roledescription="carousel" aria-label="Offers">
    <div className="relative overflow-hidden rounded-xl bg-slate-200" onMouseEnter={() => setHeld(true)} onMouseLeave={() => setHeld(false)} onFocus={() => setHeld(true)} onBlur={() => setHeld(false)}>
      <Link to={linkOf(ad)} onClick={() => click(ad)} className="block">
        {ad.image ? <Img src={ad.image} alt="" width="1200" height="320" fetchpriority="high" decoding="async" className="h-44 w-full object-cover sm:h-64 md:h-80"/> : <div className="h-44 sm:h-64 md:h-80"/>}
        <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/10 to-transparent sm:bg-gradient-to-r sm:from-black/60 sm:via-black/10"/>
        <div className="absolute inset-0 flex flex-col justify-end p-4 text-white sm:max-w-xl sm:p-8">
          <span className="w-fit rounded bg-white/90 px-1.5 py-0.5 text-[11px] font-semibold text-slate-800">Ad{ad.shop?.name ? ` · ${ad.shop.name}` : ""}</span>
          <h2 className="mt-2 font-display text-xl font-bold leading-tight sm:text-3xl">{ad.title}</h2>
          {ad.description && <p className="mt-1 line-clamp-2 text-sm text-white/90">{ad.description}</p>}
        </div>
      </Link>
      {ads.length > 1 && <>
        <button type="button" aria-label="Previous offer" onClick={() => setI(stepIndex(i, -1, ads.length))} className="absolute left-3 top-1/2 hidden h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-white/90 sm:grid"><ChevronLeft size={18}/></button>
        <button type="button" aria-label="Next offer" onClick={() => setI(stepIndex(i, 1, ads.length))} className="absolute right-3 top-1/2 hidden h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-white/90 sm:grid"><ChevronRight size={18}/></button>
        <div className="absolute right-2 top-2 flex items-center">
          <button type="button" onClick={() => setStopped((v) => !v)} aria-pressed={stopped} aria-label={stopped ? "Play offers" : "Pause offers"} className="grid h-8 w-8 place-items-center rounded-full bg-black/40 text-[11px] font-bold text-white">{stopped ? "▶" : "❚❚"}</button>
          {ads.map((a, n) => <button type="button" key={a._id} aria-label={`Offer ${n + 1} of ${ads.length}`} aria-current={n === i ? "true" : undefined} onClick={() => setI(n)} className="grid h-8 w-5 place-items-center"><span className={cx("block h-1.5 rounded-full transition-all", n === i ? "w-5 bg-white" : "w-1.5 bg-white/60")}/></button>)}
        </div>
      </>}
    </div>
  </section>;
}

/** Horizontal strip of ad cards (catalogue, shops list, product page). */
export function AdStrip({ placement, shop, title = "Offers from local shops", className = "" }) {
  const { ads, click, shown } = useAds(placement, { shop, limit: 8 });
  if (!ads.length) return null;
  return <section className={cx("mb-8", className)}>
    <p className="text-sm font-semibold text-slate-700">{title}</p>
    <div className="no-scrollbar -mx-4 mt-3 flex snap-x gap-3 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">{ads.map((ad) => <AdCard key={ad._id} ad={ad} click={click} shown={shown} className="relative w-[78%] max-w-[300px] shrink-0 snap-start overflow-hidden rounded-xl border border-slate-200 bg-white sm:w-[280px]">
      {ad.image && <Img src={sized(ad.image, "md")} alt="" width="280" height="128" loading="lazy" className="h-28 w-full object-cover sm:h-32"/>}
      <span className="absolute left-2 top-2 rounded bg-white/90 px-1.5 py-0.5 text-[10px] font-semibold text-slate-800">Ad</span>
      <div className="p-3.5"><h3 className="line-clamp-1 text-sm font-semibold">{ad.title}</h3>{ad.description && <p className="mt-1 line-clamp-2 text-sm text-slate-600">{ad.description}</p>}{ad.shop && <p className="mt-2 text-xs font-medium text-brand-700">{ad.shop.name}{ad.shop.location ? `, ${ad.shop.location}` : ""}</p>}</div>
    </AdCard>)}</div>
  </section>;
}

/** One card in the strip. It is counted as shown only once it scrolls into view. */
function AdCard({ ad, click, shown, className, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") { shown(ad); return undefined; }
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { shown(ad); io.disconnect(); } }, { threshold: 0.5 });
    io.observe(el);
    return () => io.disconnect();
  }, [ad._id]); // eslint-disable-line react-hooks/exhaustive-deps
  return <Link ref={ref} to={linkOf(ad)} onClick={() => click(ad)} className={className}>{children}</Link>;
}

export const AD_PLACEMENT_LABELS = { home: "Home page banner", catalogue: "Shop / catalogue page", shops: "Shops directory", product: "Product pages" };
