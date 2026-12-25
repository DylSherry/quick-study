<script lang="ts" module>
  export type Won = { id: string; name: string; image: string | null }
</script>

<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { getTopic, quizModes, type LoadedTopic } from '../lib/topicStore'
  import { stage, globe, dress, gained, places, indexOf, nextRegion, viewGroup } from '../lib/stage.svelte'
  import { progress, answer, finishToday } from '../lib/progress.svelte'
  import { settings } from '../lib/settings.svelte'
  import { asset } from '../lib/asset'
  import { go } from '../lib/router.svelte'
  import { HUES } from '../globe/palette'
  import { placeState } from '../core/knowledge'
  import { buildRound, todayRound, requeue, type Ask } from '../core/round'
  import { makeChoiceQuestion, type ChoiceQuestion } from '../core/questions'
  import SegBar, { type Mark } from '../lib/SegBar.svelte'
  import GlobeSlot from '../lib/GlobeSlot.svelte'
  import Flag from '../lib/Flag.svelte'
  import Results, { type Miss } from './Results.svelte'

  let { topic, mode, group }: { topic: string; mode: string; group: string | null } = $props()
  const LEN = 10, LIMIT = 15

  let t = $state.raw<LoadedTopic | null>(null)
  let problem = $state('')
  let asks = $state.raw<Ask[]>([])
  let at = $state(0)
  let q = $state.raw<ChoiceQuestion | null>(null)
  let picked = $state(-1)
  let told = $state<{ ok: boolean; text: string } | null>(null)
  let toldAt = 0
  let results = $state<Mark[]>([])
  let misses = $state<(Miss & { slot: number })[]>([])
  let won = $state<Won[]>([])
  let learned = $state<Won[]>([])
  let back = $state(0)
  let over = $state(false)
  let left = $state(LIMIT)
  let clock: ReturnType<typeof setInterval> | undefined, wait: ReturnType<typeof setTimeout> | undefined

  const ask = $derived(asks[at] as Ask | undefined)
  const cfg = $derived(t?.manifest.modes.find((m) => m.id === ask?.modeId))
  const today = $derived(mode === 'today' || mode === 'refresh')
  const total = $derived(asks.filter((a) => !a.retry).length)
  const slotOf = (i: number) => asks.slice(0, i + 1).filter((a) => !a.retry).length - 1
  const finding = $derived(cfg?.mode === 'globe-find' && !over)
  const home = $derived(topic === 'birds' ? '#/birds' : '#/')
  const unit = $derived(topic === 'birds' ? 'birds' : 'countries')
  const pic = (i: Ask['item']) => (i.flag ? String(i.flag) : i.photo ? String(i.photo) : null)
  const label = $derived(cfg?.label === 'Photo ID' ? 'Birds' : (cfg?.label ?? ''))
  const modeIds = (x: LoadedTopic) => quizModes(x.manifest).map((m) => m.id)
  const canFind = () => stage.status !== 'no-webgl' && stage.status !== 'failed'

  function start() {
    if (!t) return
    clearTimeout(wait)
    const all = modeIds(t).filter((m) => m !== 'find' || canFind()), one = all.includes(mode)
    const items = group ? t.items.filter((i) => i.group === group) : t.items
    const o = { items, topic, modes: one ? [mode] : all, progress: progress.data, now: Date.now(), n: LEN, rng: Math.random }
    asks = today ? todayRound({ ...o, region: topic === 'geography' ? nextRegion() : '' }) : buildRound(o)
    at = 0; results = []; misses = []; won = []; learned = []; back = 0; over = false
    if (!asks.length) { problem = 'This round has no questions.'; return }
    // Fetch the round's pictures now so none pop in late.
    for (const a of asks) { const p = pic(a.item); if (p) new Image().src = asset(p) }
    ready()
  }

  function ready() {
    picked = -1; told = null
    const m = t!.manifest.modes.find((x) => x.id === ask!.modeId)!
    q = m.mode === 'choice-quiz' ? makeChoiceQuestion(ask!.item, t!.items, m.prompt!, m.answer!, Math.random) : null
    clearInterval(clock)
    left = LIMIT
    if (settings.timer) clock = setInterval(() => { if (--left <= 0) settle(false, 'Out of time') }, 1000)
  }

  function settle(ok: boolean, given: string) {
    if (told || !ask || !t) return
    clearInterval(clock)
    const { item, modeId } = ask, ms = modeIds(t), name = String(item.name), now = Date.now()
    const before = placeState(progress.data, topic, ms, item.id, now)
    const seen = ms.some((m) => progress.data[`${topic}/${m}/${item.id}`]?.right)
    answer(`${topic}/${modeId}/${item.id}`, ok)
    const after = placeState(progress.data, topic, ms, item.id, now)
    const slot = slotOf(ask.first ?? at)
    if (!ask.retry) results.push(ok ? 'good' : 'bad')
    else if (ok) { results[slot] = 'fixed'; const m = misses.find((x) => x.slot === slot); if (m) m.fixed = true }
    if (!ok) asks = requeue(asks, at)
    // Only say something when the buttons or globe don't already show it.
    let text = ''
    if (ok) {
      const w = { id: item.id, name, image: pic(item) }
      if (after === 'known' && before === 'fading') back++
      else if (after === 'known' && before !== 'known') { learned.push(w); text = 'Learned' }
      else if (!seen) { if (!ask.retry) won.push(w); text = topic === 'birds' ? 'New bird' : 'New country' }
      if (topic === 'geography' && after !== before && !gained.includes(item.id)) gained.push(item.id)
    } else {
      text = given === 'Out of time' ? given : finding ? `That was ${given}` : ''
      if (!ask.retry) misses.push({ slot, title: cfg?.answer === 'capital' ? `${name}: ${item.capital}` : name, image: pic(item), given: given === 'Out of time' ? given : `You said ${given}` })
    }
    told = { ok, text }
    toldAt = Date.now()
    navigator.vibrate?.(ok ? 12 : [25, 40, 25])
    if (finding && globe) {
      const i = indexOf.get(item.id)!
      globe.paint(i, HUES[places[i].group!], !ok)
      globe.select(i)
      if (!ok) globe.flyTo(i, places[i].dot ? 4 : Math.max(1.6, Math.min(globe.zoom, 3)))
    }
    wait = setTimeout(next, ok ? 900 : finding ? 2900 : 2300)
  }

  function next() {
    clearTimeout(wait)
    if (!told) return
    if (at + 1 >= asks.length) { over = true; if (today && topic === 'geography') finishToday(); return }
    at++
    ready()
  }

  /** Tap anywhere to move on, but not with the same tap that answered. */
  const skip = () => { if (told && Date.now() - toldAt > 250) next() }

  function choose(i: number) {
    if (told || !q) return
    picked = i
    settle(i === q.answerIndex, q.options[i])
  }

  // Finding: the globe goes grey for each question, and a tap is the answer.
  $effect(() => {
    void at
    if (!finding || stage.status !== 'ready' || !globe) return
    const g = globe
    // Untracked: saving an answer must not re-run this and wipe the country that just lit up.
    untrack(() => {
      g.select(-1); dress('plain')
      if (at === 0) viewGroup(group)
      else if (g.zoom > 2.5) g.zoomTo(1.4)
    })
    g.onTap = (i) => { if (told) skip(); else if (i >= 0 && places[i].id) settle(places[i].id === asks[at].item.id, places[i].name) }
    return () => { g.onTap = () => {} }
  })

  onMount(() => {
    getTopic(topic).then((x) => { t = x; start() }).catch(() => (problem = "This round didn't load. Check your connection and try again."))
    return () => { clearInterval(clock); clearTimeout(wait) }
  })
