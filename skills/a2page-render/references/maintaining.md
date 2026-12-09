# Maintaining a2page-render

Read this when changing components, themes, preview pages, or the security boundary; page generation does not need it.

## Component gallery

Preview pages under `assets/gallery/` are named by theme: `theme-throughline.html` (default), `theme-forest.html`, `theme-blue.html`. The same data generates each, with identical content and only tokens and layout differing. Open them before and after a component or token change for the clearest comparison.

They run the same pipeline as real pages, with the workspace pointing at `assets/scaffold`, so docs and actual styles cannot drift apart:

```bash
for theme in theme-throughline theme-forest theme-blue; do
  node <skill dir>/tools/render.mjs <skill dir>/assets/scaffold \
    --data <skill dir>/assets/gallery/data.json \
    --theme "$theme" \
    --out "<skill dir>/assets/gallery/$theme.html"
done
rm -f <skill dir>/assets/gallery/theme-*.json   # the JSON written alongside equals gallery/data.json, so do not keep it
```

After adding or changing a component, update `assets/gallery/data.json` and regenerate all previews; missing this leaves gaps in the list. When adding a theme, add `theme-<name>.html` and include it in the loop above.

Case pages follow the same pipeline with data from the scaffold and landing genre samples; regenerate after changing a case or template:

```bash
node <skill dir>/tools/render.mjs <skill dir>/assets/scaffold \
  --data <skill dir>/assets/scaffold/sample-research.json \
  --out <skill dir>/assets/gallery/case-research.html
node <skill dir>/tools/render.mjs <skill dir>/assets/scaffold \
  --data <skill dir>/assets/scaffold/sample-study-notes.json \
  --out <skill dir>/assets/gallery/case-study-notes.html
# Landing pages pass no workspace: images resolve from the data.json directory, and templates still default to scaffold.
node <skill dir>/tools/render.mjs \
  --data <skill dir>/assets/landing/sample.json \
  --out <skill dir>/assets/gallery/case-landing.html
node <skill dir>/tools/render.mjs \
  --data <skill dir>/assets/landing/sample-splash.json \
  --out <skill dir>/assets/gallery/case-splash.html
for theme in theme-forest theme-blue; do
  node <skill dir>/tools/render.mjs \
    --data <skill dir>/assets/landing/sample.json \
    --theme "$theme" \
    --out "<skill dir>/assets/gallery/case-landing-${theme#theme-}.html"
done
rm -f <skill dir>/assets/gallery/case-*.json
```

Case pages use the throughline theme by default; the landing page also ships `case-landing-forest.html` and `case-landing-blue.html`, the same sample in other themes for side-by-side comparison. Landing cases automatically use the landing schema, templates, and styles. The "Content design cases" card in the gallery links to them. Data under the skill directory skips the project-workspace seed, so these commands always read the assets in this checkout; a project's `.a2page/` copy is independent and only refreshes when that directory is deleted.

`assets/gallery/*.html` is committed; after regeneration the diff should contain only expected changes (`html-updated` changes on every rebuild, which is normal) — this doubles as a regression check for template changes. The gallery includes `plot`, `tikz`, and `asy` samples, so the build machine needs gnuplot, asy, latex, dvisvgm, and circuitikz.

## Themes

A theme file has two parts: color/font tokens, and optional layout and decoration overrides. At render time the theme file is concatenated before `theme.css`, so overriding component styles has only two paths: set properties `theme.css` never declares (appending), or use a more specific selector (`theme-throughline.css` uses `.layout ...` to override fixed radii). New decoration uses a new pseudo-element or selector, unaffected by concatenation order.

Layout tokens are used in `theme.css` with inline fallbacks, so older themes keep the current look without declaring them:

| token | Default | Effect |
| --- | --- | --- |
| `--block-gap` | `28px` | Vertical gap between framed blocks; `0` makes adjacent frames touch and share one edge |
| `--frame` | `var(--line)` | Frame border color |
| `--frame-w` | `1px` | Frame border width; also sets the shared-edge overlap when frames touch |

The right margin for `text.notes` is computed from `--maxw` and the 1360px breakpoint (same as the TOC). When a theme changes `--maxw`, verify notes still fall inside the viewport's right margin and adjust the breakpoint and width formula in `theme.css` if needed.

A new theme provides at least one light token set and dark tokens under `@media screen and (prefers-color-scheme: dark)`; the print palette is pinned in `theme.css` under `@media print`, and themes must not touch it. Screen decoration such as full-bleed rules and the TOC rail goes inside the theme file's `@media screen`, so paper is unaffected.

