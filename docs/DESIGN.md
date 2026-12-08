# DESIGN.md — the AutoLuxe design contract

Read this before you touch a page. It is written for the agent doing page work, not for a portfolio.
The design itself is the four approved previews: Bone ground, one warm band, one forest element,
Instrument Serif for display, photographs full-bleed.

## 1. Where the design lives

| Path | What it is | Yours? |
| --- | --- | --- |
| `frontend/src/app/globals.css` | every token (`@theme`) and every component class | read it, do not add to it |
| `frontend/src/components/ui/` | the primitives, imported from `@/components/ui` | yes, use them |
| `frontend/src/components/shell/` | `SiteHeader`, `SiteFooter` | **no** |
| `frontend/src/app/layout.tsx` | fonts, skip link, `<main>`, shell mount | **no** |
| `frontend/src/fonts/` | Instrument Serif 400 (+italic), Instrument Sans 400-700 | **no** |

A page never writes a hex colour, a pixel font size, a pixel radius or a box-shadow. If a value you
need is missing, that is a gap: report it. Do not invent one, and do not add a token yourself.

## 2. Colour

Six values, nothing else. Every name below is a Tailwind colour: `bg-bone`, `text-ink-2`,
`border-line-strong`, `bg-forest`, `text-on-forest`.

| Token | Value | Use |
| --- | --- | --- |
| `bone` | `#F3EDE2` | the page ground. The default background of every page. |
| `paper` | `#FAF6EF` | a card, a summary panel, a buy box. Never a whole page. |
| `band` | `#E7DDCB` | the one warm band on a page. |
| `ink` | `#181510` | text, rules at full strength, the near-black band. |
| `ink-2` | `#4E483E` | secondary text: descriptions, facts, meta. |
| `ink-3` | `#665F54` | fine print, photo notes, disabled control text. |
| `forest` | `#16382A` | the accent. One element per page. |
| `forest-deep` | `#0D2419` | pressed/hover of that one element. |
| `on-forest` | `#F7F2E7` | text on forest. |
| `line` | `ink @ 15%` | decorative dividers. |
| `line-strong` | `ink @ 34%` | structural rules, card edges, section heads. |
| `line-control` | `ink @ 55%` | the boundary of an input, chip or button. Do not weaken it. |
| `line-on-dark` | `bone @ 55%` | the same boundary on the near-black band, where an ink edge disappears. |
| `on-dark-muted` | `#C9C1B2` | secondary text inside the near-black band. |
| `on-dark-label` | `#B9B0A0` | labels inside the near-black band. |

`ink-3` is darker than the preview. The preview value `#7D7568` measured 3.90:1 on bone and 3.38:1 on
the warm band, under the 4.5:1 floor for small text. It was darkened until it cleared every surface.

Measured contrast (`node scripts/contrast.mjs` runs this table):

| Pair | Ratio | Floor |
| --- | --- | --- |
| ink on bone | 15.62:1 | 4.5 |
| ink-2 on bone | 7.77:1 | 4.5 |
| ink-3 on bone | 5.41:1 | 4.5 |
| ink-2 on band | 6.72:1 | 4.5 |
| ink-3 on band | 4.69:1 | 4.5 |
| ink-3 on paper | 5.85:1 | 4.5 |
| ink-2 on paper | 8.40:1 | 4.5 |
| forest on bone | 11.04:1 | 4.5 |
| on-forest on forest | 11.52:1 | 4.5 |
| on-forest on forest-deep | 14.65:1 | 4.5 |
| bone on ink | 15.62:1 | 4.5 |
| on-dark-muted on ink | 10.19:1 | 4.5 |
| on-dark-label on ink | 8.48:1 | 4.5 |
| ink-3 on band (disabled button) | 4.69:1 | 4.5 |
| line-control on bone | 3.87:1 | 3 (1.4.11) |
| line-control on paper | 3.96:1 | 3 (1.4.11) |
| line-on-dark on ink | 5.44:1 | 3 (1.4.11) |
| bone on ink (filled badge) | 15.62:1 | 4.5 |
| ink-3 on bone (muted badge) | 5.41:1 | 4.5 |

