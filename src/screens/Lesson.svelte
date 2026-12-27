<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { LESSONS, buildLesson, again, comeback, nextLesson, type Step } from '../core/lessons'
  import { stage, globe, elements, dress, viewGroup, lessonBoard, lessonView, gained } from '../lib/stage.svelte'
  import { FAMILY_HUES, hue } from '../globe/palette'
  import { progress, answer } from '../lib/progress.svelte'
  import { newWins, levels } from '../lib/wins.svelte'
  import { go, lessonLink } from '../lib/router.svelte'
  import { ding, thud, fanfare } from '../lib/sfx'
  import GlobeSlot from '../lib/GlobeSlot.svelte'
  import Celebrate from './Celebrate.svelte'

  let { n }: { n: number } = $props()
  // svelte-ignore state_referenced_locally
  const lesson = LESSONS[n] ?? LESSONS[0], ids = lesson.ids
  const at = new Map(elements.map((e, i) => [e.id!, i])), el = (id: string) => elements[at.get(id)!]
  const NAMES = { look: 'Look', gap: 'Fill the gap', place: 'Place it', mix: 'Mix' }

  // Squares left empty in the mix besides the ones asked, so being empty isn't a clue.
  const taught = LESSONS.slice(0, n).flatMap((l) => l.ids), pick = <T,>(a: T[], k: number) => [...a].sort(() => Math.random() - 0.5).slice(0, k)
  const old = comeback(n, progress.data, Date.now(), Math.random)
  let steps = $state.raw<Step[]>(buildLesson(ids, old, pick(taught.filter((x) => !old.includes(x)), 2), Math.random))
  let i = $state(0)
  /** Already put back in this part. */
  let filled: string[] = []
  let told = $state<{ ok: boolean; given: string } | null>(null)
  let clue = $state(false)
  let hint = $state('')
  let over = $state(false)
  let wins = $state<string[]>([])
  let missed = new Set<string>()
  let toldAt = 0, wait: ReturnType<typeof setTimeout> | undefined
  const s = $derived(steps[i])
  const total = $derived(steps.length)

  /** What is empty right now. In the mix nothing stays filled, so it never gets easier by elimination. */
  const holes = (q: Step) => (q.stage === 'mix' ? q.hide : q.hide.filter((x) => !filled.includes(x)))

  $effect(() => {
    void i
    if (stage.status !== 'ready' || !globe || over) return
    const g = globe
    untrack(() => {
      const q = steps[i], first = i === 0 || steps[i - 1].stage !== q.stage
      hint = ''
      lessonBoard(ids, holes(q), q.stage === 'gap' ? q.id : null)
      if (q.stage === 'mix') lessonView(ids, true)
      else if (first || q.stage === 'place') lessonView(ids)
    })
    g.onTap = (k) => {
      if (told) return next()
      const q = steps[i], id = k >= 0 ? elements[k].id! : ''
      if ((q.stage === 'place' || q.stage === 'mix') && holes(q).includes(id)) settle(id)
    }
    g.onCrowd = () => { if (told) { next(); return false } if (!['place', 'mix'].includes(steps[i].stage)) return false; hint = 'Now tap it'; return true }
    return () => { g.onTap = () => {}; g.onCrowd = null }
  })

  function settle(id: string) {
    if (told || !globe) return
    const q = steps[i], ok = id === q.id, k = at.get(q.id)!
    told = { ok, given: el(id).name }; toldAt = Date.now()
    if (ok) ding(1); else { thud(); missed.add(q.id) }
    navigator.vibrate?.(ok ? 12 : [25, 40, 25])
    if (ok && q.stage !== 'mix') filled.push(q.id)
    // Only the mix counts towards your progress, and a slip on something you've just met never counts against you.
    if (q.stage === 'mix' && (ok || q.old)) { const had = progress.data[`elements/find/${q.id}`]?.right; answer(`elements/find/${q.id}`, ok); if (ok && !had) gained.push(q.id) }
    if (!ok) steps = again(steps, i)
    globe.paint(k, FAMILY_HUES[el(q.id).group], !ok)
    globe.select(k)
    if (!ok && q.stage !== 'gap') globe.flyTo(k, Math.max(globe.zoom, 2.2))
    wait = setTimeout(next, ok ? 750 : 2300)
  }
  function next() {
    // The tap that answers also lands here, so give it a moment before a tap means "go on".
    if (told && Date.now() - toldAt < 250) return
    clearTimeout(wait)
    if (i + 1 >= steps.length) { told = null; over = true; wins = newWins('elements'); return }
    const a = steps[i], b = steps[i + 1]
    if (a.stage !== b.stage || String(a.hide) !== String(b.hide)) filled = []
    clue = false; told = null; i++
  }

  // Done: show your table, with the new ones colouring in.
  $effect(() => {
    if (!over || wins.length || stage.status !== 'ready' || !globe) return
    const g = globe, timers: ReturnType<typeof setTimeout>[] = []
    untrack(() => {
      gained.length = 0
      g.select(-1); dress('world', ids); viewGroup(null)
      ids.forEach((id, k) => timers.push(setTimeout(() => g.paint(at.get(id)!, FAMILY_HUES[el(id).group], true), 650 + k * 200)))
      fanfare()
    })
    return () => timers.forEach(clearTimeout)
  })
  const up = $derived(nextLesson(progress.data)), known = $derived(over ? Object.values(levels('elements')).reduce((a, b) => a + b, 0) : 0)
  onMount(() => () => clearTimeout(wait))
</script>

<svelte:window onclick={(e) => { if (told && !over && !(e.target as Element).closest('.round, canvas')) next() }} />

