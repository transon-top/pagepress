# Technical history: the timeline is a map, not the narrative

`genre = tech-story`, `family = narrative`.

## When to use

The history and origins of a technology, product, or standard. Readers do not want a chronology; they want "why did it end up like this".

## promise

The reader can restate a counterintuitive cause and effect. Cause and effect, not years. If you cannot write that causal chain, the page is only a chronology — switch to judgment or make it a reference page.

## Beat table

| # | Beat | Reader's reaction | Block | Words |
| --- | --- | --- | --- | --- |
| 1 | Scene reconstruction | I was there | `text ×2–3`, with equipment, weather, people | 200–300 |
| 2 | Fact card | This can be checked | `callout` (info) | 60–120 |
| 3 | Map | So the span was that long | `timeline`, ≤5 items | — |
| 4 | Inventory | What did the technology actually introduce | `table`, at most 3 columns | — |
| 5 | Counterintuition | My old explanation was wrong | `heading` + `text` + `callout` (warn) | 300–500 |
| 6 | Causal delay | Delay is not waste | `text ×2`, closing on a fact | 200–300 |

## Hard rules

1. **The timeline is only a map.** It compresses time across a span and sets scope; it does not create tension. Using it to tell the whole story turns the page into a chronology: readers remember years, not causes. One timeline per page at most, in the first three beats.
2. **Put people in the scene first, then show the axis.** Beat 1 describes what happened in a room on a day, not "In 1945, X proposed Y".
3. **The counterintuition beat is the center of gravity.** State the popular explanation first, then dismantle it. Without this beat the page only retells Wikipedia.
4. **Fact cards must be checkable.** Numbers, model names, and dates in the `callout` need sources; put them in the same beat's `text.notes` or the page `footer`. "Reportedly" and "about" do not appear in this beat.
5. **End on cause, not meaning.** Beat 6 explains why the delay happened and closes on a fact; no "this history teaches us" or "laid the foundation for X".

## Source discipline

Technical history usually fails on facts, not structure. Mark three kinds while writing:

| Type | Handling |
| --- | --- |
| Sourced hard facts (model numbers, dates, prices, headcounts) | State directly; may go into `callout` and `table` |
| Disputed claims (who invented it first, why this option was chosen) | Write "one account says… another says…"; take no side |
| Unverifiable detail (what people felt or said) | Atmosphere only; never carries an argument |

Treating the third kind as evidence is where this genre loses the most credibility.

## Block sequence skeleton

```
text ×2 (scene) → callout(info) (fact card)
→ timeline(5 items) → table(3 columns, technology inventory)
→ heading → text → text → callout(warn) (dismantle the popular explanation)
→ text ×2 (the causal delay)
```

## Failure modes

| Symptom | Fix |
| --- | --- |
| It opens with a year | Switch to a concrete scene: place, equipment, people present |
| The timeline has 9 items | Cut to 5 or fewer, keep turning points, merge the middle |
| "And then… and then…" throughout | Missing the counterintuition beat. Add "the popular explanation + why it fails" |
| Ending with "this history teaches us" | Delete it. Replace with the final fact of the causal delay |
| Three accounts blended together | Label the dispute explicitly; do not smooth it into one narrative |
