# Function plots (plot)

The `plot` block hands `y=f(x)` to gnuplot, which samples it into inline SVG at build time. The output carries no gnuplot, no scripts, and no font files; curve, axis, and grid colors are swapped for theme tokens at render time, following light, dark, and print. Axes cross at the origin by default, or fall back to a left/bottom border layout. The chart is a card: title on the left and legend on the right in the top bar, description on the left of the bottom bar; legend formulas go through the page's existing MathJax via `tex`.

Operate per this file when generating pages; read "Security boundary" fully before changing `../a2page-render/tools/plot.mjs` or the expression allowlist.

## Install and detect

Only when the page contains `plot`: run `gnuplot --version` first. With a version string, write the block directly and skip the install doc; when missing, read `../a2page-render/references/install/gnuplot.md` for per-system install commands and error mapping.

## Data contract

```json
{
  "type": "plot",
  "title": "Damped oscillation and envelope",
  "caption": "xmin/xmax set the domain; ymin/ymax are optional; label/tex feed the legend",
  "xmin": 0,
  "xmax": 10,
  "ymin": -1,
  "ymax": 1,
  "xlabel": "t",
  "ylabel": "y",
  "samples": 200,
  "series": [
    {"expr": "exp(-0.3*x)*sin(2*x)", "tex": "e^{-0.3t}\\sin(2t)"},
    {"expr": "exp(-0.3*x)", "label": "Envelope"}
  ]
}
```

| Field | Constraint |
| --- | --- |
| `xmin` / `xmax` | Required, finite numbers, `xmin < xmax`, absolute value ≤ 1e9 |
| `ymin` / `ymax` | Optional; omit both to autoscale, supply one and the other follows |
| `xlabel` / `ylabel` | Optional, ≤20 characters, plain text; non-Latin labels fall back to the viewer's system font |
| `axes` | Optional, `origin` (default; falls back to `border` when 0 is outside the range) or `border`, see "Axes" |
| `samples` | Optional, 50–2000, default 200; sample points per curve within the domain |
| `series` | 1–4 curves; `expr` required (≤200 characters); `label` is a plain-text legend (≤40 characters), `tex` a formula legend (≤300 characters, takes precedence over `label`) |
| `title` / `caption` | Optional; `title` goes into the SVG `<title>` and the card's top-left, `caption` into the bottom-left |

Runtime checks: `xmin >= xmax`, `ymin >= ymax`, an empty expression, or an axis label containing a newline or backslash fails the build, with the error at `/blocks/<i>`.

## Axes

Default `origin`: the x and y axes cross at `(0,0)` like a textbook figure; ticks hug the zero axes and no frame is drawn.

```json
{"type": "plot", "axes": "origin", "xmin": -1, "xmax": 5, "series": [{"expr": "x**2 - 4*x + 3"}]}
```

For a left/bottom border layout, write `"axes": "border"`. Colors, grid, and legend are unchanged; only axis and tick positions differ.

- This crossing-origin style with arrows and short ticks is only for 2D `y=f(x)`. 3D, polar, and parametric plots are not exposed; when added later, use `border` rather than applying this axis style.
- Defaults look at the range: use `origin` only when 0 lies strictly inside `xmin..xmax` (and inside the y range when given); otherwise use `border`, avoiding a first-quadrant plot whose ticks float without a frame.
- Writing `"axes": "origin"` explicitly with 0 outside an axis range pushes that axis's ticks back to the margin (y to the left, x to the bottom), still without a frame.
- The x axis omits the `0` label at the origin so the y axis does not run through the digit; the y axis keeps its `0`.
- In origin mode, solid arrowheads at the x axis's right end and the y axis's top mark the positive direction; they sit beyond the end tick and draw on top. Border mode draws no arrows.
- Origin-mode ticks are shorter (`scale 0.4`); border mode keeps gnuplot's default length.
- `xlabel`/`ylabel` stay at the plot margins (bottom, left) and do not follow the zero axes.
- Origin mode draws zero axes solid; border mode keeps the original dashed zero axes.

## Legend

The legend is not inside the plot; it stays on the right of the card's top bar, like a code block's title bar: `title` on the left, legend right-aligned; `caption` occupies the card's bottom bar, left-aligned. Each curve's short line matches `--chart-1..4`; curves without `label`/`tex` stay out of the legend.

- The whole plot card (top bar, plot area, bottom bar) has a fixed `#fafafa` (light) or `#0b0e14` (dark) background, the same as the title bar and independent of the theme ground; colored lines on a tinted ground are easily misread.
- `label`: plain text, HTML-escaped, no TeX.
- `tex`: rendered by the page's existing MathJax with the same safe configuration and glyph cache as `formula`; when present, `label` is ignored.
- TeX affects the legend only, never the gnuplot expression; expressions still use `expr`.
- A bad legend formula fails the build at `/blocks/<i>/series/<j>/tex` with its source.
- MathJax initializes only when `tex` appears; pages using `label` only pay no math-font cost.
- Glyph defs are shared page-wide, so multiple plots do not duplicate them; each formula legend adds about 2–4 KB.
- Legends wrap on phones; an overlong single formula scrolls horizontally instead of breaking the page.

