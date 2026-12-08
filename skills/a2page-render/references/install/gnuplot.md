# gnuplot installation and detection

Read this only when `gnuplot --version` in the main SKILL.md fails. A page without a `plot` block needs no gnuplot.

## Detect

```bash
gnuplot --version
# gnuplot 6.0 patchlevel 6
```

## Install

| Platform | Command |
| --- | --- |
| macOS | `brew install gnuplot` |
| Debian / Ubuntu | `sudo apt install gnuplot` |
| Fedora | `sudo dnf install gnuplot` |
| Windows | Download the installer from <https://gnuplot.sourceforge.io>, add the `bin` directory to `PATH`, and open a new terminal |

Official site: <https://gnuplot.sourceforge.io> (downloads, documentation, and the `svg` terminal).

## Judge

- **Version**: the skill is verified on gnuplot 6.0.6 (Homebrew, with the `svg` terminal). Older versions whose `terminal svg` lacks `textcolor` or formats output differently will fail to render; upgrade gnuplot.
- **PATH**: `gnuplot --version` must run directly; on Windows, open a new terminal after installing, or the old environment variables will not include it.
- **Error map**:
  - `gnuplot not found`: not installed, or not on `PATH`.
  - `failed to replace gnuplot sentinel colors`: a gnuplot version difference; upgrade.
  - `gnuplot render failed`: read the original error after the colon; usually an expression or terminal capability issue.
