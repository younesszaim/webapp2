# PrimeNG To InsideDesign Mapping

This mapping is based on:

- current `northstar-analytics` PrimeNG usage in `src/`
- available Angular 21 exports from `@insidedesign/angular21`

The goal is to replace PrimeNG presentation components with CACIB InsideDesign components where there is a clear equivalent, while keeping AG Grid for data-heavy tables.

## Current PrimeNG Usage In This Project

PrimeNG components currently used:

- `Button`
- `Avatar`
- `Chip`
- `Card`
- `DatePicker`
- `Dialog`
- `InputText`
- `Tabs`, `TabList`, `Tab`, `TabPanels`, `TabPanel`
- `Tag`
- `TableModule`

AG Grid is also used heavily and should stay the main solution for large analytical tables.

## Recommended Mapping

| PrimeNG | InsideDesign | Recommendation | Notes |
|---|---|---|---|
| `Button` | `CacibButton` | Direct replacement | Best candidate for immediate migration |
| `Avatar` | `CacibAvatar` | Direct replacement | Good for header/user profile |
| `Chip` | `CacibTag`, `CacibSelectableChips`, `CacibRemovableChips` | Context-based replacement | Use `CacibTag` for status/info chips, `Selectable/RemovableChips` for filter-style chips |
| `Card` | `CacibCard`, `CacibWidget` | Partial replacement | `CacibCard` for simple containers, `CacibWidget` for dashboard KPI/action blocks |
| `DatePicker` | `CacibDatepicker` | Direct replacement | Good fit for as-of date selectors |
| `Dialog` | `CacibModal`, `CacibSidePanel` | Replace with `CacibModal` first | `CacibSidePanel` may be even better for workflows like Adjustments |
| `InputText` | `CacibInputText` | Direct replacement | Search bars and text inputs migrate cleanly |
| `Tabs` | `CacibTab` | Direct replacement | Best fit for dashboard/edit/preview flows |
| `Tag` | `CacibTag`, sometimes `CacibBadge` | Direct replacement | `CacibTag` for statuses, `CacibBadge` for counts/notifications |
| `TableModule` | No strong 1:1 InsideDesign table found | Keep AG Grid | For operational and analytical tables, AG Grid remains better |

## Secondary Useful Mappings

These are not all used today, but are relevant for upcoming cleanup:

| Need | InsideDesign component | Use case |
|---|---|---|
| Search field | `CacibSearchbar` | Better than plain text input for top search areas |
| Single select | `CacibSelect` | Replace native `<select>` and PrimeNG dropdown patterns |
| Multi select | `CacibSelectMultiple` | Useful for filter panels |
| Numeric input | `CacibInputNumber` | Better for amount and LCR editing |
| Text area | `CacibTextarea` | Comments and explanations |
| Status alert | `CacibAlert` | Success, warning, error banners |
| Toast notification | `CacibToast`, `CacibToastItem` | Submission and preview feedback |
| Progress | `CacibProgressBar` | Export jobs and long-running actions |
| Toggle | `CacibToggle` | Binary switches |
| Checkbox | `CacibCheckbox` | Selection workflows |
| Radio | `CacibRadioButton` | Single-choice workflows |
| Stepper | `CacibStepper` | Excellent fit for multi-step adjustment workflow |
| Tree navigation | `CacibTreeview` | Useful if we revisit hierarchical explorers |
| Collapse/accordion | `CacibCollapse` | Expandable panels |
| Breadcrumb | `CacibBreadcrumb` | Deep navigation / report context |

## Recommended Migration Strategy

### Phase 1: Easy wins

Replace these first:

- PrimeNG `Button` -> `CacibButton`
- PrimeNG `Tag` -> `CacibTag`
- PrimeNG `Avatar` -> `CacibAvatar`
- PrimeNG `InputText` -> `CacibInputText`
- PrimeNG `DatePicker` -> `CacibDatepicker`

These are high-visibility and low-risk.

### Phase 2: Workflow components

Replace:

- PrimeNG `Dialog` -> `CacibModal` or `CacibSidePanel`
- PrimeNG `Tabs` -> `CacibTab`
- PrimeNG `Card` -> `CacibCard` / `CacibWidget`

This will make the app feel much more CACIB-native.

### Phase 3: Native form controls

Several pages still use native HTML controls:

- `<select>`
- plain number inputs

These should be migrated to:

- `CacibSelect`
- `CacibInputNumber`
- `CacibTextarea`

This phase is important for consistency.

## Best Fit For This App

### Keep AG Grid

Do not replace AG Grid with InsideDesign for:

- liquidity dashboard tables
- side-by-side simulation comparisons
- large input previews
- operational versioning tables

Best approach:

- keep AG Grid for table engine
- apply CACIB InsideDesign styling around it
- use `@insidedesign/angular21/global/cacib-ag-grid.css`
- use `@insidedesign/angular21/global/cacib-ag-grid-theme.js` where relevant

### Use InsideDesign Around The Grid

InsideDesign should own:

- buttons
- modals / side panels
- tabs
- inputs
- badges / tags
- cards / widgets
- alerts / toasts

AG Grid should remain the core data surface.

## Suggested Concrete Mapping For Northstar Pages

### App shell

- `PrimeNG Button` -> `CacibButton`
- `PrimeNG Avatar` -> `CacibAvatar`
- `PrimeNG Chip` -> `CacibTag`
- top search `InputText` -> `CacibSearchbar` or `CacibInputText`

### Run Status

- `DatePicker` -> `CacibDatepicker`
- `Dialog` -> `CacibModal`
- `Tag` -> `CacibTag`
- `TableModule` -> keep current table or move to AG Grid later

### Liquidity Dashboard

- `DatePicker` -> `CacibDatepicker`
- adjustment workspace `Dialog` -> `CacibModal` or `CacibSidePanel`
- workflow tabs -> `CacibTab`
- basket numeric fields -> `CacibInputNumber`
- comment fields -> `CacibTextarea`
- preview notices -> `CacibAlert`

### Deal Extractor

- `DatePicker` -> `CacibDatepicker`
- `Tag` -> `CacibTag`
- export progress -> `CacibProgressBar`

### Analytics Studio / Overview

- `Card` -> `CacibCard` or `CacibWidget`
- `Tabs` -> `CacibTab`
- `Tag` / `Chip` -> `CacibTag`

## Recommended First Implementation In This Repo

If we migrate incrementally, the best first target is:

1. global CACIB InsideDesign CSS integration
2. replace buttons/tags/avatar/inputs/datepickers
3. replace the adjustment workspace dialog with `CacibModal`
4. replace the step tabs with `CacibTab`
5. replace native `<select>` with `CacibSelect`

That would get most of the visual brand alignment without destabilizing AG Grid-heavy screens.
