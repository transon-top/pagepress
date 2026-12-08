# Science explainer: dismantle the misconception, give the mechanism, then the numbers

`genre = science`, `family = narrative`.

## When to use

Explaining why a principle, phenomenon, or technology works. The reader has no specialist background but still expects a defensible conclusion.

## promise

The reader can explain it to someone else in one sentence and knows what they used to get wrong. Making them merely "feel they understood" is not success.

## Beat table

| # | Beat | Reader's reaction | Block | Words |
| --- | --- | --- | --- | --- |
| 1 | Phenomenon | I have seen this | `text` (lead), a reproducible concrete scene | 60–100 |
| 2 | Misconception | So I had it wrong all along | `heading` + `text` + `callout` (warn) | 300–400 |
| 3 | Mechanism | Two layers and I get it | `steps` or ordered `list`, 2–4 items | 300–500 |
| 4 | Scale | Now I know the difference in size | `stats`, ≤4 items; or `table` | — |
| 5 | Contrast | What changes under other conditions | `table`, 2–3 columns | — |
| 6 | Verifiable | I can try this myself | ordered `list`, 3 steps | 100–150 |

## Hard rules

1. **Numbers and formulas come later.** Science explainers run opposite to reports: readers first need an acceptable intuition (one lane, two people shouting on the same frequency) before they care about scale; numbers first are remembered as numbers, not mechanism.
2. **Beat 2 states one concrete misconception.** Not "many people think…" — write the full version of the misconception and why it looks reasonable. The more it resembles the reader's own thought, the better the dismantling works.
3. **Keep the mechanism to two layers.** The first gives the intuitive model, the second a boundary or exception. Three or more layers are not remembered or laid out well.
4. **`stats` holds at most 4 items of the same dimension.** Mixing "2.4 GHz / 30% / 1947" is a data pile, not a scale comparison.
5. **Beat 6 is actionable.** Three steps or fewer that the reader can do tonight (boil a cup of water, run a ping, run one command) — not "for further study, see".

## How to write the mechanism

Each `steps` item is a link in the mechanism, not an operating step. Write "2.45 GHz was set aside for industrial, scientific, and medical use, so no license is needed", not "first open Settings".

Each step: one assertion + one why + one counterexample. Missing any one and the reader falls off at that link.

Do not open with "simply put". It usually means the next sentence is neither simple nor accurate; give the accurate short sentence directly.

## Block sequence skeleton

```
text(lead, phenomenon) → heading → text → callout(warn) (misconception)
→ steps(3-step mechanism) → stats(≤4) or table
→ table(contrast) → list(ordered, 3 verifiable steps)
```

## Failure modes

| Symptom | Fix |
| --- | --- |
| It opens with a formula | Replace with the phenomenon; move the formula after the mechanism, or downgrade it to a `formula` block |
| "Many people think…" with nothing concrete after | Write the full misconception, including when it would hold |
| The mechanism has five layers | Cut to two; move the rest into the contrast beat |
| `stats` mixes dimensions | Switch to a `table`, or keep only 3 same-dimension items |
| Ending with "science is fun" | Delete it. The last block should be the verifiable checklist |
| Advancing with "actually" or "as everyone knows" | Both signal missing argument; replace with a concrete mechanism |