Landing layout also belongs to the theme but lives in separate files: `assets/landing/themes/theme-<name>.css`, matched by the theme file's name and concatenated only when `layout = landing` (report pages never load it, so the output carries no dead `.layout-landing` rules). `landing.css` provides only the neutral skeleton (section width, rhythm, centering, sticky header and wrapping, anchor offset), while frames, section ticks, panels, and header appearance live in the landing theme file. Throughline draws sections as full-bleed rules with side rails and gives the header the same side rails plus a bottom rule; forest uses no lines (whitespace divides sections, the hero gets an accent glow) and a translucent blurred header with no frame; blue floats body sections directly on the sea, caps the hero's bottom with a pixel wave, and makes the header an ink-edged rounded white panel with a hard shadow, with only the closing CTA as an ink-edged white panel; a new theme without a landing file gets the neutral whitespace layout with the neutral header skeleton.

The theme logo lives in `components/logo.eta` and serves as the favicon only when the page has no `header.logo` or `header.favicon` (it never enters page body); `header.logo` inlines into the header, and `header.favicon` (when present) is the favicon instead of the header logo. Pick the mark by the `--theme` file name (minus the `theme-` prefix): throughline is a four-pane grid with accent fills bottom-left and top-right, forest is a pine and grass, blue is a pixel cloud over the sea; unknown themes fall back to throughline. `tools/render.mjs` parses tokens out of the theme CSS and embeds the `var(--token)` declarations the mark uses into the SVG's own `<style>`: light values by default, the theme's dark values under `@media (prefers-color-scheme: dark)`, then encodes it as `data:image/svg+xml` for `<link rel="icon">` (an icon document cannot read page variables, so declarations live inside the icon). Chromium and Firefox switch the icon with the system scheme; browsers that ignore media queries in icon documents (Safari) keep the light version. When adding a theme, add a branch to `logo.eta`, reusing that theme's existing tokens first.

## Extending components

When changing the skill itself, edit `assets/scaffold` directly — the default render uses it. For a custom template only for your project, copy `assets/scaffold` into a workspace and pass it as render.mjs's first argument; omit it to use the bundled scaffold. A workspace without `page.schema.json` falls back to `../a2page/contracts/page.schema.json`; to narrow the contract, copy it from there, edit, and pass with `--schema`.

Adding a component touches four places, with no renderer change:

1. `../a2page/contracts/page.schema.json`: add a branch under `$defs` and to `Block.oneOf`
2. `components/b-<type>.eta`: write the template, with model data always through `<%= %>` (auto-escaped)
3. `theme.css`: add styles
4. `assets/gallery/data.json`: add an instance and regenerate the gallery

Landing pages are separate assets that do not share contracts with report pages:

- `../a2page/contracts/landing.schema.json`: the landing schema; `title`/`subtitle`/`hero` are required, and the top-level `header` (brand, in-page nav, small action) is optional. `LandingBlock.oneOf` defines `section` / `proof` / `logos` / `quote` / `faq` / `cta`; `section.layout` handles `stack`/`split`/`flip`/`center`, with `aside` for `split`/`flip` and one brand visual `image` allowed in `center`; `section.aside` and `hero.media` hold visual blocks; generic blocks reference `Block` in `../a2page/contracts/page.schema.json` through `$ref`, without copying definitions
- `assets/landing/landing.css`: the section skeleton (including split/flip columns and the centered brand visual), header skeleton, hero, CTA, FAQ, and print degradation; header appearance, frames, and section ticks live in theme files; render.mjs concatenates it only for `layout: "landing"`
- `assets/landing/themes/`: landing layout by theme file name (`theme-<name>.css`); header decoration lives here too; concatenated when rendering landing pages, never loaded by report pages
- `assets/landing/sample.json`: landing regression data, including a `logos` block with `logos/example-0*.svg` placeholder marks, `logos/sample-logo.svg` for the centered brand visual, `logos/sample-mark.svg` for the header logo, and a structured `footer` (placeholder images have dashed borders and are demo-only)
- `assets/landing/components/`: `landing-page.eta` is the full page (head, header, hero, blocks, string/structured footer, print script), while `b-section.eta`, `b-logos.eta`, etc. are landing blocks; these assets plus both schemas seed `<project root>/.a2page/` on a landing page's first render, and later renders prefer the project copies per file (missing files fall back here); render.mjs inlines `header.logo` and `header.favicon` per image rules (same path validation and size cap as `image` blocks) and falls back to the theme logo; a centered brand section may omit `title`/`lead`, and `b-section.eta` skips an empty section head; generic block templates remain in `scaffold/components/`
- `scaffold/components/page.eta` keeps the report page as-is and includes no landing templates; the renderer selects `page` or `landing-page` by `layout`, and the two page templates never reference each other

