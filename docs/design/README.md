> **Superseded.** This folder records the previous design extraction. The contract for the
> Bone & Forest foundation — tokens, primitives and the rules a page must not break — is
> `docs/DESIGN.md`. Values here are history, not a source of truth.

# Design notes
- `DESIGN.md` and `design-tokens.json`: extracted from the running site with designlang (colours, type, spacing). They describe the current design so future changes stay consistent.
- Dec 4 quality pass with Impeccable's detector (`npx impeccable detect <url>`): fixed coloured glow shadows, a pulsing status dot and the endless brand marquee (now a static row), and added `text-wrap: pretty` on paragraphs. The detector now reports no findings on the home and listing pages.
- Visual checks: headless Chrome with Playwright CLI and puppeteer screenshots.
- Dec 4 hero colour rework: the gold/white gradient headline, the coloured hero glows, the gradient primary buttons and the tracked-caps hero eyebrow are gone. Headline and primary CTA are near-white on near-black, gold stays as a small accent (logo tile, prices, badges). `npx impeccable detect` reports nothing on the home and listing pages.

## Palette
Bone + Forest light theme (Dec 4). Tokens in frontend/src/app/globals.css; regenerated DESIGN.md and design-tokens.json.
