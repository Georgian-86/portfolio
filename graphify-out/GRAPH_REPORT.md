# Graph Report - portfolio  (2026-12-02)

## Corpus Check
- 56 files · ~64,678 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 2 file(s) not represented in the graph (top: (none) 1, .wip 1)

## Summary
- 480 nodes · 796 edges · 24 communities (23 shown, 1 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 4 edges (avg confidence: 0.9)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `34a7f0d0`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- package.json
- Concept critique: A "24 Hours" · B "The Untangling" · C "The Conversation"
- Video prompt sheet — Concept B v2 "The Untangling"
- Portfolio Design Guide — from zero to three Figma concepts
- 6. Prompt library
- 3. The workflow (idea → launched portfolio)
- Design — Three portfolio concepts in Figma
- START HERE: portfolio redesign workflow
- desk.js
- Review Focus
- START HERE
- Review Focus
- Google Flow → scroll animation
- mountFilm
- Nexora — Selected Works
- @playwright/test
- src/main.js
- particles.js
- Tasks
- DESIGN.md · v3.1 "Desk by day, agent by night"
- Reel study → brand and interaction strategy (2026-11-28)
- handle.js
- content.js
- WhatsApp reply agent

## God Nodes (most connected - your core abstractions)
1. `mountFilm()` - 22 edges
2. `esc()` - 22 edges
3. `createDesk()` - 18 edges
4. `gsap` - 13 edges
5. `waLink()` - 13 edges
6. `Design — Three portfolio concepts in Figma` - 13 edges
7. `@playwright/test` - 11 edges
8. `Concept critique: A "24 Hours" · B "The Untangling" · C "The Conversation"` - 11 edges
9. `tbc()` - 10 edges
10. `Portfolio Research Playbook — tools, connectors, skills & prompts` - 10 edges

## Surprising Connections (you probably didn't know these)
- `Signature elements` --references--> `magnetic()`  [INFERRED]
  docs/DESIGN.md → src/ui.js
- `Task 2: Sections 01b–03 (proof, missed calls with the night film, live agent, notes pipeline)` --references--> `mountFilm()`  [INFERRED]
  docs/superpowers/plans/2026-11-27-website-build.md → src/film.js
- `POST()` --calls--> `incoming()`  [EXTRACTED]
  api/whatsapp.js → server/whatsapp/cloud.js
- `POST()` --calls--> `validSignature()`  [EXTRACTED]
  api/whatsapp.js → server/whatsapp/cloud.js
- `POST()` --calls--> `handleMessage()`  [EXTRACTED]
  api/whatsapp.js → server/whatsapp/handle.js

## Import Cycles
- None detected.

## Communities (24 total, 1 thin omitted)

### Community 0 - "package.json"
Cohesion: 0.09
Nodes (23): dependencies, @anthropic-ai/sdk@^1.16.0, gsap@3.13.0, lenis@1.3.11, three@0.187.0, @vercel/functions@^3.12.0, devDependencies, @playwright/test@^1.63.0 (+15 more)

### Community 1 - "Concept critique: A "24 Hours" · B "The Untangling" · C "The Conversation""
Cohesion: 0.06
Nodes (29): Figma links, Review, A — "24 Hours", Accessibility notes, Accessibility notes, Accessibility notes, B — "The Untangling", C — "The Conversation" (+21 more)

### Community 2 - "Video prompt sheet — Concept B v2 "The Untangling""
Cohesion: 0.08
Nodes (25): 0.1 B palette (quote the HEX values in prompts), 0.2 Style bible (append to every still and motion prompt), 0.3 Negative prompt (all shots), 0.4 Scroll-scrub rules, 0.5 Tools and pipeline, 0. Shared rules, Budget notes, First-frame still (mess) (+17 more)

### Community 3 - "Portfolio Design Guide — from zero to three Figma concepts"
Cohesion: 0.09
Nodes (21): 1.1 Already connected (verified 24 Nov 2026), 1.2 Install now, 1.3 Where each thing runs, 2.1 Kickoff prompt (paste into a new Claude session after installing Superpowers), 2.2 Seed brainstorm (first pass, done here), 3.1 Golden-ratio tokens (Figma variables with two modes), 5.1 File structure (one foundation file + three concept files), 5.2 Prompts to run in Claude (Figma connector). Run them in order. (+13 more)

### Community 4 - "6. Prompt library"
Cohesion: 0.07
Nodes (27): 0. Why the first two versions didn't land, 1. What "modern" means right now (2026 trend scan), 2. Three design directions (pick one, or send inspiration that overrides them), 3.1 Video generation (ranked for this portfolio), 3.2 3D and 3D motion graphics, 3.3 2D motion and micro-interactions, 3.4 Scroll animation (the engine), 3.5 Sound (+19 more)

### Community 5 - "3. The workflow (idea → launched portfolio)"
Cohesion: 0.12
Nodes (16): 1. Design direction (v2 — "The Book"), 2. Services: what you have and what's missing, 3. The workflow (idea → launched portfolio), 4. Connectors in your Claude workspace and what each is for, 5. Higgsfield / Flow prompt starters (in the site's style), 6. 30-day launch checklist, Gaps worth adding (ranked by demand and how well they fit your current services), Portfolio Strategy, Workflow & Toolkit (+8 more)

