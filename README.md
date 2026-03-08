# Work Order Schedule Timeline

An interactive timeline component for a manufacturing ERP system built with Angular 21. Allows users to visualize, create, edit, and delete work orders across multiple work centers.

## Quick Start
```bash
npm install
ng serve
```

Open `http://localhost:4200` in your browser.

## Features

### Core
- **Timeline Grid** — Day/Week/Month zoom levels with data-driven date ranges
- **Work Order Bars** — Color-coded by status (Open, In Progress, Complete, Blocked)
- **Create Panel** — Click empty timeline area → slide-out form with date pickers
- **Edit Panel** — Three-dot menu → Edit to modify existing orders
- **Delete** — Three-dot menu → Delete to remove orders
- **Overlap Detection** — Prevents scheduling conflicts on the same work center
- **Form Validation** — Required fields, end date must be after start date

### Bonus
- **localStorage Persistence** — Work orders survive page refresh
- **Today Button** — Jumps viewport to current date
- **Keyboard Navigation** — Escape closes panels and dropdowns
- **Tooltip on Hover** — Shows order name, status, and date range
- **Smooth Animations** — Panel slide-in/out, bar hover effects, tooltip fade
- **Click to Add** — Visual hover indicator with ghost box on empty rows
- **Smart Small Bars** — Bars too small for controls open actions on click
- **Responsive Date Range** — Timeline auto-expands to fit all work orders

## Tech Stack

- **Angular 21** (standalone components)
- **TypeScript** (strict mode)
- **SCSS** for styling
- **Reactive Forms** (FormGroup, FormControl, Validators)
- **@ng-select/ng-select** — Status dropdown
- **@ng-bootstrap/ng-bootstrap** — ngb-datepicker for date selection
- **Circular Std** font family (Naologic design system)

## Architecture
```
src/app/
├── models/
│   └── work-order.model.ts      # TypeScript interfaces & types
├── services/
│   └── work-order.service.ts    # Data management + localStorage + overlap detection
├── components/
│   ├── timeline/                # Main timeline grid component
│   │   ├── timeline.ts          # Logic: date calculations, bar positioning, interactions
│   │   ├── timeline.html        # Template: grid, bars, dropdowns, tooltip
│   │   └── timeline.scss        # Styles: pixel-perfect design matching
│   └── work-order-panel/        # Slide-out create/edit panel
│       ├── work-order-panel.ts  # Form logic, date conversion, validation
│       ├── work-order-panel.html# Template: reactive form with datepickers
│       └── work-order-panel.scss# Styles: panel animation, form styling
└── app.ts                       # Root component
```

## Key Decisions

- **Data-driven timeline range**: Instead of fixed date ranges, the timeline scans all work orders to find min/max dates and adds padding. This means new orders auto-expand the visible range.
- **Fixed-position dropdowns**: Actions dropdown uses `position: fixed` with calculated coordinates to avoid clipping by parent overflow containers.
- **Overlay pattern for closing**: Uses invisible full-screen overlays behind dropdowns instead of document click listeners, avoiding Angular zone race conditions.
- **Smart bar rendering**: Bars below 120px width hide text/badges and become directly clickable for Edit/Delete, preventing overflow issues.
- **Inline datepickers**: Uses ngb-datepicker rendered inline below the input field for better UX than popup datepickers.

## Sample Data

- 5 work centers (Genesis Hardware, Rodriques Electrics, Konsulting Inc, McMarrow Distribution, Spartan Manufacturing)
- 8 work orders across different centers
- All 4 status types represented
- Multiple non-overlapping orders on Konsulting Inc and McMarrow Distribution

## @upgrade Comments

- `@upgrade` Drag-and-drop to reschedule work orders
- `@upgrade` Infinite scroll (dynamically load more columns on scroll edges)
- `@upgrade` Undo/redo for delete operations
- `@upgrade` E2E tests with Cypress/Playwright
- `@upgrade` Virtual scrolling for 100+ work centers
