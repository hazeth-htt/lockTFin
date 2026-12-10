# LOCK TF IN — Editorial Minimalism Design System

> **Visual Identity:** Editorial Minimalism · Warm Neutral Surfaces · Muted Solid Project Tones · Libertinus Serif & Functional Typography · Native macOS & Multi-device Productivity UI · WCAG 2.2 AA

---

## 1. Design Philosophy & Principles

LOCK TF IN is designed to feel like a calm, mature digital personal planner—personality through typography, identity through restrained solid color, hierarchy through layered composition, quality through simplicity.

1. **Simplicity:** Every element must serve a clear functional purpose. Zero decorative mesh gradients, linear gradients, colored drop shadows, ambient glows, or redundant micro-labels.
2. **Visual Hierarchy:** Guide attention through editorial typography (`Libertinus Serif`), warm neutral surface contrast, and clean layered composition rather than competing bright fills or heavy drop shadows.
3. **Consistency:** Shared primitives (`src/design-system/`) enforce uniform sizing, nested corner geometry, focus rings, and high-contrast neutral interaction controls across every screen and modal.
4. **Progressive Disclosure:** Show essential task/phase summary first; reveal inline editing, rescheduling, phase navigation, and schedule notices on demand.
5. **Content Efficiency:** Keep labels concise in Vietnamese and English with clean truncation, subtle project dots, and unambiguous metadata.
6. **Native Feel:** Preserve macOS Tauri window dragging (`data-tauri-drag-region`) and traffic-light clearance (`pl-22`), crisp keyboard shortcuts (`⌘K`, `Escape`), independent scrolling, and persistent Quick Add.

---

## 2. Token Architecture (`src/design-system/tokens/` & `src/index.css`)

Tokens are layered into **Primitives** (`primitives.ts`), **Semantic Tokens** (`semantic.ts` & CSS variables on `:root` / `[data-theme="dark"]`), and **Component Defaults**. Arbitrary hex colors should not be scattered inside feature components.

### 2.1 Semantic Color Tokens

| Role | CSS Variable | Light Default | Dark Theme |
| :--- | :--- | :--- | :--- |
| Canvas background | `--ds-bg-canvas` | `#F0EFEB` | `#181917` |
| Workspace background | `--ds-bg-workspace` | `#F0EFEB` | `#181917` |
| Primary surface | `--ds-bg-surface` | `#F8F7F4` | `#222320` |
| Elevated surface | `--ds-bg-surface-elevated` | `#FFFFFF` | `#2F322D` |
| Inset / secondary surface | `--ds-bg-inset` | `#EAE8E2` | `#1B1C19` |
| Control / hover surface | `--ds-bg-control` | `#E5E3DD` | `#2A2C28` |
| Selected surface | `--ds-bg-selected` | `#DDDAD2` | `#3C3F39` |
| Primary text | `--ds-text-primary` | `#292B28` | `#F1F0EC` |
| Secondary / muted text | `--ds-text-secondary` | `#62655E` | `#B6B8B1` |
| Placeholder / faint text | `--ds-text-placeholder` | `#7A7D76` | `#9A9D96` |
| Default border | `--ds-border-default` | `#DDDBD4` | `#363833` |
| Primary interaction ink | `--ds-accent-strong` | `#292B28` | `#F1F0EC` |
| On-primary ink | `--ds-accent-foreground` | `#FFFFFF` | `#181917` |
| Focus ring | `--ds-focus-ring` | `#557E99` | `#89B0C9` |
| Success | `--ds-status-success` | `#3D6E52` | `#8CC2A1` |
| Warning | `--ds-status-warning` | `#8F6526` | `#DFB674` |
| Danger | `--ds-status-danger` | `#A6464C` | `#E3969B` |

> **Interaction Color Strategy:** Primary actions use high-contrast warm charcoal (`#292B28` on Light, `#F1F0EC` on Dark) so buttons stay calm and legible across all project surfaces. Project colors are reserved strictly for project identity.

### 2.2 Typography Scale (`typography.ts` & `fonts.css`)

