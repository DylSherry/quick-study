<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { stage, globe, dress, gained, viewGroup, worldColour, ATLASES, type AtlasId } from '../lib/stage.svelte'
  import { progress, days, backupDue } from '../lib/progress.svelte'
  import { dayKey } from '../core/days'
  import { todayPlan } from '../lib/plan'
  import Refresh from '../lib/Refresh.svelte'
  import { tally } from '../core/knowledge'
  import { levels } from '../lib/wins.svelte'
  import Medal from '../lib/Medal.svelte'
  import { go, roundLink, placeLink } from '../lib/router.svelte'
  import TopBar from '../lib/TopBar.svelte'
  import GlobeSlot from '../lib/GlobeSlot.svelte'
  import Ring from '../lib/Ring.svelte'
  import Week from '../lib/Week.svelte'
  import LastWeek, { weekDue } from '../lib/LastWeek.svelte'
  import BackupCard from '../lib/BackupCard.svelte'
  import Nav from '../lib/Nav.svelte'
  import CarryOn from '../lib/CarryOn.svelte'
  import { paused } from '../lib/paused.svelte'
  import LearnCard from '../lib/LearnCard.svelte'

  let { map }: { map: AtlasId } = $props()
  // svelte-ignore state_referenced_locally
  const { places, indexOf, ids, modes, topic, unit, title } = ATLASES[map], now = Date.now()
  const all = $derived(tally(progress.data, topic, modes, ids, now))
  const done = $derived(days.tenDone[map] === dayKey(new Date()))
  /** Nothing left to find, so the count moves on to gold. */
  const full = $derived(all.have === ids.length), gold = $derived(full ? levels(map)[3] : 0)
  const plan = $derived(todayPlan(map))

  let remind = $state(backupDue()), week = $state(weekDue())

  let timers: ReturnType<typeof setTimeout>[] = []
  $effect(() => {
    if (stage.status !== 'ready' || !globe) return
    const g = globe, won = gained.splice(0).filter((id) => indexOf.has(id))
    g.onTap = (i) => { if (i >= 0 && places[i].id) go(placeLink(map, places[i].id)) }
    g.select(-1)
    untrack(() => dress('world', won))
    if (won.length) {
      // Fly to what you just won and colour it in, one country at a time.
      if (map !== 'geography') viewGroup(null); else g.flyTo(indexOf.get(won[0])!, 1)
      won.forEach((id, k) => timers.push(setTimeout(() => g.paint(indexOf.get(id)!, worldColour(id), true), 700 + k * 260)))
    } else viewGroup(null)
    return () => { g.onTap = () => {}; timers.forEach(clearTimeout); timers = [] }
  })
  onMount(() => () => timers.forEach(clearTimeout))
</script>

<section class="screen over">
  <TopBar at={map === 'us' ? 'states' : map === 'elements' ? 'elements' : 'world'} />
  <div class="count">
    <div><h1>{title}</h1>{#if all.fading.length}<Refresh n={all.fading.length} {topic} />{:else}<p class="muted">{full ? (gold === ids.length ? 'All gold' : 'All found. Next, gold') : `${unit} so far`}</p>{/if}</div>
    <p class="n">{#if full}<span class="md"><Medal level={3} size={30} /></span>{/if}<b>{full ? gold : all.have}</b><span class="muted">/ {ids.length}</span></p>
  </div>
  {#if map === 'elements'}<GlobeSlot /><LearnCard {map} />{:else}<GlobeSlot>{#snippet corner()}<LearnCard {map} pill />{/snippet}</GlobeSlot>{/if}
  {#if paused.it?.topic === topic}<CarryOn />{:else}
  <a class="card go" href={roundLink(topic, 'today')}>
    <Ring value={done ? 1 : 0} color="var(--good)" track={done ? 'var(--good-track)' : 'var(--accent-track)'} text={done ? '' : '10'} tick={done} />
    <span class="t"><b>{done ? 'Done for today' : "Today's 10"}</b><span class="muted">{done ? 'Another 10 if you like' : plan}</span></span>
    <svg class="ic muted" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>
  </a>
  {/if}
  {#if remind}<BackupCard onDone={() => (remind = false)} />{:else if week}<LastWeek onDone={() => (week = false)} />{:else}<div class="wk"><Week /></div>{/if}
  <Nav at="home" {map} />
</section>

<style>
  .count { display: flex; justify-content: space-between; align-items: flex-end; padding: 0 4px; flex: none; }
  h1 { font-size: 1.25rem; font-weight: 700; letter-spacing: -.01em; }
  .count p { font-size: 0.9375rem; }
  .n { display: flex; align-items: baseline; gap: 5px; font-variant-numeric: tabular-nums; }
  .n b { font-size: 46px; line-height: 1; letter-spacing: -.03em; }
  .md { align-self: center; }
  .n span { font-size: 1.0625rem; font-weight: 600; }
  .go { display: flex; align-items: center; gap: 14px; padding: 13px 14px; flex: none; }
  .t { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 3px; font-size: 0.9375rem; }
  .t b { font-size: 1.125rem; }
  .t span { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  @media (max-height: 690px) { .wk { display: none; } }
</style>
