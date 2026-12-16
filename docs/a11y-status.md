# Accessibility status

Last updated 2026-12-15.

A standing report on accessibility in this repo: what has been verified, what is still unverified, what changes are worth making, and which limitations are deliberate. Methods for running the checks are in _How to run_; concrete fix designs are in _Fix details_; closed decisions and accepted limitations are in _Notes_.

## Summary

**Shipped and verified in-browser:** skip link (first focusable, `translateY(-100%)` reveal, click handler plus `tabindex="-1"` on `<main>`), side-label focus de-blur, nav landmarks labeled `code` / `arts` on every page (screen readers announce the nav as "code navigation"), reduced-motion coverage for blur / type / view transitions, and the `eslint-plugin-astro` a11y ruleset (with the `jsx-a11y` peer it silently needs) passing `yarn lint-check`.

**Contrast, measured (not eyeballed):** every declared token is inside sRGB, so the computed ratios are exact. All panel-on-panel pairs pass. The photo backdrop was decoded and composited per pixel — brightest possible value `#333333`, mean luminance ≈ 0.005 — and every photo-backed pair passes against that worst pixel: nav links and their hover underline 11.25:1, home footer 4.73:1, this-side labels 3.78:1 (code) / 3.36:1 (arts). Shows-table scroll hints sit on `--deep-pink`, not the photo: 7.34:1. Thin-but-passing pairs worth keeping an eye on: arts footer 4.78:1, home footer 4.73:1.

**Words-index titles and dates:** the `BlogPostExcerpt` `<h2>` computes to 22px / weight 700 on both `/arts/words` and `/code/words`, which is large text under WCAG (≥18.66px bold), so the 3:1 threshold applies rather than 4.5:1. Measured 3.11–3.85 against the bright panels — passes.

**Where this was checked:**

- In the browser: Lighthouse on several representative pages, including the post with the Twitter embed — all 100. Keyboard and VoiceOver spot-checks. Reflow at 320px — passes, with two exceptions (see _Changes to make_). Hit-target loop (nav links 39×18, inline prose links 23.5px — the inline exception). Text-spacing snippet. Firefox text-only zoom, which surfaced the long-token heading overflow.
- Measured, no browser: Lighthouse on `/arts/words` (100; only failure `meta-description`, SEO); computed-style measurement of the words-index `<h2>` on both words indexes; per-pixel decode of `accordion.jpg` for the photo-backed contrast pairs; this-side label placement settled from screenshots of `/arts/works` and `/arts/links`.
- Not verified: everything listed under _Checks outstanding_, plus the media-feature states in _Known gaps_.

## Checks outstanding

- [ ] **Hit targets.** Every interactive target ≥24×24 CSS px, or exempt because it sits inline in a sentence (the 2.5.8 inline exception: size constrained by the line-height of the surrounding non-target text). Measure with the loop in _How to run_, then classify each short target: prose or caption link → exempt; standalone (nav item, bare icon or URL) → fix. Re-run after the header-nav change below.
- [ ] **Shows table at narrow width.** Narrow the viewport until `.show-table-wrapper` overflows: it should gain `tabindex="0"`, `role="region"`, and its `aria-label`; arrow keys scroll it; Tab moves on (no trap); widening removes the attributes again (`ResizeObserver`).
- [ ] **Media-feature emulation.** Emulate `prefers-reduced-motion: reduce` and `prefers-contrast: more` (path in _How to run_) and confirm: no blur, no heading resize, no view transitions under reduced motion; no state conveyed only by blur/sharpness.
- [ ] **Text spacing.** At default zoom and width, force the letter/word/line spacing values (snippet in _How to run_), then look for clipped or overlapping text and lost function. Risk area: display headings with `calc()` padding. Spacing combined with heavy zoom is not a state any criterion requires — test them separately.
- [ ] **Focus ring on `<main>`.** Activate the skip link by keyboard and check whether `<main>` draws a 2px ring around the whole panel (`tabindex="-1"` plus programmatic focus from a keyboard activation can match `:focus-visible`). Decide whether to keep it or suppress it with `:focus:not(:focus-visible)`.
- [ ] **Optional: axe on `/arts/words` and `/code/words`.** Tooling confirmation of the contrast results. Note that Lighthouse/axe cannot evaluate text over the photo — those pairs come back "incomplete", and incomplete never lowers the score.
- [ ] **Skip link on iOS.** VoiceOver swipe test — steps in _How to run_. Only reachable via touch; there is no Tab on an iPhone.
- [ ] **Alt text review (periodic).** The lint rules only cover `.astro` files, not the Markdown in `src/content`. When adding or reviewing images: describe the purpose in context, not the appearance; no "image of / photo of" lead-in; `alt=""` if decorative; for a linked image, describe the destination.

