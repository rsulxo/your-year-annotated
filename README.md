# Your year annotated

Upload a Goodreads or StoryGraph CSV export and your 2026 reading is written up as a page from a novel and marked up the way an annotator would: highlighted phrases with a pencilled note behind each, sticky tabs for your most-read genres, and a bookplate with your reader type (one of twenty). Pick a desk colour, add your name, then share or download the page as a 1080×1920 image.

Everything runs in the browser and there is no backend. The file is never uploaded; only titles, authors and ISBNs go to the Open Library search API to work out genres, and the results are cached in localStorage.

## Commands

- `pnpm dev` – run locally
- `pnpm build` – type-check and build static files into `dist/`
- `pnpm test` – unit tests
- `pnpm lint`

## Publishing

Pushing to `main` on GitHub builds and publishes the site with `.github/workflows/deploy.yml`. One-off setup: in the repository, open Settings → Pages and set Source to "GitHub Actions". The build uses relative paths, so it works at a project address such as `https://<user>.github.io/<repo>/`.

## Visit counting

Optional, with [GoatCounter](https://www.goatcounter.com) (free for non-commercial sites, no cookies). Create a site there, then put its code in `GOATCOUNTER_CODE` in `src/lib/brand.ts`. The dashboard then shows visits plus four events: `page-made`, `sample-viewed`, `image-shared` and `image-downloaded`. Nothing from a reading list is sent. It is off in development and while the code is empty.

## Layout

- `src/App.tsx` – start page (upload and the how-to) and the loading screen
- `src/components/Annotated.tsx` – the annotated page, the bookplate, the tab key and the shareable image
- `src/lib/parse.ts` – CSV parsing for both export formats
- `src/lib/openLibrary.ts`, `src/lib/genres.ts` – genre lookup and mapping
- `src/lib/stats.ts` – the numbers
- `src/lib/personality.ts` – which reader type someone gets, and what each one says
- `src/lib/passage.ts` – the words on the page, the highlights and their notes
- `src/lib/typeStyle.ts` – each reader type's colour
- `src/lib/analytics.ts` – anonymous visit and event counting
- `src/lib/share.ts` – image export and sharing
- `src/lib/brand.ts` – name, hashtag, year covered and creator credit
- `src/dev/` – `/#types` in development shows the shareable image for every reader type, to check they fit

## Credits

Fonts: Fraunces, Literata and Caveat (SIL Open Font Licence). Made by [@spine.explorer](https://www.instagram.com/spine.explorer/).
