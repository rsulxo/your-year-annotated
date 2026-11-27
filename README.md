# Shelf Portrait

A tarot reading for your year in books.

Upload a Goodreads or StoryGraph CSV export and three cards are dealt: **the past** (what you read in 2026), **your nature** (the tarot card that suits how you read, one of twenty) and **your fortune** (what the cards suggest next). Turn each one over, read it, draw another fortune if you like, then share or download the whole spread as a 1080×1920 image.

Everything runs in the browser and there is no backend. The file is never uploaded; only titles, authors and ISBNs go to the Open Library search API to work out genres, and the results are cached in localStorage.

## Commands

- `pnpm dev` – run locally
- `pnpm build` – type-check and build static files into `dist/`
- `pnpm test` – unit tests
- `pnpm lint`

## Publishing

Pushing to `main` on GitHub builds and publishes the site with `.github/workflows/deploy.yml`. One-off setup: in the repository, open Settings → Pages and set Source to "GitHub Actions". The build uses relative paths, so it works at a project address such as `https://<user>.github.io/<repo>/`.

## Layout

- `src/App.tsx` – start page (upload and the how-to) and the loading screen
- `src/components/Reading.tsx` – the table: deal, turn over, read, save
- `src/components/TarotCard.tsx` – the three kinds of card
- `src/lib/parse.ts` – CSV parsing for both export formats
- `src/lib/openLibrary.ts`, `src/lib/genres.ts` – genre lookup and mapping
- `src/lib/stats.ts` – the numbers
- `src/lib/personality.ts` – which card a reader gets, and what each card says
- `src/lib/reading.ts` – the words for the year card and the fortunes
- `src/lib/typeCards.ts` – which tarot card illustrates what
- `src/lib/share.ts` – image export and sharing
- `src/lib/brand.ts` – name, hashtag, year covered and creator credit
- `src/dev/` – `/#types` in development shows every card, to check they fit

## Credits

Card artwork by Pamela Colman Smith (1909–10), public domain via Wikimedia Commons. Full list in [CREDITS.md](CREDITS.md). Made by [@spine.explorer](https://www.instagram.com/spine.explorer/).