### Community 6 - "Design — Three portfolio concepts in Figma"
Cohesion: 0.12
Nodes (16): 10. Left to the builder, 11. Open items (do not block design; marked TBC in the files), 1. Intent — the why, 2. Goals, 3. Non-goals (this phase), 4. Anti-goals (failure even if "done"), 5. Constraints, 6. Content (shared by all three concepts) (+8 more)

### Community 7 - "START HERE: portfolio redesign workflow"
Cohesion: 0.22
Nodes (8): 1. What this is, 2. Current phase, 3. Decisions already made (do not re-open), 4. three.js usage, 5. How to resume in a new session, 6. Open items needing the owner, 7. History (for context only), START HERE: portfolio redesign workflow

### Community 8 - "desk.js"
Cohesion: 0.12
Nodes (32): three, CAM, canvas, loading, S, stage, clamp(), createDesk() (+24 more)

### Community 9 - "Review Focus"
Cohesion: 0.20
Nodes (9): Global Constraints, Portfolio Figma Concepts Implementation Plan, Review Focus, Task 1: Foundations file — variables, text styles, grids, palette cover, Task 2: Logos — three directions, Task 3: Concept A — "24 Hours" file, Task 4: Concept B — "The Untangling" file, Task 5: Concept C — "The Conversation" file (+1 more)

### Community 11 - "Review Focus"
Cohesion: 0.25
Nodes (7): Concept B Final ("The Untangling" v2) Implementation Plan, Global Constraints, Review Focus, Task 1: B v2 mobile + desktop frames (fixes + borrowed sections), Task 2: B v2 keyframes + prototype, Task 3: Video prompt sheet + Higgsfield stills (needs credit approval), Task 4: Generate the scroll films (needs approval of the stills)

### Community 12 - "Google Flow → scroll animation"
Cohesion: 0.33
Nodes (5): 1. Make the clip in Flow, 2. Export frames, 3. Switch it on, Google Flow → scroll animation, Using your design inspiration

### Community 13 - "mountFilm"
Cohesion: 0.13
Nodes (27): Global Constraints, Portfolio Website Build (Concept B v2) Implementation Plan, Review Focus, Task 1: Foundation: tokens, shell, FrameSequence v2, test harness, Task 2: Sections 01b–03 (proof, missed calls with the night film, live agent, notes pipeline), Task 3: Sections 04–09 and menu content (dashboard with the sheet film, StepQ, founding team, services, about, CTA), Task 4: Polish, performance and accessibility pass, frameUrl() (+19 more)

