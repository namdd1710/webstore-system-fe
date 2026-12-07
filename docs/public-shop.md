# Public shop (FE-F1)

## Start

```powershell
npm install
Copy-Item .env.example .env.local
npm run dev
```

Open `http://localhost:3000`. The only environment variable is `NEXT_PUBLIC_API_URL`. Public and admin requests share the default `http://localhost:4000/api/v1`, matching the NestJS global prefix. The URL must be reachable by the browser. Restart the dev server after changing the variable.

For concurrent work or a locked existing cache, optionally set `$env:WEBSTORE_NEXT_OUTPUT_DIR = '.next-public'` before running the dev/build/start commands. This only changes the generated output folder; it is not required in a fresh checkout.

The HTTP implementation lives in `src/shared/infrastructure/http/api-client.ts`; `src/lib/api-client.ts` re-exports it as a compatibility entry point. It preserves credentials, combines headers, supports cancellation, bounds each request to 12 seconds, and sends JSON content type only when there is a body. GET hooks retry transient failures once; form mutations never automatically retry.

## Screens and ownership

- `/`: introduction, category links, featured themes, process and contact CTA.
- `/kho-giao-dien`: responsive cards, search, category/price filters, sort, pagination. State is kept in URL query parameters and can be bookmarked.
- `/kho-giao-dien/[slug]`: image gallery, price/sale price, description, technical information, live preview, related themes, and an RHF + Zod order dialog.
- `/danh-muc/[slug]`: same catalog with the category fixed by slug. The category ID is resolved from the public category list before querying themes; unknown categories show an explicit state.
- `/lien-he`: public contact information from settings and an RHF + Zod form. The form remains available when settings cannot load.
- `/xem-truoc/[slug]`: independent layout with no shop header/footer, a small preview toolbar, a demo iframe and device widths 1440/768/390px. The frame scales visually to the available space while keeping the selected viewport width inside the iframe.

Implementation follows `src/features` as described in `docs/architecture.md`. Shared public hooks live in `src/features/storefront/application/use-public-api.ts`; cache keys are prefixed with `public` so they do not conflict with admin queries. No admin shell changes belong to this delivery.

## API contract

Endpoints are relative to `NEXT_PUBLIC_API_URL`:

| Method/path | Request/response |
| --- | --- |
| `GET /themes` | `search`, `categoryId`, `minPrice`, `maxPrice`, `sort`, `isFeatured`, `page`, `limit`. `sort`: `newest`, `popular`, `price_asc`, `price_desc`. Returns `{ data: Theme[], meta: { total, page, limit } }`. |
| `GET /themes/:slug` | Theme or `{ data: Theme }`; 404 means unavailable/unpublished. |
| `GET /themes/:slug/related` | Theme array or list envelope. |
| `GET /categories` | Category array or list envelope. Category fields: `_id` (or `id`), `name`, `slug`, optional `description`, `themeCount`. |
| `GET /settings/public` | Object (optionally wrapped in `data`) with optional `siteName`, `siteDescription`, `hotline`, `email`, `address`, `workingHours`. An array of `{ key, value }` is also accepted. |
| `POST /order-requests` | `{ customer: { name, email, phone, company? }, themeId?, budget?, timeline?, message, source: 'theme_detail' }`. The detail form sends the theme's `_id`; the backend snapshots its name and slug. `budget` is numeric. |
| `POST /contact-requests` | `{ name, email, phone?, subject, message }`. |

Theme fields follow the brief: `_id` (or `id`), `name`, `slug`, optional `shortDescription`, `description`, `categoryIds` (IDs or populated category objects), `categories`, `thumbnail`, `gallery`, `demoUrl`, `demoType`, `price`, `salePrice`, `currency`, `techStack`, `currentVersion`, `isFeatured`. Media may be URL strings or objects with `url`. Unpopulated media IDs show an image placeholder. Rich text descriptions are rendered as plain text instead of trusting raw HTML.

Order submissions require a nonempty returned `code`, directly or in `data`, and display it as the request reference. A missing code keeps the form visible with an error. Contact submissions accept the backend's `{ _id, status, createdAt }` receipt without requiring a code. Both forms disable submission while pending, retain values after errors, and show a specific message for 429 responses. Message validation allows up to 4,000 characters. A hidden honeypot prevents submission when filled, without adding unknown fields to the backend DTO.

