# Quick Study

Fast, offline study game: countries (globe, flags, capitals) and birds. Installable web app (PWA).

- `npm run dev` · `npm test` · `npm run build`
- Topics live in `public/topics/<id>/` (manifest + items). Add a topic by adding a folder and listing it in `public/topics/index.json`.
- Geography data: `npx tsx scripts/build-geography.ts`
- Birds data (needs internet access to iNaturalist): `npx tsx scripts/build-birds.ts`
- Globe outlines: `npx tsx scripts/build-globe-mesh.ts` (engine in `src/globe/`)
- Rules for known / fading / lost: `src/core/knowledge.ts`
- Styling: `src/theme/tokens.css`; globe colours: `src/globe/palette.ts`
- Credits & licences: `CREDITS.md`
