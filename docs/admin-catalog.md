# Admin catalog

- `/quan-tri/themes`: paginated theme list, create/edit dialogs, publish, and confirmed deletion.
- `/quan-tri/danh-muc`: categories sorted by order and name, create/edit dialogs, and confirmed deletion.

Both screens use MUI, React Hook Form, Zod, and the existing bearer-token session and `/admin/me` permissions. Requests use the shared `NEXT_PUBLIC_API_URL`, defaulting to `http://localhost:4000/api/v1`.

## Permissions

The theme route and list require `theme:read`. Create, edit, delete, and publish controls each require their corresponding `theme:create`, `theme:update`, `theme:delete`, or `theme:publish` permission. The category route and all category actions require `category:manage`. The existing `super_admin` bypass also applies.

Theme thumbnail, gallery, and OG image upload/removal controls additionally require `media:manage`. Editors without that permission can preview existing images and preserve their references when saving other fields.

Theme editors with `category:manage` load category choices from `/admin/categories`. Other theme editors load active choices from `/categories`. Existing category references are preserved even when they are not in the public choices; no forbidden admin-category request is made.

## API behavior

Theme lists use `GET /admin/themes?page=N&limit=10` and the `{ items, pagination: { page, limit, total, totalPages } }` response. Category lists accept arrays or `{ items }`. The existing auth adapter also unwraps a top-level `{ data }` envelope. Both `_id` and `id` entity identifiers are supported.

Theme saves send `name`, `slug`, `shortDescription`, numeric `price`, `categoryIds`, `demoUrl`, and `demoType`. Local demo paths select `internal`; HTTP(S) URLs select `external`. Draft and archived statuses are saved normally. Saving an already published theme omits `status` to preserve its state; publishing calls `POST /admin/themes/:id/publish` separately.

Theme reads accept resolved media objects (`{ _id, url, type, mimeType, size }`), bare URLs, and unresolved ID strings in `thumbnail`, `gallery[]`, and `seo.ogImage`. Previews use HTTP(S) URLs or absolute local paths; unresolved IDs keep the image placeholder. Theme writes use media ObjectId strings, `null` to clear a thumbnail/OG image, and an empty gallery array to clear the gallery. Untouched media fields are omitted from writes. When changing a gallery with bare URLs, register those images through the URL option and remove the legacy entries before saving; validation prevents silently dropping images from the write.

The media controls call `POST /admin/media/upload` with bearer authentication. Choose the thumbnail, gallery, or share-image target, then select a file or the URL tab. File selection sends multipart fields `file` and `type=image`, letting the browser generate the content type boundary. Supported images are JPEG, PNG, GIF, WebP, and AVIF, up to 10 MB. The URL alternative registers JSON metadata (`type`, `url`, `filename`, `originalName`, `mimeType`, `size`) when R2 is unavailable. Enter the filename, choose the format, and use size 0 if unknown. Each accepted upload adds/replaces the reference using the returned `_id` and previews the returned `url`. Gallery uploads append up to 30 images. OG image changes preserve the other SEO fields.

Category saves send `name`, `slug`, `description`, and numeric `order`. Form limits match the backend DTOs. Failed saves keep the entered values and uploaded media, failed deletes keep the confirmation open, and successful changes invalidate admin and public catalog queries. Theme saves and dialog dismissal are disabled while an upload is pending. Removing a reference or cancelling the dialog does not delete the uploaded media record.

## Validation

```sh
npm run typecheck
npm run lint
npm test
npx playwright test e2e/catalog-media.spec.ts e2e/admin-catalog.spec.ts e2e/admin-auth-roles.spec.ts e2e/public-shop.spec.ts
```

The catalog browser tests mock the API and cover CRUD payloads, validation, publishing and unpublishing, permission gates, preserved category references, retry behavior, pagination, multipart upload bodies, URL fallback metadata, media previews and ID writes, media removal, failed save preservation, and mobile dialogs. They do not require a running backend or R2. Public shop tests also cover resolved media rendering, bare URLs, and the unresolved ID placeholder.
