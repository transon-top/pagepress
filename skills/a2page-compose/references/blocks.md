# Blocks: text.notes / formula / diagram / flow / toc

A supplement to the component catalog in `SKILL.md`: complete rules and acceptance for these five content types. `plot` is in `plotting.md`, `tikz` in `tikz.md`, `asy` in `asymptote.md`.

## text.notes (annotations)

The optional `notes` field on a `text` block: one phrase or the whole paragraph gets an annotation in the right margin. Desktop ≥1360px shares the TOC breakpoint, and the note sits in the right margin; narrower screens, cards, and print place it after the paragraph as a quote block, never hidden. Static at build time, no JS.

```json
{
  "type": "text",
  "text": "The POC replayed 7 days of real logs, 1.4 TB in total; the query sample used 20 dashboard statements.",
  "notes": [
    {
      "ref": "1.4 TB",
      "text": "Raw logs before compression; object-storage retrieval is billed separately.",
      "source": "POC log, 2026-11-18"
    },
    {
      "text": "Whole paragraph: costs are estimated at same-region on-demand prices and exclude labor."
    }
  ]
}
```

- `notes` holds 1–3 items; note text ≤500 characters and `source` ≤120.
- `ref` is optional; when present it must appear in `text` verbatim and exactly once. A missing ref, multiple occurrences, or overlap with another ref range fails the build, with the error at `/blocks/<i>/notes/<j>/ref`; use a longer unique phrase.
- Omit `ref` for a whole-paragraph note, whose marker lands at the paragraph end; at most one per paragraph.
- Markers are numbered `1..n` automatically in reading order; never hand-number in body text.
- Clicking a marker jumps to its note and the back arrow returns to the source, landing both at about 35% of the viewport (`scroll-margin-top: 35vh`) rather than flush to the top.
- Hovering an underlined phrase highlights its note with `--accent-soft`; the nth `ref` in a paragraph maps to the nth note, up to three.
- Underline color, marker ground, and note left rule all use `--accent` / `--accent-soft`, following light and dark themes.
- Desktop notes align with the paragraph top, not the referenced line, so keep note paragraphs short and the referenced phrase in the first two sentences. A `text` block nested in a `card` always shows notes as quote blocks after the paragraph.
- Accessibility: reference markers are `doc-noteref` links, notes are `doc-footnote`, and the return link is `doc-backlink`; mobile never collapses or hides them.
- Print: notes return after the paragraph, the back arrow hides, and the first-line indent stays.

Acceptance: at ≥1360px the left TOC and right notes appear together, and long notes push later content down without overlapping; below 1360px and on phones they fall after the paragraph; print clips nothing and indents correctly; keyboard Tab reaches a marker with a focus ring, Enter opens the note, and the back link returns; ref errors appear only at build time with a path.

## formula (TeX formulas)

The `formula` block accepts TeX only; the renderer typesets it into inline SVG with MathJax at build time. The output carries no math fonts and loads no scripts, works offline, follows body text color, and matches light and dark. Wide formulas scroll horizontally without breaking phones and shrink to page width in print, uncut.

Dependencies: MathJax (the `mathjax` and `@mathjax/mathjax-mhchem-font-extension` npm packages) installs with the base `npm install`; `formula` needs no extra system tools, so read `../a2page-render/references/install/node.md` only when dependencies are missing.

```json
{"type": "formula", "tex": "x = \\frac{-b \\pm \\sqrt{b^2-4ac}}{2a}", "caption": "Quadratic formula"}
```

- Math: standard TeX + AMS. For numbering, write `\tag{1}` in the TeX.
- Chemistry: write reactions with mhchem's `\ce{}` and units with `\pu{}`, e.g. `\ce{2H2 + O2 -> 2H2O}`, `\pu{298 K}`.
- Physics: common macros from LaTeX's `physics` package are built in — `\abs`, `\norm`, `\dd`, `\dv`, `\pdv`, `\vb`, `\va`, `\bra`, `\ket`, `\braket`, `\ev`; auto-sizing `\qty` is not implemented, so use `\left( \right)`.
- Do not put non-Latin text in formulas: `\text{…}` falls back to the viewer's system serif, so glyphs vary by machine; put explanations in `caption` or `text`.
- `text` blocks do not parse `$...$` inline math; formulas always get their own block.
- TeX errors (unknown commands, missing arguments) fail the build at `/blocks/<i>/tex`; return the message to the model to rewrite.
- Security: TeX's `html`, `require`, and `autoload` extensions are not loaded, and `\href`, `\style`, `\require` are rejected as unknown commands; the output SVG has no scripts or external links.
- Accessibility: each formula carries MathML for screen readers, while the visual SVG is marked `aria-hidden`.

Acceptance: check light, dark, phone, and print; every formula stays complete and readable; wide formulas scroll horizontally without breaking the page; the source has no math fonts or external scripts; a screen reader can read the MathML.

## diagram (Mermaid diagrams)

The `diagram` block accepts Mermaid text only; the renderer lays it out with pele into inline SVG at build time. The output has no scripts, no fonts, and makes no external requests; colors come from theme tokens, following light, dark, and print.

Dependencies: pele (an npm package) installs with the base `npm install`; `diagram` needs no extra system tools, so read `../a2page-render/references/install/node.md` only when dependencies are missing.

