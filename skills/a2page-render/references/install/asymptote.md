# Asymptote installation and detection

Read this only when the `asy` / `latex` / `dvisvgm` check in the main SKILL.md fails. A page without an `asy` block needs no Asymptote.

## Detect

```bash
asy --version         # Asymptote 3.16
latex --version       # TeX Live / MacTeX
dvisvgm --version     # 3.2.1 or newer
```

All three must be present. Asymptote typesets labels with LaTeX and dvisvgm converts the DVI to SVG; without latex, asy reports `Cannot execute latex`, and without dvisvgm the conversion step fails.

## Install

| Platform | Command |
| --- | --- |
| macOS | `brew install asymptote texlive dvisvgm` |
| Debian / Ubuntu | `sudo apt install asymptote texlive-latex-base dvisvgm` |
| Fedora | `sudo dnf install asymptote texlive-latex dvisvgm` |
| Windows | Download the Windows installer from <https://asymptote.sourceforge.io/>; install TeX Live and dvisvgm separately per <https://tug.org/texlive/acquire-netinstall.html> |

Official sites: Asymptote <https://asymptote.sourceforge.io/>; TeX Live <https://tug.org/texlive/>; dvisvgm <https://dvisvgm.de/>.

TeX Live is a full distribution measured in gigabytes; install it only when generating physics vector figures. This skill is verified on Asymptote 3.16 + TeX Live 2026 + dvisvgm 3.6.

## Judge

- **All three dependencies together**: asy alone is not enough; labeled figures also need latex and dvisvgm.
- **Shares the TeX chain with tikz**: when a page has both `tikz` and `asy`, install the TeX part once, per `references/install/tex.md`.
- **Error map**:
  - `asy not found`: Asymptote is not installed or not on `PATH`.
  - `Cannot execute latex`: asy is present without TeX; install TeX Live and confirm `latex` is on `PATH`.
  - `asy produced no SVG`: dvisvgm or the TeX conversion failed; read the original error.
- **Version**: an older Asymptote or dvisvgm with a different output format fails to render; upgrade it.
