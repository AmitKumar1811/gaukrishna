# Engineering Standards (`AGENTS.md`)

Permanent engineering standards for **GauKrishna** (`next-js-project` frontend and `backend_gau` Express/MongoDB backend). All future changes by humans or coding agents must follow these rules.

## Reference Architecture
- **Frontend (`next-js-project`)**: Next.js App Router + TypeScript + Tailwind CSS (selectively adopting patterns from `ixartz/Next-js-Boilerplate` without replacing the existing UI or design system).
- **Backend (`backend_gau`)**: Node.js ESM + Express + Mongoose (selectively adopting patterns from `hagopj13/node-express-boilerplate`: `app.js`/`server.js` separation, `route → validator → controller → service → model`, `ApiError`, structured logging, isolated test DB).

---

## 1. Code Quality
- Follow **SOLID, DRY, KISS**, and strict separation of concerns.
- Remove verified unused imports, dead code, and unused dependencies.
- Prefer small, reusable components, hooks, services, and utilities; avoid god files.
- Never add unnecessary abstractions or dependencies.
- Maintain consistent naming conventions and preserve existing API contracts unless breaking changes are explicitly approved.
- Never silence build or type errors (`typescript.ignoreBuildErrors` must remain disabled).

## 2. Frontend Performance & UI Integrity
- Preserve existing colors, spacing, padding, margins, typography, and responsive layouts unless a UI change is explicitly requested.
- Prefer React Server Components where appropriate; keep `'use client'` boundaries tight.
- Memoize shared context values and callbacks (`useMemo`, `useCallback`) to prevent cascading re-renders.
- Optimize images, fonts, videos, and third-party scripts:
  - Lazy-load heavy widgets (e.g., chatbot, payment SDKs) on demand.
  - Never auto-play multiple heavy `<video>` elements simultaneously.
  - Always clean up event listeners and declare complete `useEffect` dependency arrays.
- Prevent duplicate API requests; use Next.js `fetch` caching/revalidation in Server Components and explicit timeouts in Axios clients.
- Always handle loading, empty, success, and error states.

## 3. Backend Performance & Database
- Separate Express app wiring (`src/app.js`) from server boot/shutdown (`src/server.js`).
- Separate routes, validators, controllers, services, and Mongoose models.
- Always `await connectDB()` before listening, expose DB-aware `/health`, and handle `unhandledRejection`, `uncaughtException`, `SIGTERM`, and `SIGINT` gracefully.
- Keep Mongoose indexes aligned with query/sort filters, including TTL indexes for ephemeral tokens.
- Avoid N+1 queries; prefer `$lookup`, `$in`, `.select(...)`, `.lean()`, `Promise.all`, and `bulkWrite`.
- Enforce pagination and safe upper caps on `limit` for list endpoints.
- Use atomic conditional updates (e.g., `{ _id, stock: { $gte: qty } }`) for inventory decrements.
- Use centralized error handling (`ApiError` + normalized Mongoose/Mongo errors) and structured logging; never log plaintext passwords, tokens, or secrets.

## 4. Security & Validation
- Validate every backend request (`body`, `params`, `query`) with Joi (`stripUnknown: true`).
- Validate frontend forms in real time with shared Zod schemas (required fields, format, whitespace, boundary values, cross-field rules).
- Sanitize all HTML before `dangerouslySetInnerHTML`.
- Never use unverified `jwt.decode()` for authentication or token refresh.
- Enforce mandatory cryptographic signature verification on payment webhooks (Cashfree) and verify webhook secrets where configured.
- Protect auth, OTP, and public lookup endpoints with strict rate limiting.
- Prevent NoSQL injection (`express-mongo-sanitize`), ReDoS (always escape user input before `$regex`), and HTTP parameter pollution.
- Restrict CORS origins via allowlist, set HTTP security headers (`helmet` on backend; `headers()` in `next.config.mjs`), and enforce request body size limits.
- Never commit `.env`, credentials, or private keys to git. Always maintain `.env.example` with placeholders.

## 5. Mandatory Testing
- **Never run automated tests against the production database.** Backend tests must use an isolated in-memory or dedicated test database (`mongodb-memory-server` or `MONGODB_URI_TEST`).
- **Frontend**: Vitest + React Testing Library + MSW for unit/component/hook/form tests, and Playwright for E2E desktop/mobile regression tests.
- **Backend**: Vitest + Supertest covering endpoints, services, validation, auth/authz, error handling, database operations, and security regressions.

## 6. Verification & Execution Rules
- Implement changes incrementally; do not modify unrelated functionality or redesign existing UI.
- Do not introduce breaking changes without explicit approval.
- After every implementation phase, run the relevant checks and report actual results:
  - Frontend: `npm run lint`, `npm run format:check`, `npm run typecheck`, `npm run test`, `npm run build` (and `npm run test:e2e` when E2E tests are affected).
  - Backend: `npm run lint`, `npm run format:check`, `npm run test`.
- Keep CI workflows green; never merge changes when mandatory checks fail.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