{#if over && wins.length}
  {#key wins[0]}<Celebrate win={wins[0]} onNext={() => (wins = wins.slice(1))} />{/key}
{:else}
<section class="screen over">
  <div class="card tight">
    <div class="bar-top">
      <button class="round" aria-label="Close" onclick={() => go('#/elements/learn')}><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg></button>
      <div class="what"><b>{lesson.title}</b><span class="muted">{over ? 'Lesson done' : NAMES[s.stage]}</span></div>
    </div>
    <div class="bar" role="progressbar" aria-valuenow={over ? 100 : Math.round((i / total) * 100)} aria-valuemin="0" aria-valuemax="100"><i style="width:{over ? 100 : (i / total) * 100}%"></i></div>
  </div>
  <GlobeSlot />
  {#if over}
    <div class="words"><h1>{ids.length} placed</h1><p class="muted">{known} of 118 elements yours</p></div>
    <div class="acts"><button class="big" onclick={() => go('#/elements')}>Done</button>{#if up >= 0}<button class="big primary" onclick={() => go(lessonLink(up))}>Next lesson</button>{/if}</div>
  {:else if s.stage === 'look'}
    <div class="card look">
      <p class="clue">{lesson.clue}</p>
      {#each ids as id (id)}{@const e = el(id)}<div class="row"><i style="background:{hue(e.group)}"></i><b>{e.name}</b><span class="muted">{e.note}</span></div>{/each}
    </div>
    <button class="big primary" onclick={next}>Got it</button>
  {:else if s.stage === 'gap'}
    <div class="card slim"><p class="clue">{lesson.clue}</p></div>
    <div class={['opts', { five: ids.length === 5, three: ids.length === 3 }]}>
      {#each ids as id (id)}<button class={{ long: el(id).name.length > 10, right: told && id === s.id, wrong: told && !told.ok && el(id).name === told.given, dim: told && id !== s.id && el(id).name !== told.given }} onclick={() => settle(id)}><b>{el(id).symbol}</b>{el(id).name}</button>{/each}
    </div>
  {:else}
    <div class="card target">{#if clue}<p class="clue">{lesson.clue}</p>{:else}<span class="muted">Find</span><h1>{el(s.id).name}</h1><b class="sym">{el(s.id).symbol}</b>{/if}</div>
    <div class="foot" aria-live="polite">
      {#if told}<span class={['pill', { ok: told.ok }]}>{told.ok ? 'Right' : `That was ${told.given}`}</span>
      {:else if hint}<span class="pill">{hint}</span>
      {:else if s.stage === 'place'}<button class="pill" onclick={() => (clue = !clue)}>{clue ? 'Hide clue' : 'Show clue'}</button>{/if}
    </div>
  {/if}
</section>
{/if}

<style>
  .tight { padding: 10px 16px 14px 10px; border-radius: 30px; display: flex; flex-direction: column; gap: 12px; flex: none; }
  .tight .round { box-shadow: none; background: var(--soft); }
  .what { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 1px; font-size: 15px; }
  .what b { font-size: 18px; }
  .bar { height: 8px; border-radius: 4px; background: var(--track); overflow: hidden; margin-left: 6px; }
  .bar i { display: block; height: 100%; border-radius: 4px; background: var(--violet); transition: width .35s; }
  .clue { text-align: center; font-size: 17px; font-weight: 600; line-height: 1.35; text-wrap: balance; }
  .look { flex: none; padding: 16px; display: flex; flex-direction: column; gap: 9px; border-radius: 28px; }
  .look .clue { padding-bottom: 6px; }
  .row { display: grid; grid-template-columns: 10px auto 1fr; gap: 8px; align-items: baseline; font-size: 15px; line-height: 1.3; }
  .row i { width: 10px; height: 10px; border-radius: 50%; }
  .row .muted { text-align: right; }
  .slim { flex: none; padding: 12px 10px; }
  .opts { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 9px; flex: none; }
  .five { grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 7px; }
  .three { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .opts button { height: 78px; border-radius: 20px; background: var(--surface); box-shadow: var(--shadow); border: 2px solid transparent; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 3px; font-size: 13px; font-weight: 500; }
  .five button { font-size: 11.500px; letter-spacing: -.02em; }
  .five .long { font-size: 10px; letter-spacing: -.035em; }
  .opts b { font-size: 24px; line-height: 1.1; }
  .opts .right { background: var(--good-soft); border-color: var(--good); color: var(--good-text); box-shadow: none; }
  .opts .wrong { background: var(--bad-soft); border-color: var(--bad); color: var(--bad-text); box-shadow: none; }
  .opts .dim { color: var(--muted); }
  .target { flex: none; display: flex; align-items: baseline; gap: 9px; justify-content: center; border-radius: 24px; }
  .target h1 { font-size: 24px; letter-spacing: -.02em; line-height: 1.15; }
  .target span { font-size: 18px; }
  .sym { font-size: 18px; color: var(--muted); }
  .foot { height: 44px; flex: none; display: grid; place-items: center; }
  .pill { background: var(--surface); color: var(--muted); border-radius: 99px; padding: 9px 16px; font-size: 15px; font-weight: 600; box-shadow: var(--shadow); }
  .pill.ok { color: var(--good); }
  .words { text-align: center; flex: none; }
  .words h1 { font-size: 30px; letter-spacing: -.03em; }
  .words p { margin-top: 4px; font-size: 17px; }
  .acts { display: flex; gap: 10px; flex: none; }
  .acts .big { flex: 1; padding: 0 18px; white-space: nowrap; }
  .acts .big + .big { flex: 2; }
</style>
