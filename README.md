# Quick Study

Fast, offline study game: countries (globe, flags, capitals) and birds. Installable web app (PWA).

- `npm run dev` · `npm test` · `npm run build`
- Topics live in `public/topics/<id>/` (manifest + items). Add a topic by adding a folder and listing it in `public/topics/index.json`.
- Geography data: `npx tsx scripts/build-geography.ts`
- Birds data (needs internet access to iNaturalist): `npx tsx scripts/build-birds.ts`
- Globe outlines: `npx tsx scripts/build-globe-mesh.ts` (engine in `src/globe/`)
- Icon and link preview: `npx tsx scripts/build-icon.ts`; preview a celebration at `#/party/Europe`
- Lookalike flags: `npx tsx scripts/build-lookalikes.ts`; typed answers: `src/core/typing.ts`
- Learning rules: `src/core/mastery.ts` (spacing), `src/core/knowledge.ts` (states), `src/core/round.ts` (what gets asked)
- Styling: `src/theme/tokens.css`; globe colours: `src/globe/palette.ts`
- Credits & licences: `CREDITS.md`

## Releasing
Bump the version with `npm version minor --no-git-tag-version` (or `patch`) before every push to `main`. It shows at the bottom of Settings, so users can tell whether they have the update.
