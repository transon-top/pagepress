---
name: a2page-compose
argument-hint: '[page request / source material]'
description: >-
  A2Page composition stage: turn a page request into schema-constrained data.json — judge genre and promise, set beats, choose blocks by pragmatics, write copy without AI tells, and run structural lint. Produces JSON only, never HTML; rendering, themes, and print belong to a2page-render. Use for reports, explainers, data pages, study notes, technical blogs, technical history, science explainers, landing pages, and research/comparison pages.
---

# A2Page Compose: compose the data

`${CLAUDE_SKILL_DIR}` is replaced by Claude Code with this skill's directory; relative paths in this document are relative to that directory as well.

Input is a request or source material; the only output is `data.json` (plus `outline.json` for long pieces). HTML, templates, and styles are out of scope here.

## Contracts

- Report pages: `${CLAUDE_SKILL_DIR}/../a2page/contracts/page.schema.json`; `$defs.Block.oneOf` is the block allowlist
- Landing pages: `${CLAUDE_SKILL_DIR}/../a2page/contracts/landing.schema.json`; set `layout: "landing"` at the top level
- Both schemas are owned by the family umbrella skill `a2page`; render seeds a project copy at `.a2page/landing.schema.json` on the first landing render. When that file exists, compose against it (the project may have narrowed the contract); the same applies to `.a2page/page.schema.json` for generic blocks inside sections. Otherwise use the skill's files

Schema validation happens at render time. Write against the schema here and run `tools/lint.mjs` when done. Every error points at `/blocks/<i>`, naming the block and field.

