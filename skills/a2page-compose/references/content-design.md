# Page content design

Read this once before writing `data.json`. It covers four things: genre details for judgment and learning pages, ordering, headings, and tables. Family decisions and narrative beats are in `genres.md`; sentence-level copy (anti-AI tells, hard quotas, field guidance) is in `anti-ai-writing.md`; block pragmatics and rhythm are in `page-grammar.md`.

Skeletons to copy: `../a2page-render/assets/scaffold/sample-research.json` (research report), `sample-study-notes.json` (study notes), `sample-comparison.json` (option comparison), `sample-report.json` (delivery report).

## 1. Decide the genre first

One page serves one primary use. Mixing tutorial, how-to, reference, and explanation is the top cause of a muddled page (Diátaxis, the four kinds of documentation). An appendix may carry reference material, but do not teach, operate, and decide on the same page.

First decide the family per `genres.md`. Judgment and learning use this table; narrative (blog, technical history, science explainer, landing page) and `tutorial` use the beat tables in `genres.md`, not this table.

| Genre | Reader's question | Skeleton order | Primary order | Heading style |
| --- | --- | --- | --- | --- |
| Research report `report` | Is it worth it / what should we do | Conclusion and recommendation → key evidence → method → risk boundaries → appendix | Importance | Assertion |
| Option comparison `comparison` | Which one | Conclusion → criteria → comparison → conditional recommendation | Importance | Assertion |
| Study notes `notes` | How do I learn it | Goals/prerequisites → core model → concepts → pitfalls → practice/self-test → further reading | Cognitive dependency | Concept name or question |
| How-to `howto` | How do I do it | Goal → prerequisites → steps → verification → troubleshooting | Execution order | Verb phrase |
| Reference / data page `reference` | What is X | One-sentence explanation → categorized fact table → fields and definitions | Object structure | Noun phrase |
| Decision memo `decision` | Approve or not | Recommendation → reasons → alternatives → risks → ask | Importance | Assertion |
| Retro / weekly report `retro` | How did it go / what next | Results → deviation → causes → action items | Importance | Assertion |

Default block order:

| Genre | Block order |
| --- | --- |
| Research | `callout` (conclusion) → `stats` → `chart`/`table` → `compare` → `steps` (recommendation) → `callout` (boundaries) → `table` (method/appendix) |
| Comparison | `callout` (conclusion) → `table` (criteria) → `compare` → `table` (dimension by dimension) → `steps` (verification) |
| Learning | `text` (goals/prerequisites) → `callout` (one-sentence model) → `heading`+`text` (concept) → `compare` (commonly confused) → `steps` (worked example/practice) → `todo` (self-test) → `table` (quick reference) |
| How-to | `callout` (goal/prerequisites) → `steps` → `callout` (verification) → `table` (troubleshooting) |
| Reference | `text` (one-sentence explanation) → `table` → `code`/`formula` → `callout` (caution) |
| Decision | `callout` (recommendation) → `text` (reasons) → `table` (alternatives) → `callout` (risks) → `todo` (ask) |
| Retro | `stats` (results) → `timeline` → `text` (deviation/causes) → `todo` (action items) |

Block order is a default, not a quota; drop what is missing rather than fabricating blocks to fit the template.

## 2. Ordering

Judgment and learning pages have only three orders within a group (Minto pyramid): time (process sequence), structure (parts), and importance (conclusion first). Pick one primary order per page; you may switch within a level, but not across the page. Narrative orders by tension (scene → turn → resolution), per `genres.md`.

- Research reports, comparisons, decision memos, retros: importance. Conclusion/recommendation → support → detail.
- Study notes: cognitive dependency. Known → unknown, concrete → abstract, example → rule; each section may still lead with its conclusion.
- How-to: execution order. Goal → prerequisites → steps → verification.
- Reference/data pages: object structure. Lay out facts by the described object's grouping; no narrative.

Keep argument groups to 2–5 and MECE (mutually exclusive, collectively exhaustive). Facts under a group must support its conclusion; delete unsupporting facts or start a new group. Detail never precedes its conclusion.

## 3. Headings

Headings come in three tiers, each with one job.

| Tier | What to write | Rule |
| --- | --- | --- |
| `page.title` | Object + conclusion or topic | ≤60 characters (the schema limit); front-load keywords; no "deep dive", "complete guide", "everything you need to know" |
| `h2` / `h3` | This section's conclusion or topic | Reports use a full assertion (action title), ≤15 words / 2 lines, one message; learning uses a concept name or question; how-tos use a verb phrase; reference uses a noun phrase; narrative uses the beat name |
| Block titles / charts | What this block shows and how it is measured | No "as shown below"; `chart.note` carries unit + time window |

- Front-load keywords: put the word readers will search in the first two or three words; do not open with modifiers.
- Keep granularity even within a tier, but vary the sentence pattern or it reads like a template index.
- Headings-only test: read all `h2`/`h3` in sequence. Can you reconstruct the argument? If not, they are labels.
- Reports avoid questions; study notes may use them, since the question itself is a recall cue.
- Anti-patterns: Background / Current state / Advantages / Challenges / Outlook / Summary; slogans, metaphors, puns.

Heading examples:

- Bad: `Background` / `Current state` / `Advantages` / `Challenges` / `Outlook`
- Good: `A three-person team should pick RabbitMQ; revisit Kafka past 50M messages a day`
- Study notes: `Why B+ trees suit disk indexes` / `The three invariants of a B+ tree`
- How-to: `Export audit logs` / `Roll back to the previous version`

## 4. Layering

