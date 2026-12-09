#!/usr/bin/env node
/* a2page composition lint — the schema guarantees valid structure; this
 * script checks whether the page reads well.
 *
 *   node lint.mjs <data.json> [--genre=narrative|report]
 *   Narrative genre names (tech-blog / tech-story / science) count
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
const NARRATIVE = ['narrative', 'tech-blog', 'tech-story', 'science'].includes(RAW_GENRE)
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
const GENRE_LABEL = GENRE
const issues = []
const add = (level, i, rule, msg, where) => issues.push({ level, i, rule, msg, where })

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
