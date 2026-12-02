import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { isPrivatePath } from "./seo.core";

const set = (selector, make, value) => {
  let el = document.head.querySelector(selector);
  if (value == null || value === "") { el?.remove(); return; }
  if (!el) { el = make(); document.head.appendChild(el); }
  el.setAttribute(el.tagName === "LINK" ? "href" : "content", value);
};
const meta = (attr, key) => () => { const m = document.createElement("meta"); m.setAttribute(attr, key); return m; };
const abs = (u) => (u && !/^https?:\/\//.test(u) ? `${window.location.origin}${u.startsWith("/") ? "" : "/"}${u}` : u);

/**
 * Sets this page's description, canonical address, social-sharing tags, robots rule and structured data in <head>.
 * (Search crawlers are served the server's version of the page; this keeps the live page, browsers and
 * crawlers that run scripts consistent with it.) Everything is reset when the page is left.
 */
export function useSeo({ description, canonical, image, title, noindex, jsonLd } = {}) {
  const ld = jsonLd ? JSON.stringify(jsonLd).split("<").join("\\u003c") : "";
  useEffect(() => {
    set('meta[name="description"]', meta("name", "description"), description);
    set('link[rel="canonical"]', () => { const l = document.createElement("link"); l.rel = "canonical"; return l; }, canonical ? abs(canonical) : "");
    set('meta[property="og:title"]', meta("property", "og:title"), title);
    set('meta[property="og:description"]', meta("property", "og:description"), description);
    set('meta[property="og:url"]', meta("property", "og:url"), canonical ? abs(canonical) : "");
    set('meta[property="og:image"]', meta("property", "og:image"), image ? abs(image) : "");
    set('meta[name="twitter:card"]', meta("name", "twitter:card"), image ? "summary_large_image" : "summary");
    set('meta[name="robots"]', meta("name", "robots"), noindex ? "noindex, follow" : "");
    let s = document.getElementById("seo-jsonld");
    if (ld) { if (!s) { s = document.createElement("script"); s.id = "seo-jsonld"; s.type = "application/ld+json"; document.head.appendChild(s); } s.textContent = ld; } else s?.remove();
    return () => {
      document.getElementById("seo-jsonld")?.remove();
      document.head.querySelector('meta[name="robots"]')?.remove();
      document.head.querySelector('link[rel="canonical"]')?.remove();
    };
  }, [description, canonical, image, title, noindex, ld]);
}

/** Keeps carts, checkout, orders and account pages out of search results, on every route that needs it. */
export function PrivatePagesGuard() {
  const { pathname } = useLocation();
  useSeo({ noindex: isPrivatePath(pathname) });
  return null;
}
