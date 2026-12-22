# NoTeamForDev frontend

React, TypeScript and Vite. Public visitors can browse and search active projects. Sign in to see your
profile and onboarding status. The administrator manages projects and work fields at `/admin`.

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

`/profile` shows the saved profile. Once a username is chosen, `/profile/edit` changes general info
and social links. Each section is saved on its own and replaces that whole section, so the forms
always start from a fresh `GET /api/profile`. The username itself cannot be changed for now.

`/users/:username` is the public profile, open to everyone without signing in. It shows the username,
general info and social links but never the email.

## Administration

Only an account with the `admin` role sees **Admin** in the header. Everyone else is sent away from
`/admin`, and the API checks the role again.

- `/admin/projects` lists drafts and published projects. New projects start as drafts. The edit page
  also publishes, unpublishes and deletes, each after a confirmation.
- `/admin/work-fields` creates, edits and deletes work fields. One that a project uses cannot be deleted.

A project description is a list of blocks, and the API stores it that way. To add a block type, add it to
`DescriptionBlockType` in the backend, regenerate the contracts, then extend `description.ts`,
`DescriptionEditor.tsx` (its inputs) and `ProjectDescription.tsx` (what visitors see) in
`src/features/projects`. The project page cuts long descriptions short behind **Show more**.

Each form remembers the `rowVersion` its text is based on. If the record has changed since, the form
keeps the typed text and asks whether to keep it or load the latest version. The API explains a 409
only in words, so `src/shared/api/problem.ts` depends on the texts in the backend's
`DatabaseConflictExceptionHandler`.

## Teams

**Find a team** on a project page opens its lobby at `/projects/:id/teams`, where people create a team or
join one with a free place. `/teams/:id` shows the members and roles. Its leader also gets the settings,
role and member controls there. Both pages need a finished profile setup and explain that to anyone who
hasn't done it. A visitor who signs in on the way returns to the page they wanted.

The team API sends a `code` and an explanation with each refusal, and the pages show that explanation.
After a refusal they also reload, because it usually means that the page was outdated.

## Password reset

`/forgot-password` emails a single-use link to `/reset-password?token=…`. The page answers the same
whether or not the account exists. Changing the password ends every session, so the user signs in
again. Only verified accounts receive a link.