There is **no red**. The palette has no error hue, so an error is carried by structure: the ink rule,
the label, the message and the icon, never by colour alone.

## 3. Type

Families: `font-serif` (Instrument Serif, display only) and `font-sans` (Instrument Sans, everything
else, the default on `body`).

| Token | Size | Use |
| --- | --- | --- |
| `text-display-1` | clamp(46 → 108px) | the one page title, home hero only |
| `text-display-2` | clamp(40 → 72px) | a page title (`Browse cars`, `Checkout`) |
| `text-display-3` | clamp(28 → 46px) | a section title |
| `text-display-4` | clamp(22 → 30px) | a card or panel title, a car name |
| `text-display-5` | clamp(20 → 24px) | a sub-section title |
| `text-price-1` | clamp(32 → 40px) | the price in a buy box |
| `text-price-2` | clamp(22 → 28px) | a card price |
| `text-price-3` | clamp(18 → 22px) | a compact price, a list row |
| `text-price-4` | 13px | a ledger line: vehicle price, sales tax, documentation fee, amount financed |
| `text-lede` | clamp(15 → 17px) | the paragraph under a page title |
| `text-body` | 16px | body copy (the `body` default) |
| `text-body-sm` | 14.5px | form values, dense body copy |
| `text-caption` | 13px | captions, facts under a name |
| `text-small` | 12px | fine print, helper lines |
| `text-micro` | 11px | photo notes, hints |
| `text-eyebrow` | 10.5px, tracked | the `.eyebrow` and `.label` classes |
| `text-badge` | 9.5px, tracked | `.badge` |

Display sizes carry their own line-height and letter-spacing, so `text-display-3` is enough. Never
set a font size in px, and never combine two sizes in one element.

Money always uses `Price` (tabular figures). `size` picks the step: `lg` the buy box, `md` a card,
`sm` a compact row, `xs` a ledger line in the order summary or the finance calculator. Whole dollars
on cards and detail, cents in the order summary. A column of prices has to line up on the digit, so
never format money by hand and never put a price in a plain span.

## 4. Space, radius, borders, elevation, motion

Ten spacing tokens, and every gap on a page comes from one of them. Nothing in between is a design
decision, so nothing in between is a choice you get to make.

| Token | Value | Use |
| --- | --- | --- |
| `pad` | clamp(20 → 44px) | the page gutter (`px-pad`; `Container` already applies it) |
| `gutter` | clamp(20 → 32px) | the gap between grid columns (`gap-gutter`) |
| `section` | clamp(40 → 68px) | the padding inside a band (`py-section`; `Band` already applies it) |
| `block` | clamp(22 → 34px) | rhythm between blocks inside a page (`py-block`) |
| `roomy` | 30px | between blocks inside a panel or a column |
| `panel` | 22px | panel and card padding at ≥760px |
| `card` | 18px | card padding below 760px |
| `inner` | 13px | between rows inside a card or panel |
| `snug` | 9px | a label and its value; the space under a rule |
| `tight` | 6px | between items that belong together: icon + text, badge + badge |

The Tailwind numeric scale (`gap-2`, `py-4`, `mt-2.5`) is **not** a spacing decision. Below the page
level it is the wrong answer by default: use the six steps above. Reach for a numeric utility only
for a one-off optical nudge you cannot express with them, and never for structure or padding inside a
card.

- `max-w-page` — the page measure (1320px). `Container` gives you gutter + measure at once.
- Radius: `rounded-control` (2px) on a button or a chip, `rounded-hairline` (1px) on a badge.
  Everything else is square. `rounded-lg`, `rounded-xl` and friends are aliased down to 2px on
  purpose: they will not give you a rounded card.
- Elevation is a border. `shadow-*` utilities are aliased to `none`; if a panel needs to lift off the
  ground it gets `border border-line-strong` and a `bg-paper`.
- Motion: `transition-colors`/`border-color` at ~180ms, `ease-soft`. No scroll-triggered animation,
  no looping decoration, no parallax. `prefers-reduced-motion` already kills what exists.

## 5. Primitives

Import everything from `@/components/ui`.