## Expression rules

Only the variable `x`, numbers, spaces, and these characters are accepted:

```text
+ - * / % ** ( ) . ,
```

- Powers: `x**2`. gnuplot's `^` is bitwise XOR, so `x^2` yields a wrong result; the tool rejects it and asks for `**`.
- Modulo: `x % 3`
- Constants: `pi`; use `exp(1)` for Euler's number.
- Function names are case-sensitive and lowercase only (`sin(x)` works, `SIN(x)` is rejected); the function allowlist:

```text
abs acos acosh airy arg asin asinh atan atan2 atanh
besi0 besi1 besj0 besj1 besy0 besy1 cbrt cdawson ceil
cerf conj cos cosh erf erfc erfi exp expint faddeeva
floor gamma ibeta igamma imag int inverf invibeta
invigamma invnorm lambertw lgamma log log10 norm pi
real round sgn sin sinh sqrt tan tanh uigamma voigt zeta
```

Examples:

```text
sin(x)
exp(-x) * cos(5*x)
1 / (1 + exp(-x))
sqrt(abs(x))
x**2 / 4
atan2(sin(x), cos(x))
```

Rejected outright:

- Quotes, strings, `;`, newlines, `|`, `!`, `$`, `#`, `^`, square brackets, braces
- Functions and variables outside the allowlist: `system`, `getenv`, `rand`, `time`, `sprintf`, `t`, `u`, `v`
- gnuplot commands such as user-defined functions, inline data, `plot '<file>'`, and `load`

## Teaching examples

Secondary school: a quadratic. The interval must include both roots and the vertex, with headroom in `ymin`/`ymax`:

```json
{
  "type": "plot",
  "title": "Quadratic graph",
  "caption": "Opens upward, vertex (2, -1), roots x=1 and 3",
  "xmin": -1, "xmax": 5, "ymin": -2, "ymax": 8,
  "xlabel": "x", "ylabel": "y",
  "series": [{"expr": "x**2 - 4*x + 3", "tex": "y = x^2 - 4x + 3"}]
}
```

University: Taylor expansion. All three curves need the same range to show the approximation:

```json
{
  "type": "plot",
  "title": "sin x and its Taylor expansion",
  "caption": "Cubic and quintic polynomials approximate sin x near x=0; error grows with |x|",
  "xmin": -6.283, "xmax": 6.283, "ymin": -2, "ymax": 2,
  "xlabel": "x", "ylabel": "y",
  "series": [
    {"expr": "sin(x)", "tex": "\\sin x"},
    {"expr": "x - x**3/6", "tex": "x - \\frac{x^3}{6}"},
    {"expr": "x - x**3/6 + x**5/120", "tex": "x - \\frac{x^3}{6} + \\frac{x^5}{120}"}
  ]
}
```

Both use the default 200 samples. The school example shows opening, vertex, and roots; the university example shows the fit near the origin and divergence away from it. Both live in `../a2page-render/assets/gallery/data.json`; after template changes, regenerate and compare directly.

## Workflow

1. **Decide whether a plot is needed**: use it for functional relationships; when one formula conveys it and a curve adds no information, write only `formula`. Never add a second curve just to have two.
2. **Set the domain first**: write `xmin`/`xmax` for the interval where the function is meaningful and the reader cares; never default to `-10..10`. Asymptotes, periods, and the peak you want to show determine the sampling range.
3. **Write the block**: every extra curve needs a reason; typeset formula legends with `tex`, or name them with `label` (`Envelope`) rather than copying the expression. The legend sits top-right and `caption` bottom-left, neither covering the curves. Teaching figures use default `origin`; a fixed report frame uses `"axes": "border"`.
4. **Render**:

   ```bash
   node ../a2page-render/tools/render.mjs --data <file>
   ```

5. **Acceptance**:
   - Curve shapes are correct within the interval; peaks, roots, and asymptotes match hand calculations or known results
   - Legend formulas/text agree with `caption`; `xlabel`/`ylabel` name physical quantities or variables
   - Check light, dark, phone width, and print preview; plots scroll horizontally on phones and captions do not overflow
   - Page size stays within budget (a 2-curve, 200-sample plot is about 20–30 KB)
6. **Troubleshoot** with "Error map"; rerun after fixing; never swallow the error.

## Error map

| Error | Cause | Fix |
| --- | --- | --- |
| `gnuplot not found` | Not installed on the build machine | Install per `../a2page-render/references/install/gnuplot.md` and rerun |
| `an expression may contain only numbers, x, function names…` | Quotes, semicolons, non-Latin characters, or other symbols | Remove strings and commands, leaving only the math expression |
| `gnuplot parses ^ as bitwise XOR` | Power written as `x^2` | Change to `x**2` |
| `unsupported name "rand"` | Function not on the allowlist | Use an allowlisted function; for a genuinely new one, extend `../a2page-render/tools/plot.mjs` per "Extension" |
| `xmin must be less than xmax` | Reversed interval | Swap the two numbers |
| `axes must be origin…` | Wrong axis layout | Use `"origin"` or `"border"` |
| `Plot legend formula error` | Bad legend `tex` | Fix `tex` per the error; use plain `label` if typesetting is unnecessary |
| `gnuplot render failed` + `line N` | Expression syntax error (parentheses, operators) | Fix `expr` at the reported line |
| `SVG too large` | Too many curves or samples | Lower `samples`, drop `series`, or split into two plots |
| `failed to replace gnuplot sentinel colors` | gnuplot output format changed | Upgrade or downgrade gnuplot to 6.0, or update the replacement rules in `../a2page-render/tools/plot.mjs` |

