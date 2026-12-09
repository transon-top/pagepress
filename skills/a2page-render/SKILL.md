---
name: a2page-render
argument-hint: '<data.json> [--out <file>] [--theme <name|file>] [--schema <file>]'
description: >-
  The rendering stage of the A2Page family: validate a schema-compliant data.json and render it into a single self-contained HTML page — fixed Eta templates, inline CSS, and build-time formulas (MathJax)/Mermaid/charts/plots (gnuplot)/TikZ/Asymptote all become inline SVG, with no external links, no runtime dependencies, and A4 print styles. Handles dependency detection, theme selection, and reading build errors; does not write content (use a2page-compose for composition).
---

# A2Page Render: JSON to HTML

`${CLAUDE_SKILL_DIR}` is replaced by Claude Code with this skill's directory; relative paths in this document are relative to that directory as well.

Input is a data.json (usually from `a2page-compose`); output is one self-contained HTML file. The same-name `.json` is a validation snapshot with image paths left as given.

## Contracts

- Report page schema: `${CLAUDE_SKILL_DIR}/../a2page/contracts/page.schema.json`
- Landing page schema: `${CLAUDE_SKILL_DIR}/../a2page/contracts/landing.schema.json` (enabled automatically by `layout: "landing"`)
- Both schemas are owned by the umbrella skill `a2page`, and compose and render read the same files; `--schema` swaps in a custom contract temporarily

When validation fails, return render.mjs's error text verbatim to the data author (or the model) for one retry; the error already points at `/blocks/<i>`, naming the block and field.

## Install and detect

Check build dependencies before rendering. If everything passes, render directly and do not read `references/install/`; when something is missing, read only that file.

Base dependencies (all pages):

```bash
node --version                                  # needs v24 or higher
cd "${CLAUDE_SKILL_DIR}/tools" && npm ls --depth=0
```

Dependencies are complete only when `npm ls` prints no `missing` / `UNMET DEPENDENCY`. For a first install or an incomplete set, run `cd "${CLAUDE_SKILL_DIR}/tools" && npm install`; if that still fails, read `references/install/node.md`.

A plugin install does not install these dependencies automatically (`package.json` is not at the plugin root), so a manual `npm install` is required on first use; rerun it after a plugin upgrade replaces the cache directory.

Check per block used by the page:

| Block | Check | Read when missing |
| --- | --- | --- |
| `plot` | `gnuplot --version` | `references/install/gnuplot.md` |
| `tikz` | `latex --version`, `dvisvgm --version`, `kpsewhich circuitikz.sty` | `references/install/tex.md` |
| `asy` | `asy --version`, `latex --version`, `dvisvgm --version` | `references/install/asymptote.md` |

If the page lacks a block, neither check nor install its tools. `formula`, `diagram`, and `chart` depend only on the base npm packages.

## Render

```bash
node "${CLAUDE_SKILL_DIR}/tools/render.mjs" --data <file> [--out <file>] [--theme <name|file>] [--schema <file>]
```

Defaults are templates and styles in `assets/scaffold/` and schemas in `${CLAUDE_SKILL_DIR}/../a2page/contracts/`; no scaffold copy or workspace setup is needed. Landing pages are the exception: the first landing render installs `<project root>/.a2page/` (see Landing pages), and later renders read those copies automatically. Without `--out`, output goes to `<data dir>/<data name>.html`, with the same-name `.json` in the same directory; when the `.json` is the source file itself, it is skipped and the source remains untouched. With a `<workspace>`, the default output is `<workspace>/page.html`. Exit code 0 means the render is done.

The renderer also does three things:

- Reads local images relative to the data.json directory and inlines them as base64; extensions must be on the allowlist, each image is ≤2 MB, and paths may not escape that directory (preventing the model from exporting local files through a page)
- Scans the output for `<script src>`, `<link rel="stylesheet">`, and `url(http`, warning on any external link
- Reports output size and block count