- **Display / Editorial Stack (`--ds-font-display` / `font-display`):** `"Libertinus Serif", Georgia, "Times New Roman", serif` — locally bundled official upstream **Libertinus Serif v7.051** WOFF2 (`400`, `600`, `700`, SIL OFL-1.1, stored in `src/assets/fonts/libertinus-serif/`). Full Latin and Vietnamese Unicode diacritic support (verified with NFC & NFD Vietnamese strings including `ệ`, `ậ`, `ễ`, `Đ`, `ư`, `ơ`).
- **Functional Stack (`--ds-font-functional` / `font-sans`):** `"Lohit Bengali", -apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", system-ui, sans-serif` — locally bundled official **Lohit Bengali** TTF (`400`, SIL OFL-1.1, stored in `src/assets/fonts/lohit-bengali/`) scoped to `unicode-range: U+0964-0965, U+0981-09FB, U+200C-200D, U+20B9, U+25CC`. Because Lohit Bengali maps only Bengali script (`92` Bengali codepoints, `0/68` Vietnamese diacritics, no Latin alphabet), Bengali runs render natively in Lohit Bengali while complete Latin/Vietnamese/Japanese runs render consistently in the system sans fallback without mixed per-character font substitution.
- **Zero External Font CDNs:** All fonts are locally bundled with `font-display: swap` for offline consistency across Tauri macOS, Web, and iPhone PWA.

| Role | Font Family | Size | Weight | Line Height | Tracking |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Brand | Display (`Libertinus Serif`) | `19px` | `600` | `1.15` | `-0.015em` |
| Page title | Display (`Libertinus Serif`) | `28px` | `600` | `1.15` | `-0.020em` |
| Section title | Display (`Libertinus Serif`) | `20px` | `600` | `1.20` | `-0.010em` |
| Project title | Display (`Libertinus Serif`) | `18px` | `600` | `1.20` | `-0.010em` |
| Phase title | Display (`Libertinus Serif`) | `17–20px` | `600` | `1.25` | `-0.010em` |
| Dialog title | Display (`Libertinus Serif`) | `21px` | `600` | `1.20` | `-0.015em` |
| Task title / Body | Functional | `14px` | `400–500` | `1.45–1.50` | `0em` |
| Buttons & Nav | Functional | `13–14px` | `500` | `1.30–1.40` | `0em` |
| Calendar & Metadata | Functional (`tabular-nums`) | `12–13px` | `400–500` | `1.30–1.40` | `0em` |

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

- **Official Source:** **Streamline Flex Flat** (`https://www.streamlinehq.com/icons/flex-flat-style`)
  - Grid & Geometry: `14×14` fluid flat shapes without outlines (`viewBox="0 0 14 14"`).
  - Duotone Color Mapping: Primary layer uses `currentColor`; secondary duotone layer uses `currentColor` at `32%` opacity (`fill-opacity="0.32"`), automatically adapting to Light Mode, Dark Mode, semantic status tones, and muted project surfaces.
- **Asset Storage:** 38 local SVGs stored under `src/design-system/icons/assets/*.svg` (26 official `*-flat` icons from `@iconify-json/streamline-flex-color` + 12 matched `14×14` micro-UI glyphs).
- **Single Entry Point:** Never import raw `<svg>` or third-party icon libraries (`lucide-react` has been removed). Always render via `<Icon />` or `<IconButton />`.
- **Size Tokens:** `xs` (`12px`), `sm` (`16px`), `md` (`20px`), `lg` (`24px`), `xl` (`32px`), `2xl` (`40px`).
- **SVG ID Safety:** `<Icon />` reads `viewBox` dynamically from each SVG and scopes all internal IDs (`id="..."` / `url(#...)`) with React `useId()` per instance so multiple icons on screen never collide.

---

## 4. Component Architecture (`src/design-system/`)

