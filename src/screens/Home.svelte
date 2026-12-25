<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { stage, globe, dress, gained, places, indexOf, nextRegion, QUIZ_IDS, WORLD_MODES, worldColour } from '../lib/stage.svelte'
  import { progress, days } from '../lib/progress.svelte'
  import { dayKey } from '../core/days'
  import { todayRound } from '../core/round'
  import type { Item } from '../core/questions'
  import { tally } from '../core/knowledge'
  import { go, roundLink } from '../lib/router.svelte'
  import TopBar from '../lib/TopBar.svelte'
  import GlobeSlot from '../lib/GlobeSlot.svelte'
  import Ring from '../lib/Ring.svelte'
  import Week from '../lib/Week.svelte'
  import Nav from '../lib/Nav.svelte'

  const now = Date.now()
  const all = $derived(tally(progress.data, 'geography', WORLD_MODES, QUIZ_IDS, now))
  const done = $derived(days.tenDone === dayKey(new Date()))
  // What today's ten will hold, so the card can say so before you start.
  const plan = $derived.by(() => {
    const r = todayRound({ items: places.filter((p) => p.id) as unknown as Item[], topic: 'geography', modes: WORLD_MODES, progress: progress.data, now, n: 10, rng: () => 0.5, region: nextRegion() })
    const old = r.filter((a) => WORLD_MODES.some((m) => progress.data[`geography/${m}/${a.item.id}`])).length
    return old === 0 ? `New countries in ${nextRegion()}` : old === r.length ? `${old} to revise` : `${old} to revise, ${r.length - old} new`
  })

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
    <div><h1>Your world</h1><p class="muted">{all.coming ? `${all.coming} more on the way` : 'countries you know'}</p></div>
    <p class="n"><b>{all.have}</b><span class="muted">/ {QUIZ_IDS.length}</span></p>
  </div>
  <GlobeSlot />
  <a class="card go" href={roundLink('geography', 'today')}>
    <Ring value={done ? 1 : 0} color="var(--good)" track={done ? 'var(--good-track)' : 'var(--accent-track)'} text={done ? '' : '10'} tick={done} />
    <span class="t"><b>{done ? 'Done for today' : "Today's 10"}</b><span class="muted">{done ? 'Another 10 if you like' : plan}</span></span>
    <svg class="ic muted" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>
  </a>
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
