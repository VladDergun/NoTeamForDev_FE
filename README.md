# NoTeamForDev frontend

React, TypeScript and Vite. Public visitors can browse and search active projects. Sign in to see your
profile and onboarding status. Administrators can also preview drafts at `/admin/projects`.

## Development

Use Node.js 26 and npm. Run `npm ci` once after cloning.

### Local HTTPS

1. Run `dotnet dev-certs https --trust` once to trust the ASP.NET Core development certificate.
2. Set `DEV_HTTPS=true` in the frontend's `.env.local`.
3. Start or restart the API with the `https` launch profile. It listens on https://localhost:7159
   and sets `App__PublicOrigin=https://localhost:5173` for refresh, logout and email links.
4. Run `npm run dev` and open https://localhost:5173.

Vite uses the same development certificate as the local API. It removes the temporary certificate
and key files after loading them. Builds and previews do not require a certificate.

### Local HTTP

Leave `DEV_HTTPS` unset or set it to `false`. Start the API with the `http` launch profile on
port 5063 and set `App__PublicOrigin=http://localhost:5173` on the API. Run `npm run dev` and
open http://localhost:5173.

### API proxy

If your API runs elsewhere, set `API_ORIGIN` in the frontend's `.env.local`.

Vite proxies `/api` in development. In production serve the built `dist/` directory over HTTPS,
forward `/api` to ASP.NET Core on the same origin and fall back to `index.html` for client routes.
The API uses a Secure, HttpOnly cookie. Access tokens stay in memory.

## Contracts

The generated types in `src/shared/api/schema.d.ts` are checked in. After changing the backend,
run `npm ci --prefix tools/openapi` and `npm run generate:api` against the Development API.
Pass a different URL or a local JSON file with `npm run generate:api -- path/to/openapi.json`.
The generator has its own lockfile because its compiler dependency differs from the app's.

## Structure

- `src/app` contains routing, session context, route guards and the layout.
- `src/features` holds forms and TanStack Query operations grouped by feature.
- `src/pages` composes features into routes.
- `src/shared` holds the typed client and local shadcn-compatible Tailwind UI components.

## Checks

- `npm run lint` and `npm run format:check` check code quality.
- `npm test` runs Vitest, React Testing Library and MSW.
- `npm run build` type-checks and builds the application.
- `npx playwright install chromium` then `npm run test:e2e` builds and runs browser tests with mocked HTTP responses.
  To use an installed Chrome, run `PLAYWRIGHT_CHANNEL=chrome npm run test:e2e`.

## Registration and profile setup

Registration starts at `/register`. The user must confirm the link at `/verify-email` before
signing in. The welcome page offers profile setup or public browsing. Signing in normally
does not force setup. From `/profile`, **Continue onboarding** opens `/onboarding`
at the next step returned by `GET /api/auth/me`.

**Finish later** leaves the current step unchanged. Only a username is required to complete
setup. **Skip step** advances past general information or social links without overwriting
profile data. Progress counts steps completed or skipped, not the number of fields filled.
