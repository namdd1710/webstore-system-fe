# Admin catalog

- `/quan-tri/themes`: paginated theme list, create/edit dialogs, publish, and confirmed deletion.
- `/quan-tri/danh-muc`: categories sorted by order and name, create/edit dialogs, and confirmed deletion.

Both screens use MUI, React Hook Form, Zod, and the existing bearer-token session and `/admin/me` permissions. Requests use the shared `NEXT_PUBLIC_API_URL`, defaulting to `http://localhost:4000/api/v1`.

## Permissions

The theme route and list require `theme:read`. Create, edit, delete, and publish controls each require their corresponding `theme:create`, `theme:update`, `theme:delete`, or `theme:publish` permission. The category route and all category actions require `category:manage`. The existing `super_admin` bypass also applies.

Theme editors with `category:manage` load category choices from `/admin/categories`. Other theme editors load active choices from `/categories`. Existing category references are preserved even when they are not in the public choices; no forbidden admin-category request is made.

## API behavior

Theme lists use `GET /admin/themes?page=N&limit=10` and the `{ items, pagination: { page, limit, total, totalPages } }` response. Category lists accept arrays or `{ items }`. The existing auth adapter also unwraps a top-level `{ data }` envelope. Both `_id` and `id` entity identifiers are supported.

Theme saves send `name`, `slug`, `shortDescription`, numeric `price`, `categoryIds`, `demoUrl`, and `demoType`. Local demo paths select `internal`; HTTP(S) URLs select `external`. Draft and archived statuses are saved normally. Saving an already published theme omits `status` to preserve its state; publishing calls `POST /admin/themes/:id/publish` separately.

Category saves send `name`, `slug`, `description`, and numeric `order`. Form limits match the backend DTOs. Failed saves keep the entered values, failed deletes keep the confirmation open, and successful changes invalidate admin and public catalog queries. Media uploads are outside these forms.

## Validation

```sh
npm run typecheck
npm run lint
npx playwright test e2e/admin-catalog.spec.ts e2e/admin-auth-roles.spec.ts
```

The catalog browser tests mock the API and cover CRUD payloads, validation, publishing and unpublishing, permission gates, preserved category references, retry behavior, pagination, and the mobile category dialog. They do not require a running backend.