A page must read at three speeds (NN/g, Nielsen Norman Group):

- 3 seconds: title + first paragraph; know what the page is about and why to keep reading (reports give the conclusion, narrative gives a scene or hook).
- 30 seconds: all headings + each section's first sentence; know the argument's skeleton.
- 3–30 minutes: body and appendix.

How:

- Give the hook on the first screen: research = `title` + `lead` + conclusion `callout`; learning = goal + prerequisites + one-sentence model; how-to = goal + prerequisites; narrative = scene or `lead`, with the conclusion off the first screen.
- Each section's first sentence states its conclusion (judgment/learning) or its beat (narrative), then expands. Reading only first sentences should yield correct but incomplete information.
- A heading every 3–5 paragraphs/blocks; sentences ≤25 words; paragraphs ≤5 sentences; one `text` block does one thing.
- Progressive disclosure: judgment/learning use a TL;DR (one-sentence conclusion) → 5–8 key findings → detail → appendix; narrative uses scene → turn → cause and effect. Keep to 2–3 layers; each layer is self-contained; never hide the key information in the last layer.
- Each section reads independently: add one sentence of context and do not depend on the previous section (Every Page is Page One). TOC, anchors, and search can drop a reader into any section.
- Enable `toc` at ≥4 `h2` headings; key findings ≤8.

## 5. Genre-specific guidance

### Research report

- The executive summary has five parts: context/purpose, method, results, conclusion, recommendation. It takes 5–10% of the page and is written last but placed first.
- Results state; discussion explains. A conclusion carries its evidence and the conditions under which it holds; missing conditions mean the thinking is unfinished.
- Recommendations start with a verb and name the owner, time window, and acceptance criteria, in priority order. No "increase training" or "raise awareness".
- Method, sample, limitations, and data definitions go later; never into the conclusion paragraph.
- Every key finding must answer "so what"; if it cannot, it is still raw material.

### Option comparison

- Give the conclusion and selection criteria first, then the criteria and comparison. Criteria appear before the comparison, or the reader does not know what is being compared.
- Use `compare` for 2–3 options; switch to `table` beyond 3. Options need not have equal item counts.
- `verdict` says who wins under what conditions, not "each has pros and cons".
- Keep comparison dimensions to 5–8; every dimension must be able to change the choice.

### Study notes

- Order by cognitive dependency, not importance: goals/prerequisites → one-sentence model → concepts → pitfalls/boundaries → practice/self-test → further reading.
- One concept per section. Each concept has four parts: definition (one sentence) → concrete example → comparison with a familiar concept → boundary/counterexample. Without an example it is not yet study notes.
- Use a worked example to show the reasoning, not just the answer; then give 1–2 exercises of increasing difficulty.
- End each section with 1–3 self-test questions; put answers at the section end or later, letting readers answer first.
- Headings use concept names or questions; a question is a recall cue, not clickbait.

### How-to

- Goal → prerequisites → steps → verification → troubleshooting. Serve only "finish this task"; do not teach principles.
- Steps start with a verb and each carries a checkable result; prerequisites (permissions, versions, backups) come before the steps.
- Move principles, background, and alternatives to explanation docs; never stuff them into steps.

### Reference / data page

- The opening sentence says what it is and when to use it, then facts lay out by object structure.
- Tables follow section 6; this genre states facts only, with no evaluation or advice.

### Decision memo

- Recommendation → reasons → alternatives and why not → risks → ask (approve what, by when).
- The recommendation goes on the first screen; risks state triggers and responses, not "there is some risk".

### Retro / weekly report

- Results → deviation → causes → action items. Action items carry an owner and a deadline.
- The timeline lists only what happened; planned items are marked "planned".

## 6. Tables

- One object per row, one dimension per column. Column names are dimension names; never pack two kinds of information into one column — "author and date" should become "author" and "date".
- Sequence marks (`A`/`B`, `1`/`2`, step numbers) are optional and only for row references in body text; give them their own first column headed `#` or `No.`, with `"index": true` on the table block (which narrows the column). The cell holds only the label itself — not `A generates code` or `1. Install` — and the sequence never shares a cell with a row label.
- One value or one assertion per cell; numbers carry units, time windows, and sources; keep like values in one format (dates as `YYYY-MM`); column names state the measure, with no narrative or evaluation.
- `caption` states data source, time window, and definitions; never "as shown below".

Correct shape: `head: ["#", "Approach", "Mechanism"]`, row `["A", "Generate code", "The model writes HTML/JSX/CSS directly"]`. Wrong shape: `["A generates code", ...]`, or "author" and "date" squeezed into one column.

## 7. Pre-delivery self-check

1. Are family and genre unique? Does the page mix teaching, reference, decision, or narrative?
2. Is the primary order unique? Does any detail precede its conclusion?
3. Read only headings: can you reconstruct the argument? Do Background / Current state / Advantages / Challenges / Outlook / Summary appear?
4. First screen: within 3 seconds, can you see the conclusion (report), goal + prerequisites (learning), or a scene / hook (narrative)?
5. Does each section's first sentence give its conclusion (judgment/learning) or beat (narrative)? Can each section read independently?
6. Are key findings ≤8? Does a long page enable `toc`?
7. Study notes: does every concept have an example, a comparison, and a boundary? Is there a self-test?
8. Research report: do conclusions carry evidence and conditions? Are recommendations checkable? Are method/limitations stated?
9. Tables: one object per row and one dimension per column? Are sequence marks in their own column, with no `A generates code` merges?
10. Sentence-level copy: continue with "Pre-delivery self-check" in `anti-ai-writing.md`.
