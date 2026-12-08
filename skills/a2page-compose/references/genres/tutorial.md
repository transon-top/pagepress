# Tutorial: one concept per section, all four parts required

`genre = tutorial`, `family = learning`.

## When to use

The reader goes from "cannot" to "can", and is willing to read in order. Difference from `howto`: a tutorial builds understanding, while `howto` only needs the reader to follow through.

## promise

The reader can complete the task independently afterward and judge whether they did it right. "Can complete" alone is not enough — the self-test beat exists so they know whether they have learned it.

## Beat table

| # | Beat | Block | Notes |
| --- | --- | --- | --- |
| 1 | Goal and prerequisites | `text` + `list` | 80–150 words. The reader decides "should I learn this"; state required background |
| 2 | One-sentence model | `callout` (info) | 40–80 words. Skeleton first, details later; one sentence on what this solves |
| 3 | Concepts (repeat N times) | `heading` + `text` + `diagram`/`formula` | One concept per section, 300–500 words |
| 4 | Worked example | `steps` + `code` | Show the reasoning, not just the answer |
| 5 | Pitfalls | `compare` (correct/misconception) | Put misconception and correct version side by side |
| 6 | Self-test | `todo`, 3–5 items | Make the reader produce something; answers at the section end |

## Hard rules

1. **Order by cognitive dependency, not importance.** The reader must understand A before B, even if B matters more. Only judgment pages order by importance; tutorials never mix.
2. **One concept per section, all four parts required: one-line definition, one example, one comparison, one boundary.** Without a definition the reader cannot remember it; without an example they cannot use it; without a comparison they cannot tell it apart; without a boundary they misuse it.
3. **Skeleton before detail.** Beat 2's one-sentence model is the skeleton, and every later concept hangs on it. Without it, the reader is lost by section three.
4. **The example runs, and shows the reasoning.** Final code alone gives the answer without the solution, so the reader cannot transfer it. Each `steps` item explains why, not "click here".
5. **Pitfalls use `compare`, not a list.** Misconception and correct version side by side stick better than the correct version alone; a "cautions" list fails because the reader cannot tell which item is theirs.
6. **The self-test has checkable answers.** "Think about it" does not count; the reader must be able to check right and wrong themselves.

## Four-part template for a concept section

```
One-line definition: X is the kind of <genus> that <differentia>.
One example: the most common use, with input and output.
One comparison: how X differs from the most confusable Y (one difference, not five).
One boundary: when X does not apply.
```

If four sentences suffice, write four. If 500 words pass without a boundary, the concept is not thought through.

## Block sequence skeleton

```
text(goal) → list(prerequisites) → callout(info, one-sentence model)
→ heading concept 1 → text → diagram
→ heading concept 2 → text → formula
→ heading worked example → steps(3 steps) → code
→ heading pitfalls → compare(correct/misconception)
→ heading self-test → todo(3–5)
```

## Failure modes

| Symptom | Fix |
| --- | --- |
| The hardest concept comes first | Reorder by dependency; move prerequisite concepts earlier |
| A concept section has only a definition and code | Add the comparison and boundary; missing one part means it is unfinished |
| The example is only final code | Switch to `steps` plus key excerpts, each with a reason |
| Pitfalls written as "8 cautions" | Switch to `compare` with 2–3 misconception/correct pairs |
| Self-test questions have no answers | Add answers, or reveal them at the end of the section |
| "Next, let's look at…" stitches the page together | Missing the skeleton. Return to beat 2 and write the one-sentence model |
