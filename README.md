# Book Wrapped

A "wrapped" for readers, printed as a library receipt. Upload a Goodreads (or StoryGraph) CSV export and get a shareable 1080×1920 image with books read, pages, authors, genres, top genre and author, longest and shortest read, and a reader personality.

Everything runs in the browser. The file is never uploaded; only titles, authors and ISBNs go to the Open Library search API to find genres, and results are cached in localStorage.

## Commands

- `pnpm dev` – run locally
- `pnpm build` – type-check and build static files into `dist/`
- `pnpm exec vitest run` – unit tests
- `pnpm lint`

## Layout

- `src/lib/parse.ts` – CSV parsing for both export formats
- `src/lib/openLibrary.ts`, `src/lib/genres.ts` – genre lookup and mapping
- `src/lib/stats.ts`, `src/lib/personality.ts` – the numbers and the archetypes
- `src/lib/share.ts` – image export and share buttons
- `src/components/Receipt.tsx` – the receipt itself
