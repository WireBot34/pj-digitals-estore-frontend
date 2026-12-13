// Prints the size of every built JS and CSS file (raw and gzip) so growth is visible in the CI log.
// Fails only if one file passes BUNDLE_LIMIT_KB gzip (default 600): a safety net, not a target.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { join } from "node:path";

export const sizes = (dir) => {
  const out = [];
  const walk = (d) => { for (const n of readdirSync(d)) { const p = join(d, n); if (statSync(p).isDirectory()) walk(p); else if (/\.(js|css)$/.test(n)) { const b = readFileSync(p); out.push({ file: p.slice(dir.length + 1).replace(/\\/g, "/"), raw: b.length, gzip: gzipSync(b).length }); } } };
  walk(dir);
  return out.sort((a, b) => b.gzip - a.gzip);
};
export const overLimit = (rows, limitKb) => rows.filter((r) => r.gzip > limitKb * 1024);

if (process.argv[1] && process.argv[1].endsWith("bundleSize.mjs")) {
  const rows = sizes(process.argv[2] || "dist");
  const kb = (n) => (n / 1024).toFixed(1).padStart(8);
  console.log("   gzip KB     raw KB  file");
  for (const r of rows) console.log(`${kb(r.gzip)} ${kb(r.raw)}  ${r.file}`);
  console.log(`${kb(rows.reduce((s, r) => s + r.gzip, 0))} ${kb(rows.reduce((s, r) => s + r.raw, 0))}  total`);
  const bad = overLimit(rows, Number(process.env.BUNDLE_LIMIT_KB || 600));
  if (bad.length) { console.error(`Over the limit: ${bad.map((r) => r.file).join(", ")}`); process.exit(1); }
}
