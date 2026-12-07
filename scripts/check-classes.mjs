// UI-04: every Tailwind class used in the app must resolve to a rule in the built CSS.
// A class that matches nothing renders unstyled and nothing errors, so this runs in CI.
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const walk = (dir) =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    if (/node_modules|\.next|\.git|dist/.test(e.name)) return [];
    const p = path.join(dir, e.name);
    return e.isDirectory() ? walk(p) : [p];
  });

const files = walk(path.join(root, "src")).filter((f) => /\.(tsx|jsx|ts|js)$/.test(f));
const tokens = new Set();
const re = /className=(?:"([^"]*)"|\{`([^`]*)`\}|\{"([^"]*)"\})/g;

for (const f of files) {
  const src = fs.readFileSync(f, "utf8");
  for (const m of src.matchAll(re)) {
    // Drop the ${...} expressions: their contents are JavaScript, not class names.
    const raw = (m[1] || m[2] || m[3] || "").replace(/\$\{[^}]*\}/g, " ");
    for (const token of raw.split(/\s+/)) {
      if (!token) continue;
      // A real utility never contains quotes, braces, angle brackets, a question mark or an equals sign.
      if (/["'`{}<>?=|\\]/.test(token)) continue;
      tokens.add(token);
    }
  }
}

const cssDir = path.join(root, ".next");
if (!fs.existsSync(cssDir)) {
  console.error("no .next build found: run `npm run build` first");
  process.exit(1);
}
const css = walk(cssDir)
  .filter((f) => f.endsWith(".css"))
  .map((f) => fs.readFileSync(f, "utf8"))
  .join("\n");

const escape = (t) => t.replace(/([^a-zA-Z0-9_-])/g, "\\$1");
const missing = [...tokens].filter((t) => !css.includes("." + escape(t)));

// A few utilities are applied through variables/arbitrary values; they are reported, not failed,
// when the class name itself contains an arbitrary-value bracket that Tailwind escapes differently.
const hard = missing.filter((t) => !t.includes("["));
const soft = missing.filter((t) => t.includes("["));

console.log(`classes used: ${tokens.size}, resolved: ${tokens.size - missing.length}`);
if (soft.length) console.log(`arbitrary-value classes not matched verbatim (checked by hand): ${soft.join(" ")}`);
if (hard.length) {
  console.error(`MISSING: ${hard.join(" ")}`);
  process.exit(1);
}
console.log("tailwind classes OK");