`tools/render.mjs` no longer relies on Eta's single `views` directory: it preloads scaffold and landing `.eta` files by name into one template table, so includes resolve across both directories without copying generic blocks. When adding a landing block, change `../a2page/contracts/landing.schema.json` and `LandingBlock.oneOf`, put the template in `assets/landing/components/`, and write styles in `landing.css`. Landing `section.aside` and `hero.media` are blocks too: every build-time walk (figures, formulas, captions, inline images, `hasBlockType`) must descend into `block.aside` and `page.hero.media`, or figures inside asides never render. `logos.items` are not blocks, and `inlineImages` has a separate branch for inlining their `src`. The report-page gallery data cannot hold landing blocks, so regress with the landing sample separately:

```bash
node <skill dir>/tools/render.mjs \
  --data <skill dir>/assets/landing/sample.json \
  --out /tmp/sample-landing.html
node ../a2page-compose/tools/lint.mjs <skill dir>/assets/landing/sample.json --genre=landing
```

The landing sample bundles placeholder images under `logos/` (`sample-logo.svg` / `sample-mark.svg`), so pass no workspace — otherwise relative images resolve from the workspace root and are not found.

`text.notes` extends the `text` block's fields rather than adding a block type: matching, numbering, and IDs live in `prepareAnnotations` in `tools/render.mjs`, the template is `components/b-text.eta`, and layout is in `theme.css`.

When a component has a tinted ground, radius, horizontal scrolling, or a fixed size, add a degradation rule to the `@media print` block at the end of `theme.css`: drop the ground and radius, use `overflow: visible`, and scale to paper width. Draw lines and color blocks with `border` rather than `background` where possible — print may disable background graphics. Print styles go only in that block; never touch screen styles.

Templates only lay out fixed structure and interpolate; model data enters as text. Change `tools/charts.mjs` only for a new chart type, and `tools/math.mjs` only for a new physics macro (shared by all projects, so change it carefully).

A block's external rules (fields, behavior, acceptance) live with its block: `../a2page-compose/references/blocks.md` (formula / diagram / flow / toc), `../a2page-compose/references/plotting.md`, `../a2page-compose/references/tikz.md`, `../a2page-compose/references/asymptote.md`. When changing a block's fields or acceptance, update the matching file.

Composition rules are split by layer: families and beats in `../a2page-compose/references/genres.md` and `../a2page-compose/references/genres/`, block pragmatics, rhythm constants, and lint fixes in `../a2page-compose/references/page-grammar.md`. A new block must enter both the pragmatics table in `page-grammar.md` and the `VISUAL` set in `../a2page-compose/tools/lint.mjs`, or it is not treated as a visual anchor and rhythm checks drift.

Build-time rendered blocks need, beyond the four places above, a renderer in `tools/` invoked by block type in `tools/render.mjs`; `plot`, `tikz`, and `asy` work this way, as do `formula` and `diagram`.

Function plots go through `tools/plot.mjs`: gnuplot emits SVG at build time, and the expression allowlist is the security boundary; the legend is typeset outside the SVG by `tools/math.mjs` with MathJax, sharing the glyph cache with `formula`. Before extending curve styles, axis types, or the function allowlist, read `../a2page-compose/references/plotting.md` and add a rejection test. The gallery plot example regresses this pipeline, and the build machine needs gnuplot (see `references/install/gnuplot.md`).

Vector figures go through `tools/asy.mjs`: Asymptote emits SVG at build time, labels are typeset by LaTeX, and dvisvgm converts the format. Asymptote is a full language, and the security boundary is `-safe`, `-noglobalread`, a temp dir, a stripped environment, and an SVG tag allowlist — not an expression allowlist. Before extending arguments, post-processing, or the allowlist, read `../a2page-compose/references/asymptote.md` and add a rejection test. The gallery asy example regresses this pipeline, and the build machine needs asy, latex, and dvisvgm.

Circuits and textbook 2D mechanics figures go through `tools/tikz.mjs`: a fixed preamble (tikz + circuitikz + common libraries) with a model-written `tikzpicture` body only; sandboxing, a stripped environment, and SVG sanitizing reuse `tools/svg-figure.mjs`. The boundary is a temp dir, `shell_escape=f`, `openin_any=p`, sandbox-exec, and an output tag allowlist, with the source denylist as defence in depth. Before extending the preamble or allowlist, read `../a2page-compose/references/tikz.md` and add a rejection test; the gallery tikz example regresses automatically, and the build machine needs latex, dvisvgm, and circuitikz.

