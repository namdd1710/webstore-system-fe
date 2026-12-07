# Webstore System FE

Standalone Next.js 15 frontend for the webstore theme catalog and admin interface.

Product and data requirements are documented in `docs/webstore-brief.md`. FE and BE are kept as separate Git projects in the local layout.

## Stack

- Next.js App Router and TypeScript
- Material UI (MUI) and Emotion
- TanStack Query and Zustand
- React Hook Form and Zod
- Tiptap and Recharts

## Run locally

Requirements: Node.js 20 or newer and npm.

1. Copy `.env.example` to `.env.local` and set `NEXT_PUBLIC_API_URL` to the NestJS API URL.
2. Run `npm install`.
3. Run `npm run dev` and open `http://localhost:3000`.

The browser calls the NestJS API directly at the public `NEXT_PUBLIC_API_URL`. There is no Next.js API proxy; CORS and authorization are handled by the backend.

## Checks

- `npm run typecheck`
- `npm run lint`
- `npm run e2e` (install a Playwright browser with `npx playwright install chromium` first)

Public routes are implemented with MUI: the home page, searchable/filterable catalog, theme detail and order form, category catalog, contact form, and a standalone preview with desktop/tablet/mobile controls. All data views handle loading, empty results, unavailable APIs and retry. Public forms only show success after an accepted API response.

`NEXT_PUBLIC_API_URL` defaults to `http://localhost:4000/api/v1` for both public and admin requests. Set the full base URL, including the API prefix, when using another backend. There is no mock catalog or fake submission success in the app. Backend availability is not required to render the public pages.

Admin routes under `/quan-tri/*` require a session and use the MUI admin shell. Login, logout, permission-filtered navigation, roles, users, themes, categories, order requests, and contacts are implemented. The dashboard reads theme, new lead and contact counts from the API. The site settings editor saves the site name, hotline and contact email used by the existing shop header/footer. See [admin user management](docs/admin-users.md), [dashboard and site settings integration](docs/admin-dashboard-settings.md), and [admin leads and contacts](docs/admin-requests.md).

See [public shop integration](docs/public-shop.md) for API shapes, query parameters, demo URLs, verification, and remaining backend dependencies.
