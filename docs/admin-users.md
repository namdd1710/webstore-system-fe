# Admin user management

`/quan-tri/users` follows the categories manager's MUI table, editor dialog, delete confirmation, feedback, and React Query refresh pattern. Requests use the shared authenticated client with `NEXT_PUBLIC_API_URL`, defaulting to `http://localhost:4000/api/v1`.

| Action       | Endpoint                  | Permission    |
| ------------ | ------------------------- | ------------- |
| List         | `GET /admin/users`        | `user:read`   |
| Create       | `POST /admin/users`       | `user:create` |
| Update       | `PATCH /admin/users/:id`  | `user:update` |
| Delete       | `DELETE /admin/users/:id` | `user:delete` |
| Role options | `GET /admin/roles`        | `role:manage` |

The page requires `user:read`; each action also requires its own permission. `super_admin` uses the existing permission bypass. Users without read access do not trigger user or role requests.

The editor sends email, name, role IDs, and `active` or `banned` status. Creation requires a password of 12–72 characters and at least one role. Update leaves the password field empty initially and omits it from PATCH unless a new password is supplied. Passwords are not trimmed. Email and name validation match the backend DTO limits. Responses need no password or password hash; unknown response fields are discarded.

Lists accept an array or `{ items: [...] }`, optionally wrapped in `{ data: ... }`. IDs may be `id` or `_id`. Role references may be IDs or populated objects. The editor preserves assigned role IDs that are missing from the role options, and refreshes users, role counts, and the current user's permissions after accepted mutations.

## Backend dependency

The existing roles endpoint requires `role:manage`, which is not implied by `user:create` or `user:update`. Without it, creation cannot select the required roles. The editor shows the permission error and disables creation. Existing users can still be edited while role loading fails: the role picker is disabled and their role assignments are preserved. A backend change or a permission grant is needed to allow these users to choose roles. The frontend does not change this authorization policy.

## Verification

Run `npm run typecheck`, `npm run lint`, and `npm run e2e -- e2e/admin-users.spec.ts`. The browser tests intercept the API to cover validation, CRUD payloads, optional update passwords, independent action permissions, role loading and authorization failures, list feedback and retry, and mobile dialogs. Live backend verification requires a running API and an authenticated account.
