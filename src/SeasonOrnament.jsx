import React from "react";

// A thin decorated strip under the greeting banner, drawn per festival. Pure decoration: hidden from screen readers,
// never takes a tap, and its movement is switched off by the reduced-motion rule in index.css.

const Diya = () => <svg viewBox="0 0 32 32" width="26" height="26"><path className="flame" d="M16 4c3 4 4 7 0 11-4-4-3-7 0-11z" fill="#ffb703"/><path d="M5 17h22c0 6-5 10-11 10S5 23 5 17z" fill="#c2410c"/><path d="M5 17h22" stroke="#7c2d12" strokeWidth="1.5"/></svg>;
const Bulb = ({ c }) => <svg viewBox="0 0 20 32" width="16" height="26"><path d="M10 0v6" stroke="#6b7280" strokeWidth="1.5"/><rect x="7" y="5" width="6" height="4" fill="#4b5563"/><ellipse className="bulb" cx="10" cy="18" rx="6" ry="9" fill={c}/></svg>;
const Konna = () => <svg viewBox="0 0 28 40" width="22" height="32"><path d="M14 0v14" stroke="#4d7c0f" strokeWidth="1.5"/>{[[14, 22], [8, 28], [20, 28], [14, 34], [8, 20], [20, 20]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="4.2" fill="#fcd34d"/>)}<circle cx="14" cy="26" r="3" fill="#f59e0b"/></svg>;
const Pookalam = ({ i }) => <svg viewBox="0 0 32 32" width="26" height="26" className="spin-slow" style={{ animationDelay: `${(i % 4) * -1.5}s` }}>{Array.from({ length: 8 }, (_, k) => <ellipse key={k} cx="16" cy="7" rx="3.2" ry="6" fill={k % 2 ? "#f59e0b" : "#fde68a"} transform={`rotate(${k * 45} 16 16)`}/>)}<circle cx="16" cy="16" r="4" fill="#dc2626"/></svg>;
const Star = ({ i }) => <svg viewBox="0 0 24 24" width="18" height="18" className="twinkle" style={{ animationDelay: `${(i % 5) * -0.4}s` }}><path d="M12 1l2.2 8.8L23 12l-8.8 2.2L12 23l-2.2-8.8L1 12l8.8-2.2z" fill={i % 2 ? "#fde68a" : "#ffffff"} stroke="#d4a017" strokeWidth=".6"/></svg>;

const BULBS = ["#ef4444", "#22c55e", "#facc15", "#3b82f6"];
const ITEM = {
  diwali: (i) => <Diya key={i}/>,
  christmas: (i) => <Bulb key={i} c={BULBS[i % BULBS.length]}/>,
  vishu: (i) => <Konna key={i}/>,
  onam: (i) => <Pookalam key={i} i={i}/>,
  newyear: (i) => <Star key={i} i={i}/>,
};
const STRAND = { christmas: "#6b7280", vishu: "#4d7c0f" };

export function SeasonOrnament({ season }) {
  const draw = season && ITEM[season.id];
  if (!draw) return null;
  return <div aria-hidden="true" className={`season-strip season-${season.id}`} style={STRAND[season.id] ? { "--strand": STRAND[season.id] } : undefined}>
    {Array.from({ length: 16 }, (_, i) => <span key={i} style={{ animationDelay: `${(i % 6) * -0.25}s` }}>{draw(i)}</span>)}
  </div>;
}