## Security boundary

Pages promise **self-containment**: CSS, images, SVG, and fonts are all inlined at build time; external links and model-injected HTML cannot get in. Runtime JS is only two fixed pieces: the TOC highlighting and push drawer in `toc-script.eta`, and the print header's `location.hostname` script in `page.eta` / `landing-page.eta`.

- Model data goes through `<%= %>` only, auto-escaped by Eta; `<%~ %>` is used only for SVGs generated by `theme.css`, charts, and diagrams — three places the skill itself controls
- `Href` restricts protocols (http/https/mailto/#/relative paths) and `ImageSrc` restricts characters; extend those two `$defs` to support more link shapes, keeping the allowlist style
- Model-writable fields carry text only; there is no entry point for raw HTML, scripts, or styles. The print header puts title and date into `data-*`, and the fixed script serializes them only as CSS strings
- All assets inline at build time; runtime JS is only `toc-script.eta` and the print header script in `page.eta` / `landing-page.eta`, both fixed
- Formula TeX is treated as untrusted input: MathJax loads no extensions that could inject attributes, and output is only SVG paths and MathML
- Mermaid source is untrusted too: pele escapes label text, links and images are off; `tools/diagrams.mjs` rescans the SVG and fails the build on external URLs, `<script>`, or `javascript:`
- Function expressions are untrusted as well: `tools/plot.mjs` applies a character and function-name allowlist, then runs gnuplot with `-d`, a temp dir, and a 15-second timeout; the SVG is scanned for external references and scripts afterward. gnuplot has no safe mode, so the allowlist is the boundary
- Asymptote source is untrusted and a full language: `tools/asy.mjs` isolates with `-safe`, `-noglobalread`, a temp dir, and a stripped environment (HOME, shell escape off, proxies pointed at a closed port); on macOS, `sandbox-exec` further limits asy, TeX, and dvisvgm to the temp dir and toolchain directories with the network off. The output SVG passes a tag allowlist, then a scan for scripts, event attributes, and external references. The denylist is defence in depth, not the boundary; platforms without sandbox-exec enable asy only for trusted sources
- TikZ source is untrusted too: `tools/tikz.mjs` fixes the preamble, writes only the model body as `body.tex` in a temp dir, and forbids `\input`, `\write`, `\usepackage`, and other file or preamble entry points; `tools/svg-figure.mjs` provides the sandbox, stripped environment, and SVG sanitizing. TeX is Turing-complete, so the regex denylist is not the boundary; isolation matches asy

## Design trade-offs

These decisions shape the pages; confirm with the user before changing them:

- The model writes JSON only: Eta templates compile to JS, so letting the model write templates means arbitrary code execution on the build machine; letting it write HTML makes structure and styles uncontrollable, with unstable output that cannot be reused in batches. The component allowlist, field validation, and theme tokens implement that boundary
- Formulas use MathJax to produce SVG paths at build time rather than KaTeX: KaTeX's HTML output needs about 400 KB of inlined woff2 fonts for offline display, breaking the size budget
- Text fields carry plain text; emphasis goes into its own block, and formulas into `formula`: parsing and sanitizing add a new attack surface
- The TOC belongs to `toc`; tabs and reading progress bars are new components, so confirm the need first
- Themes are fixed at build time by `--theme`, and the output carries one stylesheet
- Print does not reuse the screen theme: paper is fixed A4 with black-and-white body, serif type, three-line tables, and footer page numbers; charts and flow use a separate print palette (high contrast, wide hue separation), and callouts use a pale ground with a colored edge. Page numbers and the header rely on Chromium's `@page` margin boxes (title left, current domain center, date right); other browsers lose page numbers and the header but keep the layout
- Charts stay at three kinds, single series; multiple series or a time axis is work for a dedicated chart library
- Continuous function curves go through `plot` (gnuplot sampling at build time), with no runtime chart library; only Cartesian coordinates and linear axes are exposed
- Figures are static SVG; when zoom, pan, or node clicks are needed, this skill is not the tool
- Mermaid goes through pele; for unsupported syntax, have the model change the diagram type, or use the `gen-diagrams` skill to produce SVG and inline it as an `image`
- Research pages express pros and cons with `compare` + `table`; radar and matrix charts read poorly and print worse
- Multi-page sites: one data file per page, calling render.mjs in a loop; templates do no routing
