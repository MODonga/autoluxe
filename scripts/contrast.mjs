// Contrast for every text and control pair the palette is expected to carry.
// Reads the values straight out of globals.css so it cannot drift from the tokens.
// Usage: node scripts/contrast.mjs   (exits 1 if a pair falls under its floor)
import fs from "node:fs";

const css = fs.readFileSync(new URL("../frontend/src/app/globals.css", import.meta.url), "utf8");
const token = (name) => {
  const m = css.match(new RegExp(`--color-${name}:\\s*([^;]+);`));
  if (!m) throw new Error(`token --color-${name} not found`);
  return m[1].trim();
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
  ["ink", "bone", 4.5, "body text on the page ground"],
  ["ink-2", "bone", 4.5, "secondary text on bone"],
  ["ink-3", "bone", 4.5, "fine print on bone"],
  ["ink-2", "band", 4.5, "secondary text on the warm band"],
  ["ink-3", "band", 4.5, "fine print on the warm band"],
  ["ink-3", "paper", 4.5, "fine print on a card"],
  ["ink-2", "paper", 4.5, "secondary text on a card"],
  ["forest", "bone", 4.5, "accent text on bone"],
  ["on-forest", "forest", 4.5, "text on the primary button"],
  ["on-forest", "forest-deep", 4.5, "text on the primary button, pressed"],
  ["bone", "ink", 4.5, "text on the near-black band"],
  ["on-dark-muted", "ink", 4.5, "secondary text on the near-black band"],
  ["on-dark-label", "ink", 4.5, "labels on the near-black band"],
  ["ink-3", "band", 4.5, "disabled button text on its surface"],
  ["line-control", "bone", 3, "control boundary on bone (1.4.11)"],
  ["line-control", "paper", 3, "control boundary on a card (1.4.11)"],
  ["line-on-dark", "ink", 3, "control boundary on the near-black band (1.4.11)"],
  ["bone", "ink", 4.5, "filled badge text on its ink fill (badge-filled)"],
  ["ink-3", "bone", 4.5, "muted badge text and edge on bone (badge-muted)"],
];

let failed = 0;
const rows = pairs.map(([fg, bg, floor, label]) => {
  const b = flatten(token(bg), token(bg));
  const f = flatten(token(fg), b);
  const r = ratio(f, b);
  const ok = r >= floor;
  if (!ok) failed++;
  return `${(ok ? "PASS" : "FAIL").padEnd(5)} ${r.toFixed(2).padStart(6)}:1  (floor ${floor})  ${fg} on ${bg} — ${label}`;
});

console.log(rows.join("\n"));
console.log(failed ? `\n${failed} pair(s) below the floor` : "\nall pairs clear their floor");
process.exit(failed ? 1 : 0);
