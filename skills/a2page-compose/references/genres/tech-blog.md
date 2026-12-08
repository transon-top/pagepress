# Technical blog: six beats

`genre = tech-blog`, `family = narrative`.

## When to use

Technical writing where the author hit the problem first-hand and has a process to tell. It opens with "Last Wednesday someone dropped a screenshot in the group chat", not "As frontend engineering continues to evolve".

## promise

The reader can restate your judgment afterward, or take your cost list and convince a colleague. If you cannot write that promise, switch to the judgment genre, `report`.

## Beat table

| # | Beat | Reader's reaction | Block | Words |
| --- | --- | --- | --- | --- |
| 1 | Scene | That is exactly my situation | `text` (lead), with time, place, numbers | 80–150 |
| 2 | Elimination | They considered the alternatives | `text ×2` + `callout` (problem definition) | 200–300 |
| 3 | Failure | They also took a wrong turn | `text ×2–3`, or `list` | 200–300 |
| 4 | Turn | So that is the method | `heading` + `text` + `code` | 400–600 |
| 5 | Cost | They did not report only upsides | `table`, at most 3 columns | — |
| 6 | Boundary | I know when not to use it | `list`, 3 items | 80–150 |

## Hard rules

1. **The first two beats give no conclusion.** The most common failure is turning beat 1 into a summary: conclusion, then background, then three takeaways. That is a report shape; in a blog the reader decides "I already know the conclusion" within 3 seconds and leaves.
2. **The turn lands in beat 4.** The first three beats build credibility for it: I hit it, I ruled out alternatives, I went wrong. Drop one beat and the turn becomes an assertion.
3. **The cost beat is mandatory, and it covers costs, not benefits.** Credibility comes from cost. Columns are "Project / After / Cost", three of them; four squeeze into wrapping.
4. **Show only the key dozen lines of code.** A complete file gets skipped; anything beyond a dozen lines becomes a comment with an ellipsis.
5. **Stop when beat 6 is done.** The final block is a fact or a boundary list — no "hope this helps" or "there is no silver bullet".

## What each beat holds

**1 Scene**: one specific moment + one verifiable number. "At 9:40 on Tuesday morning, ops dropped a screenshot in the group chat: the homepage was blank, LCP 4.8 seconds." No industry background, no "as the business grew".

**2 Elimination**: at least two ruled-out possibilities, each with one negative fact ("API P95 is only 210 ms, ruled out"). The `callout` reframes the problem as something checkable in one sentence.

**3 Failure**: two wrong turns, explaining why each seemed reasonable at the time. This lowers the reader's defenses — they also took wrong turns, so it does not read as showing off.

**4 Turn**: the method finally appears. Give one sentence of intuition about the mechanism, then the code. One sentence before and after the code; do not paste and walk away.

**5 Cost**: a three-column table. Benefits may take one row; costs take at least three. How many milliseconds slower, how many extra build minutes, which process now needs maintaining — all with numbers.

**6 Boundary**: no more than three. What scale not to use it at, what team not to use it in, when to switch back.

## Block sequence skeleton

```
text(lead) → text → text → callout(info)
→ text → text → text
→ heading → text → code
→ table(3 columns)
→ list(3 items)
```

## Failure modes

| Symptom | Fix |
| --- | --- |
| The first paragraph is the conclusion | Move the conclusion to the start of beat 4; make beat 1 a scene |
| "We did A, B, and C" throughout | Missing the failure beat. Add two wrong turns, or switch to judgment |
| An 80-line code block | Cut to a dozen lines; the rest becomes an ellipsis comment |
| Ending with "the future is bright" | Delete it. The last block should be `list` or a factual `text` |
| A 5-column table | Cut to 3 columns and move the rest into body text |
