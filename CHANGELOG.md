# Changelog

All notable changes to DataForSEO Agent. Versions follow `tools/VERSION`.

## Unreleased

### Removed
- Brain: the vendor comparison note and the when-not-to-use note, plus the competitor positioning
  table in `references/market-research.md`. Vendor comparisons are now out of scope for the Brain.
- Engine: the Exa, Parallel, Tavily and TinyFish web search providers, a local change to the forked
  engine. Firecrawl is the only built-in web search provider left. A config or saved choice that
  still names a removed provider is ignored, and the agent asks which provider to use, as it does
  when none is set. With no provider at all, the web search tool is not offered to the model.

### Changed
- Brain: the remaining notes and the Backlinks module describe DataForSEO on its own terms (about
  1.96T live backlinks, pay-as-you-go pricing) without third-party price comparisons.
- Brain: the research pack drops 12 uncited sources about other SEO data vendors and now holds 92
  dated citations. SKILL.md and the product boundaries say the Brain does not cover or compare
  other SEO tools.
- Brain: the live test harness demo for Labs domain_intersection now uses searchengineland.com as
  the second domain. Fixtures recorded on 2026-06-26 used the previous domain and were not regenerated.

## 0.2.1 (2026-11-16)

### Changed
- Sidebar mark drawn in sextants (two text rows); Homies use the kit sprite at kit-like heights.
- README: a "See it running" section with real screenshots.
- README: the home screenshot is the hero; the engine's upstream project is credited.
- README: the network list is complete (npm registry, GitHub syntax files, web fetch and search on
  demand) and the shell guard's limit is stated.

### Security
- The shell tool refuses commands that call `api.dataforseo.com` directly, so a paid call cannot skip
  the price prompt and the spend record.
- Patched `hono`, `@hono/node-server` and `fast-uri`; the CI token is read-only.
- `glob` 14.0.2 and `minimatch` 11.0.1, which fix two advisories in the direct dependencies.

## 0.2.0 (2026-11-13)

### Added
- Results pane: on a wide terminal the session's charts stay in view on the right, with previous
  and next. `/results` shows or hides it.
- Home screen stage: the three bots walk past six DataForSEO stations (keyword ideas, Google
  results, site audit, backlinks, local rank grid, AI answers) and work each one.
- Home starter prompts for common jobs.
- Balance and session spend in the prompt footer.
- Four more chart types: distribution, overlap, gauge and donut (16 in total).
- Durable cost guard: session spend is kept on disk and survives a restart, paid calls reserve their
  estimated cost before they are sent, and a call with an unknown outcome is never sent twice.
- Chat states in the sidebar (approval, question, error, working, finished) with a "need you"
  line, and `/activity`: every chat and child agent by state, with search.
- Detach and resume: quitting keeps chats and pending approvals alive under the background service,
  the last chat, pending prompts and terminals come back on start, `/detach`, and
  `service status` shows what is running. `service restart` now hands terminals over.
- Notifications entry in the command palette.
- CI: typecheck and tests on every push and pull request.
- Privacy and network section in the README.

### Changed
- Charts: a width cap, KPI cards with the previous value, evenly labelled axes, readable heatmap
  headers, one share bar with an aligned legend, series names beside grouped bars, and one quiet
  action line under each chart.
- Paid call prompt: four rows that lead with the price, then the endpoint, the parameters and the
  choices. Full screen still shows the whole request body.
- Chat sidebar: compact header with the logo mark, a filled New chat button, an Account panel with
  a full width budget bar, and lower panels that scroll on short screens.

## 0.1.0

First version: the DataForSEO expert in the terminal, with a cost guard that asks before every paid
call, 12 API specialists, 33 workflow skills, charts and an HTML report.