```json
{"type": "diagram", "source": "flowchart TD\n  A[Request] --> B{Validate}\n  B -->|Pass| C[Render]", "caption": "Build flow"}
```

- Recommended types: flowchart, sequence, class, state, ER, gantt, pie, mindmap, timeline, xychart. pele also supports journey, kanban, radar, quadrant, requirement, git, packet, sankey, treemap, and more; render any type you have not used before checking it.
- The syntax target is Mermaid 12.1, not full mermaid.js compatibility. A parse failure fails the build at `/blocks/<i>/source` with a line number and `^` indicator; return the message to the model to rewrite.
- Write full phrases in node labels; over-wide labels wrap automatically. No ellipses; force a line break with `<br/>`. Labels do not parse markdown (`**bold**` shows literally) or `$...$` formulas — use a `formula` block instead.
- Links and images are off at render time: `click` emits no `<a>` and `@{ img: ... }` emits no `<image>`, preventing the model from pulling external resources into a self-contained page.
- Width cap is 760px (same as chart). Diagrams wider than 560px scroll horizontally inside their frame on phones rather than shrinking to illegibility; print releases the width and scales to page width.
- Each diagram is about 2–10 KB. Split many diagrams into two smaller ones instead of cramming one; nodes hold one phrase, since long paths or identifiers widen the whole figure.
- For standalone `.mmd` files, terminal diagrams, or another theme, use the `gen-diagrams` skill; this skill only handles diagrams inside a page.

Acceptance: wide diagrams scroll horizontally inside their frame on phones; text and lines stay readable in light and dark; the output has no scripts, external URLs, or `javascript:`; parse errors appear only at build time, with line numbers.

## flow (stage cards)

`flow` lays a process out as a column of stages, each a tinted card: 1–4 side by side per row, joined by down arrows. Cards hold a title and 0–6 short lines. It suits "stage + components" content such as pipelines, layered architectures, and check gates, and matches the colored flow blocks common in chat.

```json
{"type": "flow", "title": "Build pipeline", "rows": [
  [{"title": "Build project", "points": ["Vite / React"]}],
  [{"title": "SEO check", "points": ["Lighthouse"]},
   {"title": "Performance check", "points": ["Lighthouse CI", "sitespeed.io"]}],
  [{"title": "Generate report", "points": ["Find issue → fix → retest"]}]
]}
```

- 1–4 cards per row, 2–7 rows; single-card rows center, multi-card rows left-align, and phones stack every row into one column.
- Card tints cycle through `--chart-1…6` in order; colors cannot be chosen. Tints show only on screen and become outlines in print.
- Division of labor with `diagram`: branches, loops, and cross-row links use Mermaid (`diagram`); sequential stages with several items each use `flow`, which is denser and does not scroll sideways on phones.

Acceptance: phones stack into one column; print turns tints into outlines; card text never overflows.

## toc (page-level, not a block)

```json
"toc": {"title": "Contents"}
```

- Automatically collects the page title (H1) and every `heading` (H2–H6, including those nested in cards), at every level, with no `depth` option and no entries to write.
- Heading anchors are generated in document order as `section-N`, with the page title as `page-title`, so non-ASCII and duplicate titles cannot collide.
- Responsive: at ≥1360px it is a sticky rail in the left margin beside the body (wider with the viewport, up to 260px; the text column stays centered and the TOC takes no body width), scrolling inside its rail when it exceeds viewport height, with the scroll end fading out via a background gradient.
- Below 1360px it is a left-edge spine (short dashes in TOC order, length showing level, the current section in the accent color) plus a push drawer: tap the spine or drag right on the page to shift everything right and reveal the full TOC at `min(300px, 82vw)`; when open, drag left, tap the seam spine, tap the body, or press Esc to close. The shift subtracts the centered layout's left margin so the body still aligns with the drawer's right edge on tablets.
- The drawer and the wide rail share one shell: when the list exceeds the viewport, both ends fade into the background, the scrollbar hides, and scrolling happens only inside the list.
- Scroll highlights the current section (`is-active` + `aria-current`); when an item crosses the list's 8px top/bottom padding, the list scrolls just enough to pin it to that side, leaving already-visible items alone rather than centering them; at the page bottom the last section highlights. The TOC script (`toc-script.eta`, about 250 lines, no dependencies) is emitted only when toc is on; the print header has a separate fixed script unrelated to the TOC.
- Drag is enabled for touch screens only; mouse and keyboard use clicks. A gesture starting inside a horizontally scrolling container (tables, code, plot/tikz/asy, formulas) or within 16px of the system's left edge is not captured.
- The drawer is `inert` while closed; the spine carries `aria-expanded` / `aria-controls`; opening from the keyboard moves focus into the drawer, and Esc closes it and returns focus to the spine.
- Hidden in print; when the page has no body headings, the whole TOC does not render (only the page title does not count).

Acceptance: at ≥1360px the left sticky rail appears (up to 260px wide); below 1360px the left spine appears, and clicking shifts the page right to reveal the drawer with the spine meeting the seam; H1–H6 all appear in the TOC and spine ticks; scroll highlighting follows, and a long TOC scrolls its active item into view; touch-drag right opens and left closes; mouse drag does nothing; horizontal scrolling in tables/plots is not hijacked; both themes and print behave.
