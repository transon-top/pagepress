---
name: a2page
argument-hint: '[page request / data.json] [--out <file>] [--theme <theme>]'
description: >-
  Generate a single-file static HTML page (A2Page family entry point): the model writes JSON only, and fixed Eta templates plus a schema allowlist render it into a self-contained page (inline CSS, build-time SVG, no external links, no runtime dependencies). Use for static reports, explainers, data pages, study notes, technical blogs, technical history, science explainers, landing pages, and research/comparison reports (tool selection, option trade-offs, knowledge comparisons); for TeX formulas (math/chemistry/physics), Mermaid diagrams (flowchart, sequence, ER, timeline, mind map), function plots (y=f(x), sampled by gnuplot), circuit diagrams (series/parallel, AC, meters, CircuiTikZ), textbook force/pulley/spring diagrams (TikZ), complex physics vector figures (Asymptote), or printing/exporting an A4 paper-style PDF. Compose content with a2page-compose; render with a2page-render.
---

# A2Page

`${CLAUDE_SKILL_DIR}` is replaced by Claude Code with this skill's directory; relative paths in this document are relative to that directory as well.

Turn a page request into one self-contained HTML page. The family has three skills with distinct jobs:

| Skill | Input → output | Responsibility |
| --- | --- | --- |
| `a2page-compose` | Request → `data.json` | Judge genre, set beats, choose blocks, write copy, structural lint |
| `a2page-render` | `data.json` → HTML | Schema validation, template rendering, formulas/charts/vector figures, themes, print |
| `a2page` (this skill) | Routing and delivery | Chain the workflow, own the contracts, accept end to end |

The two JSON Schemas under `contracts/` are the only contracts: `page.schema.json` for report pages and `landing.schema.json` for landing pages. Compose writes against them; render validates against them and installs a project-local copy of both schemas and the landing assets in `.a2page/` on a landing page's first render (see `a2page-render`).

Rendered output: CSS, images, charts, figures and formulas are all inlined at build time, with no external links. Runtime JS is limited to two fixed scripts: TOC highlighting/push drawer, and the print header plus site badge host lookup (the badge shows over HTTP(S) only and stays hidden in a local `file://` view). Every render writes an HTML file and a same-name `.json` validation snapshot (image paths stay as given).

## When to use / when not to

**Use**: static pages such as reports, explainers, study notes, and data displays; the model owns content and the page structure must stay fixed; the artifact must open on double-click, send as-is, or drop onto a static site.

**Don't use**: when an agent must keep changing the UI after load (that is runtime-generated UI; consider A2UI); when you need forms, complex interaction, or linked charts (use a frontend framework or chart library). By default no business scripts are written; enabling `toc` adds about 240 lines of fixed script (highlighting, spine and push drawer), and the print header adds a small fixed script reading the current domain. Weigh any other interaction on its merits.

## JSON only

The model emits only `data.json`. Structure is fixed by render's component templates (an allowlist), data is validated by the schema, and styles come from theme tokens; the three layers do not cross. Long-form strict mode adds one intermediate artifact, `outline.json`; HTML, templates and styles are all produced by the skill, which keeps output stable and reusable in batches. The layering rationale and security boundary are in `${CLAUDE_SKILL_DIR}/../a2page-render/references/maintaining.md`.

## Workflow

### 1. Compose

Read `${CLAUDE_SKILL_DIR}/../a2page-compose/SKILL.md` or invoke `a2page-compose`: judge the family and genre, write `promise`, set beats, produce a block plan, and write `data.json`. The data file can live anywhere; relative `image.src` paths resolve from the data.json directory.

### 2. Structural check

```bash
node "${CLAUDE_SKILL_DIR}/../a2page-compose/tools/lint.mjs" <data.json> --genre=<narrative|report>
```

`--genre` takes the family: `narrative` for narrative pages, `report` for judgment and learning pages; concrete narrative genre names such as `tech-blog` are also accepted. Any warn exits 1; fix at `/blocks/<i>` instead of rewriting the page.

### 3. Render

Read `${CLAUDE_SKILL_DIR}/../a2page-render/SKILL.md` or invoke `a2page-render`: first check dependencies per its "Install and detect" section, then:

```bash
node "${CLAUDE_SKILL_DIR}/../a2page-render/tools/render.mjs" --data <file> [--out <file>] [--theme <name|file>] [--schema <file>]
```

Exit code 0 means the render is done. It defaults to templates and styles in `${CLAUDE_SKILL_DIR}/../a2page-render/assets/scaffold/` and schemas in `contracts/`; no scaffold copy or workspace setup is needed. Landing pages additionally seed a project-local `.a2page/` workspace on first render.

### 4. End-to-end acceptance

- **Genre**: go through "Signs of a bad call" in `${CLAUDE_SKILL_DIR}/../a2page-compose/references/genres.md`; you can restate the `promise`
- **Landing page**: go through the beats and hard rules in `${CLAUDE_SKILL_DIR}/../a2page-compose/references/genres/landing.md`; check desktop, phone, and print
- **Composition**: lint exits 0
- **Content**: go through "Pre-delivery self-check" in `${CLAUDE_SKILL_DIR}/../a2page-compose/references/content-design.md`
- **Copy**: go through "Pre-delivery self-check" in `${CLAUDE_SKILL_DIR}/../a2page-compose/references/anti-ai-writing.md` item by item; zero hard-quota hits
- **Render**: exit code 0; source contains no `<script src`, `<link rel="stylesheet"`, or `url(http`; size within 200 KB (inline images excluded)
- **Browser**: check light, dark (`prefers-color-scheme`), phone width, and print preview; charts scroll horizontally on phones
- **Advanced blocks**: with `text.notes` / `formula` / `diagram` / `flow` / `toc`, go through "Acceptance" in `${CLAUDE_SKILL_DIR}/../a2page-compose/references/blocks.md`; `plot` per `plotting.md`, `tikz` per `tikz.md`, `asy` per `asymptote.md`
- **Delivery**: HTML plus the same-name JSON

## See it

Open `${CLAUDE_SKILL_DIR}/../a2page-render/assets/gallery/theme-throughline.html` (the default theme; `theme-forest.html` and `theme-blue.html` sit alongside with the same content in other themes and layouts). Landing case pages are `case-landing*.html`.

## Layout

```text
skills/
├── a2page/                 # this skill: routing + contracts
│   ├── SKILL.md
│   └── contracts/
│       ├── page.schema.json
│       └── landing.schema.json
├── a2page-compose/         # composition: request → data.json
│   ├── SKILL.md
│   ├── references/         # genres, ordering, block pragmatics, copy, block details
│   └── tools/lint.mjs
└── a2page-render/          # rendering: data.json → HTML
    ├── SKILL.md
    ├── references/         # install, maintenance
    ├── tools/              # render.mjs and build-time renderers
    └── assets/             # templates, themes, samples, gallery
```

## Maintenance

Contracts: both schemas live in `contracts/`; after a change, update compose's field notes and render's maintenance doc. Components, themes, gallery, security boundary: see `${CLAUDE_SKILL_DIR}/../a2page-render/references/maintaining.md`. Composition rules: see `${CLAUDE_SKILL_DIR}/../a2page-compose/references/`.