Skeletons to copy (in the render skill's assets):

- `${CLAUDE_SKILL_DIR}/../a2page-render/assets/scaffold/sample-research.json` (research report)
- `${CLAUDE_SKILL_DIR}/../a2page-render/assets/scaffold/sample-study-notes.json` (study notes)
- `${CLAUDE_SKILL_DIR}/../a2page-render/assets/scaffold/sample-comparison.json` (option comparison)
- `${CLAUDE_SKILL_DIR}/../a2page-render/assets/scaffold/sample-report.json` (delivery report)
- `${CLAUDE_SKILL_DIR}/../a2page-render/assets/landing/sample.json` (landing page with header / hero / logos / structured footer)

## JSON only

Templates fix structure (an allowlist), the schema validates data, and theme tokens fix styles; the three layers do not cross. The model writes only `data.json`; long-form strict mode adds `outline.json` (see Workflow). HTML, templates, and styles are all produced by the render side, which keeps output stable and reusable in batches.

This stage needs no extra system dependencies; a2page-render checks the `plot` / `tikz` / `asy` toolchains before rendering.

## Workflow

### 1. Judge the genre

Read `references/genres.md` and decide the family with one question: is the reader's pending question "which one / how do I learn it / what happened next"? Produce `family`, `genre`, and `promise`. Judgment and learning skeletons are in `references/content-design.md`; narrative genres and `tutorial` use only the matching beat table from the `genres.md` index.

Done when: all three are written; `promise` starts with "can say / can judge / can restate / can build".

### 2. Set beats and the block plan

For each beat, write `purpose` (the reader's reaction) and a primary block per the beat table. Order blocks per `references/page-grammar.md`: pragmatics table, rhythm constants, adjacency rules. Above 2,000 words, write `outline.json` to disk first (contract in `references/genres.md`), then write blocks beat by beat; for 800–2,000 words, write only `beats`.

Done when: every primary block exists in the schema; runs of the same type stay within limits; once the block plan is final, the copy stage adds or removes no blocks.

### 3. Write data.json

Model output must satisfy `${CLAUDE_SKILL_DIR}/../a2page/contracts/page.schema.json` (or whatever `--schema` passes on the render side). Copy follows `references/anti-ai-writing.md` at the sentence level; the schema guarantees structure only, not readability. When the page uses `text.notes`, `formula`, `diagram`, `flow`, `toc`, `plot`, `tikz`, or `asy`, read the reference its block table points to before writing that block.

The data file can live anywhere; relative `image.src` paths resolve from the data.json directory.

Write the key fields per this table:

| Field | Constraint |
| --- | --- |
| `title` | Required, schema ≤60 characters; rendered as both `<title>` and the body h1 |
| `description` | Required, schema 40–160 characters; rendered as meta description and og:description |
| `layout` | Optional (default report page). Landing pages set `"landing"`, enabling the big-section shell and landing-only blocks; report pages using it are rejected by the schema |
| `header` | `layout: "landing"` only, optional: `brand` required; `logo`, `favicon`, `logoOnly`, `href`, `nav` (≤4 in-page links), `cta` optional; renders as a sticky header styled by the theme |
| `splash` | `layout: "landing"` only, optional boolean: brand-homepage style with no hero or subtitle; the first section fills the viewport and its title is screen-reader-only |
| `hero` | `layout: "landing"` only, required unless `splash` is true: `cta` (the single primary button), `secondary` (optional text link), `proof`, `width`, `media` |
| `subtitle` | Required on landing pages unless `splash` is true, rendered under the h1; optional on report pages |
| `seo` | Optional on landing pages: `canonical`, `ogImage`, `ogImageAlt`, `ogImageWidth`, `ogImageHeight`, `ogLocale`, `twitterDescription`, `jsonLd`; omit it for local files |
| `meta` | Optional, ≤6 `{label, value}` pairs; `label` names the field (date, team, classification), `value` gives the value; stacked as label/value rows under the title. Landing pages do not render meta |
| `lang` | English pages may omit it (defaults to `en`); other languages must set it, e.g. `fr`, `zh-CN`, `zh-TW` |
| `siteName` | Optional, og:site_name; defaults to `labs.ggbun.com` |
| `image.alt` | Required, one sentence describing what the image shows (the schema enforces it) |

The render side always emits og:type/title/description, og:site_name (default `labs.ggbun.com`, overridable with `siteName`), twitter:card, a theme-aware favicon, and hidden provenance markers. Pages have no external links, no fixed URL, and no stable publish date, so no canonical or JSON-LD is emitted; links come only from `card.links` and the automatic TOC, restricted to http/https/mailto/#/relative paths, with labels that say what opens.

Wire it up per scenario:

- Model is external: pass the schema as the structured output / tool input schema, or paste it into the prompt
- Model is this session: write `data.json` directly, run lint, then hand off to a2page-render

### 4. Composition check

```bash
node "${CLAUDE_SKILL_DIR}/tools/lint.mjs" <data.json> --genre=<narrative|report>
```

`--genre` takes the family: `narrative` for narrative pages, `report` for judgment and learning pages; concrete narrative genre names such as `tech-blog` are also accepted. Pages with `layout: "landing"` automatically run landing rules (section count, proof, CTA position, nested headings, consecutive same-side visual imbalance) regardless of `--genre`. Any warn exits 1 and counts as a failed generation; fix at `/blocks/<i>` instead of rewriting the page. Rules and fixes are in "Structural check" in `references/page-grammar.md` and in `references/genres/landing.md`.

Done when: exit code 0. Review info items and confirm or adjust.

## Component catalog

Full field rules and acceptance for advanced blocks (`formula`, `diagram`, `flow`, `toc`, `plot`, `tikz`, `asy`) live in references: pick a block by scenario, then read the file in the Details column.

| Scenario | Block | Details |
| --- | --- | --- |
| Continuous curve y=f(x), coordinate axes, comparing several curves (expression + domain) | `plot` | `references/plotting.md` |
| Bar, line, pie, scatter or experimental data (a finite set of `(label, value)`) | `chart` | — |
| Circuits: series/parallel, AC, battery/resistor/capacitor/inductor/diode/transistor, meter measurements | `tikz` (CircuiTikZ) | `references/tikz.md` |
| Textbook 2D forces: incline, pulley, rope, spring, orthogonal decomposition, velocity/acceleration vectors | `tikz` | `references/tikz.md` |
| Complex vector figures: computed coordinates, 3D, field lines, ray intersections, geometric assertions | `asy` | `references/asymptote.md` |
| Flowchart, sequence diagram, ER diagram, timeline, mind map (nodes + arrows) | `diagram` | `references/blocks.md` |
| Photos, screenshots, externally generated bitmaps | `image` | — |
| Stage cards side by side in a row, down arrows between rows | `flow` | `references/blocks.md` |
| TeX formulas without figures | `formula` | `references/blocks.md` |
| ≥4 h2 headings and an automatic table of contents | `toc` | `references/blocks.md` |
| Sources, annotations, margin notes (one explanation or citation in body text) | `text.notes` | `references/blocks.md` |

Component fields:

| type | Key fields | Notes |
| --- | --- | --- |
| `heading` | `text`, `level` 2–6 | The page title is the h1; body headings go up to h6 |
| `text` | `text`, `lead`, `notes` | Plain text, no markdown parsing; `notes` holds 1–3 annotations, in the right margin on desktop, after the paragraph on narrow screens and in print |
| `list` | `items`, `ordered`, `variant` | `variant: "points"` uses the compact accent-dash style on landing pages |
| `table` | `head`, `rows`, `caption`, `index` | Each row needs the same cell count as the head; the renderer does not pad. Sequence marks (A/B, 1/2) get their own first column with `index: true`, which narrows that column; keep them out of content cells |
| `card` | `title`, `text`, `blocks`, `links` | `blocks` nests any component, up to 12 |
| `code` | `code`, `language`, `filename` | Build-time syntax highlighting (bash, css, diff, go, java, js/ts, json, markdown, python, rust, sql, html/xml, yaml); unregistered languages are escaped as plain text; colors follow the light/dark theme |
| `callout` | `tone`, `title`, `text` | `tone`: info / warn / danger / success |
| `image` | `src`, `alt`, `caption` | Local path or http(s); local images are inlined |
| `chart` | `kind`, `data`, `title`, `note` | `kind`: bar / line / pie; single series, 1–12 items, values ≥ 0 |
| `plot` | `series` (`expr`, `label`, `tex`), `xmin`, `xmax`, `ymin`/`ymax`, `xlabel`/`ylabel`, `axes`, `samples` | gnuplot samples it into inline SVG at build time |
| `tikz` | `source`, `title`, `caption` | TikZ / CircuiTikZ body (no preamble), rendered to inline SVG at build time |
| `asy` | `source`, `title`, `caption` | Asymptote source rendered to inline SVG at build time |
| `formula` | `tex`, `caption` | TeX typeset into inline SVG at build time |
| `diagram` | `source` (Mermaid text), `caption` | Rendered by pele into inline SVG at build time |
| `compare` | `options`: `name`, `summary`, `pros`, `cons`, `bestFor`; `verdict` | 2–3 options side by side, verdict below; use `table` beyond 3 |
| `stats` | `items`: `label`, `value`, `note` | 1–4 key numbers; `value` is a string, e.g. "42k" or "≤ 120 ms" |
| `timeline` | `items`: `time`, `title`, `text` | Reverse or forward order comes from the data |
| `steps` | `items`: `title`, `text` | Numbered automatically, with connectors between number squares |
| `todo` | `items`: `text`, `done`; `title`, `caption` | Checklist; done items get a check and strike-through; the title row shows the completed count |
| `flow` | `title`, `rows`: 1–4 `{title, points}` per row, `caption` | Stage flow cards |
| `divider` | none | |
| `toc` | page-level `page.toc`: `title` | Page-level, not a block; collects the H1 and body H2–H6 at every level, with no configurable depth |

### Landing components (`layout: "landing"` only)

These blocks do not belong to report pages; the schema's `LandingBlock` allows them only in a landing page's top-level `blocks`, and generic blocks must go inside `section.blocks`.

| type | Key fields | Notes |
| --- | --- | --- |
| `section` | `title`, `lead`, `width`, `layout`, `aside`, `blocks`, `id`, `continues`, `actions`, `actionsAlign` | One claim per section; `layout` is `stack` (default) / `split` / `flip` / `center`; `split`/`flip` require a visual `aside`; `blocks` holds generic blocks, 1–12; `continues: true` joins this block to the previous one; `actions` adds a button row, `actionsAlign` picks left or right |
| `proof` | `items`: `label` / `value` / `note` | Evidence strip, exactly 3 items, flush to both rails |
| `logos` | `title`, `items`: `src` / `alt` | Customer logo wall, 2–8 marks, flush to both rails; `src` inlines per image rules; delete the block without real logos |
| `quote` | `text`, `author`, `role`, `source` | Customer quote; `source` is `{label, href}`; omit it without a real source |
| `faq` | `title`, `lead`, `items`: `q` / `a` | Objections, 4–6 items |
| `cta` | `title`, `text`, `action`, `note` | Closing action, exactly one and the final block |
| `project` | `kicker`, `name`, `tagline`, `lead`, `inlineCode`, `points`, `meta`, `actions`, `shots`, `continues` | One side project: copy left, screenshots right; `actions` are `{label, href, style: "btn"｜"link"}`, `shots` are image blocks, 1–3; `continues: true` joins this block to the previous one. Splash pages only in practice |
| Page `header` | `brand`, `logo`, `logoOnly`, `href`, `nav`, `cta` | Optional header. `logo` is an optional brand mark, inlined per image rules and also used as the favicon unless `favicon` overrides it; omit both to use the theme logo. A wide wordmark keeps its aspect ratio at the header height. `logoOnly: true` shows the mark alone, with `brand` as the accessible name (requires `logo`). Hidden in print |
| Page `hero` | `cta`, `secondary`, `proof`, `width`, `media` | First screen; `cta` is the single primary button, `secondary` an optional text link; centered without `media`, text left / visual right with it |

`width` ranges 640–1600 and defaults to 1120; it sets the section content width, with 24px added on each side for the rails. Use one width across the page so the rails stay continuous. Fields and beats are in `references/genres/landing.md`.

For a brand visual, use a `section` with `"layout": "center"` holding one `image`, omitting `title`/`lead`; on a regular landing page it remains one section among the beats. A page that is only a wordmark plus destinations sets `"splash": true` instead (no hero/subtitle, screen-reader-only title).

`footer` accepts a string or `{ "text": "© 2026 Brand. All rights reserved.", "links": [{"label": "Contact · Transon", "href": "mailto:…"}], "note": "Company No. …-1" }`; the structured form stacks a centered copyright line, link row, and small note, suited to copyright, contact details, and registration numbers.

## Reference map

| File | Covers |
| --- | --- |
| `references/genres.md` | Family decision, promise, outline.json contract, signs of a bad call |
| `references/genres/*.md` | Six-beat / eight-beat tables for narrative genres and tutorial (including landing) |
| `references/content-design.md` | Judgment/learning skeletons, ordering, headings, layering, tables |
| `references/page-grammar.md` | Block pragmatics, rhythm constants, adjacency rules, lint rules and fixes |
| `references/anti-ai-writing.md` | Sentence-level copy, hard quotas, field guidance, self-check |
| `references/blocks.md` | Fields and acceptance for `text.notes` / `formula` / `diagram` / `flow` / `toc` |
| `references/plotting.md` | `plot` expressions, axes and acceptance |
| `references/tikz.md` | `tikz` source style, library limits and acceptance |
| `references/asymptote.md` | `asy` source style, language limits and acceptance |

## Pre-delivery self-check

1. Genre: go through "Signs of a bad call" in `references/genres.md`; you can restate the `promise`
2. Landing page: go through the beats and hard rules in `references/genres/landing.md`
3. Structure: `tools/lint.mjs` exits 0
4. Content: go through "Pre-delivery self-check" in `references/content-design.md`: one genre, one primary order, headings that chain, a first-screen conclusion, self-contained sections
5. Copy: go through "Pre-delivery self-check" in `references/anti-ai-writing.md` item by item with zero hard-quota hits; check every heading against the template-word list
6. Advanced blocks: go through the "Acceptance" section of each block's reference

## Hand off to render

Once `data.json` is final, invoke `a2page-render`. Fix schema errors returned by render at `/blocks/<i>`; do not rewrite the page. Visual and print acceptance belong to the render stage and the end-to-end check.
