#!/usr/bin/env node
/* a2page composition lint — the schema guarantees valid structure; this
 * script checks whether the page reads well.
 *
 *   node lint.mjs <data.json> [--genre=narrative|report]
 *   Narrative genre names (tech-blog / tech-story / science / landing) count
 *   as narrative.
 *
 * Every finding points at /blocks/<i>, the same coordinate system as
 * render.mjs schema errors, so an agent fixes that one block instead of
 * rewriting the page.
 *
 * Rules stay narrow: structural problems only (rhythm, density, column
 * count, first screen, ending), never copy quality. Thresholds are
 * heuristics; tune the MAX constants for your pages.
 */
import { readFileSync } from 'node:fs'

const FILE = process.argv.slice(2).find((a) => !a.startsWith('--'))
const RAW_GENRE = (process.argv.find((a) => a.startsWith('--genre=')) || '').split('=')[1] || 'report'
const NARRATIVE = ['narrative', 'tech-blog', 'tech-story', 'science', 'landing'].includes(RAW_GENRE)
const GENRE = NARRATIVE ? 'narrative' : 'report'

const MAX = {
  sectionShare: 0.6,   // flag one block type above 60% of a section (applies at 5+ blocks)
  sectionChars: NARRATIVE ? 2200 : 1400, // longest span without an h2
  gapToVisual: NARRATIVE ? 1100 : 700,   // characters without a visual block before it counts as a gap
  tableCols: NARRATIVE ? 3 : 4,
  cellChars: 60,
  paraSd: 0.25,        // paragraph length sd / mean; below this the rhythm is flat
  minTextsForSd: 5
}

const VISUAL = new Set([
  'table', 'chart', 'plot', 'compare', 'stats', 'timeline', 'steps',
  'flow', 'image', 'diagram', 'tikz', 'asy', 'code', 'card', 'todo'
])
const TEMPLATE_HEADINGS = ['Background', 'Current state', 'Advantages', 'Challenges', 'Outlook', 'Summary', 'Introduction', 'Overview', 'About']
const CLOSING_WORDS = ['the future is bright', 'stay tuned', "let's", 'a new chapter', 'this is the power of', 'only by', 'full of hope']

const page = JSON.parse(readFileSync(FILE, 'utf8'))
const blocks = page.blocks || []
const LANDING = page.layout === 'landing'
const GENRE_LABEL = LANDING ? 'landing' : GENRE
const issues = []
const add = (level, i, rule, msg, where) => issues.push({ level, i, rule, msg, where })

/* `continues` joins a block to the one above it; there is nothing to join on
 * the first block. */
if (LANDING) {
  blocks.forEach((b, i) => {
    if (b.continues && i === 0) {
      add('warn', i, 'landing-continue-first', 'continues: true needs a previous block to join')
    }
  })
}

/* A splash page is a wordmark plus destinations, not a promise/proof/action
 * funnel: the hero and proof beats do not exist and the cta may sit before a
 * closing project showcase. Only the single action still needs checking. */
if (LANDING && page.splash) {
  const ctas = blocks.filter((b) => b.type === 'cta')
  if (!ctas.length) add('warn', 0, 'splash-cta', 'Splash page is missing its cta block')
  if (ctas.length > 1) add('warn', blocks.indexOf(ctas[1]), 'splash-cta', 'Only one cta block is allowed')
  const warns = report()
  process.exit(warns > 0 ? 1 : 0)
}

/* Landing pages are section stacks, not flat block streams. Check the few
 * structural promises the schema cannot see; generic rhythm rules would read
 * the section wrappers as prose and report false positives. */