## Changes to make

- [x] Thicker underline on content links — `text-decoration-thickness: 1.5px` added to `.main:not(.display-only) a`. Inline targets stay 23.5px tall; that is the 2.5.8 inline exception (size constrained by line-height), not something to fix.
- [ ] Header nav target height: 39×18 → full row.
- [ ] Heading break opportunity + a `vw` cap that applies at all widths (`[words]`, `Februaryish`).
- [ ] Home brand at 320px: the brand `<h1>` (`index.astro`) is uncapped and joined with `&nbsp;` (no break opportunity); observed obscured by the code panel at 320px. Same levers as the heading item: a breakable space and a fluid cap.
- [x] Remove the Twitter embed: the `<blockquote class="twitter-tweet">` in `src/content/words/2019-04-22-the-week-in-me.md` (the only one) and the site-wide `platform.twitter.com/widgets.js` `<script>` in `src/layouts/BaseLayout.astro` — every page pays for that script, not just the one post. The embed is the one remaining 320px reflow exception; removing it closes that too.
- [ ] Other-side label: slide into frame on hover/focus of the panel.
- [ ] Optional: `line-height: 1` on the other-side label so it fits a 48px mobile gutter.
- [ ] Optional: `aria-hidden="true"` on `.show-table-scroll-hint` — the region name already says "scroll horizontally", so the word otherwise reads as an orphan.

## Fix details

**Header nav row.** `.contents` is a flex row with `align-items: center`; the anchors collapse to their text box. Stretch instead, and keep the text where it is:

```css
.contents-header .contents {
  align-items: stretch;
  & > li {
    display: flex;
  }
  & > li > a {
    display: flex;
    align-items: center;
  }
}
```

Width stays text-only; the `li`'s `1rem` padding remains dead space between targets (move it onto the anchor if the gap should be clickable too). The `a:focus-visible` ring becomes a full-row rectangle — `outline-offset: -2px` reads better at that size.

**Heading overflow.** `min(var(--fs-4), 8vw)` currently lives only inside the `max-width: 640px` block, so at 320px it happens to fit the longest known token. It is a magic number, not a rule — post titles are `<h1>` inside `<article><header>` and take the global `h1` rule. The content-agnostic part is the break, not the size:

```css
.main h1,
.main h2,
.main h3,
.main-heading {
  overflow-wrap: break-word;
}
```

`break-word` only breaks when a single word can't fit, so normal headings are unaffected. `anywhere` additionally shrinks min-content, which matters when the token sits inside a `1fr` grid track; only upgrade to it if a long URL widens the panel. `hyphens: auto` is not a substitute — it offers dictionary breaks only, and coinages have none. Keep the `vw` cap for looks, apply it at all widths, and don't rely on it for correctness.

**Other-side label slide.** The rotation lives in each layout's scoped `<style>`; use the independent `translate` property so the global rule doesn't have to re-specify or out-rank `transform: rotate(...)`. Trigger from `.side.other-side` (not the label) — hovering the label itself would move the cursor off it and flicker. Put the translate transition inside the `no-preference` block only, so reduced-motion users get the current resting state. Source the offset from a per-layout variable rather than repeating `-0.7em` / `0.9em`:

```css
&:hover,
&:has(.side-label:focus) {
  & .side-label {
    translate: var(--side-label-in-frame) 0;
  }
}
```

## How to run

Prerequisite: most checks run against the dev server (`yarn dev`). Checks against the production output additionally need `yarn build` to pass first.

**Hit targets** (console, on any page). Flags every visible interactive element smaller than 24×24 CSS px:

