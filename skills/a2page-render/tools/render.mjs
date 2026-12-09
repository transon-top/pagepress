#!/usr/bin/env node
// Render validated page JSON into one self-contained HTML file.
import {readFile, writeFile, mkdir, readdir, stat} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {Eta} from 'eta';
import Ajv2020 from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';
import hljs from 'highlight.js/lib/core';
import bash from 'highlight.js/lib/languages/bash';
import css from 'highlight.js/lib/languages/css';
import diff from 'highlight.js/lib/languages/diff';
import go from 'highlight.js/lib/languages/go';
import java from 'highlight.js/lib/languages/java';
import javascript from 'highlight.js/lib/languages/javascript';
import json from 'highlight.js/lib/languages/json';
import markdown from 'highlight.js/lib/languages/markdown';
import python from 'highlight.js/lib/languages/python';
import rust from 'highlight.js/lib/languages/rust';
import sql from 'highlight.js/lib/languages/sql';
import typescript from 'highlight.js/lib/languages/typescript';
import xml from 'highlight.js/lib/languages/xml';
import yaml from 'highlight.js/lib/languages/yaml';
import {renderChart} from './charts.mjs';

// Build-time only: none of this ships to the page.
const GRAMMARS = {bash, css, diff, go, java, javascript, json, markdown, python, rust, sql, typescript, xml, yaml};
for (const [name, grammar] of Object.entries(GRAMMARS)) hljs.registerLanguage(name, grammar);

