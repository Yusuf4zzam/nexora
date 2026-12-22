# Nexora — Commerce Operations Platform

A front-end portfolio project: an admin console for running an online store, covering orders, products, inventory, customers, analytics, team permissions and settings. It is built the way a production SaaS front end would be (typed, tested, accessible, bilingual) but **it has no real backend**. Every `/api/*` request is answered inside the browser by a mock API.

> **This is a demo, not a production system.** The mock backend stores everything in your browser, "authentication" is simulated, and there are no real users, payments or emails. See [The mock backend](#the-mock-backend) and [Known limitations](#known-limitations).

- **Live demo:** https://nexora-commerce-dashboard.vercel.app (hosted on Vercel). Sign in with one of the [demo accounts](#demo-accounts). The mock backend lives in your own browser, so changes you make are private to you and a different browser starts from fresh seed data. To run it locally instead, see [Getting started](#getting-started).
- **Source:** https://github.com/Yusuf4zzam/nexora
- **Languages:** English and Arabic (full right-to-left layout), light and dark themes.

## Screenshots

Captured from the production build (`npm run build` then `npm run preview`) with the seeded demo data, signed in as the Owner demo account. Desktop shots are 1440×1000; mobile shots are 390×844 at 2× density.

### Dashboard

| English, light | Arabic (RTL), dark |
| --- | --- |
| ![Dashboard in English, light theme](docs/screenshots/01-dashboard-en-light.png) | ![Dashboard in Arabic, dark theme, mirrored right-to-left](docs/screenshots/02-dashboard-ar-dark.png) |

### Orders

| Orders management | Order details |
| --- | --- |
| ![Orders table with search, status and date filters](docs/screenshots/03-orders-list.png) | ![Order detail with progress timeline, items, customer and payment](docs/screenshots/04-order-detail.png) |

### Products and inventory

| Products management | Product details |
| --- | --- |
| ![Products table with category, status and stock filters](docs/screenshots/05-products-list.png) | ![Product detail with images, pricing, inventory and variants](docs/screenshots/06-product-detail.png) |

| Inventory management |
| --- |
| ![Inventory with summary cards and stock levels, sorted by value](docs/screenshots/07-inventory.png) |

### Analytics, customers and team

| Analytics | Customers |
| --- | --- |
| ![Analytics with KPIs, revenue trend and report tabs](docs/screenshots/08-analytics.png) | ![Customers with segment tabs, search and lifetime spend](docs/screenshots/09-customers.png) |

| Team and permissions |
| --- |
| ![Team members with roles and status, plus a roles and permissions tab](docs/screenshots/10-team-permissions.png) |

### Mobile

| Dashboard | Products |
| --- | --- |
| ![Mobile dashboard](docs/screenshots/11-mobile-dashboard.png) | ![Mobile products list; the table scrolls sideways inside its card](docs/screenshots/12-mobile-products.png) |

## Features

**Operations**
- **Dashboard.** KPIs with period-over-period change, sales trend, revenue by category, top products, recent orders, low-stock alerts and an activity feed.
- **Orders.** Search, status and date filters, sorting and pagination (all kept in the URL, so views are shareable). A status workflow that only offers legal transitions, confirmation for cancel/refund (cancelling restocks the items), order detail with a timeline, and CSV export of the filtered list.
- **Products.** Create, edit and delete with variants, pricing and margin, validation on the client and the (mock) server, multi-image upload with client-side compression, and a warning before you leave a form with unsaved edits.
- **Inventory.** Stock levels, stock adjustments, and a movement history that always reconciles with the stock figures.
- **Customers.** Searchable, sortable list with automatic segments (VIP, loyal, new, at risk, regular) and a profile page with lifetime stats, monthly spend and purchase history. This area is read-only.
- **Analytics.** Preset or custom date ranges, granularity control, comparison with the previous period, channel / product / acquisition reports, and CSV export of each report.
- **Team.** Invite members, change roles, suspend or remove them, with rank rules (you can only manage roles below your own).
- **Settings.** Store settings, profile and password, appearance, language, notification preferences, and demo tools.
- **Notifications.** A bell menu and a full page, with read/unread state.

**Quality attributes**
- **Role-based access** with four roles, enforced in navigation, route guards **and** in the mock API.
- **Internationalisation.** English and Arabic share one key tree; a test fails if they drift apart. Layout mirrors via logical CSS properties.
- **Accessibility.** Keyboard-operable tables and menus, labelled controls, focus management in dialogs (focus returns to the control that opened them), AA contrast in light and dark, and axe scans of every page in light, dark and Arabic.
- **Resilience.** Loading skeletons, inline error states with retry, empty states, and a banner if the mock API cannot start.
- **Responsive.** Checked at phone, tablet and desktop widths; end-to-end tests assert that no page scrolls sideways on a phone.

## Tech stack

| Area | Choice |
| --- | --- |
| Framework | React 19, TypeScript (strict, `noUncheckedIndexedAccess`) |
| Build | Vite |
| Styling / UI | Tailwind CSS 4, shadcn/ui (Radix primitives), Lucide icons, Sonner toasts |
| Routing | React Router (data router, lazy routes, nested guards) |
| Server state | TanStack Query |
| Client state | Zustand (theme, language, session) |
| Forms / validation | React Hook Form + Zod |
| Charts | Recharts |
| i18n | i18next (English, Arabic, RTL) |
| Mock backend | MSW (Mock Service Worker) over a `localStorage`-persisted database |
| Tests | Vitest, React Testing Library, MSW (node), Playwright, axe-core |
| Quality | ESLint (typescript-eslint type-checked, react-hooks, jsx-a11y, react-refresh) |

## Getting started

Requirements: Node.js 22.13 or newer and npm. (It was developed on 22.12, where `npm install` prints an engine warning from MSW's installer helpers but everything still works; 22.13+ avoids the warning.)

```bash
npm install
npm run dev        # http://localhost:5173
```

The first load seeds the demo database in your browser. The mock API needs a service worker, so use `localhost` or HTTPS and a normal browser window.

### Demo accounts

These accounts exist only in the mock database. The credentials are public and are not real.

**Password for every account: `Nexora123!`**

| Role | Email | What it can do |
| --- | --- | --- |
| Owner | `owner@nexora.demo` | Everything, including resetting demo data |
| Admin | `admin@nexora.demo` | Everything except resetting data; manages managers and staff |
| Manager | `manager@nexora.demo` | Orders, products (cannot delete), inventory, customers, analytics; read-only team |
| Staff | `staff@nexora.demo` | Dashboard, orders (view and update status), products and inventory (view only) |

The login page also has one-click buttons that fill these in. Try the same screen as different roles to see navigation, buttons and API responses change.

### Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Vite dev server with the mock API in a service worker |
| `npm run build` | Type-check (`tsc -b`) and production build |
| `npm run preview` | Serve the production build on port 4173 |
| `npm run typecheck` | Type-check only |
| `npm run lint` | ESLint |
| `npm run lint:fix` | ESLint with safe auto-fixes (modifies files, so review the diff) |
| `npm test` | Vitest unit and integration tests (jsdom, MSW in node) |
| `npm run e2e` | Playwright journeys and axe scans on Chrome (builds and serves the app itself) |
| `npm run e2e:firefox` | The same suite on Firefox (run `npx playwright install firefox` first; POSIX shell syntax) |

Playwright uses the locally installed Chrome (`channel: 'chrome'`). To use Playwright's bundled Chromium instead, for example in CI: `npx playwright install chromium && PW_CHANNEL= npm run e2e`. WebKit/Safari is not covered by the suite.

## The mock backend

There is no server. `src/mocks/` implements the API with [MSW](https://mswjs.io): a service worker intercepts `fetch` calls to `/api/*` and answers them from JavaScript running in the page. The front end uses an ordinary HTTP client (`src/lib/api-client.ts`) and does not know it is talking to a mock.

**How it works**
- **Database.** An in-memory object hydrated from `localStorage` (`nexora:db`, about 900 KB) and written back after every change. It is seeded by a deterministic generator with 560 orders, 50 products in 8 categories, 150 customers, 6 team members and about 1,500 stock movements.
- **Versioning.** The stored database carries a version number. If the seed shape changes, stale data is discarded and regenerated, which also discards your edits.
- **Behaviour.** Handlers enforce the same business rules as the UI (they import them from `src/domain/*`): legal order transitions, restocking on cancel, stock reconciliation, SKU uniqueness, role and rank checks. Responses use realistic status codes, pagination and error bodies, plus a small random delay (roughly 0.1–0.35 s) so loading states are visible.
- **Authentication.** `POST /api/auth/login` checks the email and password against the seeded users and returns an opaque bearer token. Sessions last seven days. Every other route requires the token, and routes that need a permission check it server-side, so hiding a button is never the only protection.
- **Demo tools** (Settings → General): simulate a slow network, simulate server errors, and reset all data (owner only).

**What is stored in your browser**

| Key | Contents |
| --- | --- |
| `nexora:db` | The whole mock database, including users, plain-text demo passwords and sessions |
| `nexora:auth` | The signed-in user and token |
| `nexora:ui` | Theme, language and sidebar state |

Clearing site data, or using **Reset demo data**, restores the seed.

## Known limitations

- **Not a real backend.** Passwords are stored in plain text, tokens are random strings and not signed, and nothing is validated by a trusted server. Never enter a real password or real data.
- **Data stays in one browser.** It is not shared between devices or browsers. Two tabs on the same site each keep their own in-memory copy and the last write wins, so use one tab at a time.
- **Storage limits.** `localStorage` holds about 5 MB. Uploaded product images are compressed to 640 px JPEGs to fit, and the API returns an error when storage is full.
- **Service worker required.** The app shows a banner when it cannot start (for example in some embedded webviews or with service workers blocked).
- **The mock ships in the production build.** It is a static demo, so the mock backend is bundled (roughly 175 KB gzipped) and loaded before the app renders. A real deployment would remove it.
- **Scope.** There are no payments, real email, file storage, or real authentication flows. Forgot-password always reports success and sends nothing. The customers area is read-only, and notification read-state is a single flag shared by all users.
- **Browser coverage.** The test suite runs on Chrome and Firefox. Safari/WebKit has not been tested.
- **Performance.** On a simulated slow phone, the dashboard's Lighthouse performance score is about 88, limited by React and chart rendering time. See [Quality checks](#quality-checks).
- **Tooling pins.** TypeScript is pinned to 6.0.x because typescript-eslint cannot run on the TypeScript 7 compiler yet, and ESLint to 9.x because `eslint-plugin-jsx-a11y` does not support ESLint 10 yet.

## Replacing the mock with a real backend

The app was written against an HTTP contract rather than against the mock, so swapping is mostly a matter of deleting the mock and pointing at a server.

1. **Point the client at your API.** `src/lib/api-client.ts` is the only place that calls `fetch`. It builds URLs from `window.location.origin` and adds `Authorization: Bearer <token>`. Change the base URL (or proxy `/api` in `vite.config.ts`), and decide where the token should live (an HTTP-only cookie is safer than `localStorage` for production).
2. **Implement the endpoints.** The per-feature `api.ts` files and `src/types/api.ts` define each request and response shape. The mock handlers in `src/mocks/handlers/*` are a working reference implementation.
3. **Remove the mock.** Delete the `enableMocking()` call in `src/main.tsx`, `src/mocks/`, `public/mockServiceWorker.js`, the `msw` entry in `package.json`, and the demo tools in Settings (`/api/demo/*`). The Vitest suite uses `src/mocks/server.ts`, so keep MSW as a dev dependency if you want to retain the integration tests, or point them at a test server.
4. **Move the rules to the server.** `src/domain/*` (permissions, order transitions, segmentation, stock status, date ranges) is pure TypeScript shared by the UI and the mock. A real server must enforce the same rules itself. The permission matrix and role-rank rules are the most important.
5. **Replace the auth model.** Use hashed passwords, expiring signed tokens or session cookies, rate limiting and a real password-reset flow.

**The contract the front end expects**

| Area | Endpoints |
| --- | --- |
| Auth | `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`, `POST /api/auth/forgot-password` |
| Profile | `PATCH /api/me`, `POST /api/me/password` |
| Dashboard / analytics | `GET /api/dashboard`, `GET /api/analytics` (`from`, `to`, `granularity`) |
| Orders | `GET /api/orders`, `GET /api/orders/export`, `GET /api/orders/:id`, `PATCH /api/orders/:id/status` |
| Products | `GET /api/products`, `POST /api/products`, `GET`/`PUT`/`DELETE /api/products/:id`, `GET /api/categories` |
| Inventory | `GET /api/inventory`, `POST /api/inventory/adjust`, `GET /api/inventory/movements` |
| Customers | `GET /api/customers`, `GET /api/customers/:id` |
| Team | `GET /api/team`, `POST /api/team/invite`, `PATCH`/`DELETE /api/team/:id` |
| Settings | `GET`/`PUT /api/settings`, `GET`/`PUT /api/notification-prefs` |
| Notifications | `GET /api/notifications`, `PATCH /api/notifications/:id/read`, `POST /api/notifications/read-all` |

Conventions: list endpoints return `{ data, meta: { page, pageSize, total, totalPages } }` and accept `page`, `sort`, `dir` and filter query parameters. Errors use `{ "error": { "code", "message", "details" } }`, where `details` maps field names to translation keys (for example `validation.skuTaken`) and `code` maps to `errors.<code>` translations. A `401` on an authenticated call signs the user out.

## Architecture

```
src/
  app/          router (lazy routes, nested guards), providers, nav config, 403/404 pages
  components/   ui/ (shadcn, RTL-patched) · shared/ (DataTable, FormField, dialogs) · charts/ · layout/
  domain/       pure business rules shared by the UI and the mock API
  features/     auth · dashboard · orders · products · inventory · customers ·
                analytics · team · settings · notifications
                (each: api.ts, queries.ts, schemas.ts, components/, pages/)
  hooks/        usePermission, useFormatters, useUrlState, useUnsavedChanges, …
  i18n/         index.ts + locales/{en,ar}/<feature>.json
  lib/          api-client, query-client (central error handling), csv, format, forms
  mocks/        MSW handlers, seeded database (deterministic PRNG), RBAC wrapper
  stores/       Zustand: ui (theme, language, sidebar), auth (session)
  test/         setup, render helper, integration tests
e2e/            Playwright specs
```

```
Page → feature hook (TanStack Query) → feature api.ts → lib/api-client (fetch)
                                                          │
                          production: your real API  ◄────┤
                          this demo:  MSW service worker ─┘→ mocks/handlers → localStorage DB
```

- **State split.** Server state lives in TanStack Query. Theme, language and the session live in Zustand. Everything else is local component state. Filters, sort and page are mirrored into the URL.
- **One source of truth for rules.** `src/domain/*` is imported by both the UI (hide a button, list legal next statuses) and the mock API (reject the request), and tests call the API directly to prove that deep links and hand-made requests cannot bypass permissions.
- **Validation.** The same Zod schemas validate on the client and in the mock API. Messages are i18n keys translated at render time, and server field errors are mapped back onto the form fields.
- **Permissions.** Defined once in `src/domain/permissions.ts` as a role-to-permission matrix, with `canManageMember` and `assignableRoles` for rank rules. Enforced in navigation, in route guards (`RequirePermission`) and in the API.
- **i18n and RTL.** One key tree for both languages, logical CSS properties throughout, charts that keep a left-to-right plot but mirror axes and number formats, Arabic-Indic digits, and an inline script that applies theme and direction before first paint.
- **Performance.** Every page is a lazy chunk; vendor code is split by library; fonts are self-hosted; seeded product images are generated SVG; Intl formatters are cached because chart axes call them constantly.

## Quality checks

Measured on the final build in this repository (no CI is configured).

| Check | Result |
| --- | --- |
| Type-check, ESLint | Clean (0 errors, 0 warnings) |
| Unit and integration tests (Vitest) | 180 tests in 22 files, all passing |
| End-to-end (Playwright) | 42 tests, all passing on Chrome and on Firefox |
| Accessibility | axe scans of every page in light, dark and Arabic with no WCAG A/AA violations; Lighthouse accessibility 100 on the pages audited |
| Lighthouse, mobile (simulated slow 4G, 4× CPU) | Performance 87–89 on the dashboard and analytics (median of five dashboard runs: 88) and 92–97 on the orders, products and customers lists; accessibility, best practices and SEO 100 on every page audited |
| Lighthouse, desktop | Performance, accessibility, best practices and SEO all 100 on the dashboard, orders, products and analytics pages |

Lighthouse figures are lab results from one machine with the production build served by `vite preview`. They vary by a few points between runs, and a cold first load is slower than the repeat runs. Treat them as indicative.

## Licence

No licence file is included yet. Add one before inviting reuse of the code.
