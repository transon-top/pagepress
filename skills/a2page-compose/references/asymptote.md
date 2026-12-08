# Vector figures (Asymptote)

The `asy` block hands a small Asymptote program to `asy`, which draws it into inline SVG at build time. The output carries no Asymptote, TeX, scripts, or fonts; default black lines and text become body ink, following light, dark, and print. It fills the gap left by `plot`, `diagram`, and `chart`: force analysis, ray optics, electric/magnetic field lines, and geometric schematics — freely placed lines, arrows, and math labels.

Prefer `tikz` (`tikz.md`) for circuits and textbook 2D mechanics figures; this file is for figures that need computed coordinates, 3D, field lines, or geometric assertions.

Operate per this file when generating pages; read "Security boundary" fully before changing `../a2page-render/tools/asy.mjs` or the security boundary.

## Install and detect

Only when the page contains an `asy` block: run `asy --version`, `latex --version`, and `dvisvgm --version` first. If all three print versions, write the block directly and skip the install doc; if any is missing, read `../a2page-render/references/install/asymptote.md`.

## Data contract

```json
{
  "type": "asy",
  "title": "Forces on an incline",
  "caption": "Incline and weight arrow; the full force diagram is in the teaching example below",
  "source": "size(8cm, 0);\nreal a = 30;\npair T = 5*dir(a);\ndraw((0,0)--T--(5*cos(a),0)--cycle);\npair C = 2.4*dir(a) + 0.25*dir(a+90);\ndraw(C--(C+1.6*dir(-90)), Arrow);\nlabel(\"$mg$\", C+1.6*dir(-90), dir(-90));"
}
```

| Field | Constraint |
| --- | --- |
| `source` | Required, 1–6000 characters; Asymptote source, executed at build time |
| `title` | Optional, ≤80 characters; goes into the card's top-left and the SVG `aria-label` |
| `caption` | Optional, ≤200 characters; placed at the card's bottom-left; put prose explanations here |

Runtime checks: an empty or overlong `source`, or any file/system identifier such as `system`/`getenv`/`input`/`write`, fails the build at `/blocks/<i>/source`.

## Source style

Asymptote preloads `plain`, so `draw`, `fill`, `path`, `Arrow`, `label`, and `size` are available without `import`. Only 2D is supported.

### Size

```asy
size(8cm, 0);   // 8cm wide, height follows content; size(0, 5cm) fixes height
```

Figures display at their own width: desktop fills the content column at most, phones keep the original size and scroll horizontally, print scales to page width. Widths of 6–12cm work well; much wider figures make text look small.

### Primitives

| Syntax | Effect |
| --- | --- |
| `(0,0)--(1,1)` | Straight segment |
| `(0,0)..(1,1)..cycle` | Smooth curve |
| `draw(p)` / `draw(p, blue)` / `draw(p, dashed)` | Stroke |
| `fill(p, gray)`, `filldraw(p)` | Fill / fill and stroke |
| `draw(p, Arrow)` | Arrow at the end; `MidArrow` at the midpoint, `Arrow(Relative(0.7))` at a position |
| `dot(z)`, `circle(z, r)` | Dot and circle |
| `box(a, b)`, `unitcircle`, `rotate(a)`, `shift(z)`, `scale(sx, sy)` | Shapes and transforms |
| `dir(angle)` | Unit vector; the most common way to place arrows in physics figures |

### Labels

```asy
label("$N$", z, dir(a+90));   // math typeset by LaTeX
label("$F'$", z, E);
```

- Labels carry LaTeX math: `$mg$`, `$\theta$`, `$\vec{F}$`, `$\frac{1}{2}$`.
- No non-Latin text in labels: the TeX setup has no CJK fonts, so glyphs drop or the build errors. Put prose explanations in `caption`.
- The argument after the position is the label direction: `N`, `S`, `E`, `W`, or `dir(angle)`.
- Keep labels off the lines: compute coordinates first, and leave 0.2–0.4 of separation when needed.

### Colors

