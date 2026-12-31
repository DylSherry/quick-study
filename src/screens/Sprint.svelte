<script lang="ts">
  import { onMount } from 'svelte'
  import { getTopic } from '../lib/topicStore'
  import { progress, playedToday } from '../lib/progress.svelte'
  import { WORLD_MODES } from '../lib/stage.svelte'
  import { placeState } from '../core/knowledge'
  import { loadBests, saveBests } from '../lib/sprintBests'
  import { dealer, isBest } from '../core/sprint'
  import { makeChoiceQuestion, type ChoiceQuestion, type Item } from '../core/questions'
  import { lookalikes, tooAlike } from '../core/lookalikes'
  import { ding, thud, fanfare } from '../lib/sfx'
  import { buzz } from '../lib/buzz'
  import { quizFlag } from '../core/quizFlags'
  import { asset } from '../lib/asset'
  import { go } from '../lib/router.svelte'
  import Flag from '../lib/Flag.svelte'
  import Sign from '../lib/Sign.svelte'

  let { group }: { group: string | null } = $props()
  const MS = 60_000
  type Kind = 'flags' | 'capitals'
  let bests = $state(loadBests())

  let items = $state.raw<Item[]>([])
  let kind = $state<Kind>('flags')
  let phase = $state<'ready' | 'on' | 'over'>('ready')
  let q = $state.raw<ChoiceQuestion | null>(null)
  let item = $state.raw<Item | null>(null)
  let picked = $state(-1)
  let score = $state(0)
  let left = $state(MS)
  let missed = $state.raw<{ item: Item; given: string }[]>([])
  let record = $state(false)
  let end = 0, hiddenAt = 0, turn = $state(0)
  let clock: ReturnType<typeof setInterval> | undefined, wait: ReturnType<typeof setTimeout> | undefined
  let deal: () => Item = () => items[0], ahead: Item[] = []

  const slot = $derived(`${kind}/${group ?? 'World'}`)
  const best = $derived(bests[slot] ?? 0)
  const inGroup = $derived(group ? items.filter((i) => i.group === group) : items)
  // Race on countries you've met, once there are enough to make it a race.
  const pool = $derived.by(() => {
    const now = Date.now(), met = inGroup.filter((i) => !['new', 'lost'].includes(placeState(progress.data, 'geography', WORLD_MODES, i.id, now)))
    return met.length >= 12 ? met : inGroup
  })

  function start() {
    deal = dealer(pool, Math.random)
    ahead = [deal(), deal(), deal()]
    for (const a of ahead) new Image().src = asset(quizFlag(a.id, String(a.flag)))
    score = 0; missed = []; record = false; left = MS; phase = 'on'
    end = performance.now() + MS
    playedToday()
    clearInterval(clock)
    clock = setInterval(() => { if (!document.hidden) { left = Math.max(0, end - performance.now()); if (!left) stop() } }, 100)
    ask()
  }
  function ask() {
    if (phase !== 'on') return
    item = ahead.shift()!
    const more = deal(); ahead.push(more); new Image().src = asset(quizFlag(more.id, String(more.flag)))
    const near = kind === 'flags' && Math.random() < 0.4 ? [...lookalikes(item.id)].sort(() => Math.random() - 0.5).slice(0, 1) : []
    q = makeChoiceQuestion(item, items, kind === 'flags' ? 'flag' : 'name', kind === 'flags' ? 'name' : 'capital', Math.random, near, (id) => tooAlike(item!.id, id))
    picked = -1; turn++
  }
  function choose(i: number) {
    if (picked >= 0 || phase !== 'on' || !q || !item) return
    picked = i
    const ok = i === q.answerIndex
    if (ok) { score++; ding(score) } else { missed = [...missed, { item, given: q.options[i] }]; thud() }
    buzz(ok ? 10 : [25, 40, 25])
    // A miss costs the time it takes to read the answer, nothing more.
    wait = setTimeout(ask, ok ? 160 : 1000)
  }
  function stop() {
    clearInterval(clock); clearTimeout(wait)
    record = isBest(score, best)
    if (record) { bests = { ...bests, [slot]: score }; saveBests(bests); fanfare() }
    phase = 'over'
  }
  // A phone call shouldn't cost you your sprint.
  function onHide() { if (phase !== 'on') return; if (document.hidden) hiddenAt = performance.now(); else if (hiddenAt) { end += performance.now() - hiddenAt; hiddenAt = 0 } }

  onMount(() => {
    getTopic('geography').then((t) => (items = t.items))
    return () => { clearInterval(clock); clearTimeout(wait) }
  })
</script>

<svelte:document onvisibilitychange={onHide} />

