// Build-time TikZ / CircuiTikZ -> inline SVG for textbook figures: free-body
// diagrams, pulleys, springs, and circuits. The model writes only the
// tikzpicture body; the preamble is fixed here so packages, libraries and
// security boundaries stay under the skill's control.
import {execFile} from 'node:child_process';
import {mkdtemp, readFile, realpath, rm, writeFile} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {promisify} from 'node:util';
import {
  checkSource,
  detectSandbox,
  figureEnv,
  postprocessSvg,
  sandboxProfile,
  summarizeOutput,
} from './svg-figure.mjs';

const run = promisify(execFile);

const INSTALL_HINT =
  'Install the TeX toolchain: macOS `brew install texlive dvisvgm`; ' +
  'Debian/Ubuntu `sudo apt install texlive-latex-base texlive-pictures dvisvgm`; ' +
  'Fedora `sudo dnf install texlive-scheme-full dvisvgm`; ' +
  'Windows install TeX Live from https://tug.org/texlive/acquire-netinstall.html (includes dvisvgm). ' +
  'With TeX Live already installed, run `tlmgr install pgf circuitikz`. ' +
  'Official sites: TeX Live https://tug.org/texlive/, dvisvgm https://dvisvgm.de/, CircuiTikZ https://circuitikz.github.io/.';

// Only the obvious I/O and preamble escapes are rejected before TeX runs.
// TeX is Turing-complete, so the real boundary stays sandbox-exec plus the
// restricted environment; this list is defence in depth.
const FORBIDDEN =
  /\\(input|include|openin|openout|read|write|immediate|special|usepackage|documentclass|usetikzlibrary|catcode|csname|directlua|latelua|tikzexternalize|pgfimages|includegraphics|bibliography|verbatiminput|lstinputlisting)(?![A-Za-z])/;

// Fixed preamble: the model cannot load packages or libraries. Everything a
// textbook figure needs is preloaded, including CircuiTikZ for circuits.
const PREAMBLE = String.raw`\documentclass[tikz,border=2pt]{standalone}
\usepackage{amsmath}
\usepackage{circuitikz}
\usetikzlibrary{calc,arrows.meta,positioning,angles,quotes,decorations.pathmorphing,decorations.markings,patterns}
\tikzset{>=Latex}
\begin{document}
\begin{tikzpicture}
\input{body.tex}
\end{tikzpicture}
\end{document}
`;

let available = false;

export async function ensureTikz() {
  if (available) return;
  for (const command of ['latex', 'dvisvgm']) {
    try {
      await run(command, ['--version'], {timeout: 10000});
    } catch (error) {
      if (error.code === 'ENOENT') {
        throw new Error(`${command} not found; the tikz block needs it to turn the figure into SVG at build time. ${INSTALL_HINT}`);
      }
      throw new Error(`Cannot run ${command}: ${(error.stderr || error.message).trim()}`);
    }
  }
  let circuitikz;
  try {
    circuitikz = await run('kpsewhich', ['circuitikz.sty'], {timeout: 10000});
  } catch (error) {
    throw new Error(`TeX package circuitikz not found. ${INSTALL_HINT}\n${(error.stderr || error.message).trim()}`);
  }
  if (!circuitikz.stdout.trim()) {
    throw new Error(`TeX package circuitikz not found. ${INSTALL_HINT}`);
  }
  available = true;
}

export async function renderTikz(block, index) {
  const where = 'tikz';
  const source = String(block.source ?? '');
  checkSource(source, where, FORBIDDEN);

  const dir = await mkdtemp(path.join(os.tmpdir(), 'a2page-tikz-'));
  const realDir = await realpath(dir).catch(() => dir);
  const mainPath = path.join(dir, 'main.tex');
  const bodyPath = path.join(dir, 'body.tex');
  const outPath = path.join(dir, 'out.svg');
  try {
    await writeFile(mainPath, PREAMBLE);
    await writeFile(bodyPath, source.endsWith('\n') ? source : `${source}\n`);

    const sandbox = await detectSandbox();
    const opts = {
      cwd: dir,
      timeout: 30000,
      killSignal: 'SIGKILL',
      maxBuffer: 4 * 1024 * 1024,
      env: figureEnv(dir),
      stdio: ['ignore', 'pipe', 'pipe'],
    };
    const exec = (command, args) =>
      sandbox
        ? run('sandbox-exec', ['-p', sandboxProfile(dir, realDir), command, ...args], opts)
        : run(command, args, opts);

    try {
      await exec('latex', [
        '-interaction=nonstopmode',
        '-halt-on-error',
        '-file-line-error',
        'main.tex',
      ]);
    } catch (error) {
      if (error.killed) throw new Error(`${where}: LaTeX timed out (30s)`);
      const text = `${error.stderr ?? ''}\n${error.stdout ?? ''}`;
      const detail = summarizeOutput(text, dir);
      if (/File `[^']*\.sty' not found/i.test(text)) {
        throw new Error(`${where}: TeX packages are incomplete. ${INSTALL_HINT}\n${detail}`);
      }
      const line = text.match(/body\.tex:(\d+):/);
      const at = line ? ` (source line ${line[1]})` : '';
      throw new Error(`${where}: LaTeX render failed${at}:\n${detail}`);
    }

    try {
      await exec('dvisvgm', ['--no-fonts', '--exact-bbox', 'main.dvi', '-o', 'out.svg']);
    } catch (error) {
      if (error.killed) throw new Error(`${where}: dvisvgm timed out (30s)`);
      throw new Error(`${where}: SVG conversion failed:\n${summarizeOutput(`${error.stderr ?? ''}\n${error.stdout ?? ''}`, dir)}`);
    }

    const raw = await readFile(outPath, 'utf8').catch(() => {
      throw new Error(`${where}: no SVG produced`);
    });
    return {svg: postprocessSvg(raw, {kind: where, block, index})};
  } finally {
    await rm(dir, {recursive: true, force: true});
  }
}
