# Landing page: promise, then proof, then exactly one action

`genre = landing`, `family = narrative`, and the page must set `"layout": "landing"`.

## When to use

An introduction page for a product, tool, or event whose goal is one reader action (trial, signup, download). Not product docs, not a feature tour.

## promise

The reader knows within 5 seconds "what this replaces", within 30 seconds "why believe it", and then sees exactly one next step.

## Components

A landing page is assembled from big sections, each carrying its own width and vertical spacing; decoration such as frame rules, section ticks, and panels comes from the theme (throughline draws top/bottom rules and side rails; forest and blue each have their own layout). These page-level fields and big blocks are **allowed only** on `layout = landing` pages; report pages using them are rejected by the schema:

| Block | Purpose | Key fields |
| --- | --- | --- |
| Page `header` | Optional header | `brand` (required), `href`, `nav` (≤4), `cta` |
| Page `hero` | First-screen promise | `cta` (the single primary button), `secondary` (optional text link), `proof`, `width`, `media` |
| `proof` | Evidence strip, exactly 3 items | `items`: `label` / `value` / `note` |
| `logos` | Customer logo wall, 2–8 marks | `title` (optional), `items`: `src` / `alt`; images inline per image rules |
| `section` | One claim per section | `title`, `lead`, `width`, `layout`, `aside`, `blocks` (generic blocks), `continues`, `actions`, `actionsAlign` |
| `project` | One open-source or side project: copy left, screenshots right | `kicker`, `name`, `tagline`, `lead`, `inlineCode`, `points`, `meta`, `actions`, `shots`, `continues` |
| `quote` | Customer quote | `text`, `author`, `role`, `source` |
| `faq` | Objections, 4–6 items | `title`, `lead`, `items`: `q` / `a` |
| `cta` | Closing action, exactly one | `title`, `text`, `action`, `note` |

