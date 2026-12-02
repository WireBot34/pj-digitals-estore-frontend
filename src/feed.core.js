// The feed health reply, made safe to draw. The server sends the numbers at the top level
// ({ listed, excluded, problems, ... }) while most of the API wraps them as { success, data }.
// Accept both, and never hand the page a missing list.
export function normalizeFeed(reply) {
  const d = reply && typeof reply === "object" && reply.data && typeof reply.data === "object" ? reply.data : reply;
  if (!d || typeof d !== "object" || Array.isArray(d)) return null;
  const n = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);
  const problems = Array.isArray(d.problems)
    ? d.problems.map((p, i) => ({ id: p?.id ?? i, name: String(p?.name ?? "Product"), issues: Array.isArray(p?.issues) ? p.issues.map((x) => ({ level: x?.level, message: String(x?.message ?? "") })) : [] }))
    : [];
  return {
    listed: n(d.listed), excluded: n(d.excluded), problemCount: n(d.problemCount ?? problems.length),
    problems, key: typeof d.key === "string" && d.key ? d.key : "", keyRequired: !!d.keyRequired,
    shippingIncluded: !!d.shippingIncluded, truncated: !!d.truncated,
  };
}