The template always emits og:type/title/description, og:site_name (default `labs.ggbun.com`, overridable with `siteName`), twitter:card, a theme-aware inline SVG favicon that follows the OS light/dark scheme where supported, and hidden provenance markers `html-created` (data file creation date) and `html-updated` (this render's date). Pages have no external links, so a published page logs no favicon 404 and Lighthouse SEO should stay at 100. Pages have no fixed URL or stable publish date, so no canonical or JSON-LD is emitted; a publisher adds those on the site side when indexing matters.

## Themes

`--theme`: picks `assets/scaffold/themes/<name>.css` (with or without `.css`), or a file path; defaults to `theme-throughline`. The theme is a build-time choice, with no switcher script in the output. When the user names a theme in natural language (e.g. "use the forest green theme"), map it through this table and pass the file name, not the description:

| User's words (examples) | `--theme` |
| --- | --- |
| throughline, lines, editorial, bold, rules | `theme-throughline` (default) |
| forest green, forest, tundra, greenhouse, moss, ink black, dark, emerald | `theme-forest` |
| blue, ocean, clear sky, sky, pixel, azure | `theme-blue` |

Three base themes: `theme-throughline` (default) also changes the layout — framed blocks lose their gap and share one edge (stats and compare grids join seamlessly too), section rules and header/footer rules run from the content column's left edge to the viewport's right edge, a vertical rule runs down the TOC's right side for the viewport height, and the current section gets an accent block and tick; `theme-forest` keeps the original layout; `theme-blue` is tokens plus screen decoration — sky-blue paper, white panels, ink edges with offset hard shadows, monospace headings, pixel bars in the header/footer, and a night-sea dark scheme. When a description matches no theme, pick the closest and say so at delivery; never create a theme for one request unless asked. Add a row here when adding a theme.

## Landing pages

With `layout: "landing"`, the renderer automatically switches to `${CLAUDE_SKILL_DIR}/../a2page/contracts/landing.schema.json`, appends `assets/landing/landing.css`, and loads landing templates from `assets/landing/components/`; the report-page schema, templates, and output carry no landing content. The first landing render in a project copies the landing contract, the generic page contract (`page.schema.json`), styles, and templates into `<project root>/.a2page/` (nearest `.git` ancestor of the data file; the data directory when there is no git). Later renders prefer those project files per file and fall back to the skill, so customizing a project's landing never edits the skill; the project keeps its copy across skill upgrades, and deleting `.a2page/` reinstalls a fresh one on the next render. A project component is one schema addition plus one template: add its type to `LandingBlock` (top-level) or `Block` (inside sections), then add `components/b-<type>.eta`. Build-time passes (image inlining, formulas, plots, diagrams) run on the standard block types and recurse through `blocks` / `aside` / `media`; a custom field that carries a formula or image path is not processed. A page with `"splash": true` additionally appends `assets/landing/splash.css`, skips the hero, and may use the `project` block (`b-project.eta`). Landing pages reuse theme tokens; section frames, hero, CTA, header skeleton, and rails come from that stylesheet, while header appearance (rules, rounded pixel card, translucent blur) lives in the landing theme files. Generic block templates still come from `assets/scaffold/components/`; the renderer preloads both template directories, and includes resolve across them.

## Completion checks

- Exit code 0; output size and block count as expected
- Source contains no `<script src`, `<link rel="stylesheet"`, or `url(http`
- Size within 200 KB (inline images excluded); if over, trim components or compress images
- Open the output in a browser: check light, dark (`prefers-color-scheme`), phone width, and print preview; charts scroll horizontally on phones
- After a theme change: links, TOC highlighting, and charts stay readable in both light and dark
- With `text.notes` / `formula` / `diagram` / `flow` / `toc`: go through "Acceptance" in the matching section of `${CLAUDE_SKILL_DIR}/../a2page-compose/references/blocks.md`
- With `plot`: go through acceptance step 5 under "Workflow" in `${CLAUDE_SKILL_DIR}/../a2page-compose/references/plotting.md`
- With `tikz`: go through "Acceptance" in `${CLAUDE_SKILL_DIR}/../a2page-compose/references/tikz.md`
- With `asy`: go through "Accuracy and acceptance" in `${CLAUDE_SKILL_DIR}/../a2page-compose/references/asymptote.md`
- Landing pages: check desktop, phone, and print; rails and section frames appear on screen only

## Print

Pages carry their own print styles; screen output is unaffected. Browser "Print → Save as PDF" yields an A4 paper layout directly: serif body, black on white, first-line indents, three-line tables, centered figure captions, and a footer reading "Page X of Y". Paper does not reuse screen theme colors, card grounds, or radii; charts and flow switch to a high-contrast print palette, and callouts use pale grounds.

- A header on each page: title on the left, current host in the middle (empty in a local `file://` view), date on the right (taken from the meta date, else the build date; day precision only)
- Print with Chrome / Edge and save as PDF; only Chromium 131+ renders the `@page` margin boxes, so page numbers and the header require it. Firefox and Safari lay out correctly but have no page numbers or header
- Turn off "Headers and footers" in the print dialog, or the browser's own header collides with this row in the same margin
- Charts and flow keep color on paper but switch to a high-contrast print palette; callouts keep a pale ground and colored edge; body text stays black and white; dark themes are screen-only
- Long code wraps on paper; figures and cards avoid breaking where possible; long tables may break across pages with repeating headers

## Customization (optional)

The default pipeline uses `assets/scaffold`, and most pages need no change. To narrow the data contract or swap colors, copy a single file and pass it as an argument. Report pages and landing pages differ:

- Customize a project's landing: edit `<project root>/.a2page/` after the first landing render. The renderer prefers `landing.schema.json`, `page.schema.json`, and `landing/` (CSS, templates, landing themes) per file with no extra argument; a file deleted there falls back to the skill. Deleting `.a2page/` reinstalls a fresh copy on the next render and loses local edits.
- Narrow the schema: copy `${CLAUDE_SKILL_DIR}/../a2page/contracts/page.schema.json`, delete unused branches from `$defs.Block.oneOf` and the `$defs` only they reference (such as `Href`, `ImageSrc`), keep `additionalProperties: false`, and pass it with `--schema <file>`. A narrower schema makes it harder for the model to invent fields.
- Swap a theme: copy `assets/scaffold/themes/theme-<name>.css` and change tokens, then pass it with `--theme <file>`. Component styles and the fixed code palette (Ayu) live in `theme.css`; colors always go through tokens. Landing frames, section ticks, and panels live in a separate `assets/landing/themes/theme-<name>.css` (matched by theme file name) concatenated only for landing pages; without it, landing pages use the neutral whitespace layout.
- Custom templates: copy `assets/scaffold` into a workspace and pass it as render.mjs's first positional argument; a `page.schema.json` inside the workspace takes precedence, otherwise it falls back to `${CLAUDE_SKILL_DIR}/../a2page/contracts/`.
- Changing component templates, adding components, rebuilding the gallery: see `references/maintaining.md`.

## Security boundary

Pages promise **self-containment**: CSS, images, SVG, and fonts are all inlined at build time; external links and model-injected HTML cannot get in. Model data goes through `<%= %>` and is auto-escaped by Eta; formulas, Mermaid, plot, TikZ, and Asymptote are all treated as untrusted input and rendered at build time before scanning for external links and scripts. The full boundary and extension method are in `references/maintaining.md`, which page generation does not need to read.

## Reference map

| File | Covers |
| --- | --- |
| `references/install/node.md` | Node 24 and npm dependency installation |
| `references/install/gnuplot.md` | gnuplot installation and troubleshooting for `plot` |
| `references/install/tex.md` | TeX / dvisvgm / circuitikz installation for `tikz` |
| `references/install/asymptote.md` | Asymptote installation for `asy` |
| `references/maintaining.md` | Component extension, themes, gallery, security boundary (read when maintaining the skill) |
| `${CLAUDE_SKILL_DIR}/../a2page-compose/references/` | Block authoring and acceptance (read when writing data) |
