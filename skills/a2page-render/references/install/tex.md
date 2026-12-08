# TeX toolchain installation and detection (tikz)

Read this only when the `latex` / `dvisvgm` / `circuitikz` check in the main SKILL.md fails. A page without a `tikz` block needs no TeX toolchain.

## Detect

```bash
latex --version              # TeX Live
dvisvgm --version            # 3.2.1 or newer
kpsewhich circuitikz.sty     # should print a path
```

All three must be present. The `tikz` block typesets the body with LaTeX and converts the DVI to SVG with dvisvgm.

## Install

| Platform | Command |
| --- | --- |
| macOS | `brew install texlive dvisvgm` |
| Debian / Ubuntu | `sudo apt install texlive-latex-base texlive-pictures dvisvgm` |
| Fedora | `sudo dnf install texlive-scheme-full dvisvgm` |
| Windows | Download `install-tl-windows.exe` from <https://tug.org/texlive/acquire-netinstall.html> and install TeX Live; dvisvgm ships with the distribution |
| Existing TeX Live | `tlmgr install pgf circuitikz` |

A full TeX Live distribution includes pgf, circuitikz, and dvisvgm; Debian's minimal install needs `texlive-pictures` added.

Official sites: TeX Live <https://tug.org/texlive/>; dvisvgm <https://dvisvgm.de/>; CircuiTikZ <https://circuitikz.github.io/>.

## Judge

- **`kpsewhich` prints nothing**: TeX is present but the package is missing; run `tlmgr install pgf circuitikz`, or install `texlive-pictures` on Debian.
- **Windows**: TeX Live is a large install; open a new terminal after installing before checking `latex --version`.
- **Error map**:
  - `latex not found` / `dvisvgm not found`: the binary is not on `PATH`.
  - `TeX package circuitikz not found`: only the package is missing; install it as above.
  - `dvisvgm timed out`: the figure is too large or TeX hung; simplify `source` and retry.