| Name | Props that matter | Use it for |
| --- | --- | --- |
| `Button` | `variant`: `primary` \| `secondary` \| `dark` \| `quiet`; `size`: `md` \| `sm`; `block`; `loading`; native button props | every action. `primary` = the forest element. `dark` is the outline for a button that sits on `Band tone="dark"`, where `secondary`'s ink edge vanishes. Renders `type="button"`; pass `type="submit"` in a form. |
| `ButtonLink` | same look, renders a `next/link` | navigation that must look like a button |
| `Field` | `id`, `label`, `hint`, `error`, `required`, one child control | one labelled control. Wires `id`, `aria-invalid`, `aria-describedby` into the child for you. |
| `Label` | `htmlFor` | labelling a group (a row of chips, a slider) that has no single input |
| `Input` | native input props | single-line text, email, number, date |
| `Select` | native select props + `<option>`s | a dropdown. Native on purpose. |
| `Textarea` | native textarea props | multi-line text |
| `Card` | `flat` | a paper panel with a hairline edge |
| `Band` | `tone`: `warm` \| `dark` \| `bone`; `innerClassName` | a full-width band, content already in the gutter |
| `SectionHeading` | `title`, `eyebrow`, `aside`, `as` (default `h2`), `size`: `page` \| `section` \| `column` | the heading furniture of a section. `page` is the display-3 page head, `section` steps down for a heading under it, `column` is a panel or column head. Do not reach for a plain `h2` with a size utility instead. |
| `Price` | `cents`, `precision`: `whole` \| `cents`, `size`: `lg` \| `md` \| `sm` \| `xs` | any money on the page. `xs` is a ledger line, not a headline. |
| `Badge` | `variant`: `solid` (on a photo) \| `outlined` (default status chip) \| `filled` (settled) \| `muted` (expired, cancelled) | condition, reservation, order status. The chip sets its own on-fill colour, so never pass a colour to a badge: `filled` is bone on ink at 15.62:1, `muted` is ink-3 at 5.41:1 on bone. A state that is finished should not be the same outline as one still in flight. `line` is **removed, not renamed**: it was the outlined chip, and a chip over a photograph used it and rendered ink on an image. The build now makes the caller choose `solid` or `outlined`. |
| `Chevron` | `direction`: `right` \| `down`; `bare` | the arrow that closes a card or row. Bordered by default; `bare` for a pager's Next or a disclosure toggle, so you never strip the box with `border-0`. Decorative, inside the link. |
| `EmptyState` | `title`, `copy`, `action` | nothing to show. Always says what to do next. |
| `ErrorState` | `title`, `copy`, `action` | a failed load or a rejected form. `role="alert"`. |
| `Container` | `className` | the page gutter and measure |

```tsx
<Band tone="warm">
  <SectionHeading eyebrow="Finance" title="What it costs a month" aside="A calculator, not a quote" />
  <Price cents={car.price_cents} size="lg" />
</Band>

<Field id="full-name" label="Full name" error={errors.name} required>
  <Input name="name" autoComplete="name" />
</Field>
```

## 6. How a page is laid out

A page is a sequence of bands, never a stack of cards:

1. `Container` — the bone block: eyebrow, `h1`, lede, the page's one `Button variant="primary"`.
2. A full-bleed photograph: edge to edge, no card, no radius, no border, no shadow.
3. `Container` — bone again.
4. `Band tone="warm"` — the one warm band.
5. `Container` — bone.
6. `Band tone="dark"` — the near-black band, `text-on-dark*` only.
7. `Container` — bone, then the footer.

`Container` and `Band` already carry the gutter and the measure. Do not add `px-*` or `max-w-*` on
top of them.

## 7. Rules you must not break

1. **One forest element per page.** That is one `Button variant="primary"`, or the pressed filter chip
   on a listing. Not both. The header and footer never use forest, so it is always the page's.
2. **Photographs are full-bleed.** Edge to edge, no card around them, no radius, no border, no shadow,
   no gradient overlay. Two inset photos are allowed and only these two: a listing card's `16:10`
   crop, and the car photo in an order summary at 96px, because the buyer is confirming which car
   they bought. The order-summary photo is an exception, not a licence for thumbnails elsewhere.
