# Node.js and npm dependencies

Read this only when `node --version` or `npm ls` in the main SKILL.md fails. Skip it when everything is installed.

## Detect

```bash
node --version                                  # needs v24 or higher
cd <skill dir>/tools && npm ls --depth=0
```

A healthy `npm ls` lists eta, ajv, ajv-formats, highlight.js, mathjax, `@mathjax/mathjax-mhchem-font-extension`, and pele; `UNMET DEPENDENCY` or `missing` means the install is incomplete.

## Install

1. Install Node.js 24+: download the installer for your system from <https://nodejs.org/en/download>. On macOS, `brew install node` also works; on Windows, use the official `.msi`; on Debian / Ubuntu, use the NodeSource repository or the official binary. The version is pinned in `tools/.node-version` (24).
2. Install the npm dependencies:

```bash
cd <skill dir>/tools && npm install
```

Dependencies land in `tools/node_modules`, not globally, and need no admin rights. The commands are identical on macOS / Linux / Windows and run in PowerShell, cmd, and Git Bash.

## Judge

- `node --version` below 24: upgrade Node first. `npm install` may succeed, but rendering will fail on engine or syntax errors.
- If `npm install` fails, check the network and registry first; behind a restrictive network you can temporarily add `--registry=https://registry.npmmirror.com`, then restore the default.
- Rerun `npm install` even when only a few packages are missing; it is idempotent. Do not delete `package-lock.json`.
- `formula`, `diagram`, and `chart` depend only on these npm packages and need no extra system tools.