## Render pipeline

```text
plot block in data.json
  → ../a2page-render/tools/plot.mjs validates fields and expressions
  → write a gnuplot script to a temp dir, run gnuplot -d (15s timeout)
  → plot.svg
  → strip the XML declaration/desc, add <title> and aria-label
  → replace rgb(204,0,n) sentinel colors with theme tokens; drop font-family; map black/white/gray to tokens
  → scan for scripts, event attributes, external URLs and references; fail above 512 KB
  → b-plot.eta wraps it as a card: title left and legend right on top, description left on the bottom; legend formulas typeset by MathJax
```

- gnuplot runs with `-d`, never reading the user's `~/.gnuplot`; the working directory is a fresh temp dir removed afterward.
- The canvas is a fixed 760×320; desktop scales to the content column, phones keep a 680px minimum width and scroll inside the frame, print scales to page width.
- With `axes: origin`, `set xtics axis`/`set ytics axis` moves ticks onto the zero axes, with `set arrow ... head filled` at the ends; when 0 is outside the range, gnuplot falls back to the margin.
- Origin-mode ticks shorten with `scale 0.4`; border mode keeps gnuplot's default length.
- `unset key`: the legend stays out of gnuplot. `label` is escaped by Eta as text; `tex` goes to `../a2page-render/tools/math.mjs` for inline SVG, sharing MathJax's glyph cache with `formula`.
- gnuplot's font size is fixed at 12px; the font family is removed so the page's `--font` applies, including system CJK fallbacks.
- Color sentinels: `1..4` map to `--chart-1..4`, `10/12` to `--muted`, `14` to `--text`, `11` to `--line`.

## Security boundary

Expressions are untrusted model output, and gnuplot has no safe mode, so the allowlist is the boundary:

- The character allowlist blocks quotes, command separators, newlines, and file paths, so `system()`, `load`, and `plot '<file>'` cannot be assembled.
- The identifier allowlist keeps only numeric functions plus `x` and `pi`; `rand`, `time`, `getenv`, and string functions are all rejected.
- The script is generated by this skill and the expression is only one argument to `plot`; `label`/`tex` never enter the gnuplot script, and `tex` uses the same MathJax safe configuration as `formula`.
- The subprocess has a 15-second timeout and bounded stdout/stderr; the SVG is rescanned for `<script>`, event attributes, and external `href`/`url()`, and any hit fails the build.
- Output is capped at 512 KB to keep pathological expressions from bloating the page.

Changing the allowlist, the script assembly, or the character set changes the security boundary: update this file and add a rejection test at the same time.

## Known limits

- Only Cartesian `y=f(x)` is drawn; log axes, parametric equations, polar coordinates, 3D, and subplots are not exposed. When truly needed, extend `../a2page-render/tools/plot.mjs` (with security tests) or use a dedicated chart library/static image.
- Crossing origin, end arrows, and short ticks are 2D-only; when adding 3D later, use the default `border` layout rather than this axis style.
- No symbolic math: compute extrema, roots, and derivatives yourself before choosing the interval.
- Asymptotes connect across samples (e.g. `tan(x)`, `1/x`); raising `samples` only softens the artifact, never guarantees separation. Split the domain into two segments or use a continuous function when necessary.
- The legend is fixed top-right of the card and cannot sit inside the plot; `caption` is fixed bottom-left. `tex` typesets formulas; `label` stays plain text.
- `xlabel`/`ylabel` stay at the plot margins; in origin mode they do not hug the zero axes.
- Sampling is uniform; narrow peaks and violent oscillations can be missed. Shrink `xmin`/`xmax` around the peak or raise `samples`.
- gnuplot's output color format is the precondition for sentinel replacement; after upgrading gnuplot, rerender the gallery to verify first.
- The figure is static SVG: no zoom, pan, or hover readouts; when interaction is required, this skill is not the tool.

## Extension and maintenance

- New curve styles or axis capabilities: change script generation in `../a2page-render/tools/plot.mjs` and `PlotBlock` in `../a2page/contracts/page.schema.json`, and update the example in `../a2page-render/assets/gallery/data.json`.
- Theme colors: change only `--chart-*`, `--text`, `--muted`, and `--line` in `themes/theme-*.css`; never rename tokens inside the SVG.
- Component styles: `.plot`, `.plot-head`, `.plot-scroll`, `.plot-legend`, `.plot-foot` in `../a2page-render/assets/scaffold/theme.css`, plus the phone and print media queries.
- After changes, follow `../a2page-render/references/maintaining.md` to regenerate the three theme galleries and two case pages; the `plot` example also regresses the gnuplot pipeline.