- Default black (`#000000`) maps to `var(--text)` and white (`#ffffff`) to `var(--surface)`, following light and dark.
- Other colors are fixed values: `gray`, `red`, `blue`, `rgb("#1f6feb")`. Choose mid-tone colors; avoid extremes other than pure black and white.
- Check light and dark before delivery; when a line is too dark on the dark ground, use a lighter shade.

### Common structures

```asy
// Arrow from A to B, label outside the arrow
pair A = (0,0), B = (2,1);
draw(A--B, Arrow);
label("$F$", B, dir(27));

// Loop for field lines
for(real y = -1.5; y <= 1.5; y += 0.5)
  draw((0,y)--(4,y), MidArrow);

// Place a shape on an incline
pair C = 2.4*dir(30) + 0.25*dir(120);
draw(shift(C)*rotate(30)*box((-0.3,-0.2),(0.3,0.2)));
```

## Teaching examples

### Force analysis (incline)

```json
{
  "type": "asy",
  "title": "Forces on an incline",
  "caption": "Incline angle θ=30°; weight mg points down, normal force N is perpendicular to the incline, friction f runs up the incline",
  "source": "size(8cm, 0);\nreal a = 30;\npair O = (0,0);\npair T = 5*dir(a);\npair B = (5*cos(a), 0);\ndraw(O--T--B--cycle);\npair M = 0.55*T;\npair C = M + 0.25*dir(a+90);\ndraw(shift(C)*rotate(a)*box((-0.3,-0.2),(0.3,0.2)), linewidth(0.8));\npair g = C + 1.6*dir(-90);\npair n = C + 1.2*dir(a+90);\npair f = C + 1.2*dir(a);\ndraw(C--g, Arrow);\nlabel(\"$mg$\", g, dir(-90));\ndraw(C--n, Arrow);\nlabel(\"$N$\", n, dir(a+90));\ndraw(C--f, Arrow);\nlabel(\"$f$\", f, dir(a));\nlabel(\"$\\theta$\", 0.9*dir(a/2));"
}
```

Acceptance: all three arrows start at the block's center; N is perpendicular to the incline, f parallel, mg vertical; θ is marked between incline and horizontal.

### Convex lens imaging

```json
{
  "type": "asy",
  "title": "Convex lens imaging",
  "caption": "Object distance u=1.5f, image distance v=3f; a ray parallel to the axis passes through F', a ray through the optical center is undeviated, and a ray through F leaves parallel to the axis",
  "source": "size(10cm, 0);\n// Thin lens: 1/f = 1/u + 1/v; image height = -h*v/u\nreal f = 2, u = 3, h = 1.2;\nreal v = 1/(1/f - 1/u);\npair O = (0,0), I = (v, -h*v/u);\nassert(abs(f*(I.y-h) + h*I.x) < 1e-6, \"parallel ray misses F'\");\ndraw((-6,0)--(6,0), gray);\n// Half-aperture 2.8 must cover the tallest incident ray at 2.4\ndraw(scale(0.12, 2.8)*unitcircle);\ndot((-f,0));\ndot((f,0));\nlabel(\"$F$\", (-f,-0.2), S);\nlabel(\"$F'$\", (f,-0.2), S);\ndraw((-u,0)--(-u,h), linewidth(1.2), Arrow);\nlabel(\"$h$\", (-u,h), W);\ndraw((-u,h)--(0,h)--I, Arrow);\ndraw((-u,h)--O--I, Arrow);\ndraw((-u,h)--(0,-h*v/u)--I, Arrow);\ndraw((v,0)--I, dashed);\nlabel(\"$h'$\", I, E);"
}
```

Acceptance: three rays meet at the computed image point; the image is inverted and twice the size; F and F' are symmetric about the lens. The half-aperture 2.8 exceeds the outermost incident height 2.4, so every ray bends inside the lens.

### Parallel-plate field

