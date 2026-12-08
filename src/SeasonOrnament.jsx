import React from "react";

// A thin decorated strip under the greeting banner, drawn per festival. Pure decoration: hidden from screen readers,
// never takes a tap, and its movement is switched off by the reduced-motion rule in index.css.
// Each festival names a decoration (its `orn` in festivals.core.js); a festival can bring its own colours (`colors`).

const S = ({ w = 26, h = 26, vb = "0 0 32 32", cls, style, children }) => <svg viewBox={vb} width={w} height={h} className={cls} style={style}>{children}</svg>;
const col = (cols, i, fallback) => (cols && cols.length ? cols[i % cols.length] : fallback[i % fallback.length]);

const BULBS = ["#ef4444", "#22c55e", "#facc15", "#3b82f6"];
const WARM = ["#f59e0b", "#fde68a"];
const BUNTING = ["#ef4444", "#facc15", "#22c55e", "#3b82f6"];

const FAMILIES = {
  diya: () => <S><path className="flame" d="M16 4c3 4 4 7 0 11-4-4-3-7 0-11z" fill="#ffb703"/><path d="M5 17h22c0 6-5 10-11 10S5 23 5 17z" fill="#c2410c"/><path d="M5 17h22" stroke="#7c2d12" strokeWidth="1.5"/></S>,
  bulbs: (i, c) => <S w={16} h={26} vb="0 0 20 32"><path d="M10 0v6" stroke="#6b7280" strokeWidth="1.5"/><rect x="7" y="5" width="6" height="4" fill="#4b5563"/><ellipse className="bulb" cx="10" cy="18" rx="6" ry="9" fill={col(c, i, BULBS)}/></S>,
  konna: () => <S w={22} h={32} vb="0 0 28 40"><path d="M14 0v14" stroke="#4d7c0f" strokeWidth="1.5"/>{[[14, 22], [8, 28], [20, 28], [14, 34], [8, 20], [20, 20]].map(([x, y], k) => <circle key={k} cx={x} cy={y} r="4.2" fill="#fcd34d"/>)}<circle cx="14" cy="26" r="3" fill="#f59e0b"/></S>,
  pookalam: (i) => <S cls="spin-slow" style={{ animationDelay: `${(i % 4) * -1.5}s` }}>{Array.from({ length: 8 }, (_, k) => <ellipse key={k} cx="16" cy="7" rx="3.2" ry="6" fill={k % 2 ? "#f59e0b" : "#fde68a"} transform={`rotate(${k * 45} 16 16)`}/>)}<circle cx="16" cy="16" r="4" fill="#dc2626"/></S>,
  stars: (i) => <S w={18} h={18} vb="0 0 24 24" cls="twinkle" style={{ animationDelay: `${(i % 5) * -0.4}s` }}><path d="M12 1l2.2 8.8L23 12l-8.8 2.2L12 23l-2.2-8.8L1 12l8.8-2.2z" fill={i % 2 ? "#fde68a" : "#fbbf24"} stroke="#d4a017" strokeWidth=".6"/></S>,
  // Thrissur Pooram: the coloured parasols raised on the elephants
  umbrella: (i, c) => <S w={26} h={30} vb="0 0 32 36"><path d="M16 2v30" stroke="#92400e" strokeWidth="1.6"/><path d="M3 18C3 9 9 4 16 4s13 5 13 14c-3-2-6-2-8.5 0C19 16 17.5 16 16 18c-1.500-2-3-2-5.500 0C8 16 5 16 3 18z" fill={col(c, i, ["#dc2626", "#f59e0b", "#16a34a", "#2563eb"])}/><circle cx="16" cy="3" r="2" fill="#fcd34d"/>{[8, 13, 19, 24].map((x) => <circle key={x} cx={x} cy="19" r="1.2" fill="#fde68a"/>)}</S>,
  dots: (i, c) => <S w={22} h={22}><circle className="bob" style={{ animationDelay: `${(i % 5) * -0.3}s` }} cx="16" cy="16" r="10" fill={col(c, i, ["#e11d74", "#f59e0b", "#16a34a", "#2563eb", "#7c3aed"])} opacity=".85"/><circle cx="12" cy="12" r="3" fill="#fff" opacity=".35"/></S>,
  egg: (i, c) => { const a = col(c, i, ["#f9a8d4", "#a5b4fc", "#fde68a", "#86efac"]); return <S w={20} h={26} vb="0 0 24 32"><path d="M12 2C6 2 3 12 3 19c0 6 4 11 9 11s9-5 9-11C21 12 18 2 12 2z" fill={a}/><path d="M4 17c3-3 5 2 8-1s5 2 8-1" stroke="#fff" strokeWidth="2" fill="none" opacity=".8"/><circle cx="9" cy="24" r="1.600" fill="#fff" opacity=".8"/></S>; },
  crescent: (i) => <S w={26} h={26}><path className="glow-soft" d="M20 4a12 12 0 1 0 6 20A10 10 0 0 1 20 4z" fill="#fde68a"/><path className="twinkle" style={{ animationDelay: `${(i % 4) * -0.5}s` }} d="M24 8l1 2.500 2.500 1-2.500 1-1 2.500-1-2.500-2.500-1 2.500-1z" fill="#fff"/></S>,
  dandiya: (i, c) => <S w={26} h={30} vb="0 0 32 36"><g className="swing" style={{ animationDelay: `${(i % 3) * -0.4}s` }}><rect x="6" y="2" width="5" height="30" rx="2.500" fill={col(c, i, ["#ef4444", "#f97316", "#eab308", "#22c55e"])} transform="rotate(-18 8 17)"/><rect x="20" y="2" width="5" height="30" rx="2.500" fill={col(c, i + 2, ["#a855f7", "#ec4899", "#0ea5e9", "#6366f1"])} transform="rotate(18 22 17)"/></g></S>,
  pot: () => <S><path className="steam" d="M12 3c-2 3 2 4 0 7M18 3c-2 3 2 4 0 7" stroke="#cbd5e1" strokeWidth="1.600" fill="none"/><path d="M7 13h18l-2 13c-.3 2-2 3-4 3h-6c-2 0-3.700-1-4-3z" fill="#c2410c"/><path d="M6 12h20v3H6z" fill="#9a3412"/><path d="M10 19h12" stroke="#fde68a" strokeWidth="1.500"/></S>,
  lantern: (i, c) => <S w={22} h={32} vb="0 0 28 40"><path d="M14 0v5" stroke="#78350f" strokeWidth="1.500"/><rect x="9" y="5" width="10" height="3" fill="#78350f"/><ellipse className="bulb" cx="14" cy="21" rx="10" ry="12" fill={col(c, i, ["#dc2626", "#f59e0b"])}/><path d="M14 9v24M8 11c-3 7-3 15 0 20M20 11c3 7 3 15 0 20" stroke="#fde68a" strokeWidth="1" fill="none" opacity=".6"/><rect x="9" y="32" width="10" height="3" fill="#78350f"/><path d="M14 35v5" stroke="#f59e0b" strokeWidth="1.500"/></S>,
  bunting: (i, c) => <S w={22} h={30} vb="0 0 28 38"><path d="M14 0v8" stroke="#6b7280" strokeWidth="1.500"/><path d="M2 8h24L14 36z" fill={col(c, i, BUNTING)}/><path d="M7 8l7 22 7-22" fill="#fff" opacity=".18"/></S>,
  flowers: (i, c) => <S w={24} h={24}>{Array.from({ length: 5 }, (_, k) => <ellipse key={k} cx="16" cy="8.500" rx="4" ry="6.500" fill={col(c, i, ["#f9a8d4", "#fde68a", "#c4b5fd", "#bbf7d0"])} transform={`rotate(${k * 72} 16 16)`}/>)}<circle cx="16" cy="16" r="3.500" fill="#f59e0b"/></S>,
  sun: () => <S w={28} h={28}><g className="spin-slow">{Array.from({ length: 10 }, (_, k) => <rect key={k} x="15" y="1" width="2" height="6" rx="1" fill="#f59e0b" transform={`rotate(${k * 36} 16 16)`}/>)}</g><circle cx="16" cy="16" r="7.500" fill="#fbbf24"/></S>,
  leaves: (i, c) => <S w={24} h={26}><path d="M16 3C6 8 4 20 16 29c12-9 10-21 0-26z" fill={col(c, i, ["#ea580c", "#b45309", "#dc2626", "#ca8a04"])}/><path d="M16 6v22M16 14l-5-3M16 19l6-4" stroke="rgba(0,0,0,.28)" strokeWidth="1.200" fill="none"/></S>,
  snowflake: (i) => <S w={22} h={22} cls="spin-slow" style={{ animationDelay: `${(i % 4) * -2}s` }}><g stroke="#60a5fa" strokeWidth="2" strokeLinecap="round">{[0, 60, 120].map((r) => <path key={r} d="M16 3v26M11 7l5 4 5-4M11 25l5-4 5 4" transform={`rotate(${r} 16 16)`} fill="none"/>)}</g></S>,
  blossom: (i, c) => <S w={24} h={24} cls="spin-slow" style={{ animationDelay: `${(i % 5) * -2}s` }}>{Array.from({ length: 5 }, (_, k) => <path key={k} d="M16 16C12 12 12 6 16 4c4 2 4 8 0 12z" fill={col(c, i, ["#f9a8d4", "#fbcfe8", "#fda4af"])} stroke="#fff" strokeWidth=".6" transform={`rotate(${k * 72} 16 16)`}/>)}<circle cx="16" cy="16" r="2.200" fill="#f43f5e"/></S>,
  pumpkin: () => <S w={26} h={26}><path d="M16 6c-3 0-5 1-7 3-4 1-6 5-6 9 0 5 5 9 13 9s13-4 13-9c0-4-2-8-6-9-2-2-4-3-7-3z" fill="#ea580c"/><path d="M16 7c-4 4-4 16 0 20M16 7c4 4 4 16 0 20" stroke="#9a3412" strokeWidth="1.200" fill="none"/><path d="M16 6c0-2 1-3 3-4" stroke="#4d7c0f" strokeWidth="2" strokeLinecap="round" fill="none"/></S>,
  hearts: (i, c) => <S w={22} h={22}><path className="beat" style={{ animationDelay: `${(i % 4) * -0.3}s` }} d="M16 28C4 20 2 12 6 8c4-3 8-1 10 3 2-4 6-6 10-3 4 4 2 12-10 20z" fill={col(c, i, ["#fb7185", "#f43f5e", "#e11d48"])}/></S>,
  halloween: (i) => (i % 2 ? <S w={26} h={26}><path d="M16 6c-3 0-5 1-7 3-4 1-6 5-6 9 0 5 5 9 13 9s13-4 13-9c0-4-2-8-6-9-2-2-4-3-7-3z" fill="#ea580c"/><path d="M10 14l3 4h-6zM22 14l3 4h-6zM9 22l3 2 4-2 4 2 3-2" fill="#1f1b2e"/></S>
    : <S w={26} h={26}><path className="flap" d="M16 10c-2-3-6-4-12-2 3 1 3 4 2 6 2-1 4 0 5 2 1-2 3-3 5-3 2 0 4 1 5 3 1-2 3-3 5-2-1-2-1-5 2-6-6-2-10-1-12 2z" fill="#2d2640"/></S>),
  tricolour: (i) => <S w={26} h={24}><path d="M5 3v26" stroke="#78350f" strokeWidth="1.800"/><g className="wave"><path d="M5 4h22v6H5z" fill="#f97316"/><path d="M5 10h22v6H5z" fill="#ffffff" stroke="#e5e7eb" strokeWidth=".5"/><path d="M5 16h22v6H5z" fill="#16a34a"/><circle cx="16" cy="13" r="2.200" fill="none" stroke="#1d4ed8" strokeWidth="1"/></g></S>,
  cup: () => <S><path className="steam" d="M11 2c-2 3 2 4 0 7M17 2c-2 3 2 4 0 7" stroke="#a8a29e" strokeWidth="1.600" fill="none"/><path d="M6 12h16v8c0 4-3 7-8 7s-8-3-8-7z" fill="#78350f"/><path d="M22 14h3c2 0 3 1.500 3 3.500S27 21 25 21h-3" stroke="#78350f" strokeWidth="2.200" fill="none"/><path d="M6 12h16" stroke="#d6a56a" strokeWidth="2"/></S>,
  bar: () => <S><rect x="5" y="7" width="22" height="18" rx="2" fill="#78350f"/><path d="M5 13h22M5 19h22M13 7v18M20 7v18" stroke="#451a03" strokeWidth="1.200"/><path d="M5 7h22l-3-3H8z" fill="#fcd34d" opacity=".9"/></S>,
  notes: (i) => <S w={24} h={26}><g className="bob" style={{ animationDelay: `${(i % 4) * -0.35}s` }}><path d="M12 22V7l12-3v15" stroke="#7c3aed" strokeWidth="2.200" fill="none"/><ellipse cx="9" cy="22" rx="4.500" ry="3.500" fill="#7c3aed"/><ellipse cx="21" cy="19" rx="4.500" ry="3.500" fill="#a855f7"/></g></S>,
  film: (i) => <S w={26} h={22} vb="0 0 32 28"><rect x="2" y="3" width="28" height="22" rx="3" fill="#1f2937"/>{[0, 1, 2, 3].map((k) => <g key={k}><rect x={5 + k * 6.500} y="5" width="3.500" height="3" fill="#fde68a"/><rect x={5 + k * 6.500} y="20" width="3.500" height="3" fill="#fde68a"/></g>)}<rect x="6" y="10" width="20" height="8" fill="#374151"/><path className="twinkle" style={{ animationDelay: `${(i % 4) * -0.5}s` }} d="M16 11l1.200 2.500 2.800.4-2 2 .5 2.800-2.500-1.300-2.500 1.300.5-2.800-2-2 2.800-.4z" fill="#fbbf24"/></S>,
  football: (i) => <S w={24} h={24}><g className="roll" style={{ animationDelay: `${(i % 4) * -0.5}s` }}><circle cx="16" cy="16" r="13" fill="#fff" stroke="#1f2937" strokeWidth="1.600"/><path d="M16 10.500l5 3.600-1.900 5.800h-6.200L11 14.100z" fill="#1f2937"/>{[0, 72, 144, 216, 288].map((r) => <g key={r} transform={`rotate(${r} 16 16)`}><path d="M16 10.500V6.500" stroke="#1f2937" strokeWidth="1.300"/><path d="M16 3.300l3 2.200-1.100 3.200h-3.800L13 5.500z" fill="#1f2937"/></g>)}</g></S>,
  torch: () => <S w={22} h={30} vb="0 0 28 36"><path className="flame" d="M14 1c5 5 6 9 0 14-6-5-5-9 0-14z" fill="#fb923c"/><path d="M9 16h10l-2 17h-6z" fill="#b45309"/><path d="M8 15h12" stroke="#fcd34d" strokeWidth="2.500"/></S>,
};

// Decorations that hang from a thread, so they sway
const HANGING = new Set(["bulbs", "konna", "lantern", "bunting", "umbrella"]);

/** The decorations a festival can draw (checked against the catalogue by a test). */
export const ORNAMENTS = Object.keys(FAMILIES);

export function SeasonOrnament({ season }) {
  const draw = season && FAMILIES[season.orn];
  if (!draw) return null;
  const hang = HANGING.has(season.orn);
  return <div aria-hidden="true" className={`season-strip season-${season.orn}${hang ? " season-hang" : ""}`} style={hang ? { "--strand": "#6b7280" } : undefined}>
    {Array.from({ length: 16 }, (_, i) => <span key={i} style={{ animationDelay: `${(i % 6) * -0.25}s` }}>{draw(i, season.colors)}</span>)}
  </div>;
}