The current backend accepts an optional `themeId` for orders and derives `themeName` and `themeSlug` itself. It rejects `themeName` and `themeSlug` as input fields, so the public form omits them. Supporting submission by slug alone requires a backend contract change.

Demo URLs must use HTTP(S) or an absolute site path. The iframe needs a real demo target, for example a separately hosted demo or `/demos/linen/index.html`. A URL pointing back to `/xem-truoc/*` is treated as unavailable to prevent recursive embedding. Navigation stays inside the sandboxed iframe. A direct “Mở demo” link remains available for sites that disallow embedding through CSP/X-Frame-Options. No internal demo assets were supplied in this repo.

## Verification

```powershell
npm run typecheck
npm run lint
npx playwright install chromium
npm run e2e -- --workers=1
```

The browser suite stubs public HTTP responses and covers real interaction with filters/pagination, category lookup, loading/empty/error/retry states, gallery, order payload and receipt, form validation, failure preservation, rate limits, contact submission, device widths, recursive demo prevention, independent preview layout, and mobile navigation. It does not require a backend or write to real request endpoints.

Validated on 2026-12-05: strict TypeScript, ESLint, production build (with `WEBSTORE_NEXT_OUTPUT_DIR=.next-public`), 2 HTTP unit tests and all 10 Chromium E2E tests. Desktop and mobile screenshots were also reviewed. Browser checks confirmed actual iframe viewports of 1440/768/390px and no horizontal overflow in the mobile catalog/contact form.

Validated for FE-PUBLIC-FORMS on 2026-12-07: `npm run typecheck`, `npm run lint`, 6 HTTP unit tests, and all 9 Chromium tests in `e2e/public-shop.spec.ts`. Form checks cover exact backend payloads, loading controls, retained input after failures, missing order codes, displayed receipts, reset, and the contact message limit. Browser tests use intercepted HTTP responses; live persistence and delivery were not exercised.

## Files changed for the public shop

- `src/app/(shop)/{page,kho-giao-dien/page,kho-giao-dien/[slug]/page,danh-muc/[slug]/page,lien-he/page}.tsx`, `src/app/xem-truoc/[slug]/page.tsx`, `src/app/layout.tsx`: route composition and metadata.
- `src/features/home/presentation/pages/home-page.tsx`: landing page.
- `src/features/catalog/infrastructure/public-api.ts`, `src/features/catalog/presentation/shop-utils.ts`, `src/features/catalog/presentation/components/*.tsx`, and catalog/category/detail page modules: API schemas, catalog, cards, filters, gallery and detail screen.
- `src/features/storefront/application/{form-schemas,use-public-api}.ts`, `src/features/storefront/infrastructure/{requests-api,settings-api}.ts`, `src/features/storefront/presentation/components/*.tsx`, and `src/features/storefront/presentation/layouts/shop-layout.tsx`: public queries/mutations, form validation/order form, states and responsive shop chrome.
- `src/features/contact/presentation/{components/contact-form,pages/contact-page}.tsx`: contact screen and form.
- `src/features/preview/presentation/components/{device-switcher,iframe-preview,preview-content}.tsx` and preview page/layout modules: independent device preview.
- `src/shared/infrastructure/http/api-client.ts`, `src/lib/api-client.ts`: HTTP implementation and compatibility export.
- `.env.example`, `next.config.ts`, `.gitignore`, `eslint.config.mjs`, `tsconfig.json`, `next-env.d.ts`: API configuration, isolated output and generated-type hygiene.
- `e2e/public-shop.spec.ts`, `README.md`, `docs/public-shop.md`: interaction checks and integration handoff.

The concurrently introduced `src/features` migration and admin files are outside FE-F1 ownership; this delivery follows the new paths without changing admin behavior.

## Waiting on backend

- Public controllers, persisted published catalog/categories, populated media URLs, pagination/filter/sort support, related themes, and public settings.
- Live verification of order/contact persistence, generated receipt codes and email delivery with the deployed backend.
- Public CORS with credentials for the FE origin and actual demo assets/URLs that permit iframe embedding.
- Agreement on reCAPTCHA token fields and site key before server enforcement. No reCAPTCHA key or verification contract is currently supplied; the client validation/honeypot is not a substitute for backend spam protection.

There is no checkout or payment integration in this scope. Sending a request captures a lead for later consultation.
