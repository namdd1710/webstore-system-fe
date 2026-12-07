# Admin audit log

`/quan-tri/audit` shows the time, action, resource and resource ID, actor, and IP address in an MUI table. The sidebar link, page content, and data query require `audit:read`, using the existing `super_admin` permission rules. Requests use the current session's bearer token and a session-specific query cache.

## API contract

The page calls `GET /admin/audit-logs?page=N&limit=20` relative to `NEXT_PUBLIC_API_URL`, which defaults to `http://localhost:4000/api/v1`. It uses the shared authenticated client, including its optional top-level `data` envelope handling.

Accepted responses are `{ items, pagination? }` or an array. When present, pagination contains `page`, `limit`, `total`, and optional `totalPages`; the last is calculated from `total` and `limit` if omitted. Without pagination metadata, the page displays the returned list without page controls.

Records contain `action`, `resource`, and an ISO timestamp in `createdAt`. The adapter also accepts `userId`, `resourceId`, `changes`, `ipAddress`, and optional `_id`/`id`. Actors may be IDs or populated objects containing `_id`/`id`, `name`, and `email`. Missing actors and IP addresses display an em dash. Times use the browser's local timezone and Vietnamese formatting; the original timestamp is available on the time element.

Loading, empty results, invalid responses, permission errors, and unavailable APIs have distinct states. Refresh and retry fetch from the API. A failed refresh displays an error instead of retaining the old table.

## Verification

```powershell
npm run typecheck
npm run lint
npm test
npm run e2e -- e2e/admin-audit.spec.ts e2e/admin-auth-roles.spec.ts
```

Typecheck and lint passed, along with 6 HTTP unit tests and all 20 Chromium tests in the two selected suites. Browser checks cover the audit columns, bearer authentication, populated actors, optional pagination, loading/empty/error/retry states, unavailable APIs, permission denial, existing super admin behavior, mobile scrolling, and admin shell regressions.

The browser run used port 3111 and an identical source copy on the dependency drive to avoid a Windows issue with dependencies linked across drives. No application configuration changes are required for that workaround.

Live backend responses and access enforcement still require verification with a running API and an account granted `audit:read`.