if (LANDING) {
  const ctas = blocks.filter((b) => b.type === 'cta')
  const proofs = blocks.filter((b) => b.type === 'proof')
  const sections = blocks.filter((b) => b.type === 'section')

  if (!sections.length) add('warn', 0, 'landing-sections', 'A landing page needs at least two sections')
  if (sections.length === 1) add('warn', 0, 'landing-sections', 'Only one section; a landing page advances by sections')
  if (!proofs.length) add('info', 0, 'landing-proof', 'No proof strip; the page lacks a verifiable number after the hero')
  if (proofs.length > 1) add('warn', blocks.indexOf(proofs[1]), 'landing-proof', 'Only one proof strip is allowed')
  if (!ctas.length) add('warn', 0, 'landing-cta', 'Landing page is missing the closing cta block')
  if (ctas.length > 1) add('warn', blocks.indexOf(ctas[1]), 'landing-cta', 'Only one cta block is allowed')
  if (ctas.length && blocks.at(-1).type !== 'cta') {
    add('warn', blocks.indexOf(ctas.at(-1)), 'landing-cta-last', 'cta must be the last block; the ending keeps one action')
  }

  blocks.forEach((b, i) => {
    if (b.type === 'section') {
      if (!b.title && (b.layout || 'stack') !== 'center') {
        add('warn', i, 'landing-section-title', 'Every regular landing section needs a title; a pure brand visual uses layout: center')
      }
      if (b.blocks.some((x) => x.type === 'heading')) {
        add('warn', i, 'landing-nested-heading', 'Do not nest heading inside section: the section title is already the h2')
      }
      if (b.blocks.length > 4) {
        add('info', i, 'landing-dense', `Section has ${b.blocks.length} blocks; landing sections read best with 4 or fewer`)
      }
    }
    if (b.type === 'quote' && !b.source) {
      add('info', i, 'landing-quote-source', 'Quote has no source; omit it unless the source is real')
    }
  })

  /* Visual-weight ledger. Every beat is L (left), R (right), C (center) or
   * W (full width). The template guarantees a centered hero without media;
   * these checks stop the copy from stacking three left-heavy sections or
   * flipping sides on every row. */
  const WIDE = new Set([
    'table', 'compare', 'code', 'chart', 'plot', 'image', 'diagram',
    'asy', 'tikz', 'stats', 'flow', 'timeline'
  ])
  const sideOf = (b) => {
    if (b.type === 'proof' || b.type === 'faq' || b.type === 'cta') return 'W'
    if (b.type === 'quote') return (b.text || '').length > 120 ? 'L' : 'C'
    if (b.type !== 'section') return 'W'
    const layout = b.layout || (b.aside ? 'split' : 'stack')
    if (layout === 'center') return 'C'
    if (layout === 'split') return 'R'
    if (layout === 'flip') return 'L'
    const kinds = (b.blocks || []).map((x) => x.type)
    if (kinds.some((t) => WIDE.has(t))) return 'W'
    const steps = (b.blocks || []).find((x) => x.type === 'steps')
    if (steps && steps.items.length >= 2 && steps.items.length <= 4) return 'W'
    return 'L'
  }

  const heroMedia = page.hero?.media
  if (heroMedia && ['text', 'list', 'heading', 'todo', 'divider'].includes(heroMedia.type)) {
    add('warn', -1, 'landing-hero-media', `hero.media is ${heroMedia.type}, too light to carry the split; use image / diagram / chart / code / compare`, '/hero/media')
  }
  const beats = [heroMedia ? 'R' : 'C', ...blocks.map(sideOf)]
  const n = beats.length

  for (let i = 2; i < n; i++) {
    if (beats[i] === beats[i - 1] && beats[i] === beats[i - 2] && (beats[i] === 'L' || beats[i] === 'R')) {
      add('warn', i - 1, 'landing-balance-run',
        `Three consecutive sections lean ${beats[i] === 'L' ? 'left' : 'right'}; switch the third side or insert a full-width/centered section`)
    }
  }

  if (n >= 5) {
    for (let i = 1; i < n; i++) {
      const a = beats[i - 1]
      const b = beats[i]
      if ((a === 'L' && b === 'R') || (a === 'R' && b === 'L')) {
        add('warn', i - 1, 'landing-balance-flip', 'Left and right weight flip directly; put a full-width or centered section between them')
      }
    }
    const neutral = beats.filter((x) => x === 'W' || x === 'C').length
    if (neutral < 2) {
      add('warn', 0, 'landing-balance-rhythm', `Across ${n} beats only ${neutral} are full-width/centered; keep at least 2 so the page can breathe`)
    }
    if (!beats.includes('R')) {
      add('warn', 0, 'landing-balance-right', 'No right-weighted section; let the visual sit on the right at least once')
    }
  }

  blocks.forEach((b, i) => {
    if (b.type !== 'section') return
    const layout = b.layout || (b.aside ? 'split' : 'stack')
    if (layout === 'center') {
      const text = [b.title, b.lead, ...(b.blocks || []).map((x) => x.text || x.title || '')].join('')
      if (text.length > 90) {
        add('warn', i, 'landing-center-long', `Centered section runs ${text.length} chars; C holds a short line only (≤90 chars), so left-align longer text`)
      }
      if ((b.blocks || []).some((x) => !['text', 'image'].includes(x.type))) {
        add('warn', i, 'landing-center-block', 'A centered section holds only text or one image; left-align lists, tables and steps')
      }
    }
    if (b.aside && ['text', 'list', 'heading', 'todo', 'divider'].includes(b.aside.type)) {
      add('warn', i, 'landing-aside-weak', `aside is ${b.aside.type}, too light to balance the text; use image / diagram / chart / code / compare / table`)
    }
  })

  const warns = report()
  process.exit(warns > 0 ? 1 : 0)
}

