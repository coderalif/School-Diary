# UI/UX Design Guidelines — School Diary

## 1. Visual Direction
- **Style:** Modern Minimal SaaS — clean, structured, high-contrast, zero clutter.
- **Primary Color:** Indigo / Deep Blue (`#4F46E5` / `indigo-600` primary, `indigo-500` in dark mode).
- **Neutral Surfaces:** Crisp White (`#FFFFFF`) & Soft Slate Gray (`#F8FAFC` / `slate-50`) in Light Mode; Deep Slate (`#0F172A` / `slate-950` & `#1E293B` / `slate-900`) in Dark Mode.
- **Typography:** `Inter` (Google Font via `next/font/google`) with clear hierarchy (`text-2xl font-semibold` page titles, `text-sm text-muted-foreground` descriptions).
- **Icons:** `Lucide React` (16px–20px consistent stroke width).
- **Borders & Radius:** Subtle `1px` borders (`border-slate-200 dark:border-slate-800`), consistent `rounded-lg` cards and `rounded-md` inputs/buttons.
- **Motion:** Subtle transitions only (`150ms–200ms`); avoid heavy decorative gradients or flashy animations.

---

## 2. Standard Page Anatomy

Every dashboard page must follow a predictable layout:
1. **Breadcrumb Navigation** (`Dashboard > Module > Page`).
2. **Page Header:** Clear title, 1-line purpose description, and primary action button(s) on the right.
3. **Toolbar / Filters:** Search input, relevant dropdown filters, and date pickers where applicable.
4. **Main Content:** Organized cards, Recharts visualizations, or paginated Data Tables.
5. **Explicit States:**
   - **Loading State:** Skeleton loaders matching the layout.
   - **Empty State:** Helpful icon, clear message, and primary CTA if allowed.
   - **Error State:** Clear error alert with a Retry action.
   - **Confirmation Dialogs:** Required before any destructive action (delete, withdraw, cancel invoice).

---

## 3. Navigation & Responsiveness
- **Desktop:** Collapsible left Sidebar (`256px` expanded) + sticky Top Header (`64px`) with Breadcrumbs, Theme Toggle (Light/Dark), Notifications bell, and User Profile menu.
- **Mobile & Tablet:** Sidebar converts to a slide-over Drawer (`Sheet`); tables support horizontal scroll or responsive card views; touch targets ≥ `40px`.
- **No Fake Buttons:** Every visible button must perform a real action or be explicitly omitted/disabled with a clear tooltip if scheduled for a later phase.