| Category | Components | Location |
| :--- | :--- | :--- |
| **Themes** | `ThemeProvider`, `useTheme` | `src/design-system/themes/` |
| **Icons** | `Icon`, `IconButton`, `ICON_REGISTRY`, `ICON_LIST` | `src/design-system/icons/` |
| **Primitives** | `Button`, `TextInput`, `SearchInput`, `Textarea`, `Select`, `DatePicker`, `TimePicker`, `Checkbox`, `Toggle`, `SegmentedControl` | `src/design-system/primitives/` |
| **Components** | `Card`, `MeshSurface`, `InnerContentSurface`, `LayeredSurface`, `TintedSurface`, `SectionHeader`, `Divider`, `Badge`, `ProgressBar`, `ProgressRing`, `MetricItem`, `Dialog`, `Toast`, `EmptyState`, `DropdownMenu` | `src/design-system/components/` |
| **Mesh Tokens** | `MESH_LIGHT_PALETTES`, `MESH_DARK_PALETTES`, `selectMeshComposition`, `getMeshCssVars` | `src/design-system/tokens/mesh.ts` |
| **Patterns** | `CalendarGrid`, `TaskItem`, `CollectionAddButton` | `src/design-system/patterns/` |
| **Layouts** | `AppShell`, `TopBar`, `NavigationRail`, `Stack`, `Cluster` | `src/design-system/layouts/` |
| **Workspace** | `DailyWorkspace`, `CalendarPlannerView`, `TodoItem`, `QuickAddComposer`, `ProjectsWorkspace`, `ProjectWorkspace`, `TaskDetailPanel`, `QuickAddModal` | `src/components/` |
| **View Model & Logic** | `buildDailyWorkspaceModel`, `pickRelevantPhase`, `generateAdaptiveSchedule`, `getPhaseContinuationNotice` | `src/lib/` |
| **Showcase** | Standalone HTML Documentation (`design-system.html`) | Project root (`design-system.html`) |

---

## 4.1 Editorial Layered Surface & Muted Project Tonal System (`tokens/mesh.ts` & `components/Surface.tsx`)

- **Zero Gradients:** `.ds-mesh-surface` and `LayeredSurface` render **solid muted tonal surfaces** with subtle `1px` hairline borders and zero radial/linear gradients or colored shadows.
- **Muted Project Color Families (Light & Dark Mode):**

| Project Color | Light Surface | Light Accent | Light Ink | Dark Surface | Dark Accent |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `amber` | `#EAD9AD` | `#9D7936` | `#3B2E14` | `#373123` | `#CCA75C` |
| `emerald` | `#CFDFD2` | `#52765E` | `#223629` | `#243128` | `#7DA88A` |
| `sky` | `#D5E3ED` | `#557E99` | `#1F3443` | `#232F38` | `#80AECB` |
| `rose` | `#EBD6D8` | `#A36973` | `#3E2428` | `#372629` | `#CA8F99` |
| `violet` | `#DFD8EA` | `#827098` | `#2F273B` | `#2E2936` | `#A895BF` |
| `neutral` (Daily / Calendar panels) | `#E5E3DD` | `#62655E` | `#292B28` | `#2A2C29` | `#9FA29A` |

- **Layered Surface Architecture (`LayeredSurface`):** Pairs a muted solid outer shell (`18px` radius, `5px` inset) with a clean elevated inner surface (`#FFFFFF` Light / `#222320` Dark, `13px` radius) to separate project identity from high-contrast task content.
- **Selective Restraint:** Project tonal surfaces appear on Project Cards (`ProjectsWorkspace`) and the Project Overview header (`ProjectWorkspace`). Daily task panels use calm warm stone (`neutral`), while task rows, navigation rail, calendar, dialogs, and canvas remain neutral editorial surfaces.

---

## 5. Responsive & Accessibility Standards

- **Breakpoints:** Mobile (`< 640px`), Tablet (`640–1023px`), Desktop (`1024–1439px`), Wide Desktop (`>= 1440px`).
- **Keyboard & Focus:** Visible `2px` `--ds-focus-ring` outline via `:focus-visible`; `Dialog` and `DropdownMenu` dismiss cleanly on `Escape` and outside pointer clicks.
- **Screen Readers:** All `<IconButton />` instances enforce a required `label` mapped to `aria-label`; decorative `<Icon />` instances default to `aria-hidden="true"`.
- **Non-color State Indicators:** Calendar today/selected/scheduled days combine ring borders, solid fills, and indicator dots; overdue states combine text labels, semantic badges, and alert icons.

---

## 6. Anti-Patterns (Avoid)

- Do **not** use mesh gradients, linear gradients, colored drop shadows, decorative mascots/emoji faces, or glassmorphism blur stacks.
- Do **not** hardcode `#151414`, `bg-white`, `text-zinc-*`, or arbitrary spacing values inside application screens.
- Do **not** install or import `lucide-react` or hand-code ad-hoc SVG icons outside `src/design-system/icons/assets/`.
- Do **not** rely on color alone for calendar status, completion, or priority indicators.