const textOf = (b) =>
  b.text || b.title || b.caption || (b.items || []).map((x) => x.text || x.title || '').join('')

const len = (b) => textOf(b).length

/* 1. Consecutive same-type blocks: a page of stripes starts here.
 * Paragraphs are the exception: four short texts still read as prose; five
 * start to look like a wall. */
const maxRun = (type) => (type === 'text' ? 5 : 3)
let run = 1
for (let i = 1; i <= blocks.length; i++) {
  if (i < blocks.length && blocks[i].type === blocks[i - 1].type) {
    run++
  } else {
    if (run >= maxRun(blocks[i - 1].type)) {
      const t = blocks[i - 1].type
      add('warn', i - run, 'same-run', `${run} consecutive ${t} blocks; insert a different type between them or drop one`)
    }
    run = 1
  }
}

/* 2. First-screen hook: the first 3 blocks need a conclusion or a scene, not
 * just titles and setup */
const first3 = blocks.slice(0, 3)
const hasHook = first3.some(
  (b) => b.type === 'callout' || b.type === 'stats' || b.type === 'compare' ||
         (b.type === 'text' && b.lead) || b.type === 'image'
)
if (!hasHook) add('warn', 0, 'hook', 'No hook in the first 3 blocks: add lead text (scene) or a callout (conclusion)')

/* 3. Section rhythm: one block type dominating a section, or a long run
 * without an h2 */
const sections = []
let cur = { h2: null, start: 0, items: [] }
blocks.forEach((b, i) => {
  if (b.type === 'heading' && (b.level || 2) <= 3) {
    sections.push(cur)
    cur = { h2: b.text, start: i, items: [] }
  }
  cur.items.push({ b, i })
})
sections.push(cur)

