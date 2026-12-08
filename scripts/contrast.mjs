// Contrast for every text and control pair the palette is expected to carry.
// Reads the values straight out of globals.css so it cannot drift from the tokens.
// Usage: node scripts/contrast.mjs   (exits 1 if a pair falls under its floor)
import fs from "node:fs";

const css = fs.readFileSync(new URL("../frontend/src/app/globals.css", import.meta.url), "utf8");
const raw = (name) => {
  const m = css.match(new RegExp(`--color-${name}:\\s*([^;]+);`));
  if (!m) throw new Error(`token --color-${name} not found`);
  return m[1].trim();
};
// A legacy alias holds a var() reference; follow it so the pair is measured on
// the colour the browser actually paints.
const token = (name) => {
  let v = raw(name);
  for (let i = 0; i < 4 && v.startsWith("var("); i++) {
    v = raw(v.replace(/^var\(--color-/, "").replace(/\)$/, ""));
  }
  return v;
};

// rgba(24 21 16 / a) painted over a ground, as the browser would composite it.
function flatten(value, ground) {
  const m = value.match(/rgb\((\d+) (\d+) (\d+) \/ ([\d.]+)\)/);
  if (!m) return value;
  const a = Number(m[4]);
  const g = ground.match(/^#(..)(..)(..)$/).slice(1).map((h) => parseInt(h, 16));
  const c = [m[1], m[2], m[3]].map((v, i) => Math.round(Number(v) * a + g[i] * (1 - a)));
  return "#" + c.map((v) => v.toString(16).padStart(2, "0")).join("");
}

const lum = (hex) => {
  const [r, g, b] = hex.match(/^#(..)(..)(..)$/).slice(1).map((h) => parseInt(h, 16) / 255);
  const f = (v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
};
const ratio = (a, b) => {
  const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
};

const pairs = [
  // [foreground token, background token, floor, what it is]
  ["ink", "cream", 4.5, "body text on the page ground"],
  ["ink-2", "cream", 4.5, "secondary text on cream"],
  ["ink-3", "cream", 4.5, "fine print on cream"],
  ["ink-2", "band", 4.5, "secondary text on the warm band"],
  ["ink-3", "band", 4.5, "fine print on the warm band"],
  ["ink-3", "paper", 4.5, "fine print on a card"],
  ["ink-2", "paper", 4.5, "secondary text on a card"],
  ["gold-deep", "cream", 4.5, "gold accent text on cream (the light-ground form)"],
  ["gold-deep", "paper", 4.5, "gold accent text on a card"],
  ["gold", "charcoal", 4.5, "gold on the charcoal band"],
  ["on-gold", "gold", 4.5, "text on a gold fill"],
  ["cream", "ink", 4.5, "text on a charcoal fill (primary button, filled badge)"],
  ["on-dark", "ink-hover", 4.5, "text on a charcoal fill, pressed"],
  ["cream", "charcoal", 4.5, "text on the charcoal band"],
  ["on-dark-muted", "charcoal", 4.5, "secondary text on the charcoal band"],
  ["on-dark-label", "charcoal", 4.5, "labels on the charcoal band"],
  ["ink-3", "band", 4.5, "disabled button text on its surface"],
  ["line-control", "cream", 3, "control boundary on cream (1.4.11)"],
  ["line-control", "paper", 3, "control boundary on a card (1.4.11)"],
  ["line-on-dark", "charcoal", 3, "control boundary on the charcoal band (1.4.11)"],
  ["ink-3", "cream", 4.5, "muted badge text and edge on cream (badge-muted)"],
  // The identity's gold is a light colour. On a light ground it must never
  // carry text or a control edge: these pairs assert it stays under 3:1 so the
  // rule in DESIGN.md stays true if anyone changes a value.
  ["gold", "cream", 3, "FORBIDDEN: gold on cream"],
  ["gold", "paper", 3, "FORBIDDEN: gold on white"],
];

let failed = 0;
const rows = pairs.map(([fg, bg, floor, label]) => {
  const b = flatten(token(bg), token(bg));
  const f = flatten(token(fg), b);
  const r = ratio(f, b);
  const forbidden = label.startsWith("FORBIDDEN:");
  const ok = forbidden ? r < floor : r >= floor;
  if (!ok) failed++;
  const bound = forbidden ? `ceiling ${floor}` : `floor ${floor}`;
  return `${(ok ? "PASS" : "FAIL").padEnd(5)} ${r.toFixed(2).padStart(6)}:1  (${bound})  ${fg} on ${bg} — ${label}`;
});

console.log(rows.join("\n"));
console.log(failed ? `\n${failed} pair(s) below the floor` : "\nall pairs clear their floor");
process.exit(failed ? 1 : 0);