const escapeHtml = (text) => text.replace(/[&<>]/g, (c) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;'}[c]));

// Always returns escaped HTML: highlighted when the language is registered,
// plain text otherwise. No auto-detection, so output stays deterministic.
const highlightCode = (code, language) => {
  const lang = language?.toLowerCase();
  return lang && hljs.getLanguage(lang)
    ? hljs.highlight(code, {language: lang, ignoreIllegals: true}).value
    : escapeHtml(code);
};

// A sequence column holds a few digits, so the table drops its width floor
// for that cell; the header list is the only signal the JSON carries.
const INDEX_HEAD = /^(#|no\.?|num(ber)?|idx|index)$/i;
const isIndexColumn = (head) => INDEX_HEAD.test(String(head ?? '').trim());

// Formulas and diagrams are rendered at build time; pages without them never
// load MathJax or pele.
const hasBlockType = (blocks, type) =>
  (blocks ?? []).some(
    (block) => block?.type === type || hasBlockType(block?.blocks, type),
  );

// Plot legends can typeset series labels with the same MathJax renderer.
const hasPlotTex = (blocks) =>
  (blocks ?? []).some(
    (block) =>
      (block?.type === 'plot' && block.series?.some((series) => series.tex)) ||
      hasPlotTex(block?.blocks),
  );

// Top-level page blocks; each renderer walks nested blocks itself.
const rootBlocks = (page) => page.blocks ?? [];

async function renderPlots(page) {
  const {ensureGnuplot, renderPlot} = await import('./plot.mjs');
  await ensureGnuplot();
  const walk = async (blocks, at) => {
    for (const [i, block] of (blocks ?? []).entries()) {
      if (block.type === 'plot') {
        try {
          Object.assign(block, await renderPlot(block));
        } catch (error) {
          throw new Error(`Plot error (${at}/${i}): ${error.message}`);
        }
      }
      if (Array.isArray(block.blocks)) await walk(block.blocks, `${at}/${i}/blocks`);
    }
  };
  await walk(page.blocks, '/blocks');
}

async function renderAsyFigures(page) {
  const {ensureAsymptote, renderAsy} = await import('./asy.mjs');
  await ensureAsymptote();
  let index = 0;
  const walk = async (blocks, at) => {
    for (const [i, block] of (blocks ?? []).entries()) {
      if (block.type === 'asy') {
        try {
          Object.assign(block, await renderAsy(block, index));
          index += 1;
        } catch (error) {
          throw new Error(`Vector figure error (${at}/${i}/source): ${error.message}`);
        }
      }
      if (Array.isArray(block.blocks)) await walk(block.blocks, `${at}/${i}/blocks`);
    }
  };
  await walk(page.blocks, '/blocks');
}

async function renderTikzFigures(page) {
  const {ensureTikz, renderTikz} = await import('./tikz.mjs');
  await ensureTikz();
  let index = 0;
  const walk = async (blocks, at) => {
    for (const [i, block] of (blocks ?? []).entries()) {
      if (block.type === 'tikz') {
        try {
          Object.assign(block, await renderTikz(block, index));
          index += 1;
        } catch (error) {
          throw new Error(`TikZ figure error (${at}/${i}/source): ${error.message}`);
        }
      }
      if (Array.isArray(block.blocks)) await walk(block.blocks, `${at}/${i}/blocks`);
    }
  };
  await walk(page.blocks, '/blocks');
}

async function renderDiagrams(page) {
  const {renderDiagram} = await import('./diagrams.mjs');
  let index = 0;
  const walk = (blocks, at) => {
    (blocks ?? []).forEach((block, i) => {
      if (block.type === 'diagram') {
        index += 1;
        try {
          Object.assign(block, renderDiagram(block.source, index));
        } catch (error) {
          throw new Error(`Diagram error (${at}/${i}/source): ${error.message}`);
        }
      }
      if (Array.isArray(block.blocks)) walk(block.blocks, `${at}/${i}/blocks`);
    });
  };
  walk(page.blocks, '/blocks');
}

function renderPlotLegends(page, math) {
  const walk = (blocks, at) => {
    (blocks ?? []).forEach((block, i) => {
      if (block.type === 'plot') {
        block.legend = [];
        (block.series ?? []).forEach((series, j) => {
          if (series.tex) {
            if (!math) throw new Error(`Plot legend formula error (${at}/${i}/series/${j}/tex): math renderer not initialized`);
            try {
              block.legend.push({color: j + 1, svg: math.render(series.tex, {display: false})});
            } catch (error) {
              throw new Error(
                `Plot legend formula error (${at}/${i}/series/${j}/tex): ${error.message}\n  Source: ${series.tex}`,
              );
            }
          } else if (series.label) {
            block.legend.push({color: j + 1, text: series.label});
          }
        });
      }
      if (Array.isArray(block.blocks)) walk(block.blocks, `${at}/${i}/blocks`);
    });
  };
  walk(page.blocks, '/blocks');
}

function renderFormulas(page, math) {
  const walk = (blocks, at) => {
    (blocks ?? []).forEach((block, i) => {
      if (block.type === 'formula') {
        try {
          block.svg = math.render(block.tex);
        } catch (error) {
          throw new Error(`Formula error (${at}/${i}/tex): ${error.message}\n  Source: ${block.tex}`);
        }
      }
      if (Array.isArray(block.blocks)) walk(block.blocks, `${at}/${i}/blocks`);
    });
  };
  walk(page.blocks, '/blocks');
}

// The shipped scaffold is the default workspace, so a plain `--data` render
// needs no copying or per-project setup.
const SKILL_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DEFAULT_WORKSPACE = path.join(SKILL_DIR, 'assets', 'scaffold');
// The data contract is owned by the family umbrella skill (sibling directory),
// so compose, render, and custom workspaces all read the same schema.
const CONTRACTS_DIR = path.resolve(SKILL_DIR, '..', 'a2page', 'contracts');
const REPORT_SCHEMA = path.join(CONTRACTS_DIR, 'page.schema.json');

const USAGE = `Usage: node render.mjs [<workspace>] --data <file> [--out <file>] [--schema <file>] [--theme <name|file>]

Every render writes two files: the HTML, plus a same-name .json snapshot of
the validated data (image paths stay as given).

Omit <workspace> to use the skill's own assets/scaffold (templates, styles,
themes; schemas come from the sibling a2page skill's contracts/):
  node render.mjs --data report.json
  -> writes report.html next to report.json

Without --out, the HTML goes to <data dir>/<data name>.html; with a
<workspace>, it goes to <workspace>/page.html. The .json snapshot sits next
to the HTML; when that is the source data file itself, it is skipped and the
source is left untouched.

--theme picks theme tokens: a name reads <workspace>/themes/<name>.css, then a
same-name file in the current directory; a path resolves from the current
directory (absolute paths are used as-is). The default is
themes/theme-throughline.css; a workspace without themes/ falls back to
theme.css (tokens of older workspaces still live there).

--schema swaps the data contract; the default is the sibling a2page skill's
contracts/page.schema.json (a page.schema.json inside a custom workspace takes
precedence).

<workspace> is only needed when changing templates, styles, or components;
pass a copy of scaffold as the first positional argument:
  page.schema.json   optional: custom contract overriding the default schema
  components/        Eta templates (page.eta + blocks.eta + b-<type>.eta)
  theme.css          component styles + fixed code palette (not theme-dependent)
  themes/            theme files (theme-throughline.css default, theme-forest.css, theme-blue.css)
  data.json          default data file`;

function parseArgs(argv) {
  const opts = {workspace: null, data: null, out: null, schema: null, theme: null};
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '-h' || arg === '--help') {
      console.log(USAGE);
      process.exit(0);
    }
    if (arg === '--data') opts.data = argv[++i];
    else if (arg === '--out') opts.out = argv[++i];
    else if (arg === '--schema') opts.schema = argv[++i];
    else if (arg === '--theme') opts.theme = argv[++i];
    else if (!opts.workspace) opts.workspace = arg;
    else throw new Error(`Unknown argument: ${arg}`);
  }
  return opts;
}

