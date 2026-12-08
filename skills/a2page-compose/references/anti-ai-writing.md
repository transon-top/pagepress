# Page copy: removing AI tells

This file governs sentences only. Genre, order, and heading tiers live in `content-design.md`.

An AI-sounding report comes from three places: vague evaluation, template structure, and uniform rhythm. Synonyms do not fix them; deleting words and adding facts does. Vague evaluation is handled here; template structure and uniform rhythm are composition problems, handled in "Structural check" in `page-grammar.md`.

Judge by density, not single hits. The list below is a quota, not an instant death sentence; headings, lists, tables, and passive voice are not AI tells in a report, so do not turn a structured report into prose to "sound human", and do not force first person.

## Hard quotas (search item by item when done)

| Item | Quota | Fix |
| --- | --- | --- |
| Background filler: "In today's…", "As … continues to evolve", "It is well known", "Needless to say" | 0 | Delete; open with the object and the conclusion |
| Formulaic connectors: "Firstly / Secondly / Finally", "In conclusion", "It can be seen that", "Meanwhile", "On the one hand… on the other hand" | 0 | Delete; connect with the order of facts |
| Emphasis shells: "It is worth noting", "It should be noted", "Undoubtedly", "Cannot be ignored", "We must recognize" | 0 | Delete |
| Meta-commentary: "This article", "Next", "Below we", "Let's", "Before we begin" | 0 | Delete |
| Nominalization: conduct / perform / make / take / provide / give / deliver / achieve + noun | 0 | Restore the verb: "conduct an optimization" → "tune"; "achieve growth" → "grow from 30k to 42k" |
| Business jargon: empower, leverage, closed loop, align, synergize, granularity, underlying logic, mindset, moat, ecosystem position, pain point, track, north star | 0 | Replace with a concrete action, or delete |
| Evaluative words: important, key, core, significant, huge, far-reaching, excellent, powerful, perfect, ultimate | Each must carry an object and a number/fact | Delete when it cannot |
| Closing slogans: "May…", "The future is bright", "This is the power of…", "Only by… can…" | 0 | Delete; stop when the facts end |
| Em dash — | ≤1 per page | Use a comma, colon, or period |
| Rule of three: "A is…, B is…, C is…"; "not only… but also…" | ≤1 per page, and all three items must really exist | Keep the strongest item; split or delete the rest |
| Negate-then-assert: "not X but Y"; "rather than…"; "not only… but also…" | ≤1 per page | Write Y directly |
| Abstract agents: era, technology, trend, industry, ecosystem, future doing the action | 0 | Replace with specific people, teams, systems, times, numbers |

## Positive rules

1. Facts first: subject-verb-object, with numbers, units, definitions, and time windows; judgment follows the fact.
2. Evaluation must be checkable: "fast" → "P99 96 ms"; "low-maintenance" → "single-machine deploy, one maintainer"; "active community" → "12.4k GitHub stars, 87 PRs in 30 days".
3. One judgment per sentence. Split when the reader would pause for breath; vary sentence pattern and length between neighbors.
4. Concrete subjects: say who did what. Not "technology is reshaping how we work" but "two of the three engineers on the team handed daily debugging to Claude".
5. Conclusions carry failure conditions: applicable scale, team size, budget, time window. If you cannot state them, the conclusion is unfinished.
6. One term per thing, spelled out on first use; do not alternate between synonyms or languages for the same concept.
7. Information conservation: specifics come only from user-provided material or verifiable sources. Omit or mark "to confirm"; never invent numbers, cases, names, or quotes.
8. Length follows content: a list has as many items as it has; `pros` / `cons` take 2–4, not a padded three; tables add no filler for symmetry.
9. One `text` block does one thing; split the block or switch to a list beyond three layers of meaning. Vary paragraph length; equal length is not required.
10. Headings say what the section contains: "Monitoring data on switch day" beats "Migration performance analysis".

## Fields

- `title`: object + conclusion or topic, ≤60 characters. No "deep dive", "complete guide", "everything you need to know".
- `subtitle`: adds scope or method, one sentence. Does not repeat the title; no slogans.
- `description`: object + conclusion + scope, 40–160 characters. Written for search and share cards; do not stuff keywords.
- `meta`: only facts a reader scans for; `label` names the field (date, team, classification), `value` gives the value. No evaluation, slogans, or full sentences.
- `lead`: the first sentence gives the conclusion or scope. No background, no preview of the page structure.
- `callout` (conclusion): conclusion + evidence + conditions. Missing any one means it is too early to conclude.
- `compare.summary`: one sentence saying what it is; no "powerful" or "excellent".
- `compare.pros` / `cons`: each item states "capability + cost or applicable setting", not a bare adjective. Options need not have equal item counts.
- `compare.verdict`: gives the selection basis and failure conditions (who wins when the scale changes).
- `stats`: numbers must be real; `note` states the measure and time window. Unsourced numbers stay out of `stats`.
- `table.caption`: data source, time window, definitions. Never "as shown below".
- `chart.note`: unit + measure. Missing it makes the chart lie.
- `steps`: start with a verb and carry a checkable result. No "raise awareness" or "strengthen management".
- `timeline`: only what happened; planned items are marked "planned".
- `footer`: data cutoff + generation method. No farewell message.
- `heading`: 2–12 words; reports use a short assertion or noun phrase, study notes may use a concept name or question. No slogans or metaphors; keep granularity even within a tier, but vary the sentence pattern.

## Pre-delivery self-check

1. Search the hard-quota table word by word; rewrite every hit.
2. Read all headings: do they read like a template index (Background / Current state / Advantages / Challenges / Outlook / Summary)? If so, replace them with content headings.
3. Each paragraph's last sentence: keep facts, delete lifts.
4. Every evaluative word: is there a number or fact behind it? If not, delete it.
5. Three consecutive `pros` / `cons` items: same pattern and length? Rewrite one.
6. Read once for sentences that only show "the model is completing a task": no information, symmetry only, or closure only — delete them all.
7. Check information conservation: did you delete filler or facts? Facts must not be lost.

## Before / After

**Opening**

> In today's wave of digital transformation, message queues, as a core component of system architecture, are playing an increasingly important role. With its outstanding throughput, complete ecosystem, and strong community support, Kafka has become the first choice for many enterprises.

> Start message queue selection with throughput and operational cost. Kafka can push 100k messages per second on one machine, at the cost of dedicating people to partitions and consumer groups; with a team of one, that is usually decisive.

**Performance conclusion**

> This optimization significantly improved page load speed and greatly enhanced the user experience.

> First paint fell from 4.2 s to 0.8 s, and mobile bounce rate from 61% to 38%.

**Paper-style preview**

> This article will comprehensively compare three options across performance, ecosystem, and cost, hoping to provide readers with valuable reference.

> Conclusion: with one maintainer for six months, choose RabbitMQ; once daily volume holds above 50 million messages, re-evaluate Kafka.

**Option advantages**

> It offers powerful extensibility, a rich feature ecosystem, and an excellent learning curve.

> Add nodes to scale throughput; start with three nodes on one machine. Many plugins exist, but only dead-letter and delayed queues matter in practice; the official tutorial gets you running in a day.
