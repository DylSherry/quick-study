// Some flags spell out their own country's name, which gives the answer away. While a question is open
// the quiz shows a copy without the lettering (public/flags/quiz/*.svg), then the real flag once answered.
// Run: npx tsx scripts/build-quiz-flags.ts
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'

/** The one shape in each file that is the name, found by how it starts. */
const NAME: Record<string, RegExp> = {
  py: /<path d="m287\.3 263\.7[^>]*>/, // REPUBLICA DEL PARAGUAY
  ni: /<path fill="#c8a400" d="m248 239\.5[^>]*>/, // REPUBLICA DE NICARAGUA AMERICA CENTRAL
  do: /<path fill="#eac102" d="M297\.4 277h[^>]*>/, // REPUBLICA DOMINICANA
  bo: /<path fill="#e8a30e"[^>]* d="m293\.3 233\.5[^>]*>/, // BOLIVIA
  sv: /<g fill="#fc0">[\s\S]*?<\/g>/, // REPUBLICA DE EL SALVADOR EN LA AMERICA CENTRAL
}
mkdirSync('public/flags/quiz', { recursive: true })
for (const [id, name] of Object.entries(NAME)) {
  const svg = readFileSync(`public/flags/${id}.svg`, 'utf8')
  if (svg.match(new RegExp(name.source, 'g'))?.length !== 1) throw new Error(`${id}: lettering not found`)
  writeFileSync(`public/flags/quiz/${id}.svg`, svg.replace(name, ''))
}
writeFileSync('src/core/quizFlags.json', JSON.stringify(Object.keys(NAME)))