3. **No new colour.** If a state needs a colour that is not in section 2, it is a structure problem.
4. **No new font size.** If a size is missing, use the nearest one in section 3.
5. **No shadow, no gradient, no glass, no rounded-everything.** Elevation is a border. Glassmorphism,
   purple and drop shadows as decoration are out.
6. **No scroll animation.** Hover and focus transitions only.
7. **Do not edit the shell** (`components/shell/`, `layout.tsx`) and do not add tokens to `globals.css`.
8. **Do not invent content.** Copy, labels, prices and numbers come from the API or
   `docs/`-documented copy. The content dump for this project is the source of truth for what a page
   contains.
9. **One `h1` per page.** Sections use `SectionHeading` (`h2`), sub-sections `h3`. Do not skip a level.
10. **Never remove a focus ring.** The global `:focus-visible` ring belongs to the palette. Do not set
    `outline: none`.
11. **Do not change behaviour.** Routes, API calls, form logic, validation and money rules are not
    design. Restyle them, do not rewrite them.
12. **Never write a `var(--…)` by hand** in a class or an attribute. A mistyped var reference is not
    an error the build catches: the declaration is dropped, the element inherits its parent's colour
    and it looks like a design choice. `text-[color:var(--on-accent)]` painted a chip forest on
    forest at 1.42:1 because the real name is `--color-on-accent`; `var(--star)` did the same to two
    components. Use the utility (`text-on-accent`, `bg-forest`) or the primitive, and if a value has
    no utility, that is a gap to report.

## 8. States

Every interactive thing has these, and each one is visible:

| State | How |
| --- | --- |
| hover | colour and rule only (`hover:border-ink`, `hover:bg-ink`) |
| focus-visible | free from the global ring: 2px forest, 3px offset |
| active | `translate-y-px` on buttons, built into `.btn` |
| disabled | `.btn:disabled` gives `bg-band`, `text-ink-3`, a `line-control` edge. Never `opacity` on text: the contrast gate measures disabled text too. |
| invalid | `<Field error="...">` sets `aria-invalid` and the 2px ink underline; the message sits in `.field-error` with a 2px ink rule |
| loading | `Button loading` adds the spinner and `aria-busy`; blocks use `.skeleton`, never a spinner in the middle of a page. A loading *region* is marked `aria-busy` and gets a hairline, never a dimmed region: dimming drops `ink-3` text under the contrast floor, so an opacity dim is not available to you |
| empty | `EmptyState` |
| error | `ErrorState` (form-level) or `Field error` (field-level) |

## 9. Legacy names you will meet

The pages that have not been restyled yet still use `.btn-primary`, `.btn-ghost`, `.card`, `.input`,
`.label`, `.price`, `.glass`, `.skeleton`, `.tnum`. They all resolve onto the palette above, so an
unstyled page still looks right and still passes contrast. Replace them with the primitives as you
touch a page; do not copy them into new work. `text-muted`, `text-accent`, `bg-surface2`,
`text-danger` are aliases of `ink-2`, `forest`, `band`, `ink`.

`<Badge variant="line">` no longer compiles. Use `solid` on a photograph and `outlined` on paper or
band; `filled` for a settled state and `muted` for a dead one.

The `.badge-line` class is still in `globals.css` on purpose. A branch that merges a stale
`Badge.tsx` emits it, and a chip losing its edge with no error is worse than a rule nothing can
reach. Do not delete it until every branch carrying the old primitive has merged.

## 10. Before you push

```bash
cd frontend && npx tsc --noEmit && npm run lint && npm run build && node ../scripts/check-classes.mjs
node ../scripts/contrast.mjs
```

`check-classes.mjs` fails on a Tailwind class that resolves to nothing, and on any `var(--x)` whose
`--x` is not declared in `globals.css` (a font variable counts if `next/font` declares it). That
second half exists because three separate components shipped a mistyped var reference: nothing threw,
the element inherited a plausible colour and the page looked right. The browser gate
(`e2e/ui-quality.js`, run by CI) walks every page at 1280 and 390 with axe-core against WCAG 2.1 A/AA
and fails on a contrast miss, a missing focus ring, a missing label, an image without dimensions or
alt text, or an overflowing page. If the palette is the problem, the palette is what gets fixed.
