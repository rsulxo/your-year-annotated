# Shelf Portrait

Find out what kind of reader you were in 2026, and get the book cover to prove it.

Upload a Goodreads or StoryGraph CSV export. A wrapped book turns over to show a cover about you: your reader type is the title, your name is the author, and your year is the blurb. The cover downloads (or shares) as a 1080×1920 image. Underneath is a "back cover" with what the type means, your numbers, your longest read and a few records.

Everything runs in the browser and there is no backend. The file is never uploaded; only titles, authors and ISBNs go to the Open Library search API to find genres and one book jacket, and results are cached in localStorage.

## Commands

- `pnpm dev` – run locally
- `pnpm build` – type-check and build static files into `dist/`
- `pnpm test` – unit tests
- `pnpm lint`

## Layout

- `src/lib/parse.ts` – CSV parsing for both export formats
- `src/lib/openLibrary.ts`, `src/lib/genres.ts` – genre and jacket lookup, genre mapping
- `src/lib/stats.ts` – the numbers
- `src/lib/personality.ts` – the 20 reader types and all their wording
- `src/lib/typeStyle.ts` – each type's colour and edition number
- `src/lib/share.ts` – image export and sharing
- `src/components/Cover.tsx` – the book cover (the shareable)
- `src/components/Result.tsx` – the page: the flip, the controls and the back cover
- `src/lib/brand.ts` – product name, hashtag and the year covered
- `src/dev/` – `/#types` in development shows every type's cover, to check they fit
