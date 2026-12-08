# Circuits and textbook figures (TikZ / CircuiTikZ)

The `tikz` block renders a TikZ body into inline SVG at build time, covering two kinds of textbook figures: circuits (the CircuiTikZ element library) and 2D mechanics (incline, pulley, rope, spring, force/velocity vectors, orthogonal decomposition). For computed coordinates, 3D, field lines, or geometric assertions, use `asy` (`asymptote.md`).

Operate per this file when generating pages; read "Security boundary" fully before changing `../a2page-render/tools/tikz.mjs` or the security boundary.

## Install and detect

Only when the page contains a `tikz` block: run `latex --version`, `dvisvgm --version`, and `kpsewhich circuitikz.sty` first. If all three print output, write the block directly and skip the install doc; if any is missing, read `../a2page-render/references/install/tex.md`.

## Data contract

```json
{
  "type": "tikz",
  "title": "Forces on an incline",
  "caption": "Incline angle θ=30°; weight mg points down, normal force N is perpendicular, friction f runs up the incline",
  "source": "\\coordinate (O) at (0,0);\n\\coordinate (T) at (30:5);\n\\draw (O)--(T)--({5*cos(30)},0)--cycle;"
}
```

| Field | Constraint |
| --- | --- |
| `source` | Required, 1–6000 characters; only the content inside `tikzpicture` |
| `title` | Optional, ≤80 characters; goes into the card's top bar and the SVG `aria-label` |
| `caption` | Optional, ≤200 characters; put prose explanations here |

The preamble is fixed and not model-written:

- Document class `standalone`, `border=2pt`
- Packages `amsmath`, `circuitikz`
- Libraries `calc`, `arrows.meta`, `positioning`, `angles`, `quotes`, `decorations.pathmorphing`, `decorations.markings`, `patterns`
- Global arrowhead `>=Latex`

`\documentclass`, `\usepackage`, `\usetikzlibrary`, `\input`, or `\write` in the source fails the build immediately. If a needed library is not listed above, change the preamble in `../a2page-render/tools/tikz.mjs`; the model cannot load it itself.

## Source style

### Coordinates, vectors, labels

```tex
\coordinate (O) at (0,0);
\coordinate (C) at ($(30:2.2)+(120:0.35)$);   % polar + offset, needs calc
\draw[->] (C) -- ++(-90:1.6) node[below] {$mg$};   % relative: 1.6 below C
\draw[->] (C) -- ++(30:1.2) node[above right] {$f$};
\draw[->,dashed] (C) -- ++(210:0.8) node[below left] {$mg\sin\theta$};
\draw[dashed] ($(C)+(210:0.8)$) -- ++(300:1.386);
\draw (O) ++(0:1) arc (0:30:1);
\node at (15:1.25) {$\theta$};
```

- Mix absolute coordinates, polar `(30:5)`, and relative `++(angle:length)`; `$(A)!0.5!(B)$` gives the midpoint.
- Draw vectors with `->`, `<->`, `-{Latex}`; distinguish construction lines with `dashed` and `line width=1.2pt`.
- Compute key points before writing: N perpendicular to the incline uses `a+90`, friction along it uses `a`, and gravity is always `-90`.
- Use `\foreach` for evenly spaced field lines or repeated arrows; keep complex formulas out of loops by precomputing coordinates.

### Labels

- Labels carry TeX math only: `$mg$`, `$\theta$`, `$\vec{F}$`, `$\frac{1}{2}$`.
- No non-Latin text in labels: the TeX setup has no CJK fonts, so glyphs drop or the build errors. Put prose explanations in `caption`.
- Position with `node[below]`, `node[above left]`; when a label overlaps a line, move the label first, then the coordinates; do not cover it with `fill=white`.
- Keep one font size per figure; do not fix layout with `\tiny` or `\Huge`.

### Circuits (CircuiTikZ)

```tex
\draw (0,0) to[battery1, l=$E$] (0,3)
  to[switch, l=$S$] (2,3)
  to[R=$R_1$] (4,3)
  -- (9,3)
  to[rmeter, t=A] (9,0)
  -- (0,0);
\draw (5,3) to[R] (5,0);
\node[left] at (4.7,1.5) {$R_2$};
\draw (6.5,3) to[rmeter, t=V] (6.5,0);
\draw (7.5,3) to[C, l=$C$] (7.5,0);
```

| Element | Syntax |
| --- | --- |
| Battery | `to[battery1, l=$E$]` |
| Switch | `to[switch, l=$S$]` |
| Resistor | `to[R=$R_1$]` |
| Capacitor | `to[C=$C$]` |
| Inductor | `to[L=$L$]` |
| Diode | `to[D*=$D$]` |
| AC voltage source | `to[sV, l=$u$]` |
| Ammeter | `to[rmeter, t=A]` |
| Voltmeter | `to[rmeter, t=V]` |

