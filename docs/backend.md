# Backend routes

Next.js route handlers in `src/app/api` are thin HTTP entry points. Controllers live in `src/server/controllers`. Car queries and validation live in `src/server/cars`; existing authentication, reservation utilities and wheel services remain in `src/lib`. All mutation entry points retain the central session, origin, CSRF, request-size and rate-limit checks in `src/lib/security.ts`.

The panel is `/rentplatform`, with protected API routes under `/api/rentplatform`. Former `/admin` and `/api/admin` routes are removed. Password authentication is unchanged. The panel manifest uses the new path.

`GET /api/cars` accepts `q`, `category`, `sort` (`featured`, `priceAsc`, `priceDesc`), `page`, `limit` (1–100), `minPrice`, `maxPrice`. It returns `cars`, `pagination`, and category `counts`. Invalid or repeated parameters return 400. Only active cars are public. `GET /api/cars/:slug` returns `{car}` or 404. Internal rental status remains independent of public catalogue status.

Page routes: `/cars`, `/cars/:slug`, `/how-it-works`, `/quality`, `/contact`, including supported language prefixes. Catalogue cards and main navigation use these routes.

The complete controller/method inventory is in `api-routes.json`. Registration, sessions, profile, reservations, wheel/rewards, media and panel CRUD continue through their corresponding controllers. No production database migration is required.

Validation: `npm test`, production build, `scripts/backend-integration-test.mjs`, existing reservation and wheel integration suites. Run mutation suites only against an isolated test database.