<section class="screen">
  <div class="bar-top">
    <button class="round" aria-label="Close" onclick={() => go('#/')}><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg></button>
    <div class="what"><b>Sprint</b><span class="muted">{group ?? 'Whole world'}</span></div>
    {#if phase === 'on'}<span class={['secs', { low: left < 10_000 }]}>{Math.ceil(left / 1000)}</span>{/if}
  </div>

  {#if phase === 'ready'}
    <div class="card intro">
      <span class="sixty">60</span><h1>seconds</h1>
      <p class="muted">As many as you can. A miss only costs you time.</p>
      <div class="seg">{#each [['flags', 'Flags'], ['capitals', 'Capitals']] as const as [v, l] (v)}<button aria-pressed={kind === v} onclick={() => (kind = v)}>{l}</button>{/each}</div>
    </div>
    <p class="muted best">{best ? `Your best: ${best}` : 'No best yet'}</p>
    <button class="big primary" disabled={!items.length} onclick={start}>Go</button>
  {:else if phase === 'on' && q && item}
    <div class="time"><i style="transform:scaleX({left / MS})" class={{ low: left < 10_000 }}></i></div>
    <div class="card ask">
      {#key turn}
        {#if kind === 'flags'}<Flag src={picked >= 0 ? String(item.flag) : quizFlag(item.id, String(item.flag))} alt="The flag to identify" class="hero" />
        {:else}<Flag src={String(item.flag)} class="mid" /><p class="name">{item.name}</p>{/if}
      {/key}
    </div>
    <p class="score" aria-live="off"><b>{score}</b>{#if best}<span class="muted">{score > best ? 'New best' : `Best ${best}`}</span>{/if}</p>
    <div class="opts">
      {#each q.options as o, i (o)}<button class={{ right: picked >= 0 && i === q.answerIndex, wrong: i === picked && i !== q.answerIndex, small: o.length > 15 }} onclick={() => choose(i)}>{o}{#if picked >= 0 && (i === q.answerIndex || i === picked)}<Sign ok={i === q.answerIndex} />{/if}</button>{/each}
    </div>
  {:else if phase === 'over'}
    <div class={['card', 'intro', { record }]}>
      <span class="sixty">{score}</span><h1>{record ? 'New best' : 'in 60 seconds'}</h1>
      <p class="muted">{record ? (score === 1 ? 'Your first' : 'in 60 seconds') : `Your best is ${best}`}</p>
    </div>
    {#if missed.length}
      <div class="card miss"><h2 class="muted">Worth another look</h2>
        {#each missed.slice(0, 12) as m}<div><Flag src={String(m.item.flag)} class="m" /><span><b>{m.item.name}{kind === 'capitals' ? `: ${m.item.capital}` : ''}</b><span class="muted">You said {m.given}</span></span></div>{/each}
      </div>
    {:else}<div class="miss"></div>{/if}
    <div class="acts"><button class="big" onclick={() => go('#/')}>Done</button><button class="big primary" onclick={start}>Again</button></div>
  {/if}
</section>

<style>
  .what { flex: 1; display: flex; flex-direction: column; gap: 1px; font-size: 0.9375rem; }
  .what b { font-size: 1.125rem; }
  .secs { font-size: 1.625rem; font-weight: 700; font-variant-numeric: tabular-nums; min-width: 40px; text-align: right; }
  .secs.low { color: var(--bad); }
  .intro { flex: 1; min-height: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; border-radius: 28px; }
  .sixty { font-size: 112px; line-height: .95; font-weight: 700; letter-spacing: -.05em; font-variant-numeric: tabular-nums; }
  .record .sixty { color: var(--good); animation: pop .5s cubic-bezier(.2, 1.6, .4, 1); }
  @keyframes pop { from { transform: scale(.7); } }
  h1 { font-size: 1.625rem; letter-spacing: -.02em; }
  .intro p { font-size: 1.0625rem; line-height: 1.4; margin-top: 8px; max-width: 250px; }
  .seg { display: flex; background: var(--soft); border-radius: 26px; padding: 4px; margin-top: 26px; }
  .seg button { height: 44px; padding: 0 22px; border-radius: 22px; font-weight: 600; font-size: 1rem; color: var(--muted); }
  .seg [aria-pressed='true'] { background: var(--strong); color: var(--on-strong); }
  .best { text-align: center; font-size: 1.0625rem; }
  .big { flex: none; }
  .time { height: 10px; border-radius: 5px; background: var(--track); overflow: hidden; flex: none; }
  .time i { display: block; height: 100%; background: var(--accent); transform-origin: left; transition: transform .1s linear; }
  .time i.low { background: var(--bad); }
  .ask { container-type: size; flex: 1; min-height: 0; border-radius: 28px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 18px; text-align: center; }
  .ask :global(.hero) { width: min(300px, 88cqw, 116cqh); border-radius: 16px; }
  .ask :global(.mid) { width: 96px; border-radius: 10px; }
  .name { font-size: 2rem; line-height: 1.12; font-weight: 700; letter-spacing: -.03em; }
  .score { flex: none; height: 34px; display: flex; align-items: baseline; justify-content: center; gap: 10px; font-size: 1rem; font-variant-numeric: tabular-nums; }
  .score b { font-size: 1.875rem; line-height: 34px; }
  .opts { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; flex: none; }
  .opts button { position: relative; height: 76px; border-radius: var(--r-btn); background: var(--surface); box-shadow: var(--shadow); font-weight: 600; font-size: 1.125rem; line-height: 1.2; padding: 6px 12px; border: 2px solid transparent; }
  .opts .small { font-size: 1rem; }
  .opts .right { background: var(--good-soft); border-color: var(--good); color: var(--good-text); }
  .opts .wrong { background: var(--bad-soft); border-color: var(--bad); color: var(--bad-text); }
  .miss { flex: 1; min-height: 0; overflow-y: auto; }
  h2 { font-size: 1rem; }
  .miss > div { display: flex; align-items: center; gap: 14px; margin-top: 12px; }
  .miss > div > span { display: flex; flex-direction: column; gap: 2px; font-size: 0.9375rem; }
  .miss b { font-size: 1.0625rem; }
  .miss :global(.m) { width: 56px; }
  .miss:has(h2) ~ .acts { margin-top: 0; }
  .acts { display: flex; gap: 10px; flex: none; }
  .acts .big { flex: 1; } .acts .primary { flex: 2; }
  @media (max-height: 640px) { .opts button { height: 58px; } .name { font-size: 1.625rem; } }
</style>