const MIME = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.avif': 'image/avif',
};

const MAX_IMAGE_BYTES = 2 * 1024 * 1024;

async function inlineImageSrc(src, root, label) {
  if (/^(https?:|data:)/i.test(src)) return src;
  const file = path.resolve(root, src);
  // Agent-authored data must not be able to pull arbitrary local files into
  // a published page.
  if (file !== root && !file.startsWith(root + path.sep)) {
    throw new Error(`Image path escapes ${label}: ${src}`);
  }
  const ext = path.extname(file).toLowerCase();
  const mime = MIME[ext];
  if (!mime) throw new Error(`Unsupported image type: ${src} (supported: ${Object.keys(MIME).join(' ')})`);

  const info = await stat(file).catch(() => null);
  if (!info) throw new Error(`Image not found: ${src}`);
  if (info.size > MAX_IMAGE_BYTES) {
    throw new Error(`Image too large: ${src} (${(info.size / 1024 / 1024).toFixed(1)} MB; limit 2 MB, compress it first)`);
  }
  const buf = await readFile(file);
  return `data:${mime};base64,${buf.toString('base64')}`;
}

async function inlineImages(node, root, label) {
  if (Array.isArray(node)) {
    for (const item of node) await inlineImages(item, root, label);
    return;
  }
  if (!node || typeof node !== 'object') return;

  if (node.type === 'image' && typeof node.src === 'string') {
    node.src = await inlineImageSrc(node.src, root, label);
  }

  for (const value of Object.values(node)) {
    if (value && typeof value === 'object') await inlineImages(value, root, label);
  }
}

function countBlocks(node) {
  if (Array.isArray(node)) return node.reduce((sum, item) => sum + countBlocks(item), 0);
  if (!node || typeof node !== 'object') return 0;
  let count = typeof node.type === 'string' ? 1 : 0;
  for (const [key, value] of Object.entries(node)) {
    if (key !== 'src' && value && typeof value === 'object') count += countBlocks(value);
  }
  return count;
}

// Margin notes on text blocks: match `ref` against the paragraph at build
// time, reject ambiguous or overlapping refs, number notes in reading order,
// and pre-split the paragraph so the template only interpolates text.
function prepareAnnotations(page) {
  let counter = 0;

  const walk = (blocks, at) => {
    for (const [i, block] of (blocks ?? []).entries()) {
      if (block.type === 'text' && Array.isArray(block.notes) && block.notes.length) {
        const path = `${at}/${i}`;
        const entries = block.notes.map((note, j) => {
          if (note.ref === undefined) {
            return {note, index: j, start: block.text.length, end: block.text.length};
          }
          const start = block.text.indexOf(note.ref);
          if (start < 0) {
            throw new Error(`Note reference not found (${path}/notes/${j}/ref): ${note.ref}`);
          }
          if (block.text.indexOf(note.ref, start + note.ref.length) >= 0) {
            throw new Error(`Note reference occurs more than once (${path}/notes/${j}/ref): ${note.ref}; use a longer unique phrase`);
          }
          return {note, index: j, start, end: start + note.ref.length};
        });

        if (entries.filter((entry) => entry.note.ref === undefined).length > 1) {
          throw new Error(`At most one whole-paragraph note (${path}/notes)`);
        }

        entries.sort((a, b) => a.start - b.start || a.end - b.end);
        for (let j = 1; j < entries.length; j++) {
          const previous = entries[j - 1];
          const current = entries[j];
          if (current.start < previous.end || current.start === previous.start) {
            throw new Error(`Note reference ranges overlap (${path}/notes/${current.index}/ref)`);
          }
        }

        const parts = [];
        const noteList = [];
        let cursor = 0;
        for (const entry of entries) {
          if (entry.start > cursor) parts.push({text: block.text.slice(cursor, entry.start)});
          counter += 1;
          const id = `note-${counter}`;
          const refId = `note-ref-${counter}`;
          parts.push({
            text: block.text.slice(entry.start, entry.end),
            note: true,
            id,
            refId,
            number: counter,
          });
          noteList.push({id, refId, number: counter, text: entry.note.text, source: entry.note.source});
          cursor = entry.end;
        }
        if (cursor < block.text.length) parts.push({text: block.text.slice(cursor)});

        block.parts = parts;
        block.noteList = noteList;
      }
      if (Array.isArray(block.blocks)) walk(block.blocks, `${at}/${i}/blocks`);
    }
  };

  walk(page.blocks, '/blocks');
}

