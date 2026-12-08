# LOCK TF IN — Soft Minimal Productivity Design System

> **Visual Identity:** Soft Minimalism · Card-based Neutral Surfaces · Single Cobalt Accent · Native macOS & Multi-device Productivity UI · WCAG 2.2 AA

---

## 1. Design Philosophy & Principles

LOCK TF IN is designed to help users focus on their execution—never on visual decoration.

1. **Simplicity:** Every element must serve a clear functional purpose. Remove decorative mascots, gradients, redundant borders, and uppercase micro-labels.
2. **Visual Hierarchy:** Guide attention through surface contrast, spacing, and crisp Inter typography rather than competing bright fills or heavy drop shadows.
3. **Consistency:** Shared primitives (`src/design-system/`) enforce uniform sizing, corner radius, focus rings, and interaction feedback across every screen and modal.
4. **Progressive Disclosure:** Show essential task/phase summary first; reveal inline editing, rescheduling, phase drawers, and rebalancing previews on demand.
5. **Content Efficiency:** Keep labels concise in Vietnamese and English with clean truncation, subtle project dots, and unambiguous metadata.
6. **Native Feel:** Preserve macOS Tauri window dragging (`data-tauri-drag-region`) and traffic-light clearance (`pl-22`), crisp keyboard shortcuts (`⌘K`, `Escape`), and desktop notification hooks.

---

## 2. Token Architecture (`src/design-system/tokens/` & `src/index.css`)

Tokens are layered into **Primitives** (`primitives.ts`), **Semantic Tokens** (`semantic.ts` & CSS variables on `:root` / `[data-theme="dark"]`), and **Component Defaults**. Arbitrary hex colors should not be scattered inside feature components.

### 2.1 Semantic Color Tokens

| Role | CSS Variable | Light Default | Dark Theme |
| :--- | :--- | :--- | :--- |
| Canvas background | `--ds-bg-canvas` | `#F2F2F2` | `#111214` |
| Primary surface | `--ds-bg-surface` | `#FFFFFF` | `#181A1D` |
| Secondary surface | `--ds-bg-surface-secondary` | `#F7F7F7` | `#202226` |
| Elevated surface | `--ds-bg-surface-elevated` | `#FFFFFF` | `#24272C` |
| Hover surface | `--ds-bg-surface-hover` | `#EBEBEB` | `#282B31` |
| Primary text | `--ds-text-primary` | `#191919` | `#F2F3F5` |
| Secondary text | `--ds-text-secondary` | `#666666` | `#A8ADB8` |
| Muted text | `--ds-text-muted` | `#6B6B6B` | `#8E94A2` |
| Placeholder text | `--ds-text-placeholder` | `#858585` | `#6F7583` |
| Default border | `--ds-border-default` | `#E5E5E5` | `#2A2D33` |
| Subtle border | `--ds-border-subtle` | `#EFEFEF` | `#22252A` |
| Primary accent (brand/icons/rings) | `--ds-accent-primary` | `#5874DF` | `#6E88EB` |
| Strong accent (WCAG AA button fill) | `--ds-accent-strong` | `#4A65D3` | `#5874DF` |
| Accent hover | `--ds-accent-hover` | `#3B54B8` | `#4B67D6` |
| Accent soft surface | `--ds-accent-soft` | `#EDF0FF` | `rgba(110, 136, 235, 0.16)` |
| Accent text on soft fill | `--ds-accent-text` | `#3B54B8` | `#A7B9F8` |
| Success | `--ds-status-success` | `#238654` | `#49B67E` |
| Warning | `--ds-status-warning` | `#B96A12` | `#E09A43` |
| Danger | `--ds-status-danger` | `#C93A3A` | `#E86B6B` |

> **WCAG Contrast Note:** `#4A65D3` is used for solid Cobalt primary action fills with `#FFFFFF` foreground (`> 5.1:1` contrast), while `#5874DF` serves as the accent token for borders, icons, focus rings, and progress indicators.

### 2.2 Typography Scale (`typography.ts`)

- **Font Stack:** `"Inter", -apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", Roboto, sans-serif` (supports Vietnamese diacritics cleanly).

| Role | Size | Weight | Line Height | Tracking |
| :--- | :--- | :--- | :--- | :--- |
| Display | `36px` | `600` | `1.15` | `-0.025em` |
| Page title | `28px` | `600` | `1.20` | `-0.020em` |
| Section title | `22px` | `600` | `1.28` | `-0.015em` |
| Card title | `18px` | `600` | `1.35` | `-0.010em` |
| Body | `15px` | `400` | `1.50` | `0em` |
| Secondary text | `14px` | `400` | `1.45` | `0em` |
| Caption | `12px` | `500` | `1.35` | `0em` |

### 2.3 Spacing, Radius, Elevation & Motion

