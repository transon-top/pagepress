# Page composition: blocks and rhythm

Prerequisite: `family` / `genre` are decided (see `genres.md`). This file decides two things: which block each beat uses, and which constants set the rhythm. The last section is the structural check before rendering.

## Choose blocks by the reaction they produce

Choosing a block is not choosing a style; it is choosing what the reader should feel at that point. The same `callout` is a conclusion box in a report and an aside in a story; the same `timeline` is an event index in a report and a map compressing time in a narrative. Block names stay the same while their function changes, and misuse starts here.

| Block | Role in a report | Role in a narrative | Typical misuse |
| --- | --- | --- | --- |
| `heading` | Navigation, scannable | Beat marker, scene change | Narrative headings read "Background / Current state / Summary" |
| `text` (lead) | Summary, conclusion first | Opening, scene first | A narrative opening gives the conclusion; the reader has no reason to continue |
| `callout` | Conclusion, risk, boundary | Aside, fact card, spoiler | One per section, so the reader feels repeatedly reminded |
| `stats` | Key-number dashboard | One or two anchors for scale | Four items stacked into a dashboard the reader cannot remember |
| `timeline` | Event index | Map showing the span | Used to tell the whole story, becoming a chronology |
| `compare` | Option trade-offs | The moment of choice, two fates | Comparing more than three at once; the reader drops out of the story |
| `code` | Copyable implementation | Evidence that you really did it | An 80-line complete file the reader skips |
| `divider` | Section break | Scene change, new time or viewpoint | Used in every section, becoming PowerPoint dividers |
| `text.notes` | Source, measure | Author aside that does not interrupt the main line | Moving body copy into margin notes |
| `todo` | Action items | Self-test, checklist | A task list at the end of a blog post |
| `card` | Information container | Further reading, CTA container | Nesting the whole page in a card |

The `text.notes` row deserves the most attention: a footnote in a report, it is the only component in a narrative that lets the author look up and speak without interrupting the main line — add a quip, cite a source, leave "I did not verify this one". Much of a technical blog's or technical history's credibility rests on it.

## Three dials

The same components serve both reading modes not by swapping blocks but by turning three content dials in opposite directions. The directions are reversed, which is where mistakes happen.

| Dial | Scanning (report) | Immersive (narrative) | Symptom of a wrong setting |
| --- | --- | --- | --- |
| Heading density | One h2 every 300–500 characters; headings navigate | One h2 every 800–1,200 characters; headings mark beats | A narrative at report density feels constantly interrupted |
| Block density | 2–3 information blocks per screen | One visual block every 600–900 characters | A screen of tables; the reader scrolls away |
| Paragraph length | 1–3 sentences, one judgment each | 3–6 sentences, one scene each | All single sentences, reading like slides |

## Rhythm constants

`h2_per_1000w` counts headings per 1,000 words; `visual_every` is the longest stretch of characters between two visual blocks; `max_same_block_run` caps consecutive same-type blocks (`text` is relaxed to 4); `section_chars_max` is the longest span without an h2.

| Constant | report | narrative |
| --- | --- | --- |
| `h2_per_1000w` | 2–3 | 1–1.5 |
| `visual_every` (characters) | 700 | 600–900 |
| `max_same_block_run` | 3 | 2 (`text` allows 4) |
| `table_cols_max` | 4 | 3 |
| `cell_chars_max` | 60 | 60 |
| `section_chars_max` | 1400 | 2200 |

## Adjacency rules

1. **Two adjacent beats never repeat the same type.** Two visual blocks side by side read as one figure; change the carrier (`table` to `steps`, `compare` to `table`) without deleting content.
2. **`text` runs at most 4 deep.** Three short paragraphs are normal prose; the fourth starts to look like a wall. At four, insert a visual anchor or an h2.
3. **At most 2 `callout` blocks per 1,000 characters.** More turns into "reminded in every paragraph", and the reminders stop working.
4. **`divider` only marks a change of time or viewpoint in narrative.** Using it in every section turns the page into slides.
5. **Visual blocks land on beat boundaries.** Switching block type three times inside one beat makes the reader think the topic changed.

## Block plan

1. Copy the `block` field from the beat table as each beat's primary block.
2. Check adjacency: change the type when a run exceeds the cap (change the carrier, keep the content).
3. Count visual gaps: add an anchor wherever `visual_every` is exceeded.
4. Check table column count and cell length; split the table or downgrade it to `list` when over.