### Community 14 - "Nexora — Selected Works"
Cohesion: 0.50
Nodes (3): Make it yours, Nexora — Selected Works, Run

### Community 15 - "@playwright/test"
Cohesion: 0.09
Nodes (10): @playwright/test, BAR_H, expectClearsBar(), HDR_H, scrollToEnd(), scrollToSectionEnd(), gotoReady(), waitForLoader() (+2 more)

### Community 16 - "src/main.js"
Cohesion: 0.08
Nodes (56): gsap, bookLink(), brand, waLink(), mountNode(), VERB(), WINDOW_DESKTOP, WINDOW_MOBILE (+48 more)

### Community 17 - "particles.js"
Cohesion: 0.25
Nodes (12): box(), compose(), createField(), settle(), step(), targets(), disc(), line() (+4 more)

### Community 18 - "Tasks"
Cohesion: 0.22
Nodes (8): Global constraints, Redesign v3, "Systems in motion": Implementation Plan, Section flow (new), Task 1: Design system + loader + hero (deploy as preview of the direction), Task 2: Sections 2–4 (services particle stage, WhatsApp night film plus demo, automations sheet film), Task 3: Sections 5–8 (work panels with skeletons, process line, about/recruiter, contact), menu restyle, Task 4: Polish, Tasks

### Community 19 - "DESIGN.md · v3.1 "Desk by day, agent by night""
Cohesion: 0.29
Nodes (6): Components, DESIGN.md · v3.1 "Desk by day, agent by night", Hard rule: the watermark corner, Palette (sampled from the films, owner-approved 2026-11-28), Section specs, Signature elements

### Community 20 - "Reel study → brand and interaction strategy (2026-11-28)"
Cohesion: 0.20
Nodes (9): 1. What each reel actually shows, 2. What makes these feel premium (distilled), 3. Brand strategy (Brand Architect), 4. Interaction strategy: what to adopt, mapped to the v3 sections, 5. Guardrails for every new interaction, 6. Needs the owner, Explicitly not adopting, Reel study → brand and interaction strategy (2026-11-28) (+1 more)

### Community 21 - "handle.js"
Cohesion: 0.12
Nodes (25): env(), GET(), maxDuration, POST(), call(), env(), graph(), incoming() (+17 more)

### Community 22 - "content.js"
Cohesion: 0.19
Nodes (15): draftReply(), env(), known(), schema, systemPrompt(), about, automations, contact (+7 more)

### Community 23 - "WhatsApp reply agent"
Cohesion: 0.40
Nodes (4): Honesty rules the agent follows, Notes, Setup (owner, about 20 minutes), WhatsApp reply agent

## Knowledge Gaps
- **1 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `gsap` connect `src/main.js` to `package.json`, `desk.js`?**
  _High betweenness centrality (0.087) - this node is a cross-community bridge._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.08923076923076922 - nodes in this community are weakly interconnected._
- **Why does `@playwright/test` connect `@playwright/test` to `package.json`?**
  _High betweenness centrality (0.073) - this node is a cross-community bridge._
- **Should `Concept critique: A "24 Hours" · B "The Untangling" · C "The Conversation"` be split into smaller, more focused modules?**
  _Cohesion score 0.06451612903225806 - nodes in this community are weakly interconnected._
- **Why does `mountFilm()` connect `mountFilm` to `src/main.js`?**
  _High betweenness centrality (0.058) - this node is a cross-community bridge._
- **Should `Video prompt sheet — Concept B v2 "The Untangling"` be split into smaller, more focused modules?**
  _Cohesion score 0.07692307692307693 - nodes in this community are weakly interconnected._
- **Should `Portfolio Design Guide — from zero to three Figma concepts` be split into smaller, more focused modules?**
  _Cohesion score 0.09090909090909091 - nodes in this community are weakly interconnected._