```json
{
  "type": "asy",
  "title": "Parallel-plate field",
  "caption": "Left plate positive, right plate negative; field lines between the plates run from positive to negative",
  "source": "size(8cm, 0);\ndraw((0,-2)--(0,2), linewidth(1.2));\ndraw((4,-2)--(4,2), linewidth(1.2));\nlabel(\"$+$\", (0,2.2), N);\nlabel(\"$-$\", (4,2.2), N);\nfor(real y = -1.5; y <= 1.5; y += 0.5)\n  draw((0,y)--(4,y), MidArrow);"
}
```

Acceptance: field lines are perpendicular to the plates, directed from positive to negative, evenly spaced; edge effects are not drawn (uniform-field approximation).

### Field around a straight wire

```json
{
  "type": "asy",
  "title": "Field around a straight wire",
  "caption": "Current points out of the page; field lines are concentric circles centered on the wire, directed by the right-hand rule",
  "source": "size(6cm, 0);\ndot((0,0));\nlabel(\"$I$\", 0.2*dir(-135), dir(-135));\nfor(int i = 1; i <= 3; ++i)\n  draw(scale(i)*unitcircle, Arrow(Relative(0.2)));"
}
```

Acceptance: three concentric circles; arrows run counterclockwise (current out of the page, right-hand rule); the current mark sits outside the center.

### Exam problem: parallel-plate deflection (2019 National Paper II, Q24)

