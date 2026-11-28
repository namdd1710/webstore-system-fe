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

The initial pages are scaffolding. Admin authentication and catalog workflows will be implemented in later phases.
