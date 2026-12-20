# Study App — Design (v1)

Date: 2026-12-20 · Owner: Dylan

## Intent
A personal, StudyGe-style study game for learning general knowledge: countries (location, flags, capitals) and birds (ID from photos), with more topics added over time. Fast, lightweight, good-looking. Dylan adds topics by asking Claude to edit the code/data — no in-app editor. Built to Play Store standards from day one (strict licensing), though v1 is for Dylan's Samsung and people he shares a link with.

## Goals
- Very fast load and play on a mid-range Android phone; works offline.
- Looks polished; all visual styling (colours, fonts, spacing) lives in one tokens file.
- Each topic can play in its own way (globe for countries, photo ID for birds).
- New topics are cheap to add: data files + reuse of existing modes where possible.
- Fun to keep learning, without exploitative mechanics.

## Non-goals (v1)
Accounts, cloud sync, ads, in-app purchases, in-app topic editing.

## Anti-goals
- Manipulative engagement: no loot boxes, guilt notifications, fake urgency, or punishing streak loss.
- Any asset without a licence compatible with Play Store distribution.
- Heavy bundle / slow start (no 3D engine for the globe).

## Approaches considered
1. **Installable web app (PWA), Svelte + Vite + TypeScript — CHOSEN.** Tiny, fast, shareable by link, installable, offline. Play Store later via Trusted Web Activity. Globe via d3-geo orthographic projection on canvas.
2. Expo / React Native — native, but heavier, globe harder, sharing needs APK.
3. Flutter — very smooth, but bigger app and harder to build/test from Claude's environment.

Dylan may later rewrite in Flutter. To keep that cheap: data in plain JSON, game logic (scoring, mastery, question generation) in pure TS modules with no UI imports, design tokens documented in one file.

## Structure
- **Shell** (built once): home, topic screen, round runner, results/review, settings, theme, progress store.
- **Modes** (reusable, per kind of play): `learn-globe`, `globe-find`, `choice-quiz` (image/text prompt → 4 options), `photo-learn`. Future: `type-answer`.
- **Topics** (data): `topics/<id>/` with a manifest (name, which modes, item fields) + items JSON + assets + credits.

## Screens
```
Home   → topic cards (Geography, Birds) with mastery %
Topic  → Learn | modes | region/group filter | mastery %
Round  → 10 questions → results + review mistakes
Settings → theme (light/dark), optional timer
```

## Geography (v1)
- Learn: rotatable globe; tap a country → flag + capital.
- Globe Find: "Find Peru" → tap on globe.
- Flags: flag → pick country (4 options).
- Capitals: country → pick capital (4 options).
- Region filter: Africa, Europe, Asia, Americas, Oceania.
- Country set: 193 UN members + Taiwan, Kosovo, Palestine, Vatican City.
- Each item stores alternate names (e.g. "Ivory Coast" / "Côte d'Ivoire") for the future typed mode.
- Tiny countries need a tap-tolerance rule on the globe (nearest centroid within radius).

## Birds (v1)
- ~50 common Southern African species.
- Learn: photo cards. Photo ID: photo → pick species (4 options).
- Photos: iNaturalist research-grade, CC0 or CC-BY only; credit (photographer, licence, link) shown on every photo and listed on a credits screen.

## Shared rules
- Rounds of 10; wrong options drawn from the same region/group so they're plausible.
- No timer by default; optional in settings.
- Progress saved on device (localStorage/IndexedDB), no accounts.

## Mastery model (designed in v1, gamification layered on later)
- Each item has a mastery score per mode. Correct answers raise it; wrong answers lower it.
- **Decay:** mastery fades with time since last seen, so 100% doesn't last forever. Topic % reflects what you know *now*.
- Rounds prioritise weak and fading items, so the app decides what to revise.
- Exact curve is a tuning parameter in one place (builder's call: simple exponential decay with interval growing on repeated success).

## Licensed sources
- Flags: flag-icons (MIT).
- Map: Natural Earth via world-atlas TopoJSON (public domain).
- Bird photos: iNaturalist CC0/CC-BY.
- Fonts: OFL-licensed only.

## Hosting
GitHub repo (Dylan's account) + GitHub Pages. Installable PWA with offline cache.

## Future (noted, not v1)
- Typed flag mode (Sporcle-style): flag shown, type the name; forgiving matching (case, accents, alternate names, minor typos).
- Gamification that rewards learning: XP, levels, badges, gentle streaks, "refresh" prompts for fading items. No exploitative mechanics.
- More topics (e.g. rugby teams), more bird species, Flutter rewrite option, Play Store release.

## Left to the builder
Exact visual style (proposed via mockups for Dylan's input), decay constants, bird species list (Dylan can edit), animation details.
