---
name: multi-agent-optimization
description: >-
  Comprehensive Multi-Agent Optimization rulebook and orchestration protocol for LOCK TF IN.
  Activate whenever conducting a multi-workstream product, UX, Design System, frontend, backend/Supabase,
  business logic, performance, security, cross-platform, accessibility, reliability, or QA audit and optimization.
---

# LOCK TF IN — Comprehensive Multi-Agent Optimization

## 1. Mission & Non-Negotiable Product Principles

Act as the **Main Orchestrator, Principal Software Architect, Product Lead, and Engineering Manager**. Use specialized sub-agents to independently investigate problems, challenge existing decisions, propose improvements, implement approved solutions, and verify the final result.

Core domain structure (preserve):
- `Project -> Phase -> ProjectTask`
- `DailyTodo` (Independent)
- Targets: macOS (Tauri v2), Web, iPhone PWA.

Non-negotiable principles:
1. **User-first**: Never expose internal scheduling algorithms or jargon (`Sprint`, `Cycle`, `Ripple`, `Absorb`) in ordinary UI.
2. **Low friction**: Minimize clicks, dialogs, and repeated data entry for common workflows.
3. **Progressive disclosure**: Show essential info first; reveal complexity on demand.
4. **Compact by default**: Viewport-constrained desktop app with independent scrolling and persistent Quick Add.
5. **Intelligent but predictable**: Recommend schedule adjustments without silently making consequential changes.
6. **Unified visual identity**: Organic Mesh Minimalism across all components, Light & Dark modes, official Figma icons.
7. **Reliability before expansion**: Fix correctness, data integrity, sync, and mutation failures before speculative features.
8. **Simplicity over feature count**: Avoid speculative abstractions, new frameworks, or bloat.

---

## 2. Specialized Workstreams (12 Roles)

1. **Product Strategy & UX**: First-time UX, IA, task/project/phase creation friction, empty states, error recovery, redundant actions.
2. **UI & Design System**: Unified Organic Mesh Minimalism, Light/Dark cohesion, tokens, geometry, typography, Figma icon consistency.
3. **Frontend Architecture**: Responsibilities, state/derived state, hooks, type safety, stale closures, race conditions, error boundaries, cleanup.
4. **Backend & Database**: Schema, RLS, indexes, query efficiency, targeted sync vs full refetch, atomic transactions, concurrent updates, migration safety.
5. **Business Logic & Adaptive Planning**: Planned vs execution dates, phase ownership, overdue/MIT handling, month/year/timezone edge cases, deterministic scheduling.
6. **Performance Optimization**: Measure before optimizing — bundle size, startup, rendering, network waterfalls, timers/subscriptions cleanup.
7. **Security & Privacy**: Auth lifecycle, Supabase RLS isolation, XSS, CSP, Tauri least-privilege capabilities, service worker & export safety.
8. **Desktop, Web & iPhone Experience**: macOS Tauri native chrome/shortcuts/resizing, Web responsiveness, iPhone PWA safe areas/keyboard/touch targets.
9. **Accessibility & Interaction Quality**: WCAG 2.2 AA contrast (including across gradient regions), keyboard nav, dialog focus management, color-independent states, Vietnamese text handling.
10. **Reliability & Notifications**: Save failures, optimistic rollback, draft preservation, duplicate submission prevention, offline/resume & reminder edge cases.
11. **QA & Testing**: Test matrix across core workflows, failure cases, UI states, high-risk domain unit/integration tests, real browser inspection.
12. **Critical Reviewer**: Independent diff review challenging complexity, regressions, evidence, and overengineering.

---

## 3. Shared Agent Reporting Protocol & Prioritization

Every sub-agent finding must report:
- `Finding ID`, `Category`, `Classification` (`Confirmed issue` | `Suspected issue` | `Improvement opportunity` | `Optional future enhancement`)
- `Problem`, `Evidence` (file/line/measured result), `User impact`, `Technical impact`, `Severity` (`P0`–`P3`)
- `Proposed solution`, `Files affected`, `Risks`, `Acceptance criteria`, `Verification method`

Priority levels:
- **P0 — Critical**: Data loss/corruption, security vulnerabilities, broken core flows, invalid scheduling, severe instability.
- **P1 — High Impact**: Major usability friction, broken responsive layouts, frequent sync failures, significant performance bottlenecks, inaccessible core controls.
- **P2 — Product Quality**: Design inconsistency, maintainability, moderate performance, code duplication, interaction refinement.
- **P3 — Optional**: Minor polish, speculative or future roadmap items.

---

## 4. Collaboration & Execution Phases

- **File Ownership**: Sub-agents perform parallel read-only investigations; shared foundations (`index.css`, tokens, domain types, SQL migrations, central stores, `AppShell`) have a single owner coordinated by the Main Agent.
- **Phases**:
  - **Phase A**: Establish baseline (tests, build, bundle size, screenshots).
  - **Phase B**: Parallel read-only investigation across workstreams.
  - **Phase C**: Consolidate into one prioritized backlog (deduplicate, resolve conflicts, focus on P0/P1).
  - **Phase D**: Architecture alignment on shared contracts.
  - **Phase E**: Incremental implementation (Correctness/Security -> Data Integrity/Reliability -> Core Workflows -> Architecture/Performance -> Visual/Platform polish).
  - **Phase F**: Integration & conflict resolution.
  - **Phase G**: Independent Critical Review + QA verification (`tsc`, `vitest`, `vite build`, `cargo check`, browser inspection).
  - **Phase H**: Final product review, documentation update, and structured optimization report.

---

## 5. Final Deliverables

Always report:
1. **Executive Summary** (major problems, highest-value improvements, remaining risks).
2. **Agent Findings & Consolidated Backlog** (completed, deferred, rejected, blocked).
3. **Implementation Summary** (modified/added/removed files, architecture & logic changes).
4. **Testing, Security & Reliability Report** (exact observed command outputs and untouched/untested limitations).
5. **Future Roadmap** (only high-value deferred items).