- Meters use `rmeter, t=A` / `rmeter, t=V`: an upright letter inside a circle, the textbook convention. `ammeter` / `voltmeter` carry a needle symbol and are not used.
- The ammeter goes in series in the main circuit; the voltmeter in parallel across the measured element. Draw the voltmeter branch as `(x,3) to[rmeter, t=V] (x,0)`, connected at nodes at both ends.
- `--` is a wire; two branches leaving the same node are in parallel, with no extra node names needed.
- Space parallel branches at least 1.5 coordinate units apart; when automatic labels collide, place them by hand with `\node[left/right] at ...`.
- Transistors use nodes, not `to`:

```tex
\draw (0,0) node[npn](Q) {};
\draw (Q.B) -- ++(-1,0) node[left] {$B$};
\draw (Q.C) -- ++(0,1) node[above] {$C$};
\draw (Q.E) -- ++(0,-1) node[below] {$E$};
```

Switch `npn` to `pnp` for PNP; pin anchors are always `B`, `C`, `E`.

### Springs and pulleys

```tex
\draw[decorate, decoration={coil, aspect=0.5, segment length=5pt, amplitude=5pt}]
  (0.5,4.2) -- (0.5,2.6);
\draw (0,4.8) circle (0.5);
\draw (0.5,4.8) arc (0:180:0.5);
```

Springs use `decorations.pathmorphing`'s `coil`; a fixed pulley is a circle with a dot, and the rope is an `arc` plus two vertical segments. Do not hand-draw zigzag paths.

## Teaching examples

Only `source` bodies follow; add `title` and `caption` per the data contract.

### Forces on an incline with orthogonal decomposition

```tex
\coordinate (O) at (0,0);
\coordinate (T) at (30:5);
\coordinate (B) at ({5*cos(30)},0);
\draw (O)--(T)--(B)--cycle;
\coordinate (C) at ($(30:2.2)+(120:0.35)$);
\draw[rotate around={30:(C)}] ($(C)+(-0.3,-0.2)$) rectangle ($(C)+(0.3,0.2)$);
\draw[->] (C) -- ++(-90:1.6) node[below] {$mg$};
\draw[->] (C) -- ++(120:1.2) node[above left] {$N$};
\draw[->] (C) -- ++(30:1.2) node[above right] {$f$};
\draw[->,dashed] (C) -- ++(210:0.8) node[below left] {$mg\sin\theta$};
\draw[->,dashed] (C) -- ++(300:1.386) node[below right] {$mg\cos\theta$};
\draw[dashed] ($(C)+(210:0.8)$) -- ++(300:1.386);
\draw[dashed] ($(C)+(300:1.386)$) -- ++(210:0.8);
\draw (O) ++(0:1) arc (0:30:1);
\node at (15:1.25) {$\theta$};
```

Acceptance: all three solid arrows start at the block's center; N is perpendicular to the incline, f parallel, mg vertical; the two dashed components close head to tail; θ is marked between incline and horizontal. Copy the same `\draw[->] (C) -- ++(angle:length) node[...] {$v$}` pattern for velocity and acceleration vectors.

### Fixed pulley and spring

```tex
\draw[thick] (-1.5,5.5)--(1.5,5.5);
\draw (0,5.5)--(0,5.3);
\draw (0,4.8) circle (0.5);
\fill (0,4.8) circle (1.2pt);
\draw (0.5,4.8) arc (0:180:0.5);
\draw (-0.5,4.8)--(-0.5,3.6);
\draw (0.5,4.8)--(0.5,4.2);
\draw (-0.85,3.1) rectangle (-0.15,3.6);
\node at (-0.5,3.35) {$m$};
\draw[decorate,decoration={coil,aspect=0.5,segment length=5pt,amplitude=5pt}] (0.5,4.2)--(0.5,2.6);
\node at (0.85,3.4) {$k$};
\draw[thick] (-1,2.4)--(1.5,2.4);
```

Acceptance: rope and pulley meet at the tangent point, both ends vertical; the block hangs from the rope end, and the spring joins rope to ground; spring length agrees with the constant-rope-length constraint.

### Series, parallel, and meters

```tex
\draw (0,0) to[battery1, l=$E$] (0,3)
  to[switch, l=$S$] (2,3)
  to[R=$R_1$] (4,3)
  -- (9,3)
  to[rmeter, t=A] (9,0)
  -- (0,0);
\draw (5,3) to[R] (5,0);
\node[left] at (4.7,1.5) {$R_2$};
\draw (6.5,3) to[rmeter, t=V] (6.5,0);
\draw (7.5,3) to[C, l=$C$] (7.5,0);
```