Source: [2019 National Paper II science, Q24](http://m.1010jiajiao.com/gzwl/shiti_id_a501dce68c5aca77a58cc2f441a438d9). Plates P and Q are both at potential φ (φ>0), and G is a grounded metal mesh between them; a particle enters horizontally at height h above G's left end. The figure draws the trajectory for the shortest plate L=2l in part (2).

```json
{
  "type": "asy",
  "title": "Exam problem: parallel-plate deflection",
  "caption": "Redrawn from 2019 National Paper II, Q24: P and Q at potential φ with G grounded; E points down between P and G, up between G and Q; a particle enters at v₀ at height h above G's left end. The curve is the shortest-plate L=2l trajectory from part (2), exiting at height h above G.",
  "source": "size(11cm, 0);\nreal h = 0.8, d = 4, l = 3;\nreal L = 2*l;\nassert(abs(-2*h*(L-l)/l + h*((L-l)/l)^2 + h) < 1e-9, \"exit is not h below G\");\n// Upper half: E points down; lower half: E points up; the particle is positive\nfor(real x = 0.8; x < L; x += 1.4) {\n  draw((x, d/2-0.15)--(x, 0.25), gray(0.55), Arrow);\n  draw((x, -d/2+0.15)--(x, -0.25), gray(0.55), Arrow);\n}\ndraw((0, d/2)--(L, d/2), linewidth(1.2));\ndraw((0, -d/2)--(L, -d/2), linewidth(1.2));\ndraw((0, 0)--(L, 0), dashed);\nlabel(\"$P$\", (-0.2, d/2), W);\nlabel(\"$G$\", (-0.2, 0), W);\nlabel(\"$Q$\", (-0.2, -d/2), W);\ndraw((-0.7, 0)--(-0.7, h), Arrows);\nlabel(\"$h$\", (-0.85, h/2), W);\ndraw((L+0.5, -d/2)--(L+0.5, d/2), Arrows);\nlabel(\"$d$\", (L+0.65, 0), E);\ndraw((-0.5, h)--(0.4, h), Arrow);\nlabel(\"$v_0$\", (-0.05, h+0.18), N);\ndot((0, h));\n// Shortest plate L=2l: the two parabola segments meet at G with zero vertical exit velocity\nguide top = (0, h);\nfor(int i = 1; i <= 60; ++i) {\n  real x = l*i/60;\n  top = top..(x, h - h*(x/l)^2);\n}\ndraw(top, linewidth(1.1), MidArrow);\nguide bottom = (l, 0);\nfor(int i = 1; i <= 60; ++i) {\n  real x = l + l*i/60;\n  bottom = bottom..(x, -2*h*(x-l)/l + h*((x-l)/l)^2);\n}\ndraw(bottom, linewidth(1.1), MidArrow);\ndot((L, -h));"
}
```

Acceptance: P and Q are separated by d with G at the midpoint; E points down in the upper half and up in the lower half; the two parabola segments meet at G with continuous slope, zero vertical exit velocity, and the exit point h above G; the shortest plate is L=2l.

These examples also live in `../a2page-render/assets/gallery/data.json`; after template or `../a2page-render/tools/asy.mjs` changes, regenerate and compare directly.

## Accuracy and acceptance

When redrawing from a description, exam problem, or screenshot, work in three steps: read the figure → set coordinates → reconcile. On the Asymptote side, keep these:

- Key points come from formulas or constructions; lens apertures and plate lengths cover every ray and force application point
- Pin key invariants with `assert`, for example three collinear points through the optical center:

```asy
pair A = (-3,1.2), B = (0,0), C = (6,-2.4);
assert(abs((B.x-A.x)*(C.y-A.y) - (B.y-A.y)*(C.x-A.x)) < 1e-6, "points not collinear");
```

- Check light and dark once each; labels do not cross lines or leave the frame; phones and print do not clip
- After changing `source`, rerun the build and reconcile once more

## References

These resources are not bundled; only their methods are borrowed:

- [make-textbook-figure](https://github.com/lingxiaobc/claude_code_template/tree/main/.claude/skills/make-textbook-figure): the closest reference; accuracy constraints, label rules, and post-render inspection for textbook black-and-white figures
- [feynman-diagram](https://github.com/ammelsayed/feynman_diagram_drawing_skills): physical correctness first, rerender and recheck on every change
- [Asymptote Diagram Prompts](https://rajeshphy.github.io/asymptote-physics-diagram-prompts/), [AI-Editable Physics Figures](https://rajeshphy.github.io/ai-editable-physics-figures/): prompt patterns for mathematically correct geometry, vector arrows, dashed construction lines, and LaTeX labels
- [Asymptote official tutorial](https://asymptote.sourceforge.io/asymptote_tutorial.pdf): the difference between `size` and `unitsize`, 3D projection and labeling
- [physics.asy](https://villate.org/software/physics/physics_manual.pdf): `vector()`, `fieldline()`, and other physics primitives; install the module separately when needed

## Error map

| Error | Cause | Fix |
| --- | --- | --- |
| `asy not found` / `latex not found` / `dvisvgm not found` | The build machine lacks a dependency | Install per `../a2page-render/references/install/asymptote.md` and rerun |
| `Cannot execute latex` | asy present without TeX | Install TeX Live / MacTeX and confirm `latex` is on `PATH`, per `../a2page-render/references/install/asymptote.md` |
| `asy render failed` + `line N` | Source syntax or type error | Fix at the line; run `asy -p figure.asy` first for a parse-only check |
| `assert FAILED` | The geometric self-check failed | Inspect collinearity, intersections, or formulas per the message |
| `asy timed out (30s)` | Too many loops or too complex a path | Reduce loop counts and simplify curves |
| `"write" is not allowed` | Source touches files or system calls | Remove file I/O, environment access, and command execution |
| `disallowed tag` | A `\special` injected markup into a label | Use ordinary TeX math commands only; no `\special` |
| `external reference` | Points at an external image or link | Remove `graphic()` and external URLs |
| `SVG too large` | Too many lines or glyphs | Split into two figures, or reduce loops and labels |
| Missing glyphs or garbled labels | Non-Latin text in a label | Move prose into `caption`; labels use math only |

## Render pipeline

```text
asy block in data.json
  → ../a2page-render/tools/asy.mjs checks source length and forbidden identifiers
  → write figure.asy to a temp dir and run in a stripped environment (HOME=temp dir):
    asy -safe -noglobalread -f svg -tex latex -o out figure.asy
  → on macOS, sandbox-exec wraps the whole chain (temp dir and toolchain only; network off)
  → asy calls latex for labels and dvisvgm for SVG (30s timeout)
  → slice out <svg>, strip comments, check against the tag allowlist
  → prefix every id with the block index so multiple figures on one page do not collide
  → black to var(--text), white to var(--surface)
  → scan for scripts, event attributes, external URLs/href/url(); fail above 512 KB
  → b-asy.eta wraps it as a card: title on top, description at the bottom
```

- Figures display at their own width: `.asy-scroll` scales to the column on desktop, scrolls horizontally on phones, and scales to page width in print.
- Glyphs become paths via dvisvgm (`-n`), so the page loads no fonts; text is not selectable or searchable.
- Labels are typeset by LaTeX and differ slightly from `formula`'s MathJax glyphs; use `formula` blocks for formal derivations.

## Security boundary

Asymptote is a full programming language with no gnuplot-style expression allowlist. Model-authored `source` is untrusted input, and the boundary rests on these layers:

- **Interpreter**: `-safe` disables `system()`; `-noglobalread` confines `input()` to the temp dir; `globalwrite` is off by default, and any file writing lands only in the temp dir.
- **Sandbox (macOS)**: `sandbox-exec` wraps asy and its children. Reads are limited to the temp dir, Homebrew / MacTeX / system directories; writes to the temp dir; network off. `\input` and `\includegraphics` in TeX labels cannot read user files even if they bypass TeX-level limits.
- **Environment**: children get a minimal environment. `HOME` and `TMPDIR` point at the temp dir (no `~/.asy/config.asy`, no user TeX config), `shell_escape=f` disables `\write18`, proxy variables point at a closed port, and `input()` cannot fetch network content. dvisvgm must handle Asymptote's `dvisvgm:raw` specials, so specials cannot be disabled wholesale; `ps:` in labels is covered by the sandbox.
- **Source denylist**: `system`, `getenv`, `setenv`, `input`, `output`, `write`, `file`, `delete`, `rename`, `mktemp`, `stdin`, `stdout`, `_eval` are rejected outright. It stops naive spellings only and does not replace the layers above.
- **Output**: the SVG allows a fixed tag set (`svg`, `g`, `path`, `use`, `defs`, gradients, clipping, etc.); `script`, `style`, `a`, `image`, `foreignObject`, animation, or event attributes fail the build. Post-processing requires exactly one `</svg>`; external URLs and non-internal `href`/`url()` are rejected; output is capped at 512 KB.

Since TeX Live 2026, `openin_any` is a no-op, so the TeX layer cannot stop `\input{/etc/passwd}`; macOS relies on `sandbox-exec`. Platforms without `sandbox-exec` (Linux, Windows) currently rely only on interpreter flags, a stripped environment, and the source denylist, which cannot stop a carefully constructed TeX file read: **enable asy only for trusted sources on those platforms**. Do not loosen the tag allowlist, drop `-safe`, or remove the sandbox for convenience; those changes alter the security boundary and require updating this file plus a rejection test.

## Known limits

- Requires Asymptote + TeX Live + dvisvgm, a large installation; machines without TeX cannot use `asy`.
- Filesystem isolation exists only through macOS `sandbox-exec`; Linux / Windows print a warning and treat asy source as trusted input.
- 2D only; 3D, animation, external images (`graphic()`), and font embedding are not exposed.
- Labels are typeset by LaTeX, so non-Latin text is unavailable; put page-level prose in `caption` or body text.
- Glyphs are paths: not selectable, searchable, or copyable; write a `text` block when accessible text is needed.
- Only black and white are mapped automatically; other colors are fixed in the source, and dark-mode readability needs human review.
- The figure is static SVG: no zoom, pan, or hover readouts; when interaction is needed, this skill is not the tool.
- Complex figures slow the build; the 30-second timeout is a hard cap.

## Extension and maintenance

- New capabilities: change arguments, allowlists, and post-processing in `../a2page-render/tools/asy.mjs`, and update `AsyBlock` in `../a2page/contracts/page.schema.json`.
- Component styles: `.asy`, `.asy-head`, `.asy-scroll`, `.asy-foot` in `../a2page-render/assets/scaffold/theme.css`, plus the phone and print media queries.
- Template: `../a2page-render/assets/scaffold/components/b-asy.eta`.
- After changes, regenerate the three theme galleries per `../a2page-render/references/maintaining.md`; the `asy` example also regresses the Asymptote pipeline (the build machine needs asy, latex, and dvisvgm).
