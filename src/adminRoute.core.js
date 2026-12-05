// Where an admin sees the admin panel, and where the shop. Plain functions, so they can be tested without a browser.
//
// The admin panel lives at /admin. Every other address shows the customer shop, even for an admin, so an admin can
// look at the shop ("View store") and preview festivals. Right after signing in, an admin who arrives at the
// home page is taken to the panel once per browser tab, unless they asked for the shop (?store=1) or a preview (?theme=).

export const isAdminPath = (pathname) => pathname === "/admin" || String(pathname || "").startsWith("/admin/");

/** True when this is a request to look at the shop, not to land in the panel. */
export const wantsShop = (search) => { const p = new URLSearchParams(search || ""); return p.has("theme") || p.get("store") === "1"; };

/**
 * { shell: "admin" | "store", redirect: boolean }
 * `seen` is true once this tab has already been taken to the panel.
 */
export function adminView({ role, pathname, search, seen }) {
  if (role !== "admin") return { shell: "store", redirect: false };
  if (isAdminPath(pathname)) return { shell: "admin", redirect: false };
  const landing = pathname === "/" && !seen && !wantsShop(search);
  return landing ? { shell: "admin", redirect: true } : { shell: "store", redirect: false };
}
