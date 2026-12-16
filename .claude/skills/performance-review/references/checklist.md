# Performance Review checklist

Apply the sections that fit the scope. Each item is a question; a "yes, this happens" (or "no" where noted) is a candidate finding. Always weigh it by frequency × N.

## Contents
1. Rendering and re-renders (React-focused, ideas apply to other frameworks)
2. Loading and bundle
3. Network and API usage (client side)
4. Backend and database
5. Memory and leaks
6. Assets
7. Where to look in code

## 1. Rendering and re-renders
- **State placement:** is fast-changing state (input text, hover, timers) held high in the tree so that whole pages re-render on every change? Move it down or split components.
- **Context churn:** does a context provider pass a new object/array/function each render (`value={{user, setUser}}`) so every consumer re-renders? Memoise the value or split contexts.
- **Unstable props:** inline objects, arrays and arrow functions passed to memoised children (`React.memo`) defeat the memo. Only matters if the child is expensive or the list is long.
- **Expensive work in render:** filtering, sorting, mapping or formatting large arrays, or parsing dates, on every render without `useMemo`.
- **Effects:** `useEffect` with missing deps (stale data) or with object/function deps that change each render (effect runs every render — often re-fetching). Effects that set state which triggers the same effect (loops).
- **Derived state stored in state:** copying props into state and syncing with effects causes double renders; compute it instead.
- **List keys:** missing keys or `key={index}` on lists that reorder/insert, causing remounts and lost state.
- **Long lists:** rendering hundreds/thousands of rows without pagination or virtualisation (react-window, TanStack Virtual).
- **Layout thrashing:** reading layout (`offsetHeight`, `getBoundingClientRect`) and writing styles in a loop; scroll/resize handlers without throttling or `requestAnimationFrame`.
- **Animations:** animating `top/left/width/height` instead of `transform/opacity`.
- **Input handlers:** expensive work on every keystroke without debounce (search, validation calling the API).

## 2. Loading and bundle
- Is everything in one big chunk? Are routes and heavy, rarely used components (charts, editors, maps, PDF) lazy-loaded (`React.lazy`, dynamic `import()`)?
- Heavy dependencies for small jobs: `moment` (use `date-fns`/`Intl`), whole `lodash` (`import _ from 'lodash'`), full icon packs, large UI kits imported wholesale.
- Barrel imports that defeat tree-shaking (`import { x } from './components'` that re-exports everything).
- Duplicate libraries doing the same job (two date libs, two HTTP clients).
- Dev-only code or large JSON/data files shipped to the client.
- Render-blocking resources: synchronous scripts in `<head>`, large CSS, web fonts without `font-display: swap` / preload.
- Is there a loading UI so the page doesn't sit blank? (Perceived performance.)
- Production build settings: minification on, source maps not shipped publicly if large, compression (gzip/brotli) enabled by the server or host.
- Caching: hashed asset filenames with long `Cache-Control`; `index.html` not cached long.

## 3. Network and API usage (client side)
- **Waterfalls:** requests that wait for each other when they could run in parallel (`await a(); await b();` → `Promise.all`), or child components that only start fetching after the parent's fetch resolves.
- **Duplicate requests:** the same endpoint called by several components on one page, or twice on mount (React StrictMode double effects in dev are expected — don't report those as prod issues).
- **N+1 from the client:** fetching a list, then one request per item for details.
- **Over-fetching:** loading whole collections to show a count or the first 10; fetching all fields when a few are used.
- **No pagination/limits** on list endpoints whose data grows.
- **No caching/deduping:** re-fetching unchanged data on every navigation; consider a query cache (React Query/SWR) or HTTP caching (ETag, Cache-Control).
- **No cancellation:** stale responses overwriting newer ones (race in search-as-you-type); missing `AbortController` on unmount.
- **Polling** too frequent, or continuing when the tab is hidden.
- **Large payloads:** uncompressed JSON, base64 images inside JSON.

## 4. Backend and database
- **N+1 queries:** a query inside a loop over rows (`for row of rows: db.get(...)`). Replace with a join or `WHERE id IN (...)`.
- **Missing indexes** on columns used in `WHERE`, `JOIN`, `ORDER BY` of frequent queries; foreign keys without indexes. Check with `EXPLAIN` / `EXPLAIN QUERY PLAN` (look for full table SCAN on big tables).
- **Unbounded queries:** `SELECT *` without `LIMIT` on growing tables; loading everything into memory to filter in code.
- **Blocking work** on the request path: synchronous file I/O, CPU-heavy loops, synchronous crypto (`bcrypt` sync), sending email/notifications inline instead of in a job.
- **Repeated work:** the same expensive computation or lookup on every request without caching (config, permissions).
- **Transactions:** many single-row writes without a transaction (very slow in SQLite); long transactions holding locks.
- **Connection handling:** opening a new DB connection per request; pool sizing.
- **Response size:** returning far more fields/rows than the client uses; missing compression middleware.
- **Logging** large objects on every request in production.

## 5. Memory and leaks
- Event listeners, intervals, timeouts, subscriptions, WebSockets not cleaned up on unmount (missing effect cleanup).
- Unbounded in-memory caches or arrays on the server that grow per request.
- Large objects kept in global state or closures after they're no longer needed.

## 6. Assets
- Images: right size for display, modern formats (WebP/AVIF), `loading="lazy"` below the fold, explicit `width`/`height` to avoid layout shift (CLS).
- Fonts: few families/weights, subsetted, `font-display: swap`, preloaded if critical.
- SVG icons inlined en masse in JS bundles.
- Third-party scripts (analytics, chat widgets) loaded synchronously.

## 7. Where to look in code
- Bundle output: build log chunk sizes; `dist/assets/*.js` sizes (`ls -lhS dist/assets`).
- Heavy imports: `grep -rnE "from ['\"](moment|lodash)['\"]"`, `import \* as`.
- Lazy loading: `grep -rnE "React\.lazy|lazy\(|import\("`.
- Effects and fetches: `grep -rnE "useEffect|fetch\(|axios\.|useQuery"`.
- Context providers: `grep -rn "Provider value="`.
- Sequential awaits: consecutive `await` lines that don't depend on each other.
- Server loops with queries: look for `.get(`/`.all(`/`.query(`/`findOne` inside `for`/`map`/`forEach`.
- Indexes: `grep -rniE "create (unique )?index"` in migrations/schema.
