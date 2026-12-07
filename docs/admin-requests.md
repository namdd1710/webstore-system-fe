# Admin leads and contacts

Routes `/quan-tri/don-dat-mua` and `/quan-tri/lien-he` use the existing admin shell, bearer session, and `/admin/me` permissions. Requests use `NEXT_PUBLIC_API_URL`, defaulting to `http://localhost:4000/api/v1`.

| Screen           | Read                   | Update                   | Delete                 |
| ---------------- | ---------------------- | ------------------------ | ---------------------- |
| Order requests   | `order_request:read`   | `order_request:update`   | `order_request:delete` |
| Contact requests | `contact_request:read` | `contact_request:update` | Unavailable            |

Direct routes without read permission display the existing permission hint and do not fetch request data. Read-only users can open details and see internal notes; update controls and delete actions require their own permissions. The existing `super_admin` bypass applies. Query caches include the access token.

## API integration

- Lists call `GET /admin/order-requests` or `GET /admin/contact-requests` with `page`, `limit=10`, optional `status`, and optional `search` (trimmed, at most 100 characters). Both parse `{ items, pagination: { page, limit, total, totalPages } }`, including the existing auth client's `{ data: ... }` envelope handling.
- Order details call `GET /admin/order-requests/:id` on opening the panel. Customer and theme snapshots remain visible when the original theme has been removed. Contact details use the full record returned by the list, without requiring a contact detail endpoint.
- Forms use React Hook Form and Zod. `PATCH /admin/{order-requests|contact-requests}/:id` sends only `{ status, adminNote }`; notes allow up to 4,000 characters. Failed saves retain input. A successful response closes the panel and invalidates the session's request queries.
- Order statuses follow the backend transitions: `new → contacted → quoted → converted`, with `rejected` and `spam` available from each active step. Terminal orders allow note updates while retaining their status. Contact statuses are `new`, `replied`, `closed`, and `spam`.
- Deletion calls `DELETE /admin/order-requests/:id` only after confirmation. Cancellation makes no mutation request. Failures remain retryable. Updating the last item out of a filtered page or deleting the last item moves back one page.

Both lists include loading, empty, error/retry, refresh, filtering, and pagination states. Tables scroll horizontally on small screens; detail panels scroll their content while keeping form actions visible.

## Verification and limits

Run `npm run typecheck`, `npm run lint`, and `npm run e2e -- e2e/admin-requests.spec.ts --workers=2` (install Chromium for Playwright first if needed).

When another worktree uses port 3000, set `WEBSTORE_E2E_PORT` to an unused port. Set `CI=1` to require a fresh test server instead of reusing a running server. `WEBSTORE_NEXT_OUTPUT_DIR` can isolate the Next.js output directory.

The browser suite mocks the configured API and covers filtering/search, pagination, fresh order details, snapshot display, zero budget, note validation, failed-save retention, successful updates (including HTTP 204), delete confirmation/retry, last-page recovery, independent action permissions, direct-route denial, `super_admin`, terminal statuses, loading/empty/error states, and mobile layout. It checks bearer headers and exact mutation payloads.

Live backend behavior is not exercised by the mocked suite. Existing order assignment state is displayed; choosing an assignee is not implemented by these status/note panels.