Acceptance: the ammeter is in the main circuit, and the voltmeter parallels the R2/C group; all branches connect to the same nodes at top and bottom; R1 precedes the parallel group, so the voltmeter does not measure R1.

### AC and diode

```tex
\draw (0,0) to[sV, l=$u$] (0,3)
  to[L=$L$] (3,3)
  to[D*=$D$] (5.5,3)
  to[R=$R$] (8,3)
  -- (8,0) -- (0,0);
```

Acceptance: the diode arrow points right and conducts on the positive half-cycle; source, inductor, diode, and resistor form one series loop; the diode is not reversed.

## Division of labor with asy

| Scenario | Use |
| --- | --- |
| Series/parallel, AC, battery/resistor/capacitor/inductor/diode/transistor, meter experiments | `tikz` (CircuiTikZ) |
| Textbook 2D forces, pulleys, ropes, springs, orthogonal decomposition, velocity/acceleration vectors | `tikz` |
| Formulas computing many coordinates, 3D, electric/magnetic field lines, trajectory integration | `asy` |
| Ray diagrams needing intersections, geometric invariants checked with `assert` | `asy` |

A page can mix both: circuits and force diagrams in `tikz`, complex field lines in `asy`. Never hand a circuit to Asymptote for consistency: it has no circuit primitives, and every symbol would be hand-drawn.

## Acceptance

- Geometry: every force/velocity/acceleration vector starts at the correct point; N⊥incline, f∥incline, mg vertical; orthogonal components close head to tail
- Circuits: nodes connect, with no dangling wires; ammeter in series, voltmeter in parallel; battery polarity and diode direction correct
- Labels: no overlaps, no non-Latin text; math symbols match the problem statement
- Theme: check light and dark once each; wide figures scroll horizontally inside their frame on phones and are not clipped in print
- Build: exit code 0; output contains no `<script src`, `<link rel="stylesheet"`, or `url(http`
- After changing `source`, rerun the build and go through the four checks above; TikZ has no `assert`, so geometry relies on coordinate checks and visual inspection

## Error map

| Error | Cause | Fix |
| --- | --- | --- |
| `latex not found` / `dvisvgm not found` | The build machine lacks the TeX chain | Install per `../a2page-render/references/install/tex.md` and rerun |
| `TeX package circuitikz not found` | A minimal TeX install lacks the package | `tlmgr install circuitikz` or install `texlive-pictures` |
| `body.tex:N: Undefined control sequence` | Command or library not preloaded; typo | Fix at the line; libraries come only from the fixed preamble |
| `body.tex:N: Missing $ inserted` | A math command in text mode | Wrap the label in `$...$` |
| `No shape named 'C'` | A coordinate is undefined or defined later | `\coordinate` first, then reference it |
| `! Dimension too large` | Coordinates or loops too large | Shrink coordinates and loop counts |
| `\input is not allowed` | Source touches file or system commands | Remove file I/O, package loading, and `\input` |
| `LaTeX render failed` with no line | Environment or semicolon error | Read the first line after `!`; reduce to a minimal compilable figure, then add back |

## Security boundary

`source` is untrusted input. A fixed preamble prevents the model from changing the document class or loading packages/libraries; the source is written into a temp dir only as the `tikzpicture` body. TeX is Turing-complete, so the regex denylist is defence in depth only; the real boundary is:

- Temp dir plus `HOME`/`TMPDIR` pointing at it, with `openin_any=p`, `openout_any=p`
- `shell_escape=f` disables `\write18`; proxy variables point at a closed port
- On macOS, `sandbox-exec` confines latex and dvisvgm to the temp dir and toolchain directories, with the network off
- Output SVG passes a tag allowlist, then a scan for scripts, event attributes, and external references; each figure is capped at 512 KB

On platforms without `sandbox-exec` (Linux, Windows), `tikz` is enabled only for trusted sources, and rendering prints a warning.

## Changing this block

- Renderer: `../a2page-render/tools/tikz.mjs`; shared sandbox, environment, and SVG sanitizing live in `../a2page-render/tools/svg-figure.mjs`
- Contract: `TikzBlock` in `../a2page/contracts/page.schema.json`
- Templates and styles: `../a2page-render/assets/scaffold/components/b-tikz.eta`; the `.tikz` family in `../a2page-render/assets/scaffold/theme.css`, plus the phone and print media queries
- After changes, run the regression in `../a2page-render/references/maintaining.md`; cover at least one force diagram, one circuit, and one mixed page
