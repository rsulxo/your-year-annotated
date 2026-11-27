# Shelf Portrait

A "wrapped" for readers. Upload a Goodreads or StoryGraph CSV export and tap through a story of your year in books: a pages guess, a shelf of spines, genres, monthly rhythm, ratings, and a reader personality, ending in a shareable 1080×1920 card.

Everything runs in the browser and there is no backend. The file is never uploaded; only titles, authors and ISBNs go to the Open Library search API to find genres, and results are cached in localStorage.

## Commands

- `pnpm dev` – run locally
- `pnpm build` – type-check and build static files into `dist/`
- `pnpm test` – unit tests
- `pnpm lint`

## Layout

- `src/lib/parse.ts` – CSV parsing for both export formats
- `src/lib/openLibrary.ts`, `src/lib/genres.ts` – genre lookup and mapping
- `src/lib/stats.ts`, `src/lib/personality.ts` – the numbers and the archetypes
- `src/lib/share.ts` – image export and sharing
- `src/components/Story.tsx` – the tap-through story
- `src/components/TypeCards.tsx` – the personality card and the share card
- `src/dev/` – `/#types` in development shows every reader type's cards, to check they fit
- `src/lib/brand.ts` – product name and hashtag
