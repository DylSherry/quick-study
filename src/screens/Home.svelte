<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { stage, globe, dress, gained, places, indexOf, QUIZ_IDS, worldColour } from '../lib/stage.svelte'
  import { progress } from '../lib/progress.svelte'
  import { tally } from '../core/knowledge'
  import { HUES, hue } from '../globe/palette'
  import { go, roundLink } from '../lib/router.svelte'
  import TopBar from '../lib/TopBar.svelte'
  import GlobeSlot from '../lib/GlobeSlot.svelte'
  import Ring from '../lib/Ring.svelte'
  import Week from '../lib/Week.svelte'
  import Nav from '../lib/Nav.svelte'

  const M = ['flags', 'capitals', 'find']
  const all = $derived(tally(progress.data, 'geography', M, QUIZ_IDS, Date.now()))
  const name = (id: string) => places[indexOf.get(id)!].name
  // Two names if they fit on a narrow phone, otherwise one, so the line is never cut off.
  const fading = $derived.by(() => {
    const ids = all.fading, list = (k: number) => `${ids.slice(0, k).map(name).join(', ')} and ${ids.length - k} more`
    if (ids.length < 3) { const s = ids.map(name).join(' and '); return s.length <= 23 || ids.length < 2 ? s : `${name(ids[0])} and 1 more` }
    return list(2).length <= 23 ? list(2) : list(1)
  })
  // With nothing fading, point at the continent closest to finished.
  const next = $derived(Object.keys(HUES).map((g) => {
    const ids = places.filter((p) => p.group === g).map((p) => p.id!), t = tally(progress.data, 'geography', M, ids, Date.now())
    return { g, have: t.have, total: ids.length }
  }).filter((c) => c.have < c.total).sort((a, b) => b.have / b.total - a.have / a.total)[0])

  let timers: ReturnType<typeof setTimeout>[] = []
  $effect(() => {
    if (stage.status !== 'ready' || !globe) return
    const g = globe, won = gained.splice(0)
    g.onTap = (i) => { if (i >= 0 && places[i].id) go(`#/explore?c=${places[i].id}`) }
    g.select(-1)
    untrack(() => dress('world', won))
    if (won.length) {
      // Fly to what you just won and colour it in, one country at a time.
      g.flyTo(indexOf.get(won[0])!, 1)
      won.forEach((id, k) => timers.push(setTimeout(() => g.paint(indexOf.get(id)!, worldColour(id), true), 700 + k * 260)))
    } else g.level(1)
    return () => { g.onTap = () => {}; timers.forEach(clearTimeout); timers = [] }
  })
  onMount(() => () => timers.forEach(clearTimeout))
</script>

<section class="screen over">
  <TopBar at="world" />
  <div class="count">
    <div><h1>Your world</h1><p class="muted">countries you know right now</p></div>
    <p class="n"><b>{all.have}</b><span class="muted">/ {QUIZ_IDS.length}</span></p>
  </div>
  <GlobeSlot />
  {#if all.fading.length}
    <a class="card go" href={roundLink('geography', 'refresh')}>
      <Ring value={all.fading.length / Math.max(1, all.have)} color="var(--amber)" track="var(--amber-track)" text={String(all.fading.length)} />
      <span class="t"><b>{all.fading.length === 1 ? '1 country is' : `${all.fading.length} countries are`} fading</b><span class="muted">{fading}</span></span>
      <svg class="ic muted" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>
    </a>
  {:else if next}
    <a class="card go" href={roundLink('geography', 'mix', next.g)}>
      <Ring value={next.have / next.total} color={hue(next.g)} track="var(--track)" text={String(next.have)} />
      <span class="t"><b>{next.have ? 'Keep filling' : 'Start with'} {next.g}</b><span class="muted">{next.total - next.have} countries to go</span></span>
      <svg class="ic muted" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>
    </a>
  {/if}
  <div class="wk"><Week /></div>
  <Nav at="home" />
</section>

<style>
  .count { display: flex; justify-content: space-between; align-items: flex-end; padding: 0 4px; flex: none; }
  h1 { font-size: 20px; font-weight: 700; letter-spacing: -.01em; }
  .count p { font-size: 15px; }
  .n { display: flex; align-items: baseline; gap: 5px; font-variant-numeric: tabular-nums; }
  .n b { font-size: 46px; line-height: 1; letter-spacing: -.03em; }
  .n span { font-size: 17px; font-weight: 600; }
  .go { display: flex; align-items: center; gap: 14px; padding: 13px 14px; flex: none; }
  .t { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 3px; font-size: 15px; }
  .t b { font-size: 18px; }
  .t span { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  @media (max-height: 690px) { .wk { display: none; } }
</style>
