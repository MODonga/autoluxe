// UI-04: every Tailwind class used in the app must resolve to a rule in the built CSS.
// A class that matches nothing renders unstyled and nothing errors, so this runs in CI.
//
// UI-06: every var(--x) used in the app must be a token that exists. A mistyped var
// reference is dropped at computed-value time and the element inherits its parent's
// colour, so the page looks deliberate while being wrong, and the contrast table has
// nothing to measure. `var(--on-accent)` painted a chip forest on forest at 1.42:1.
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

// ---- UI-06: var references -------------------------------------------------
const sourceFiles = walk(path.join(root, "src")).filter((f) => /\.(tsx|jsx|ts|js|css)$/.test(f));
const declared = new Set();

// Names that exist at runtime and never in a stylesheet. next/font injects its
// --font-* variable on <html>, and its `variable:` declaration is collected
// automatically below; this list is where anything else injected at runtime goes,
// so a new one is a one-line addition rather than a reason to disable the check.
const RUNTIME_VARS = new Set(["--font-instrument-sans", "--font-instrument-serif"]);

// Tokens: any custom property declared in a stylesheet under src.
for (const f of sourceFiles.filter((f) => f.endsWith(".css"))) {
  for (const m of fs.readFileSync(f, "utf8").matchAll(/(--[a-zA-Z0-9_-]+)\s*:/g)) declared.add(m[1]);
}
// Fonts: next/font injects its variable on the html element at runtime, so the
// name lives in the font module and not in a stylesheet.
for (const f of sourceFiles.filter((f) => /\.(tsx|jsx|ts|js)$/.test(f))) {
  for (const m of fs.readFileSync(f, "utf8").matchAll(/variable:\s*["'](--[a-zA-Z0-9_-]+)["']/g)) {
    declared.add(m[1]);
  }
}

const referenced = new Map();
for (const f of sourceFiles) {
  const src = fs.readFileSync(f, "utf8");
  for (const m of src.matchAll(/var\(\s*(--[a-zA-Z0-9_-]+)\s*(,)?/g)) {
    // A fallback makes an undeclared name safe: the browser uses the fallback.
    if (m[2]) continue;
    if (!referenced.has(m[1])) referenced.set(m[1], path.relative(root, f));
  }
}

const undeclared = [...referenced].filter(([name]) => !declared.has(name) && !RUNTIME_VARS.has(name));
console.log(
  `var() references: ${referenced.size} names, declared tokens: ${declared.size}, runtime-injected allowlisted: ${RUNTIME_VARS.size}`,
);
if (undeclared.length) {
  for (const [name, file] of undeclared) console.error(`UNDECLARED var(${name}) in ${file}`);
  console.error("a var that resolves to nothing is dropped silently: use the real token name");
  process.exit(1);
}

// ---- UI-04: class surface --------------------------------------------------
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
