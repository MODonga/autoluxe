# Design notes
- `DESIGN.md` and `design-tokens.json`: extracted from the running site with designlang (colours, type, spacing). They describe the current design so future changes stay consistent.
- Dec 4 quality pass with Impeccable's detector (`npx impeccable detect <url>`): fixed coloured glow shadows, a pulsing status dot and the endless brand marquee (now a static row), and added `text-wrap: pretty` on paragraphs. The detector now reports no findings on the home and listing pages.
- Visual checks: headless Chrome with Playwright CLI and puppeteer screenshots.
