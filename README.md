# PagePress

A general-purpose tool for composing and presenting text content. A page is written as structured data and rendered into one self-contained HTML file: CSS, images, formulas, charts, and vector figures are all inlined at build time — no external links, no runtime dependencies.

What ships is one opinionated default: a report-shaped schema, a fixed set of block templates, and three themes. Schema, templates, and theme tokens are independent layers, though, so the default is a starting point, not a boundary. Any page shape it does not cover — a landing page, for example — can define its own schema and templates while reusing the theme tokens and the same build pipeline. With an agent drafting that schema and those Eta templates, building a new shape takes very little work.

The skill family is **A2Page**; the repository is **PagePress**.

## Skills

| Skill | Input → output | Responsibility |
| --- | --- | --- |
| [`a2page`](skills/a2page/SKILL.md) | Routing and delivery | End-to-end entry point; owns `contracts/` |
| [`a2page-compose`](skills/a2page-compose/SKILL.md) | Request → `data.json` | Judge genre, set beats, choose blocks, write copy, structural lint |
| [`a2page-render`](skills/a2page-render/SKILL.md) | `data.json` → HTML | Schema validation, template rendering, build-time figures, themes, print |

## Layout

```text
pagepress/
├── .claude-plugin/
│   ├── plugin.json             # plugin manifest
│   └── marketplace.json        # this repo as a marketplace
├── skills/
│   ├── a2page/                 # umbrella skill: routing + contracts
│   │   ├── SKILL.md
│   │   └── contracts/
│   │       └── page.schema.json
│   ├── a2page-compose/         # composition
│   │   ├── SKILL.md
│   │   ├── references/         # genres, ordering, block pragmatics, copy, block details
│   │   └── tools/lint.mjs
│   └── a2page-render/          # rendering
│       ├── SKILL.md
│       ├── references/         # install, maintenance
│       ├── tools/              # render.mjs and build-time renderers
│       └── assets/             # templates, themes, samples, gallery
├── screenshots/                # gallery previews used by this README
└── README.md
```

`a2page/contracts/` is the single source of truth for contracts. `a2page-compose` writes against it; `a2page-render` validates against it. Do not keep copies in the child skills.

## Install

**As a Claude Code plugin (recommended)**

The repository is both a plugin and a marketplace. Install it from GitHub:

```text
/plugin marketplace add transon-top/pagepress
/plugin install pagepress@pagepress
```

For local development, load the current directory instead of installing:

```bash
claude --plugin-dir /path/to/pagepress
```

After the plugin loads, invoke the skills through the namespace: `/pagepress:a2page`, `/pagepress:a2page-compose`, `/pagepress:a2page-render`; description-based auto-triggering still works as usual.

The plugin does not ship `node_modules`. Before the first render, run `npm install` once in `a2page-render`'s `tools/` directory (commands inside the skill locate it with `${CLAUDE_SKILL_DIR}`); rerun it after a plugin upgrade replaces the cache directory.

**Via the skills CLI (`npx`)**

