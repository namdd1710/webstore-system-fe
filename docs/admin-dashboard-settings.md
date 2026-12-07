# Dashboard and site settings

Both routes reuse the admin session, `authRequest`, permission checks, feedback components and MUI shell. Admin queries are scoped to the access token and only run after `/admin/me` confirms the required permission. The existing `super_admin` bypass also applies. All requests use `NEXT_PUBLIC_API_URL`, defaulting to `http://localhost:4000/api/v1`.

| Route                 | Permission       | API fields                                                     |
| --------------------- | ---------------- | -------------------------------------------------------------- |
| `/quan-tri/dashboard` | `dashboard:read` | `GET /admin/dashboard/stats`: `themes`, `newLeads`, `contacts` |
| `/quan-tri/settings`  | `setting:manage` | `GET/PATCH /admin/settings`: `siteName`, `hotline`, `email`    |

Dashboard cards show the returned counts, with missing or null counts displayed as `0`. Loading and API errors have separate states; refresh/retry fetches fresh stats. No synthetic totals or chart data are generated.

The settings GET response is an array of `{ key, value, group, ...metadata }` records, optionally inside `data`. Missing/null editable settings become empty inputs. Other settings and metadata are not included in the write. PATCH uses the backend DTO:

```json
{
  "settings": [
    { "key": "siteName", "value": "Webstore", "group": "public" },
    { "key": "hotline", "value": "+84 900 000 000", "group": "public" },
    { "key": "email", "value": "hello@example.test", "group": "public" }
  ]
}
```

The site name is required (maximum 120 characters). Hotline and email may be cleared; nonempty values are validated before submission. Values are trimmed. Save is disabled while pending, rejected saves preserve the form, and success is shown only after an accepted response. Cancel restores the last loaded/saved values. Background settings refreshes preserve unsaved edits.

Successful saves invalidate the admin and `['public', 'settings']` query caches. The existing shop header and footer already use `GET /settings/public` for the site name, hotline and email. The footer's closing site-name label now uses that same value. The shop layout is unchanged. Public requests do not send the admin bearer token.

Verification:

- `npm run typecheck`
- `npm run lint`
- `npm run e2e -- e2e/admin-dashboard-settings.spec.ts`

The Playwright tests mock the documented backend responses and cover count defaults, loading, retry, permission denial, validation, exact settings payloads, rejected/no-content saves, duplicate submission prevention, mobile layout and updated public chrome. Live backend persistence requires the API and an account with the corresponding permissions.

For this change, typecheck and lint passed, as did all 18 tests in `admin-dashboard-settings.spec.ts` and `admin-auth-roles.spec.ts`. The browser checks used an isolated server on port 3109 because another worker was using port 3000.

The broader `public-shop.spec.ts` run passed 2 tests and failed 7 catalog/preview tests. The same 7 failures were reproduced from an untouched archive of base commit `a7a3c5b` on port 3108. Those fixtures still wrap categories/details in `data` and use `{ data, meta }` theme lists, while the current catalog parser expects direct arrays/details and `{ items, pagination }`. Updating that separate suite is outside this dashboard/settings change.