for (const s of sections) {
  const chars = s.items.reduce((n, { b }) => n + len(b), 0)
  if (chars > MAX.sectionChars) {
    add('info', s.start, 'section-long',
      `"${s.h2 || 'Opening'}" runs ${chars} chars without an h2; narrative pages read best at ≤${MAX.sectionChars}`)
  }
  if (s.items.length >= 5) {
    // Text and headings are the page base, not part of the test; only the
    // structural visual blocks matter here
    const structural = s.items.filter(({ b }) => b.type !== 'text' && b.type !== 'heading')
    const counts = {}
    for (const { b } of structural) counts[b.type] = (counts[b.type] || 0) + 1
    const [topType, topN] = Object.entries(counts).sort((a, b) => b[1] - a[1])[0] || []
    if (topN && topN >= 4 && topN / structural.length > MAX.sectionShare) {
      add('warn', s.start, 'section-single',
        `In "${s.h2 || 'Opening'}", ${topN} of ${structural.length} structural blocks are ${topType}; carry some of them with another type`)
    }
  }
}

/* 4. Visual gap: too much unbroken text with no place to stop */
let sinceVisual = 0
blocks.forEach((b, i) => {
  if (VISUAL.has(b.type)) { sinceVisual = 0; return }
  sinceVisual += len(b)
  if (sinceVisual > MAX.gapToVisual) {
    add('info', i, 'no-visual', `${sinceVisual} chars since the last visual block; add a visual anchor`)
    sinceVisual = 0
  }
})

/* 5. Tables: column count and cell length */
blocks.forEach((b, i) => {
  if (b.type !== 'table') return
  if (b.head.length > MAX.tableCols) {
    add('warn', i, 'table-cols', `${b.head.length} columns; ${GENRE} layouts read best at ≤${MAX.tableCols} (otherwise every cell wraps)`)
  }
  b.rows.forEach((r, ri) => {
    r.forEach((c, ci) => {
      if (String(c).length > MAX.cellChars) {
        add('info', i, 'cell-long', `Row ${ri + 1}, column ${ci + 1} runs ${String(c).length} chars; split the sentence or move it into body text`)
      }
    })
  })
})

/* 6. Uniform paragraphs: a tiny length deviation means every paragraph is the
 * same size, which reads as machine rhythm */
const paras = blocks.filter((b) => b.type === 'text').map((b) => b.text.length)
if (paras.length >= MAX.minTextsForSd) {
  const mean = paras.reduce((a, b) => a + b, 0) / paras.length
  const sd = Math.sqrt(paras.reduce((a, b) => a + (b - mean) ** 2, 0) / paras.length)
  if (sd / mean < MAX.paraSd) {
    add('warn', 0, 'flat-paragraphs',
      `${paras.length} paragraphs, mean ${mean.toFixed(0)} chars, sd ${sd.toFixed(0)}; lengths lack variation`)
  }
}

/* 7. Ending: a final block with evaluative words is usually a forced lift */
const last = blocks[blocks.length - 1]
if (last && last.type === 'text') {
  const hit = CLOSING_WORDS.find((w) => last.text.includes(w))
  if (hit) add('warn', blocks.length - 1, 'closing', `Ending contains "${hit}"; stop when the facts end and delete the line`)
}

/* 8. Headings: template words */
blocks.forEach((b, i) => {
  if (b.type !== 'heading') return
  const hit = TEMPLATE_HEADINGS.find((w) => b.text.trim() === w || b.text.trim().startsWith(w))
  if (hit) add('warn', i, 'heading-template', `Heading "${b.text}" is a template word; replace it with this section's conclusion`)
})

/* Output */
function report() {
  const order = { warn: 0, info: 1 }
  issues.sort((a, b) => order[a.level] - order[b.level] || a.i - b.i)
  const warns = issues.filter((x) => x.level === 'warn').length

  console.log(`\n${FILE}  [${GENRE_LABEL}]  ${blocks.length} blocks  ${warns} warn / ${issues.length - warns} info\n`)
  for (const it of issues) {
    console.log(`  ${it.level === 'warn' ? '⚠' : '·'} ${it.where ?? `/blocks/${it.i}`}  ${it.rule}: ${it.msg}`)
  }
  if (!issues.length) console.log('  No issues found')
  return warns
}

process.exit(report() > 0 ? 1 : 0)