// Give every heading a stable anchor, then collect the ones the TOC lists.
// IDs are positional (`section-1`), so non-ASCII or duplicate titles cannot collide.
// The page title is the document's H1 entry; every heading level is always
// collected, so there is no depth option to configure.
function collectToc(page) {
  const items = [];
  let index = 0;

  const walk = (blocks) => {
    for (const block of blocks ?? []) {
      if (block.type === 'heading') {
        index += 1;
        block.id = `section-${index}`;
        const level = block.level ?? 2;
        if (page.toc) items.push({id: block.id, text: block.text, level});
      }
      if (Array.isArray(block.blocks)) walk(block.blocks);
    }
  };
  walk(page.blocks);

  // Skip the title when the page has no block headings, so an empty TOC
  // stays hidden instead of listing only the heading right above it.
  if (items.length) items.unshift({id: 'page-title', text: page.title, level: 1});

  return items;
}

function formatErrors(errors) {
  return (errors ?? [])
    .map((e) => `  ${e.instancePath || '(root)'}: ${e.message}`)
    .join('\n');
}

// A failing oneOf branch list is unreadable, so on failure re-check each block
// against the single $defs entry its `type` names. The model gets "unknown
// component type" or the exact field error, not 24 branch mismatches.
function diagnoseBlocks(page, rootSchema, ajv, sharedSchema = null) {
  const defs = {...(sharedSchema?.$defs ?? {}), ...(rootSchema.$defs ?? {})};
  const byType = new Map();
  for (const [name, def] of Object.entries(defs)) {
    const type = def?.properties?.type?.const;
    if (typeof type === 'string') byType.set(type, name);
  }

  const cache = new Map();
  const validateDef = (name) => {
    if (!cache.has(name)) {
      cache.set(name, ajv.compile({$schema: rootSchema.$schema, $defs: defs, $ref: `#/$defs/${name}`}));
    }
    return cache.get(name);
  };

  const errors = [];
  const visit = (block, path) => {
    if (!block || typeof block !== 'object' || !block.type) {
      errors.push(`  ${path}: missing type`);
      return;
    }
    const name = byType.get(block.type);
    if (!name) {
      errors.push(`  ${path}: unknown component type="${block.type}"`);
      return;
    }
    const validate = validateDef(name);
    if (!validate(block)) {
      // Nested blocks are reported by the recursive walk, not as oneOf noise.
      for (const e of validate.errors ?? []) {
        if (/^\/blocks(\/|$)/.test(e.instancePath)) continue;
        if (/^must match "(then|else)" schema$/.test(e.message)) continue;
        errors.push(`  ${path}${e.instancePath}: ${e.message}`);
      }
    }
    if (block.blocks !== undefined && !Array.isArray(block.blocks)) {
      errors.push(`  ${path}/blocks: must be an array`);
    }
    if (Array.isArray(block.blocks)) {
      block.blocks.forEach((child, i) => visit(child, `${path}/blocks/${i}`));
    }
  };
  (page.blocks ?? []).forEach((block, i) => visit(block, `/blocks/${i}`));

  return {errors, types: [...byType.keys()]};
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const root = path.resolve(opts.workspace ?? DEFAULT_WORKSPACE);
  const dataPath = path.resolve(opts.data ?? path.join(root, 'data.json'));
  // Images resolve against the data file so a bare `--data` render works
  // without a workspace; a custom workspace keeps its own root.
  const imageRoot = opts.workspace ? root : path.dirname(dataPath);
  const imageRootLabel = opts.workspace ? 'workspace' : "the data.json directory";
  const outPath = path.resolve(
    opts.out ?? (opts.workspace
      ? path.join(root, 'page.html')
      : path.join(imageRoot, `${path.parse(dataPath).name}.html`)),
  );
  const componentsDir = path.join(root, 'components');
  const cssPath = path.join(root, 'theme.css');
  // A bare name resolves under <workspace>/themes/, falling back to the
  // current directory; anything with a path separator resolves from cwd,
  // like --data and --schema.
  const namedTheme = opts.theme && !/[\\/]/.test(opts.theme)
    ? path.join(root, 'themes', opts.theme.endsWith('.css') ? opts.theme : `${opts.theme}.css`)
    : null;
  const themePath = !opts.theme
    ? path.join(root, 'themes', 'theme-throughline.css')
    : namedTheme && existsSync(namedTheme)
      ? namedTheme
      : path.resolve(opts.theme);
  // Pick the theme logo (used as the favicon) by theme file name; unknown
  // themes fall back to the throughline mark.
  const themeName = path.basename(themePath).replace(/^theme-/, '').replace(/\.css$/i, '');

  const dataRaw = await readFile(dataPath, 'utf8').catch((error) => {
    throw new Error(`Data unreadable: ${dataPath} (${error.code ?? error.message}); pass the data file with --data`);
  });
  const page = JSON.parse(dataRaw);
  // A custom workspace may ship its own report schema; otherwise the shared
  // contract from the umbrella skill applies.
  const workspaceSchema = path.join(root, 'page.schema.json');
  const schemaPath = path.resolve(
    opts.schema ?? (existsSync(workspaceSchema) ? workspaceSchema : REPORT_SCHEMA),
  );
  const [schema, styles] = await Promise.all([
    readFile(schemaPath, 'utf8').then(JSON.parse),
    readFile(cssPath, 'utf8'),
  ]);
  const themeCss = await readFile(themePath, 'utf8').catch((error) => {
    if (opts.theme) throw new Error(`Theme unreadable: ${themePath} (${error.code ?? error.message})`);
    return null; // legacy workspace: tokens still live inside theme.css
  });
  const css = [themeCss, styles].filter(Boolean).join('\n');

  const ajv = new Ajv2020({allErrors: true, strict: false});
  addFormats(ajv);
  const validate = ajv.compile(schema);
  if (!validate(page)) {
    const {errors: blockErrors, types} = diagnoseBlocks(page, schema, ajv);
    const general = blockErrors.length
      ? (validate.errors ?? []).filter(
          (e) => !/^\/blocks(\/|$)/.test(e.instancePath) && !/^must match "(then|else)" schema$/.test(e.message),
        )
      : (validate.errors ?? []);
    const lines = [formatErrors(general), ...blockErrors].filter(Boolean);
    if (!lines.length) lines.push('  Data does not match the schema');
    if (blockErrors.some((line) => line.includes('unknown component'))) lines.push(`  Available components: ${types.join(', ')}`);
    throw new Error(`Data does not match the schema (${path.basename(dataPath)}):\n${lines.join('\n')}`);
  }

  // Print header date: the page's own date (meta label date) wins, with
  // any time part stripped; pages without one fall back to the build date.
  const dateMeta = (page.meta ?? []).find((item) => /date/i.test(item.label));
  const now = new Date();
  const localDate = (date) =>
    `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  const buildDate = localDate(now);
  const metaDate = dateMeta ? String(dateMeta.value).split(/[T\s]/)[0] : '';
  const printDate = metaDate || buildDate;

  // Hidden provenance markers. Unchanged data keeps the creation date recorded
  // by a previous render of the same output, so a rebuild after checkout stays
  // stable; file birthtime is only the fallback because copies and clones reset
  // it (some filesystems report 0, hence mtime, then today).
  const dataHash = createHash('sha256').update(dataRaw).digest('hex').slice(0, 16);
  const previousOut = existsSync(outPath) ? await readFile(outPath, 'utf8') : '';
  const previousHash = previousOut.match(/<meta name="content-hash" content="([^"]+)">/)?.[1];
  const previousCreated = previousOut.match(/<meta name="html-created" content="([^"]+)">/)?.[1];
  const dataStat = await stat(dataPath).catch(() => null);
  const born = dataStat ? (dataStat.birthtimeMs > 0 ? dataStat.birthtime : dataStat.mtime) : now;
  const created = previousHash === dataHash && previousCreated ? previousCreated : localDate(born);

  // Snapshot before any render-time mutation (heading ids, inlined images), so
  // the exported JSON stays portable and identical to what was validated.
  const pageForData = structuredClone(page);
  prepareAnnotations(page);
  const toc = collectToc(page);

  await inlineImages(page, imageRoot, imageRootLabel);

  const hasPlot = hasBlockType(rootBlocks(page), 'plot');
  const hasFormula = hasBlockType(rootBlocks(page), 'formula');

  if (hasPlot) await renderPlots(page);
  if (hasBlockType(rootBlocks(page), 'diagram')) await renderDiagrams(page);
  if (hasBlockType(rootBlocks(page), 'asy')) await renderAsyFigures(page);
  if (hasBlockType(rootBlocks(page), 'tikz')) await renderTikzFigures(page);

  let mathDefs = '';
  if (hasFormula || hasPlotTex(rootBlocks(page))) {
    const {createMathRenderer} = await import('./math.mjs');
    const math = await createMathRenderer();
    if (hasPlot) renderPlotLegends(page, math);
    if (hasFormula) renderFormulas(page, math);
    mathDefs = math.defs();
  } else if (hasPlot) {
    renderPlotLegends(page, null);
  }

  const eta = new Eta({autoEscape: true, cache: false});
  // Preload every .eta by name into one store so includes resolve without a
  // single views directory.
  eta.resolvePath = null;
  const loadTemplates = async (dir) => {
    for (const file of await readdir(dir)) {
      if (!file.endsWith('.eta')) continue;
      const filepath = path.join(dir, file);
      eta.loadTemplate(file.slice(0, -4), await readFile(filepath, 'utf8'), {filename: filepath});
    }
  };
  await loadTemplates(componentsDir);
  // The theme logo becomes the favicon. The icon document
  // has no page CSS, so the tokens its shapes use are declared inside it:
  // light values by default, dark values under the OS color scheme. Browsers
  // that ignore media queries in SVG favicons (Safari) keep the light version.
  const favicon = (() => {
    const tokensOf = (text) => {
      const map = new Map();
      for (const [, name, value] of text.matchAll(/--([\w-]+)\s*:\s*([^;]+);/g)) {
        if (!map.has(name)) map.set(name, value.trim());
      }
      return map;
    };
    const lightTokens = tokensOf(css);
    const darkAt = css.search(/@media[^{]*prefers-color-scheme:\s*dark/);
    const darkTokens = darkAt < 0 ? new Map() : tokensOf(css.slice(darkAt));
    const logo = eta.render('logo', {theme: themeName});
    const usedTokens = [...new Set([...logo.matchAll(/var\(--([\w-]+)\)/g)].map(([, name]) => name))];
    const declare = (map) =>
      usedTokens.map((name) => `--${name}:${map.get(name) ?? lightTokens.get(name) ?? '#1a160f'}`).join(';');
    const iconStyle = `<style>:root{${declare(lightTokens)}}@media(prefers-color-scheme:dark){:root{${declare(darkTokens)}}}</style>`;
    return `data:image/svg+xml,${encodeURIComponent(logo.replace(/^(<svg[^>]*>)/, `$1${iconStyle}`))}`;
  })();
  const html = eta.render('page', {page, css, chart: renderChart, highlight: highlightCode, isIndexColumn, toc, mathDefs, printDate, theme: themeName, favicon, created, buildDate, dataHash});

  // Only fetched references break the single-file promise; a canonical or
  // og:url link is metadata, not a resource, so it does not count.
  const external = html.match(/<(?:script|img)\b[^>]*(?:src|href)="(?:https?:)?\/\/[^"]*"|<link\b[^>]*rel="(?:stylesheet|icon|preload|modulepreload)"[^>]*href="(?:https?:)?\/\/[^"]*"|url\(\s*["']?(?:https?:)?\/\//gi);
  if (external) {
    console.warn(`Warning: the output has ${external.length} external resource references; the single-file promise is broken:\n${external.slice(0, 5).join('\n')}`);
  }

  await mkdir(path.dirname(outPath), {recursive: true});
  await writeFile(outPath, html);

  const sizeKb = (Buffer.byteLength(html) / 1024).toFixed(1);
  console.log(`Wrote ${outPath} (${sizeKb} KB, ${countBlocks(rootBlocks(page))} blocks)`);

  const dataOut = path.join(path.dirname(outPath), `${path.parse(outPath).name}.json`);
  if (dataOut === dataPath) {
    console.log(`Data is ${dataOut}; skipping write`);
  } else {
    await writeFile(dataOut, JSON.stringify(pageForData, null, 2) + '\n');
    console.log(`Wrote data snapshot ${dataOut}`);
  }
}

main().catch((error) => {
  console.error(`Error: ${error.message}`);
  process.exit(1);
});