- **Spacing (4px base):** `4, 8, 12, 16, 20, 24, 32, 40, 48, 64px` (`spacingScale`).
- **Border Radius:** `sm: 8px`, `md: 12px`, `lg: 16px`, `xl: 24px`, `full: 9999px`.
  - Cards & Dialogs: `24px` (`xl`) or `16px` (`lg`).
  - Inputs, buttons, nested controls: `12px` (`md`) or `8px` (`sm`).
  - Search fields & segmented filter pills: `9999px` (`full`).
- **Elevation:** Prefer surface contrast + `1px` hairline borders (`--ds-border-default`). Reserve shadows for floating popovers (`--ds-shadow-popover`) and modal dialogs (`--ds-shadow-dialog`).
- **Motion:** `fast: 120ms`, `normal: 200ms`, `slow: 320ms` (`cubic-bezier(0.2, 0.8, 0.2, 1)`), automatically flattened when `@media (prefers-reduced-motion: reduce)` is active.

---

## 3. Official Iconography Governance (`src/design-system/icons/`)

- **Official Source:** **Lets Icons v1.0 — Free Icon Pack (1800+ Icons)**
  - Figma File Key: `OVRH5xtd1ojJF3YQ2CJCbS`
  - Figma Page / Library Node: `2:27` / `2165:6462`
- **Asset Storage:** 38 official SVGs downloaded from Figma, normalized to `viewBox="0 0 24 24"`, stripped of section background frames, converted to `currentColor`, and stored locally under `src/design-system/icons/assets/*.svg`.
- **Single Entry Point:** Never import raw `<svg>` or third-party icon libraries (`lucide-react` has been removed). Always render via `<Icon />` or `<IconButton />`.
- **Size Tokens:** `xs` (`12px`), `sm` (`16px`), `md` (`20px`), `lg` (`24px`), `xl` (`32px`), `2xl` (`40px`).
- **Mask Safety:** `<Icon />` scopes any `<mask>` IDs with React `useId()` per instance so multiple masked icons on screen never collide.

---

## 4. Component Architecture (`src/design-system/`)

| Category | Components | Location |
| :--- | :--- | :--- |
| **Themes** | `ThemeProvider`, `useTheme` | `src/design-system/themes/` |
| **Icons** | `Icon`, `IconButton`, `ICON_REGISTRY`, `ICON_LIST` | `src/design-system/icons/` |
| **Primitives** | `Button`, `TextInput`, `SearchInput`, `Textarea`, `Select`, `Checkbox`, `Toggle`, `SegmentedControl` | `src/design-system/primitives/` |
| **Components** | `Card`, `SectionHeader`, `Divider`, `Badge`, `ProgressBar`, `ProgressRing`, `MetricItem`, `Dialog`, `Toast`, `EmptyState`, `DropdownMenu` | `src/design-system/components/` |
| **Patterns** | `CalendarGrid`, `TaskItem` | `src/design-system/patterns/` |
| **Layouts** | `AppShell`, `TopBar`, `Stack`, `Cluster` | `src/design-system/layouts/` |
| **Workspace** | `DailyWorkspace`, `TodoItem`, `ProjectsWorkspace`, `TaskDetailPanel`, `ProjectRoadmapModal`, `QuickAddModal`, `PhaseRebalanceModal` | `src/components/` |
| **View Model** | `buildDailyWorkspaceModel`, `pickRelevantPhase` | `src/lib/dailyViewModel.ts` |
| **Showcase** | Standalone HTML Documentation (`design-system.html`) | Project root (`design-system.html`) |

---

## 5. Responsive & Accessibility Standards

- **Breakpoints:** Mobile (`< 640px`), Tablet (`640–1023px`), Desktop (`1024–1439px`), Wide Desktop (`>= 1440px`).
- **Keyboard & Focus:** Visible `2px` `--ds-focus-ring` outline via `:focus-visible`; `Dialog` and `DropdownMenu` dismiss cleanly on `Escape` and outside pointer clicks.
- **Screen Readers:** All `<IconButton />` instances enforce a required `label` mapped to `aria-label`; decorative `<Icon />` instances default to `aria-hidden="true"`.
- **Non-color State Indicators:** Calendar today/selected/scheduled days combine ring borders, solid fills, and indicator dots; overdue states combine text labels, semantic badges, and alert icons.

---

## 6. Anti-Patterns (Avoid)

- Do **not** use rainbow gradients, decorative mascots/emoji faces, or glassmorphism blur stacks.
- Do **not** hardcode `#151414`, `bg-white`, `text-zinc-*`, or arbitrary spacing values inside application screens.
- Do **not** install or import `lucide-react` or hand-code ad-hoc SVG icons outside `src/design-system/icons/assets/`.
- Do **not** rely on color alone for calendar status, completion, or priority indicators.