Done when: every primary block exists in the schema; same-type runs stay within limits; table columns and cells stay within limits. Once the plan is final, the copy stage fills words without adding or removing blocks.

## Block capability boundaries

- `text` carries plain text only and parses no inline markup. To emphasize a word, start a new sentence or use `heading`; for extra explanation, use `text.notes`.
- `table` headers cannot be empty; sequence marks get their own first column with `index: true` and stay out of content cells.
- `hero`, `section`, `proof`, `logos`, `quote`, `faq`, and `cta` belong only to `layout: "landing"` pages; a report page using them is rejected by the schema. How to lay out a landing page is in `genres/landing.md`. In a report page, put someone else's words in a `callout` with the source in the neighboring `text`'s `notes` or the `footer`; use `card` + `links` for a primary button.

## Structural check

AI tells are mostly structural: vague evaluation is fixed sentence by sentence, but template structure and uniform rhythm can only be fixed structurally. The schema cannot see this — any valid JSON can lay out an ugly page.

| Symptom | Structural root cause | Mechanical rule |
| --- | --- | --- |
| Every section is three paragraphs plus a list | Generated by "section", not by "beat" | One structure block type exceeds 60% of a section |
| Uniform block density across the page | No distinction between climax and transition | Consecutive same-type visual blocks, or 5+ paragraphs of pure text |
| Equal paragraph and sentence lengths | Sentence-by-sentence generation with no length target | Paragraph length coefficient of variation < 0.25 |
| Background first, conclusion last | Paper-style openings dominate training data | No lead text or hook block in the first 3 blocks |
| Many table columns, two sentences per cell | Tables used as layout tools | Narrative page with >3 columns; cell >60 characters |
| A lifted ending | Not knowing how to stop, so add significance | Last block is text containing evaluative words |

Run before rendering:

```bash
node <skill dir>/tools/lint.mjs <data.json> --genre=narrative
```

`--genre` takes the family: `narrative` for narrative pages, `report` for judgment and learning pages; concrete narrative genre names such as `tech-blog` are also accepted. Lint assumes `blocks` already satisfies the schema; when the structure is invalid, fix render.mjs errors first, then run lint. Any warn returns 1, and non-zero counts as a failed generation. Findings point at `/blocks/<i>`, the same coordinates as schema errors.

| rule | Trigger | Level | Targeted fix |
| --- | --- | --- | --- |
| `same-run` | 3+ consecutive same-type blocks (`text` 5+) | warn | Change the type in the middle; keep the content |
| `section-single` | Section with 5+ blocks where one structure type has 4+ and >60% | warn | Replace one `table` with `steps` or `compare` |
| `section-long` | Span without h2 >2,200 characters (report 1,400) | info | Split the section or add an h2 |
| `no-visual` | >1,100 characters since the last visual block (report 700) | info | Add a visual anchor |
| `table-cols` | >3 columns (report 4) | warn | Cut to 3 columns and move the rest into body text; or downgrade to `list` |
| `cell-long` | Cell >60 characters | info | Split the sentence or move it into body text |
| `flat-paragraphs` | 5+ text paragraphs and length sd / mean < 0.25 | warn | Split one long paragraph and merge two short ones; touch only two |
| `hook` | First 3 blocks lack lead `text`, `callout`, `stats`, `compare`, or `image` | warn | Make the first block a lead scene or a conclusion callout |
| `closing` | Last block is `text` with evaluative words | warn | Delete the last paragraph; do not add a new one |
| `heading-template` | Heading is a template word (Background / Current state / Options / Summary…) | warn | Change the heading text only; leave the section structure alone |

Visual block set: `table` `chart` `plot` `compare` `stats` `timeline` `steps` `flow` `image` `diagram` `tikz` `asy` `code` `card` `todo`. `steps` counts as visual; four consecutive step groups tire the reader like four consecutive tables.

Rewriting the whole page is a failure signal: it means the middle layer failed to constrain the drafting layer, falling back to "solving three problems at once". Fix at `/blocks/<i>` and rerun.

Structural acceptance = lint exits 0; content acceptance = "Pre-delivery self-check" in `content-design.md`; sentence acceptance = "Pre-delivery self-check" in `anti-ai-writing.md`.
