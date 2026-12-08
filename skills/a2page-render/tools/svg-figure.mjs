// Shared build-time plumbing for model-authored TeX figure languages.
// Asymptote labels and TikZ both end as dvisvgm output, so sandboxing,
// output sanitising and theming live here once.
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';

const run = promisify(execFile);

export const MAX_SOURCE = 6000;

// TeX emits a small, known element set. Anything else (script, style, image,
// a, foreignObject, animation) is a build failure rather than a warning.
const TAGS = new Set([
  'svg', 'g', 'defs', 'use', 'symbol', 'path', 'rect', 'circle', 'ellipse',
  'line', 'polyline', 'polygon', 'text', 'tspan', 'title', 'desc', 'clippath',
  'mask', 'marker', 'pattern', 'lineargradient', 'radialgradient', 'stop',
  'filter', 'feimage', 'fecomposite', 'fegaussianblur', 'feoffset', 'feblend',
  'fecolormatrix', 'feflood', 'femerge', 'femergenode', 'fetile',
]);

const XML_ESCAPE = {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'};
export const escapeXml = (text) => String(text ?? '').replace(/[&<>"']/g, (c) => XML_ESCAPE[c]);

let sandbox;

// macOS sandbox-exec confines the TeX read hole: TeX Live 2026 made
// openin_any a no-op, so figures could otherwise pull local files into the
// page. Other platforms fall back to the interpreter flags and env.
export async function detectSandbox() {
  if (sandbox !== undefined) return sandbox;
  try {
    await run('sandbox-exec', ['-p', '(version 1)(allow default)', '/usr/bin/true'], {timeout: 5000});
    sandbox = true;
  } catch {
    sandbox = false;
    console.warn('Warning: sandbox-exec not found; TeX steps have no filesystem isolation. Enable vector figures only for trusted sources.');
  }
  return sandbox;
}

// Applies to the renderer and every TeX/dvisvgm child. Reads stay inside the
// temp dir plus the documented toolchain locations; writes stay in the temp
// dir; network is off. macOS only.
export function sandboxProfile(dir, realDir) {
  return `(version 1)
(allow default)
(deny network*)
(deny file-read* (subpath "/Users") (subpath "/etc") (subpath "/private") (subpath "/Volumes"))
(allow file-read* (subpath "${realDir}") (subpath "${dir}") (subpath "/opt/homebrew") (subpath "/usr/local") (subpath "/usr") (subpath "/System") (subpath "/Library"))
(deny file-write*)
(allow file-write* (subpath "${realDir}") (subpath "${dir}") (literal "/dev/null"))
`;
}

// A minimal environment: HOME inside the temp dir keeps TeX from reading
// user config, and the TeX variables deny reads/writes outside that dir plus
// shell escape. Proxy vars point at a closed port so a model-authored URL
// cannot fetch remote content into the page.
export function figureEnv(dir) {
  return {
    PATH: process.env.PATH ?? '/usr/local/bin:/usr/bin:/bin',
    HOME: dir,
    TMPDIR: dir,
    LANG: 'C',
    LC_ALL: 'C',
    openin_any: 'p',
    openout_any: 'p',
    shell_escape: 'f',
    http_proxy: 'http://127.0.0.1:9',
    https_proxy: 'http://127.0.0.1:9',
    HTTP_PROXY: 'http://127.0.0.1:9',
    HTTPS_PROXY: 'http://127.0.0.1:9',
    ALL_PROXY: 'http://127.0.0.1:9',
  };
}

export function checkSource(source, where, forbidden) {
  if (!source.trim()) throw new Error(`${where}: source must not be empty`);
  if (source.length > MAX_SOURCE) {
    throw new Error(`${where}: source exceeds ${MAX_SOURCE} characters; split the figure in two or extract shared functions`);
  }
  const hit = source.match(forbidden);
  if (hit) {
    throw new Error(`${where}: "${hit[0]}" is not allowed; source may only draw, not read or write files, read environment variables, or run system commands`);
  }
}

// TeX errors start with "!" but sit above pages of package noise, so keep the
// first one plus the final runtime line.
export function summarizeOutput(text, dir) {
  const lines = `${text}`
    .replaceAll(dir, '')
    .split('\n')
    .map((line) => line.trimEnd())
    .filter((line) => line.trim());
  const bang = lines.findIndex((line) => line.startsWith('!'));
  return (bang >= 0 ? [...lines.slice(bang, bang + 4), ...lines.slice(-3)] : lines.slice(-6)).join('\n');
}

export function postprocessSvg(raw, {kind, block, index}) {
  const start = raw.indexOf('<svg');
  if (start < 0) throw new Error(`${kind}: output has no <svg>`);
  const end = raw.lastIndexOf('</svg>');
  if (end < 0) throw new Error(`${kind}: SVG has no closing tag`);
  let svg = raw.slice(start, end + 6);

  // A raw dvisvgm special could smuggle a closing tag and append HTML after
  // the figure; exactly one closing svg is the whole document.
  if ((svg.match(/<\/svg>/gi) ?? []).length !== 1) {
    throw new Error(`${kind}: malformed SVG (multiple </svg>); inline rejected`);
  }

  svg = svg.replace(/<!--[\s\S]*?-->/g, '');
  if (/<!/.test(svg)) throw new Error(`${kind}: SVG contains a declaration or CDATA; inline rejected`);
  for (const match of svg.matchAll(/<\s*\/?\s*([A-Za-z][\w:-]*)/g)) {
    const tag = match[1].toLowerCase();
    if (!TAGS.has(tag)) throw new Error(`${kind}: SVG contains disallowed tag <${match[1]}>; inline rejected`);
  }
  if (/<[^>]*\son\w+\s*=/i.test(svg)) {
    throw new Error(`${kind}: SVG contains an event attribute; inline rejected`);
  }

  // Namespace every id: two figures on one page would otherwise collide on
  // the renderer's own Clip1/grad1 names.
  const prefix = `${kind}${index + 1}-`;
  const ids = new Map();
  for (const match of svg.matchAll(/\sid\s*=\s*(['"])([^'"]+)\1/g)) {
    if (!ids.has(match[2])) ids.set(match[2], prefix + match[2]);
  }
  const lookup = (id) => ids.get(id) ?? prefix + id;
  svg = svg
    .replace(/(\sid\s*=\s*['"])([^'"]+)(['"])/g, (match, open, id, close) => open + lookup(id) + close)
    .replace(/((?:xlink:)?href\s*=\s*['"]#)([^'"]+)/g, (match, open, id) => open + lookup(id))
    .replace(/(url\(\s*['"]?#)([^"')]+)/g, (match, open, id) => open + lookup(id));

  // Default ink is black; map it to the page's text token so the figure
  // follows light, dark and print. White fills become the surface. dvisvgm
  // emits short hex (#000) for TikZ and long hex (#000000) for Asymptote, so
  // both spellings must map.
  svg = svg
    .replace(/(fill|stroke|stop-color|flood-color)=(['"])#(?:0{6}|0{3})\2/gi, '$1=$2var(--text)$2')
    .replace(/(fill|stroke|stop-color|flood-color)=(['"])#(?:f{6}|f{3})\2/gi, '$1=$2var(--surface)$2')
    .replace(/(fill|stroke)=(['"])black\2/gi, '$1=$2var(--text)$2')
    .replace(/(fill|stroke)=(['"])white\2/gi, '$1=$2var(--surface)$2');

  const label = block.title || block.caption || 'Figure';
  // dvisvgm puts glyphs in <use> with no fill, so the SVG default (black)
  // would ignore the theme in dark mode. Paint the root with the text token
  // and let glyphs inherit it; explicit fills still win.
  svg = svg.replace(
    /<svg\b/,
    `<svg class="${kind}-svg" role="img" aria-label="${escapeXml(label)}" fill="var(--text)"`,
  );

  // Defence in depth after the tag allowlist: no external references or
  // scripts, and href/url() must stay internal.
  const local = svg.replace(/xmlns(:[\w-]+)?\s*=\s*['"][^'"]*['"]/g, '');
  if (/https?:\/\/|javascript:|data:/i.test(local)) {
    throw new Error(`${kind}: SVG contains an external URL; inline rejected`);
  }
  if (/<\w+[^>]*\b(?:xlink:)?href\s*=\s*['"](?!#)/i.test(svg) || /<\w+[^>]*url\(\s*['"]?(?!#)/i.test(svg)) {
    throw new Error(`${kind}: SVG contains an external reference; inline rejected`);
  }
  if (Buffer.byteLength(svg) > 512 * 1024) {
    throw new Error(`${kind}: SVG too large (${(Buffer.byteLength(svg) / 1024).toFixed(0)} KB); reduce lines or split the figure`);
  }
  return svg;
}
