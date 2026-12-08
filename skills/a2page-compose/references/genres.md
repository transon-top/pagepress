# Genres and beats

Decide the family before writing, then take the beat table. Judgment and learning skeletons live in `content-design.md`; narrative genres and `tutorial` beat tables live in `genres/`, and you read only the matching one.

## One question decides the family

What question is in the reader's head when they open the page?

| Reader's question | Family | Primary order | Genres |
| --- | --- | --- | --- |
| Which should I pick / what is the conclusion | `report` (judgment) | Importance: conclusion first | `report` `comparison` `decision` `retro` |
| How do I use this / how do I learn it | `learning` | Cognitive dependency: known to unknown | `notes` `reference` `howto` `tutorial` |
| What happened next / why did it end up this way | `narrative` | Tension: scene to turn | `tech-blog` `tech-story` `science` `landing` |

Judgment answers "which one", learning answers "how do I learn it", narrative answers "what happened next". The third answer always lies in the next paragraph, so narrative cannot lead with the conclusion.

Genre follows the reader's intent on entry, not the topic. The same Docker article is learning for "how do I use it", narrative for "why we pulled it from production", and judgment for "we tested 12 things". Read the user's verb: telling what happened is narrative, helping me choose is judgment, teaching me to use it is learning.

## Take the structure

Look up the genre in this table and read only the matching row:

| genre | Structure file |
| --- | --- |
| `report` `comparison` `decision` `retro` `notes` `reference` `howto` | `content-design.md`: genre order, default block order, headings and tables |
| `tech-blog` | `genres/tech-blog.md`: six beats |
| `tech-story` | `genres/tech-story.md`: six beats |
| `science` | `genres/science.md`: six beats |
| `tutorial` | `genres/tutorial.md`: six beats |
| `landing` | `genres/landing.md`: eight beats |

`tutorial` is learning but has its own beat table; `notes` / `reference` / `howto` still follow the `content-design.md` skeleton.

## Decision priority

When the user's clues conflict, take this order:

1. There is a causal chain in time (A causes B causes C) and the user stresses the process → narrative.
2. There is one correct next action → learning.
3. The reader must make a trade-off → judgment.
4. None of the above: longer than 1,500 words and written for an external reader → narrative; otherwise judgment.

## Hard rules

- **One page serves one family.** The symptom of mixing is "each section reads alone, but the page does not": the opening sets a narrative scene, the middle gives a judgment table, and the reader loses track of what they are reading. Split it into two pages.
- **The family decides two things**: the ordering basis and the rhythm constants ("Rhythm constants" in `page-grammar.md`).
- **There are only three ordering bases**: importance for judgment, cognitive dependency for learning, tension for narrative. A narrative turn lands in the middle-to-late stretch, not paragraph 1.
- **A reference page is a special case of learning**: one object per page, block order equals field order, no narrative and no advice, no beat table.

## promise

`promise` is what the reader can do afterward; use it to check the beat table in reverse.

| Fails | Passes |
| --- | --- |
| Introduces the principles of WebSocket | Can say why long polling falls short here |
| Covers the history of the microwave oven | Can restate the causal chain in "delay is not waste" |
| Showcases our logging product | Can judge in three minutes whether it replaces the current stack |

Test: "introduces", "covers", "showcases", "shares" mean it is not clear yet; rewrite as "can say / can judge / can restate / can build". If you cannot write a promise, the genre is not settled.

## outline.json (long-form strict mode)

Above 2,000 words, write `outline.json` next to data.json before writing `blocks`; for 800–2,000 words, write only `beats` into `outline.json`; under 800 words, write nothing to disk.

```json
{
  "genre": "tech-story",
  "family": "narrative",
  "promise": "Can restate a counterintuitive cause and effect",
  "beats": [
    {"id": "scene",  "purpose": "Put the reader in the 1968 venue", "block": "text",     "words": 250},
    {"id": "anchor", "purpose": "Give one checkable fact",          "block": "callout",  "words": 80},
    {"id": "map",    "purpose": "Show the 1945–1984 span",          "block": "timeline", "items": 5},
    {"id": "twist",  "purpose": "Dismantle the 'immature tech' story", "block": "callout", "words": 120}
  ],
  "rhythm": {"h2_per_1000w": 1.5, "visual_every": 800, "max_same_block_run": 2}
}
```

- `promise`: what the reader can do afterward, per the previous section.
- `beats[].purpose`: write the reader's reaction, not a content summary. "Explain the background" fails; "Let the reader know they have ruled out the alternatives" passes.
- `beats[].block`: only a block name from the schema; if it is wrong, the copy stage will force the wrong block.
- `rhythm`: copy from the constants table in `page-grammar.md`; do not invent values.

Block boundaries should land on beat boundaries: one beat can become `text ×3`, or two beats can merge into one block; do not switch block type three times inside one beat.

## Signs of a bad call

| Symptom | Meaning |
| --- | --- |
| Three paragraphs of background before "I" appears in the fourth | Narrative written as judgment — background is judgment's elimination section, not a narrative opening |
| Every section ends with a mini-summary | A learning or judgment structure applied to narrative; the reader keeps getting interrupted |
| Headings read "Background / Current state / Options / Summary" | Label headings; the page has no content claim, and the genre is probably unsettled too |
| Nowhere does the text say "but" | Without a turn there is no tension; calling it narrative is a misjudgment — switch to judgment or learning |
