// Page-address helpers shared with the server's copy in utils/seo.ts (same rules, so links match what Google is given).
const ID_RE = /^[a-f0-9]{24}$/;

/** "Cold-pressed Coconut Oil 1L!" -> "cold-pressed-coconut-oil-1l" */
export const slugify = (text, max = 60) =>
  String(text ?? "").normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase()
    .replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, max).replace(/-+$/g, "");

/** /product/<slug>-<id>. The id at the end is what finds the product. */
export const productPath = (p) => {
  const slug = slugify(p?.name || "");
  return `/product/${slug ? `${slug}-` : ""}${p?._id}`;
};

/** What follows /product/ (a bare id or slug-id) -> the id, or null. */
export const productIdFromParam = (param) => {
  const s = String(param || "");
  const m = /([a-f0-9]{24})$/.exec(s);
  return m && ID_RE.test(m[1]) && (m.index === 0 || s[m.index - 1] === "-") ? m[1] : null;
};

/** Pages that belong to one person (or are not for search): kept out of Google. */
export const PRIVATE_PREFIXES = ["/cart", "/checkout", "/orders", "/order-success", "/account", "/notifications", "/wishlist", "/support", "/partner", "/workspace"];
export const isPrivatePath = (pathname) => PRIVATE_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`));
