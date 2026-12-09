#!/usr/bin/env node
// Render validated page JSON into one self-contained HTML file.
import {readFile, writeFile, mkdir, readdir, stat, cp} from 'node:fs/promises';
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
    (block) =>
      block?.type === type ||
      hasBlockType(block?.blocks, type) ||
      (block?.aside ? hasBlockType([block.aside], type) : false) ||
      (block?.media ? hasBlockType([block.media], type) : false),
  );

// Plot legends can typeset series labels with the same MathJax renderer.
const hasPlotTex = (blocks) =>
  (blocks ?? []).some(
    (block) =>
      (block?.type === 'plot' && block.series?.some((series) => series.tex)) ||
      hasPlotTex(block?.blocks) ||
      (block?.aside ? hasPlotTex([block.aside]) : false) ||
      (block?.media ? hasPlotTex([block.media]) : false),
  );

// Landing asides and hero media are blocks too; build-time renderers must see
// them, but they are not top-level page blocks.
const rootBlocks = (page) => [page.hero?.media, ...(page.blocks ?? [])].filter(Boolean);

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
      if (block.aside) await walk([block.aside], `${at}/${i}/aside`);
      if (block.media) await walk([block.media], `${at}/${i}/media`);
    }
  };
  if (page.hero?.media) await walk([page.hero.media], '/hero/media');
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
      if (block.aside) await walk([block.aside], `${at}/${i}/aside`);
      if (block.media) await walk([block.media], `${at}/${i}/media`);
    }
  };
  if (page.hero?.media) await walk([page.hero.media], '/hero/media');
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
      if (block.aside) await walk([block.aside], `${at}/${i}/aside`);
      if (block.media) await walk([block.media], `${at}/${i}/media`);
    }
  };
  if (page.hero?.media) await walk([page.hero.media], '/hero/media');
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
      if (block.aside) walk([block.aside], `${at}/${i}/aside`);
      if (block.media) walk([block.media], `${at}/${i}/media`);
    });
  };
  if (page.hero?.media) walk([page.hero.media], '/hero/media');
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
      if (block.aside) walk([block.aside], `${at}/${i}/aside`);
      if (block.media) walk([block.media], `${at}/${i}/media`);
    });
  };
  if (page.hero?.media) walk([page.hero.media], '/hero/media');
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
      if (block.aside) walk([block.aside], `${at}/${i}/aside`);
      if (block.media) walk([block.media], `${at}/${i}/media`);
    });
  };
  if (page.hero?.media) walk([page.hero.media], '/hero/media');
  walk(page.blocks, '/blocks');
}

// The shipped scaffold is the default workspace, so a plain `--data` render
// needs no copying or per-project setup.
const SKILL_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DEFAULT_WORKSPACE = path.join(SKILL_DIR, 'assets', 'scaffold');
const LANDING_DIR = path.join(SKILL_DIR, 'assets', 'landing');
// The data contract is owned by the family umbrella skill (sibling directory),
// so compose, render, and custom workspaces all read the same two schemas.
const CONTRACTS_DIR = path.resolve(SKILL_DIR, '..', 'a2page', 'contracts');
const REPORT_SCHEMA = path.join(CONTRACTS_DIR, 'page.schema.json');
const LANDING_SCHEMA = path.join(CONTRACTS_DIR, 'landing.schema.json');

// Landing pages seed a project-local workspace on their first render: the
// schema, styles, and templates land in <project root>/.a2page/, and later
// renders prefer those copies. The project owns them from then on, so skill
// updates never overwrite local edits; the skill assets stay the fallback for
// anything the project does not provide.
const PROJECT_DIR = '.a2page';
const PROJECT_README = `# .a2page

Project-local copy of the landing assets, installed by the a2page renderer on
the first landing render. Rendering prefers these files over the skill's:

- landing.schema.json
- page.schema.json
- landing/landing.css
- landing/splash.css
- landing/components/*.eta
- landing/themes/*.css

Edit them here; the skill's own landing assets are never modified and remain
the fallback. Skill upgrades do not overwrite this directory. Delete it to
install a fresh copy on the next render (local edits are lost).
`;

function projectRootOf(dataDir) {
  for (let dir = dataDir; ; dir = path.dirname(dir)) {
    if (existsSync(path.join(dir, '.git'))) return dir;
    if (path.dirname(dir) === dir) return dataDir;
  }
}

async function installProjectLanding(projectDir) {
  const landingDir = path.join(projectDir, 'landing');
  await mkdir(landingDir, {recursive: true});
  await Promise.all([
    cp(path.join(LANDING_DIR, 'landing.css'), path.join(landingDir, 'landing.css')),
    cp(path.join(LANDING_DIR, 'splash.css'), path.join(landingDir, 'splash.css')),
    cp(path.join(LANDING_DIR, 'components'), path.join(landingDir, 'components'), {recursive: true}),
    cp(path.join(LANDING_DIR, 'themes'), path.join(landingDir, 'themes'), {recursive: true}),
    cp(LANDING_SCHEMA, path.join(projectDir, 'landing.schema.json')),
    cp(REPORT_SCHEMA, path.join(projectDir, 'page.schema.json')),
  ]);
  await writeFile(path.join(projectDir, 'README.md'), PROJECT_README);
}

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
precedence). Data with layout=landing automatically uses
contracts/landing.schema.json and landing.css, plus
assets/landing/themes/<theme file name> when present (otherwise the landing
page uses the neutral skeleton).

