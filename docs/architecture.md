# Frontend architecture

Next.js App Router files define URLs and layouts, then delegate rendering to feature presentation modules.

```text
src/
  app/                                  # Route and layout composition only
  features/<feature>/
    domain/                             # Feature rules and types, when needed
    application/                        # Client-side use cases, when needed
    infrastructure/                     # Feature API adapters, when needed
    presentation/                       # Pages and feature UI
  shared/
    infrastructure/http/                # Shared HTTP client
    ui/                                  # Shared design system and theme
  middleware.ts                         # Next.js request routing adapter
```

Keep server/client boundaries in the presentation layer. Feature API adapters depend on the shared HTTP client; domain code must not depend on React, Next.js, MUI, or `fetch`. Add layers when a feature gains business behavior rather than creating empty folders for static pages.
