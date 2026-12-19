---
name: design-workflow
description: Start here for UI design, page redesigns, visual polish, interaction improvements and interface reviews. Use when asked to apply design skills, “überarbeite diese Page”, “mach das Dashboard hochwertiger”, “verbessere die Animationen” or “prüfe die UI”. Coordinates Impeccable, Jakub Krehel’s interface skills and Emil Kowalski’s motion skills.
---

# Design workflow

Work in the current session and respond in the user's language. Infer the target and intent from the request, attachments, recent conversation and relevant UI diff, in that order. With a bare `/design`, continue the established task. If only a UI diff identifies the target, review it first. Ask one focused question if the target remains ambiguous or an edit would require guessing the user's intent.

Read applicable project instructions, PRODUCT.md and DESIGN.md when present. Inspect the target, nearby components and tokens. Preserve functionality, content, accessibility and established conventions unless the brief calls for a change. Treat review, critique and audit requests as read-only throughout, including setup and reports.

## Choose the smallest useful set of skills

Load the named skills on demand. Impeccable modes are instructions inside `impeccable`. Resolve bundled references and scripts relative to the installed skill directory. If a specialist is unavailable, state the gap and continue where possible; suggest `quiver-cli add pack:design` for missing members.

- **Review:** For a branch, PR or local changes use `interface-review`, focusing on introduced issues. For a full screen or flow use `better-interface`. For a narrow question use just `better-layout`, `better-typography`, `better-colors`, `better-ui`, `better-writing`, `better-accessibility` or `better-motion`. Report prioritized findings with evidence and concrete fixes. Stop before editing.
- **Create:** Load `impeccable`. For a new project establish missing product context with `init` once; use `document` when documenting a design system is in scope. Use `shape` for substantial new work, then implement the agreed direction.
- **Improve:** Use `impeccable` critique for visual priorities or audit for technical issues. Pick a focused mode and implement the requested improvements. For a small fix go directly to the relevant guidance. Use a matching `better-*` skill to check the result.
- **Motion:** Load `emil-design-eng` for interaction decisions, `animate` for individual effects or `choreograph` for coordinated sequences. Use `review-animations` for an animation review. Check interruptions, keyboard interaction and reduced motion. Avoid adding motion without a functional purpose.

For substantial edits use relevant Impeccable finishing modes: harden for edge cases, adapt for other screen sizes, optimize for measured performance issues, polish for final details. Run applicable project checks and inspect the rendered result at mobile and desktop sizes when possible. Summarize changes, verification and anything unverified.