The first landing render in a project copies landing.schema.json,
page.schema.json (the generic Block allowlist), and
landing/{landing.css,splash.css,components/,themes/} into
<project root>/.a2page/ (the nearest .git ancestor of the data file). Later
renders prefer those project files; the skill's copies remain the fallback,
so landing customization stays in the project.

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
  if (node.type === 'logos' && Array.isArray(node.items)) {
    for (const item of node.items) {
      if (typeof item.src === 'string') item.src = await inlineImageSrc(item.src, root, 'logos');
    }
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
      if (block.aside) walk([block.aside], `${at}/${i}/aside`);
      if (block.media) walk([block.media], `${at}/${i}/media`);
    }
  };

  if (page.hero?.media) walk([page.hero.media], '/hero/media');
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
  const landing = page.layout === 'landing';
  // Read the top-level allowlist from the active schema so project-added
  // landing types are diagnosed correctly; the fallback covers schemas
  // without the usual LandingBlock definition.
  const landingTypes = new Set();
  for (const branch of rootSchema.$defs?.LandingBlock?.oneOf ?? []) {
    const name = branch.$ref?.match(/^#\/\$defs\/(.+)$/)?.[1];
    const type = name && rootSchema.$defs?.[name]?.properties?.type?.const;
    if (typeof type === 'string') landingTypes.add(type);
  }
  if (!landingTypes.size) {
    for (const type of ['section', 'proof', 'logos', 'quote', 'faq', 'project', 'cta']) landingTypes.add(type);
  }
  const topLanding = [...landingTypes].join(' / ');
  const visit = (block, path, top = false) => {
    if (!block || typeof block !== 'object' || !block.type) {
      errors.push(`  ${path}: missing type`);
      return;
    }
    if (landing && top && !landingTypes.has(block.type)) {
      errors.push(`  ${path}: landing pages accept only ${topLanding} at the top level; put generic blocks in section.blocks`);
      return;
    }
    if (landing && !top && landingTypes.has(block.type)) {
      errors.push(`  ${path}: landing blocks cannot nest; move it to the top level`);
      return;
    }
    if (!landing && landingTypes.has(block.type)) {
      errors.push(`  ${path}: ${block.type} is only for pages with layout: landing`);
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
    if (block.aside) visit(block.aside, `${path}/aside`);
    if (block.media) visit(block.media, `${path}/media`);
  };
  if (page.hero?.media) visit(page.hero.media, '/hero/media');
  (page.blocks ?? []).forEach((block, i) => visit(block, `/blocks/${i}`, true));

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
  const landing = page.layout === 'landing';
  // Landing pages seed <project root>/.a2page/ on first render and prefer
  // their copies afterwards. The skill's own samples and gallery renders must
  // keep reading live skill assets, or a stale copy would hide template
  // changes. A failed install must not block the render.
  const insideSkillDir = dataPath === SKILL_DIR || dataPath.startsWith(SKILL_DIR + path.sep);
  const projectRoot = landing && !insideSkillDir ? projectRootOf(path.dirname(dataPath)) : null;
  const projectDir = projectRoot ? path.join(projectRoot, PROJECT_DIR) : null;
  const projectLandingDir = projectDir ? path.join(projectDir, 'landing') : null;
  if (landing && projectDir && !existsSync(projectDir)) {
    try {
      await installProjectLanding(projectDir);
      console.log(`Installed project landing workspace: ${projectDir}`);
    } catch (error) {
      console.warn(`Could not install project landing workspace at ${projectDir}: ${error.message}; using the skill's landing assets.`);
    }
  }
  // Landing pages have their own contract and stylesheet; report pages use the
  // scaffold schema and never load landing.css.
  // A custom workspace may ship its own report schema; otherwise the shared
  // contract from the umbrella skill applies. Landing pages use the project's
  // landing contract when installed, then the shared one, unless --schema
  // overrides both.
  const workspaceSchema = path.join(root, 'page.schema.json');
  const projectSchema = projectDir && path.join(projectDir, 'landing.schema.json');
  const schemaPath = path.resolve(
    opts.schema ?? (landing
      ? (projectSchema && existsSync(projectSchema) ? projectSchema : LANDING_SCHEMA)
      : existsSync(workspaceSchema) ? workspaceSchema : REPORT_SCHEMA),
  );
  const [schema, styles] = await Promise.all([
    readFile(schemaPath, 'utf8').then(JSON.parse),
    readFile(cssPath, 'utf8'),
  ]);
  const themeCss = await readFile(themePath, 'utf8').catch((error) => {
    if (opts.theme) throw new Error(`Theme unreadable: ${themePath} (${error.code ?? error.message})`);
    return null; // legacy workspace: tokens still live inside theme.css
  });
  // Project copies win per file; anything absent falls back to the skill.
  const landingAsset = (name) =>
    projectLandingDir && existsSync(path.join(projectLandingDir, name))
      ? path.join(projectLandingDir, name)
      : path.join(LANDING_DIR, name);
  const landingCssPath = landingAsset('landing.css');
  const landingCss = landing
    ? await readFile(landingCssPath, 'utf8').catch((error) => {
        throw new Error(`Landing stylesheet unreadable: ${landingCssPath} (${error.code ?? error.message})`);
      })
    : '';
  // Landing layout decoration lives with the landing assets, matched by
  // theme file name. Report pages never load it; a theme without the file
  // gets the neutral landing skeleton from landing.css.
  const landingThemePath = path.join(landingAsset('themes'), path.basename(themePath));
  const landingThemeCss = landing
    ? await readFile(landingThemePath, 'utf8').catch((error) => {
        if (error.code === 'ENOENT') return '';
        throw new Error(`Landing theme unreadable: ${landingThemePath} (${error.code ?? error.message})`);
      })
    : '';
  // Splash pages add one stylesheet for the hero-less first screen and the
  // project showcase; it loads after landing.css so its layout overrides win.
  const splashCssPath = landingAsset('splash.css');
  const splashCss = landing && page.splash
    ? await readFile(splashCssPath, 'utf8').catch((error) => {
        throw new Error(`Splash stylesheet unreadable: ${splashCssPath} (${error.code ?? error.message})`);
      })
    : '';
  const css = [themeCss, landingThemeCss, styles, landingCss, splashCss].filter(Boolean).join('\n');

  const ajv = new Ajv2020({allErrors: true, strict: false});
  addFormats(ajv);
  // The landing schema references the generic Block/Link/Label definitions
  // from the scaffold schema by $id, so both must be registered.
  let sharedSchema = null;
  if (landing) {
    // The landing contract references page.schema.json by $id, so the shared
    // copy must be the one the project may have extended with components.
    const projectShared = projectDir && path.join(projectDir, 'page.schema.json');
    const sharedPath = projectShared && existsSync(projectShared)
      ? projectShared
      : existsSync(workspaceSchema) ? workspaceSchema : REPORT_SCHEMA;
    sharedSchema = JSON.parse(await readFile(sharedPath, 'utf8'));
    ajv.addSchema(sharedSchema);
  }
  const validate = ajv.compile(schema);
  if (!validate(page)) {
    const {errors: blockErrors, types} = diagnoseBlocks(page, schema, ajv, sharedSchema);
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
  const toc = landing ? [] : collectToc(page);

  await inlineImages(page, imageRoot, imageRootLabel);
  if (page.header && typeof page.header.logo === 'string') {
    page.header.logo = await inlineImageSrc(page.header.logo, imageRoot, 'header.logo');
  }
  if (page.header && typeof page.header.favicon === 'string') {
    page.header.favicon = await inlineImageSrc(page.header.favicon, imageRoot, 'header.favicon');
  }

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
  // Landing templates live outside the scaffold. Preload every .eta by name
  // into one store so includes resolve across both directories without
  // duplicating the shared block templates.
  eta.resolvePath = null;
  const loadTemplates = async (dir) => {
    for (const file of await readdir(dir)) {
      if (!file.endsWith('.eta')) continue;
      const filepath = path.join(dir, file);
      eta.loadTemplate(file.slice(0, -4), await readFile(filepath, 'utf8'), {filename: filepath});
    }
  };
  await loadTemplates(componentsDir);
  if (landing) {
    await loadTemplates(path.join(LANDING_DIR, 'components'));
    // Project templates load last so they win per file and keep the skill's
    // versions as the fallback for anything deleted locally.
    const projectComponents = projectLandingDir && path.join(projectLandingDir, 'components');
    if (projectComponents && existsSync(projectComponents)) await loadTemplates(projectComponents);
  }
  // header.favicon wins over the header logo, which doubles as the favicon
  // when it was inlined as a data URI; otherwise the theme logo becomes the
  // favicon. The icon document
  // has no page CSS, so the tokens its shapes use are declared inside it:
  // light values by default, dark values under the OS color scheme. Browsers
  // that ignore media queries in SVG favicons (Safari) keep the light version.
  let favicon;
  if (page.header && /^data:image\//i.test(page.header.favicon || '')) {
    favicon = page.header.favicon;
  } else if (page.header && /^data:image\//i.test(page.header.logo || '')) {
    favicon = page.header.logo;
  } else {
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
    favicon = `data:image/svg+xml,${encodeURIComponent(logo.replace(/^(<svg[^>]*>)/, `$1${iconStyle}`))}`;
  }
  const html = eta.render(landing ? 'landing-page' : 'page', {page, css, chart: renderChart, highlight: highlightCode, isIndexColumn, toc, mathDefs, printDate, theme: themeName, favicon, created, buildDate, dataHash});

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
