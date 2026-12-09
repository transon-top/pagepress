# Landing page assets

Pages with `layout: "landing"` use the contracts and styles here; report pages do not read this directory.

The first landing render in a project seeds `<project root>/.a2page/` with copies of `landing.css`, `splash.css`, `components/`, `themes/`, the landing schema, and `page.schema.json` (the generic `Block` allowlist); later renders prefer those copies per file and fall back here. Adding a project component means extending `LandingBlock` (top-level) or `Block` (inside sections) and adding `components/b-<type>.eta`. Renders whose data lives inside the skill (the samples below, the gallery commands) skip seeding, so maintainers always exercise the live assets in this checkout.

| File | Purpose |
| --- | --- |
| `landing.css` | Section skeleton (width, rhythm, centering, split/flip), header skeleton (sticky, width, wrapping), hero, CTA, FAQ, print degradation; concatenated only for landing pages |
| `themes/` | Landing layout by theme file name (`theme-<name>.css`); header, frames, section ticks, panels, and other decoration live here; report pages never load it |
| `sample.json` | Landing regression data, including a `logos` wall and a centered brand visual; render.mjs detects `layout` and uses this directory automatically |
| `sample-splash.json` | Splash regression data: wordmark first screen, one `project` showcase with phone shots, closing `cta` |
| `logos/example-0*.svg` | Placeholder marks for the `logos` block, dashed-border placeholders, demo only |
| `logos/sample-logo.svg`, `logos/sample-mark.svg` | Placeholder brand assets: the wide image for the centered visual, the square mark for the header logo |
| `shots/*.svg` | Placeholder phone screenshots for the `project` block, demo only |
| `components/` | The landing entry template and `section` / `proof` / `logos` / `quote` / `faq` / `cta` templates |

The landing contract is not in this directory; it belongs to the family umbrella skill: `../../../a2page/contracts/landing.schema.json`. `title` + `subtitle` + `hero` are required and `header` is optional; blocks are `section` / `proof` / `logos` / `project` / `quote` / `faq` / `cta`. With `splash: true`, `hero` and `subtitle` are forbidden, the first `section` fills the viewport, and `project` adds a reading column beside phone shots. `footer` accepts a string or `{text, links, note}`; `header.logo` is optional, inlined per image rules, sized to the header height so a wide wordmark keeps its aspect ratio, and used as the favicon unless `header.favicon` overrides it, falling back to the theme logo; with `header.logoOnly` true only the mark shows, and `brand` serves as the accessible name. `hero.media` and `section.aside` accept visual blocks; `section.layout` controls one column / two columns / centered, and a centered section may hold one brand visual. Generic blocks reference `Block` in `page.schema.json` through `$ref`, without copying definitions.

Component templates live in `components/`: `landing-page.eta` is the full page (head, header, hero, blocks, footer, print script), and `b-section.eta`, `b-proof.eta`, `b-logos.eta`, `b-project.eta`, `b-quote.eta`, `b-faq.eta`, `b-cta.eta` are landing blocks. The report page's `scaffold/components/page.eta` stays untouched; generic block templates remain in scaffold, and render.mjs preloads both directories so includes resolve across them without copying generic templates.

A brand visual is not a separate page mode: use a `section` with `layout: "center"` holding one `image`, omitting `title`/`lead`. The page remains a regular landing page with hero, subtitle, and proof.

Verify:

```bash
# No workspace: sample images resolve from this directory, and templates still default to scaffold.
node ../../tools/render.mjs --data sample.json --out /tmp/sample-landing.html
node ../../../a2page-compose/tools/lint.mjs sample.json --genre=landing
node ../../tools/render.mjs --data sample-splash.json --out /tmp/sample-splash.html
node ../../../a2page-compose/tools/lint.mjs sample-splash.json --genre=landing
```

When a report page misuses a landing block, render.mjs reports directly that it is only for pages with layout landing.