`header` is optional. When there is a brand name to show, write `brand`, with `header.logo` in front (a local path inlined per image rules; it keeps a wide wordmark's aspect ratio, and `header.favicon` replaces it as the site icon) or the current theme logo (theme logos serve as favicon and header placeholder only). With `logoOnly: true` only the mark shows, with `brand` as the accessible name, requiring `logo`. `nav` holds 2–4 in-page anchors (`#why`, `#start`), never off-site links. `cta` is the header's small action, usually pointing where `hero.cta` points. Without a brand, omit the header and start at the hero. The header sticks on screen, anchors stop below it, and it hides in print.

`section.blocks` holds generic blocks: `list`, `compare`, `steps`, `code`, `table`, `image`, and so on. Never place generic blocks directly at the landing page's top level; the schema rejects them too. A list inside a section can set `variant: "points"` to use the compact accent-dash style of project points.

`width` sets the section's content width, from 640–1600, default 1120; the throughline theme adds 24px outside the content column on each side for the rails. Keep one width per page so the rails line up vertically; vary it only for a deliberate layout effect.

When two adjacent blocks develop one subject, such as a project header followed by its pipeline, set `continues: true` on the second block. The theme drops the border and accent tick between them, so the pair reads as one section. Do not use it between blocks with different claims; the pair keeps its outer frame.

A section may carry one or two `actions`; they render as a button row below the columns. `actionsAlign: "right"` puts the row under the visual, `"left"` (default) under the copy. Actions use the project action shape (`label`, `href`, `style: "btn" | "link"`).

`footer` accepts a string or `{ "text": "© 2026 Brand. All rights reserved.", "links": [{"label": "Contact · Transon", "href": "mailto:…"}], "note": "Company No. …-1" }`. `text` is the copyright line, `links` use allowlisted protocols (`mailto:` works), and `note` is the small print below; the structured footer stacks centered rows, suited to copyright, contact details, and registration numbers.

A brand visual is not a separate page mode: use a `section` with `"layout": "center"` holding one `image`, omitting `title` / `lead`, up to 760px wide on desktop. It remains one section of a regular landing page, still surrounded by hero, proof, and cta.

## Splash style

`"splash": true` turns the landing page into a brand homepage: no hero and no subtitle (the schema rejects both), the title becomes a screen-reader-only h1, and the first `section` fills the viewport below the header, centring its image (usually the wordmark). The header shows the brand mark, and the page closes with one `cta`; a `project` block may follow it to showcase open-source work. A `split` section on a splash page keeps its left reading column; the centring applies to the wordmark, not to content sections.

Splash pages skip the hero/proof/balance beats and the "cta must be last" rule: they are a signpost page, not a promise-proof funnel. Keep the off-site link count low and let the mark carry the first screen. All off-site links on a splash page open in a new tab automatically; in-page anchors stay in the same tab.

## Beat table

| # | Beat | Reader's reaction | Block |
| --- | --- | --- | --- |
| 1 | Promise | Within 5 seconds, know what I get | `title` + `subtitle` + `hero` |
| 2 | Proof | These three numbers can be checked | `proof`, 3 items |
| 3 | Difference | What it replaces | `section` + `list`, 3 replacements |
| 4 | Contrast | How does it compare with what I use | `section` + `compare`, 2–3 options (optional) |
| 5 | Testimonial | Someone really used it | `quote` (only with a real source; optional) |
| 6 | Getting started | The first step is easy | `section` + `steps`, plus a `code` if needed |
| 7 | Objections | My concerns are answered | `faq`, 4–6 items |
| 8 | Action | Exactly one next step | `cta`, one primary button |

5–8 beats is most common. Cut the contrast or testimonial first; never pad length with more sections.

`logos` supplements the proof beat: a row of real customer or partner marks, 2–8, read as W (full width). Write the brand name in `alt` and one caption in the title (e.g. "Teams using it"). Delete the block without real logos; never pad with placeholders.

## Layout and visual weight

Decide each beat's weight first, then choose blocks. Four marks:

| Mark | Structure | Where |
| --- | --- | --- |
| **L** | Text-only single column; or figure left, text right | Short sections, exceptions; never more than 2 beats in a row |
| **R** | Text left column + `aside` right column | Differences, getting started, feature explanations |
| **C** | Centered short line | Testimonials, closings, one-line claims |
| **W** | Full width, truly filling both halves | Proof, logo wall, contrast, FAQ, code, tables |

### Rules

1. The hero is only R or C. Without an image, code, or comparison that can carry it, center it; never a hero with text left and empty space right.
2. `L` or `R` never runs more than 2 beats; switch sides on the third, or insert `W`/`C`.
3. At 5+ beats: put a `W`/`C` before switching sides; at least 2 `W`/`C`, at least 1 `R`. Never flip L↔R section by section.
4. Comparisons, prices, and options always use `W`. Equal width signals equal consideration; asymmetry feels like steering.
5. `C` holds only short lines of ≤90 characters and ≤2 lines. Body text is never centered; long quotes left-align, and a `quote` over 120 characters switches automatically.
6. `split`/`flip` default to 6/6; for imbalance, change `grid-template-columns` in `landing.css`, with neither column below 5/12 — never 70/30. `aside` must carry weight: `image`, `diagram`, `chart`, `plot`, `code`, `compare`, `table`. `text`/`list` are too light.
7. At least one visual anchor per 100vh screen. Three consecutive sections with text only in the left column is the root cause of a left-heavy page.
8. Same group, same side; separate groups with `W`/`C`; `flip` at most 1–2 times per page.

`section.layout`:

| layout | Layout | Required |
| --- | --- | --- |
| `stack` (default) | Single column, title and body left-aligned | — |
| `split` | Text left, `aside` right | `aside` |
| `flip` | `aside` left, text right; on phones text still comes first | `aside` |
| `center` | Centered short line, or one brand visual `image` | — |

Without `hero.media` the hero centers; with media it splits 50:50. `media` holds visual blocks only, not `list`/`text`; use one image, a short figure, or a short code block — long tables or code push the hero past one screen, so move them to `section.aside`.

Two-column section skeleton:

```json
{
  "type": "section",
  "layout": "split",
  "title": "What it replaces",
  "lead": "Three jobs you do by hand today. The template takes them all at once.",
  "blocks": [
    {"type": "list", "items": ["Hand-written HTML + CSS", "Markdown in a template", "A frontend scaffold"]}
  ],
  "aside": {
    "type": "compare",
    "options": [
      {"name": "Old approach", "cons": ["One rule change touches three places", "Publishing still needs a build"]},
      {"name": "One JSON file", "pros": ["The model writes data only", "The output is one file"]}
    ]
  }
}
```

## Hard rules

1. **Title the outcome, not the product name.** "tailwise: a log aggregation tool" is docs; "Search production logs without another log platform" is a landing page. Put the product name in the subtitle or footer.
2. **The hero does one thing: the promise.** `hero.proof` holds one line of checkable fact; team, funding, and architecture diagrams move down.
3. **`proof` has exactly 3 items, all externally checkable.** "300% improvement" is not checkable; "P75 from 4.8 s to 1.6 s" is.
4. **The difference beat names the replacements.** "Faster and better" is not a difference; "replaces ssh + grep, ELK, and the cloud vendor's log service" is. Three at most.
5. **Exactly one primary CTA.** `hero.cta` and `cta.action` point at the same action; never line up "Free trial", "Contact us", "Read the docs", and "Join the community" on one page. The only secondary action is one `hero.secondary` text link.
6. **`cta` must be the last block.** No body copy after the closing.
7. **No testimonial without a real source.** `quote.source` opens for verification; without one, delete the beat — do not invent.
8. **The objection beat answers what readers really ask.** "Does it support private deployment?", "Does data leave?", "How long does migration take?", "How much?" — not "our values".

## Skeleton

```json
{
  "layout": "landing",
  "title": "Search production logs without another log platform",
  "subtitle": "Connect your existing storage and get the first dashboard in 8 minutes.",
  "description": "A single-file landing page organized as big sections; no external links, no runtime dependencies.",
  "header": {
    "brand": "tailwise",
    "nav": [
      {"label": "What it replaces", "href": "#why"},
      {"label": "Three steps", "href": "#start"}
    ],
    "cta": {"label": "See the example", "href": "#start"}
  },
  "hero": {
    "cta": {"label": "See a 30-second example", "href": "#start"},
    "secondary": {"label": "What it replaces", "href": "#why"},
    "proof": "Single file · No external links · Opens offline"
  },
  "blocks": [
    {"type": "proof", "items": [
      {"label": "P75 query", "value": "1.6 s", "note": "20 dashboard statements"},
      {"label": "Setup time", "value": "8 minutes", "note": "Existing storage untouched"},
      {"label": "Deployment", "value": "Single file", "note": "Opens on double-click"}
    ]},
    {"type": "section", "id": "why", "title": "What it replaces", "lead": "Three jobs you do by hand today. The template takes them all at once.", "blocks": [
      {"type": "list", "items": ["ssh + grep", "ELK", "The cloud vendor's log service"]}
    ]},
    {"type": "section", "id": "start", "title": "Three steps to start", "blocks": [
      {"type": "steps", "items": [{"title": "Install dependencies"}, {"title": "Write JSON"}, {"title": "Render"}]}
    ]},
    {"type": "faq", "title": "What you might be worried about", "items": [
      {"q": "Does it support private deployment?", "a": "Rendering runs locally and the output is one file."},
      {"q": "Does any data leave my machine?", "a": "No external service is called; there is no upload step."},
      {"q": "How long does migration take?", "a": "Old copy is re-blocked; usually half a day."},
      {"q": "How much does it cost?", "a": "Local rendering is free; team themes are billed per seat."}
    ]},
    {"type": "cta", "title": "Hand your next report to the template", "action": {"label": "See the full example", "href": "#start"}, "note": "Free · Single file · Opens offline"}
  ],
  "footer": "Product name · Registration details"
}
```

`description` (40–160 characters) is still required at the top. Landing pages do not render `meta` or `toc`; the schema rejects both fields.

## Failure modes

| Symptom | Fix |
| --- | --- |
| `section` / `proof` / `logos` / `quote` / `faq` / `cta` on a report page | Add `"layout": "landing"` to the page, or switch back to generic blocks |
| `list` / `text` directly at the landing page's top level | Wrap them in `section.blocks` |
| `heading` inside a section | Delete the inner heading; the section title is already the h2 |
| A section with 5+ blocks | Split into two sections; one claim per landing section |
| `cta` is not last | Move body copy before `cta`; the closing keeps one action |
| Two `cta` blocks or two primary buttons | Keep the closing `cta`; the hero keeps only `hero.cta` |
| A `quote` without `source` | Delete the beat if the source is not real |
| `logos` holds placeholders or unlicensed trademarks | Use real customer logos or delete the block; `alt` names the brand |
| An 8-item `faq` | Keep only the 4–6 that block purchase |
| Sections have different widths (rails misalign in throughline) | Unify `width`; vary it only for a clear layout reason |
| Two blocks about one subject look like two sections | Set `continues: true` on the second; the divider and tick disappear |
| Three consecutive sections with text only in the left column | Add an `aside` to the third, or switch to `W`/`C`; lint reports `landing-balance-run` |
| Hero text left, empty right | Center it without a weighty visual; add `hero.media` when there is an image or code |
| `aside` on `split`/`flip` holds `text`/`list` | Use `image`, `diagram`, `chart`, `code`, `compare`, or `table`; lint reports `landing-aside-weak` |
| A `center` section holds long copy | Switch back to `stack`; `C` holds ≤90-character lines or one visual |
| The FAQ container is full width but answers sit only on the left | Run 4–6 Q&As in two columns; do not fake balance with container width |
| Every section flips L↔R | Same group, same side; put `W`/`C` before switching groups; lint reports `landing-balance-flip` |
| A regular landing section lacks a title | Add a claim; for a visual only, use `layout: "center"` with one `image` |