```js
;[
  ...document.querySelectorAll(
    'a[href], button, [role="button"], input, select, textarea, summary',
  ),
]
  .map((el) => ({el, r: el.getBoundingClientRect()}))
  .filter(({r}) => r.width > 0 && r.height > 0)
  .map(({el, r}) => ({
    label: (el.getAttribute('aria-label') || el.textContent || '')
      .trim()
      .slice(0, 40),
    w: +r.width.toFixed(1),
    h: +r.height.toFixed(1),
    href: el.getAttribute('href') || '',
  }))
  .filter((t) => t.w < 24 || t.h < 24)
  .forEach((t) =>
    console.warn(`${t.w}×${t.h}`, JSON.stringify(t.label), t.href),
  )
```

Rotated side labels are safe to measure this way: a 270° rotation stays axis-aligned, so the bounding box is the hit area.

**Where content overflows** (console). Finds the culprit element rather than the symptom:

```js
;[...document.querySelectorAll('*')]
  .filter(
    (el) =>
      el.scrollWidth - el.clientWidth > 1 &&
      getComputedStyle(el).overflowX !== 'visible',
  )
  .forEach((el) =>
    console.warn(
      el.tagName.toLowerCase() + '.' + el.className,
      el.scrollWidth,
      '>',
      el.clientWidth,
    ),
  )
```

The shows table scrolling inside `.show-table-wrapper` is the allowed 2D exception; the failure condition is the _page_ scrolling sideways.

**Text spacing.** Paste into the console or a DevTools style override, then inspect the page for clipped or overlapping text:

```css
* {
  letter-spacing: 0.12em !important;
  word-spacing: 0.16em !important;
  line-height: 1.5 !important;
}
p {
  margin-block: 2em !important;
}
```

Run at default zoom and default width; the point is to see whether anything clips or overlaps when line and word metrics change.

**Media-feature emulation.** Chrome/Edge: DevTools → Esc (drawer) → the drawer's `⋮` → _Rendering_ → _Emulate CSS media feature_. Safari has no equivalent — use System Settings → Accessibility → Display → Reduce motion for that one.

**Skip link on iOS.** Settings → Accessibility → VoiceOver → on; open a code or arts page in Safari; swipe right from the top of the screen — the first stop should announce "Skip to content, link"; double-tap it; confirm the next swipe reads the page heading (focus landed in `<main>`). Android TalkBack works the same way.

## Notes

**Text-only zoom.** Firefox's View → Zoom → "Zoom Text Only" scales font sizes while leaving the layout width alone. No criterion requires it — it goes beyond standard a11y testing — but it is a quick stress test for heading wrapping, which is how the `Februaryish` overflow was found. For the reflow check itself, the condition is a 320px viewport; full page zoom at 400% on a 1280px window produces the same layout, so testing directly at 100% / 320px is the simpler way to run the same check.

**Chroma.** Palette chroma is derived per hue as a fraction of the sRGB maximum, so any lightness change requires recomputing chroma before re-measuring contrast.

**Nav naming.** Every page labels its nav `code` / `arts` (`CodeContents.astro` / `ArtsContents.astro`, shared by the home page and interior pages). Screen readers announce a nav landmark as "code navigation", so the label doesn't need the word "navigation".

**Nav link text.** The nav links read as bare `works` / `words` / `links` in a screen-reader link list. Considered adequate: the nav's accessible name (`code` / `arts`) supplies the context the links lack. That's a separate rationale from the label wording above.

**YouTube embeds on `/arts/works` — accepted limitations.** Squished at 320px (fine at 375px), and YouTube's own overlay link sits over the play button. The deprecated `frameborder` attributes are kept deliberately — the markup is YouTube's, so the `astro check` hints about them can be ignored. Screen-reader path verified working.

**ESLint peer range.** `eslint-plugin-jsx-a11y` declares peer support through ESLint 9; the project is on ESLint 10. After an ESLint upgrade, verify the `astro/jsx-a11y/*` rules still fire — the preset fails silently if the peer goes missing.

**Side-label slide and view transitions.** The two side labels carry `view-transition-name` (`code-side-label` / `arts-side-label`), and `translate` changes the snapshot position — so after implementing the slide, re-check a home → code → arts morph.

## Known gaps

- `forced-colors` / Windows High Contrast: Windows-only — not testable on macOS (Safari doesn't support it at all; Chrome's emulation only approximates it). Any state conveyed only by blur/sharpness is invisible there; the slide + color change is the mitigation.