</script>

{#snippet head()}
  <div class="bar-top">
    <button class="round" aria-label={over ? 'Close' : 'Quit round'} onclick={() => go(home)}><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg></button>
    <div class="what"><b>{today ? "Today's 10" : mode === 'mix' ? 'Mix' : label}</b>{#if ask?.retry && !over}<span class="again">Try again</span>{:else}<span class="muted">{group ?? (topic === 'birds' ? 'All birds' : 'Whole world')}</span>{/if}</div>
    {#if settings.timer && !over}<span class={['time', { low: left <= 5 }]}>{left}s</span>{/if}
    <span class="muted of"><b>{slotOf(ask?.first ?? at) + 1}</b> / {total}</span>
  </div>
  <SegBar {results} {total} asking={!ask?.retry} />
{/snippet}

{#snippet verdict()}
  <p class="verdict" aria-live="polite">
    {#if told?.text}<span class={{ ok: told.ok }}>{#if told.ok}<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.500l4.500 4.500L19 7.500" /></svg>{/if}{told.text}</span>{/if}
  </p>
{/snippet}

<svelte:window onclick={(e) => { if (!finding && !over && !(e.target as Element).closest('.round')) skip() }} />

<section class={['screen', { over: finding }]}>
  {#if problem}
    <div class="card note"><p>{problem}</p><button class="big primary" onclick={() => go(home)}>Back</button></div>
  {:else if t && ask}
    {#if over}
      {@render head()}
      <Results score={results.filter((r) => r === 'good').length} total={results.length} {misses} {won} {learned} {back} {unit} again={today ? 'Another 10' : 'Play again'} onAgain={start} onDone={() => go(home)} />
    {:else if finding}
      <div class="card tight">{@render head()}</div>
      <GlobeSlot />
      <div class="card target"><span class="muted">Find</span><h1>{ask.item.name}</h1></div>
      {@render verdict()}
    {:else if q}
      {@render head()}
      <div class="card ask">
        {#key at}
          {#if cfg?.prompt === 'flag'}<Flag src={q.prompt} alt="The flag to identify" class="hero" />
          {:else if cfg?.prompt === 'photo'}<img class="photo" src={asset(q.prompt)} alt="The bird to identify" />
            {@const c = (ask.item.photos as any[])?.[0]}{#if c}<small class="muted">{c.credit} · {c.licence}</small>{/if}
          {:else}<Flag src={String(ask.item.flag)} class="mid" /><p class="name">{q.prompt}</p>{/if}
        {/key}
        <h1>{cfg?.answer === 'capital' ? "What's the capital?" : cfg?.prompt === 'photo' ? 'Which bird is this?' : 'Which country is this?'}</h1>
      </div>
      {@render verdict()}
      <div class="opts">
        {#each q.options as o, i (o)}
          <button class={{ right: told && i === q.answerIndex, wrong: told && i === picked && i !== q.answerIndex, dim: told && i !== q.answerIndex && i !== picked, small: o.length > 15 }} onclick={() => choose(i)}>{o}</button>
        {/each}
      </div>
    {/if}
  {/if}
</section>

<style>
  .what { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 1px; font-size: 15px; }
  .what b { font-size: 18px; }
  .again { color: var(--accent); font-weight: 600; }
  .of { font-size: 17px; font-variant-numeric: tabular-nums; }
  .of b { font-size: 22px; color: var(--text); }
  .time { font-weight: 700; font-variant-numeric: tabular-nums; background: var(--soft); border-radius: 99px; padding: 6px 11px; }
  .time.low { background: var(--bad-soft); color: var(--bad-text); }
  .tight { padding: 10px 16px 14px 10px; border-radius: 30px; display: flex; flex-direction: column; gap: 12px; flex: none; }
  .tight :global(.segbar) { padding-left: 6px; }
  .tight .round { box-shadow: none; background: var(--soft); }
  .ask { flex: 1; min-height: 0; border-radius: 28px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 24px; text-align: center; margin-top: 4px; }
  .ask h1 { font-size: 23px; font-weight: 700; letter-spacing: -.02em; }
  .ask :global(.hero) { width: min(284px, 100%, 42dvh); border-radius: 16px; box-shadow: 0 0 0 1px rgb(20 30 50 / .08), 0 10px 28px rgb(20 30 50 / .18); animation: in .25s; }
  .ask :global(.mid) { width: 96px; border-radius: 10px; }
  .photo { max-width: 100%; min-height: 0; flex: 0 1 auto; border-radius: 16px; object-fit: contain; }
  small { margin-top: -16px; font-size: 12px; }
  .name { font-size: 34px; line-height: 1.12; font-weight: 700; letter-spacing: -.03em; margin: -6px 0 -10px; }
  @keyframes in { from { transform: scale(.94); } }
  .verdict { height: 28px; flex: none; display: grid; place-items: center; font-size: 15px; font-weight: 600; color: var(--muted); }
  .verdict span { display: flex; align-items: center; gap: 6px; animation: in .2s; }
  .over .verdict span { background: var(--surface); border-radius: 99px; padding: 5px 13px; box-shadow: var(--shadow); }
  .verdict .ic { width: 17px; height: 17px; stroke-width: 3; color: var(--good); }
  .opts { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; flex: none; }
  .opts button { min-height: 76px; border-radius: var(--r-btn); background: var(--surface); box-shadow: var(--shadow); font-weight: 600; font-size: 18px; line-height: 1.2; padding: 8px 12px; overflow-wrap: break-word; border: 2px solid transparent; }
  .opts .small { font-size: 16px; }
  .opts .right { background: var(--good-soft); border-color: var(--good); color: var(--good-text); box-shadow: none; }
  .opts .wrong { background: var(--bad-soft); border-color: var(--bad); color: var(--bad-text); box-shadow: none; }
  .opts .dim { color: var(--muted); }
  .target { flex: none; display: flex; align-items: baseline; gap: 9px; justify-content: center; border-radius: 24px; }
  .target h1 { font-size: 24px; letter-spacing: -.02em; line-height: 1.15; }
  .target span { font-size: 18px; }
  .note { margin: auto 0; display: flex; flex-direction: column; gap: 18px; text-align: center; font-size: 18px; }
  @media (max-height: 640px) { .opts button { min-height: 58px; } .ask { gap: 14px; padding: 10px; } .ask :global(.hero) { width: min(210px, 34dvh); } .name { font-size: 27px; } }
</style>