The [`skills`](https://skills.sh) CLI installs the skills into any supported agent, without the plugin system:

```bash
npx skills add transon-top/pagepress
```

It detects your agents, then prompts for the target and which skills to install. Pick all three — the family shares contracts and tools across sibling directories. For a non-interactive global install into Claude Code:

```bash
npx skills add transon-top/pagepress -g -s '*' -a claude-code -y
```

Drop `-g` to install into the current project's `.claude/skills/` instead. This install records `skills-lock.json` and copies the skills without `node_modules`, so the same `npm install` step below applies.

**Manual install (without the plugin)**

The three skills reference each other (contracts and tools live in sibling directories), so install them together:

```bash
mkdir -p ~/.claude/skills
cp -R skills/a2page skills/a2page-compose skills/a2page-render ~/.claude/skills/
```

For a project-level install, use `.claude/skills/` as the target. Keep only one install method to avoid loading twice.

## Quick start

In Claude Code, just say "generate a one-page XXX report"; `a2page` chains composition and rendering. You can also run the tools by hand:

```bash
# 1. Compose: the model writes data.json against the schema (guided by a2page-compose)
# 2. Structural check
node skills/a2page-compose/tools/lint.mjs data.json --genre=report

# 3. Render: single-file HTML plus a same-name JSON snapshot
cd skills/a2page-render/tools && npm install
cd ../../..                           # back to the repo root
node skills/a2page-render/tools/render.mjs --data data.json --theme theme-throughline
```

Render output lands next to data.json by default; `--out` changes the path. Themes: `theme-throughline` (default), `theme-forest`, `theme-blue`. Print from the browser and save as PDF for an A4 layout.

## Make your own page shape

The default report schema is a starting point, not a boundary. Three layers decide what a page is, and each can be replaced:

| Layer | Default | How to override |
| --- | --- | --- |
| Schema | `skills/a2page/contracts/page.schema.json` | Put a `page.schema.json` in a workspace, or pass `--schema <file>` |
| Templates | `skills/a2page-render/assets/scaffold/components/` (one `b-<type>.eta` per block) | Copy the scaffold into a workspace, add templates, and pass the workspace as render.mjs's first argument |
| Theme | `skills/a2page-render/assets/scaffold/themes/theme-<name>.css` | Pass `--theme <name>` or `--theme <file>`; copy a theme file and change tokens, adding layout rules when needed |

A landing page is the usual example: its schema describes sections, a hero, feature grids, and calls to action instead of report blocks, and its templates lay them out. The rest of the pipeline carries over unchanged — data validation, image inlining, the MathJax/Mermaid/TikZ/Asymptote build-time figures for the standard block types, print styles, and the self-containment scan.

```bash
cp -R skills/a2page-render/assets/scaffold my-landing
# create my-landing/page.schema.json and add my-landing/components/b-<type>.eta
node skills/a2page-render/tools/render.mjs my-landing --data my-landing/data.json --theme theme-forest
```

An agent can draft the schema and templates for a new shape — that is project source written once, not code generated per page — and after that every page of that shape is again just JSON.

## Gallery

Every demo in `skills/a2page-render/assets/gallery/` at desktop (1440×900) and mobile (390×844) viewports; the same data across themes is the clearest comparison. Full-size images live in [`screenshots/`](screenshots/).

| Demo | Desktop | Mobile |
| --- | --- | --- |
| Research report | <img src="screenshots/case-research-pc.png" width="560" alt="Research report, desktop"> | <img src="screenshots/case-research-mobile.png" width="150" alt="Research report, mobile"> |
| Study notes | <img src="screenshots/case-study-notes-pc.png" width="560" alt="Study notes, desktop"> | <img src="screenshots/case-study-notes-mobile.png" width="150" alt="Study notes, mobile"> |
| Component gallery · Throughline | <img src="screenshots/theme-throughline-pc.png" width="560" alt="Component gallery, throughline theme, desktop"> | <img src="screenshots/theme-throughline-mobile.png" width="150" alt="Component gallery, throughline theme, mobile"> |
| Component gallery · Blue | <img src="screenshots/theme-blue-pc.png" width="560" alt="Component gallery, blue theme, desktop"> | <img src="screenshots/theme-blue-mobile.png" width="150" alt="Component gallery, blue theme, mobile"> |
| Component gallery · Forest | <img src="screenshots/theme-forest-pc.png" width="560" alt="Component gallery, forest theme, desktop"> | <img src="screenshots/theme-forest-mobile.png" width="150" alt="Component gallery, forest theme, mobile"> |

## Development

```bash
cd skills/a2page-render/tools && npm install   # v24+
node render.mjs             # show usage

claude plugin validate .                       # validate manifest and skills
```

For the workflow when changing contracts, components, themes, or the gallery, see [`skills/a2page-render/references/maintaining.md`](skills/a2page-render/references/maintaining.md).

To publish an update, bump `version` in `.claude-plugin/plugin.json` and commit; git-installed users need `claude plugin update pagepress@pagepress` to pick up the new version.
