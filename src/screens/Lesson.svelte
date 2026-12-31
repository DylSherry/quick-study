<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { COURSES, buildLesson, again, comeback, nextLesson, lessonKey, learned, type Step } from '../core/lessons'
  import facts from '../globe/facts.json'
  import { stage, globe, elements, viewGroup, closeUp, lessonBoard, lessonView, lessonWorld, labels, label, ATLASES, type AtlasId } from '../lib/stage.svelte'
  import { hue } from '../globe/palette'
  import { progress, answer } from '../lib/progress.svelte'
  import { go, lessonLink, learnLink, tabLink } from '../lib/router.svelte'
  import { pauseAt, forget, halfLesson } from '../lib/paused.svelte'
  import { ding, thud, fanfare } from '../lib/sfx'
  import { buzz } from '../lib/buzz'
  import Flag from '../lib/Flag.svelte'
  import { tips, skipped } from '../lib/tips.svelte'
  import Sign from '../lib/Sign.svelte'
  import GlobeSlot from '../lib/GlobeSlot.svelte'

  let { map, n }: { map: AtlasId; n: number } = $props()
  // svelte-ignore state_referenced_locally
  const course = COURSES[map], a = ATLASES[map], flat = !!a.flat, lesson = course[n] ?? course[0], ids = lesson.ids
  const at = a.indexOf, place = (id: string) => a.places[at.get(id)!], el = (id: string) => elements[at.get(id)!], colour = (id: string) => a.hues[place(id).group!]
  const F = facts as unknown as Record<string, { near: string[]; capital?: string }>, capital = (id: string) => place(id).capital ?? F[id]?.capital ?? ''
  /** Neighbours to name on the globe, for bearings. */
  const around = flat ? [] : [...new Set(ids.flatMap((id) => F[id].near))].filter((id) => !ids.includes(id) && at.has(id))
  const NAMES = { look: 'Look', gap: 'Fill the gap', place: 'Place it', mix: 'Mix' }

  // Squares left empty in the mix besides the ones asked, so being empty isn't a clue.
  const taught = course.filter((l, i) => i !== n && (flat ? i < n : l.part === lesson.part)).flatMap((l) => l.ids), pick = <T,>(a: T[], k: number) => [...a].sort(() => Math.random() - 0.5).slice(0, k)
  const old = comeback(n, progress.data, Date.now(), Math.random, 3, course)
  // svelte-ignore state_referenced_locally
  const half = halfLesson(map, n)
  let steps = $state.raw<Step[]>(half?.steps ?? buildLesson(ids, old, pick(taught.filter((x) => !old.includes(x)), 2), Math.random))
  let i = $state(half?.at ?? 0)
  /** Already put back in this part. */
  let filled: string[] = half?.filled ?? []
  let told = $state<{ ok: boolean; given: string } | null>(null)
  let clue = $state(false)
  let hint = $state('')
  let over = $state(false)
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
      const q = steps[i], first = i === 0 || i === half?.at || steps[i - 1].stage !== q.stage
      hint = ''
      lessonBoard(ids, holes(q), q.stage === 'gap' ? q.id : null, q.stage === 'mix' ? [] : around)
      if (q.stage === 'mix') lessonView(q.hide, true)
      else if (first || q.stage === 'place') lessonView(ids)
    })
    g.onTap = (k) => {
      if (told) return next()
      const q = steps[i], id = (k >= 0 && a.places[k].id) || ''
      if (q.stage !== 'place' && q.stage !== 'mix') return
      const open = holes(q).map((x) => at.get(x)!), near = (reach: number) => { const n = 'nearest' in g ? g.nearest(open, reach) : -1; return n < 0 ? null : a.places[n].id! }
      // Right on the middle of a sliver like Gambia counts as that one. A near miss on something else is taken as meant too.
      const meant = near(9) ?? (open.some((x) => a.places[x].id === id) ? id : near(18))
      if (meant) settle(meant)
      // Tapping something else is no mistake: just say what it is.
      else if (id && !flat) hint = place(id).name
    }
    g.onCrowd = () => { if (told) { next(); return false } if (!['place', 'mix'].includes(steps[i].stage)) return false; hint = 'Now tap it'; return true }
    return () => { g.onTap = () => {}; g.onCrowd = null }
  })

  function settle(id: string) {
    if (told || !globe) return
    const q = steps[i], ok = id === q.id, k = at.get(q.id)!
    told = { ok, given: place(id).name }; toldAt = Date.now()
    if (ok) ding(1); else thud()
    buzz(ok ? 12 : [25, 40, 25])
    if (ok && q.stage !== 'mix') filled.push(q.id)
    // Lessons keep their own record, apart from playing. A slip on something you've just met is never held against you.
    if (q.stage === 'mix' && (ok || q.old)) answer(lessonKey(q.id), ok)
    if (!ok) steps = again(steps, i)
    globe.paint(k, colour(q.id), !ok)
    globe.select(k); label(q.id, 'main')
    if (!ok && q.stage !== 'gap') globe.flyTo(k, flat ? Math.max(globe.zoom, 2.2) : Math.max(globe.zoom, Math.min(4, closeUp(place(q.id)))))
    if (i + 1 < steps.length) pauseAt({ kind: 'lesson', topic: map, n, steps, at: i + 1, filled: turns(i) ? [] : filled, label: lesson.title, when: Date.now() }); else forget()
    wait = setTimeout(next, ok ? 750 : 2300)
  }
  /** Does the next step start with a clean set of squares? */
  const turns = (k: number) => steps[k].stage !== steps[k + 1].stage || String(steps[k].hide) !== String(steps[k + 1].hide)
  function next() {
    // The tap that answers also lands here, so give it a moment before a tap means "go on".
    if (told && Date.now() - toldAt < 250) return
    clearTimeout(wait)
    if (told && !told.ok && Date.now() - toldAt < 2200) skipped()
    if (i + 1 >= steps.length) { told = null; over = true; forget(); return }
    if (turns(i)) filled = []
    clue = false; told = null; i++
  }

  // Done: show your table, with the new ones colouring in.
  $effect(() => {
    if (!over || stage.status !== 'ready' || !globe) return
    const g = globe, timers: ReturnType<typeof setTimeout>[] = []
    untrack(() => {
      lessonWorld(ids); viewGroup(map === 'geography' ? lesson.part! : null)
      ids.forEach((id, k) => timers.push(setTimeout(() => g.paint(at.get(id)!, colour(id), true), 650 + k * 200)))
      fanfare()
    })
    return () => timers.forEach(clearTimeout)
  })
  const up = $derived(nextLesson(progress.data, course, a.first)), known = $derived(learned(progress.data, course))
  onMount(() => () => { clearTimeout(wait); labels.list = [] })
</script>

<svelte:window onclick={(e) => { if (told && !over && !(e.target as Element).closest('.round, canvas')) next() }} />

<section class="screen over">
  <div class="card tight">
    <div class="bar-top">
      <button class="round" aria-label="Close" onclick={() => go(learnLink(map))}><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg></button>
      <div class="what"><b>{lesson.title}</b>{#if told && !told.ok && tips.tap}<span class="tip">Tap to go on</span>{:else}<span class="muted">{over ? 'Lesson done' : NAMES[s.stage]}</span>{/if}</div>
    </div>
    <div class="bar" role="progressbar" aria-valuenow={over ? 100 : Math.round((i / total) * 100)} aria-valuemin="0" aria-valuemax="100"><i style="width:{over ? 100 : (i / total) * 100}%"></i></div>
  </div>
  <GlobeSlot />
  {#if over}
    <div class="card words"><h1>{known} of {a.ids.length}</h1><p class="muted">learned in lessons</p></div>
    <div class="acts"><button class="big" onclick={() => go(tabLink(map, 'home'))}>Done</button>{#if up >= 0}<button class="big primary" onclick={() => go(lessonLink(map, up))}>Next lesson</button>{/if}</div>
  {:else if s.stage === 'look'}
    <div class="card look">
      <p class="clue">{lesson.clue}</p>
      {#each ids as id (id)}<div class={['row', { flagged: place(id).flag }]}>{#if place(id).flag}<Flag src={place(id).flag!} class="rf" />{:else}<i style="background:{hue(place(id).group!)}"></i>{/if}<b>{place(id).name}</b><span class="muted">{flat ? el(id).note : capital(id)}</span></div>{/each}
    </div>
    <button class="big primary" onclick={next}>Got it</button>
  {:else if s.stage === 'gap'}
    <div class="card slim"><p class="clue">{lesson.clue}</p></div>
    <div class={['opts', { five: flat && ids.length === 5, three: flat && ids.length === 3, wide: !flat }]}>
      {#each ids as id (id)}<button class={{ long: place(id).name.length > (flat ? 10 : 15), right: told && id === s.id, wrong: told && !told.ok && place(id).name === told.given, dim: told && id !== s.id && place(id).name !== told.given }} onclick={() => settle(id)}>{#if flat}<b>{el(id).symbol}</b>{:else if place(id).flag}<Flag src={place(id).flag!} class="of" />{/if}<span>{place(id).name}</span>{#if told && (id === s.id || place(id).name === told.given)}<Sign ok={id === s.id} />{/if}</button>{/each}
    </div>
  {:else}
    <div class="card target">{#if clue}<p class="clue">{lesson.clue}</p>{:else}<span class="muted">Find</span>{#if place(s.id).flag}<Flag src={place(s.id).flag!} class="tf" />{/if}<h1>{place(s.id).name}</h1>{#if flat}<b class="sym">{el(s.id).symbol}</b>{/if}{/if}</div>
    <div class="foot" aria-live="polite">
      {#if told}<span class={['pill', { ok: told.ok }]}>{told.ok ? 'Right' : `That was ${told.given}`}</span>
      {:else if hint}<span class="pill">{hint}</span>
      {:else if s.stage === 'place'}<button class="pill" onclick={() => (clue = !clue)}>{clue ? 'Hide clue' : 'Show clue'}</button>{/if}
    </div>
  {/if}
</section>

<style>
  .tight { padding: 10px 16px 14px 10px; border-radius: 30px; display: flex; flex-direction: column; gap: 12px; flex: none; }
  .tight .round { box-shadow: none; background: var(--soft); }
  .what { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 1px; font-size: 0.9375rem; }
  .what b { font-size: 1.125rem; }
  .bar { height: 8px; border-radius: 4px; background: var(--track); overflow: hidden; margin-left: 6px; }
  .bar i { display: block; height: 100%; border-radius: 4px; background: var(--violet); transition: width .35s; }
  .clue { text-align: center; font-size: 1.0625rem; font-weight: 600; line-height: 1.35; text-wrap: balance; }
  .look { flex: none; padding: 16px; display: flex; flex-direction: column; gap: 9px; border-radius: 28px; }
  .look .clue { padding-bottom: 6px; }
  .row { display: grid; grid-template-columns: 10px auto 1fr; gap: 8px; align-items: baseline; font-size: 0.9375rem; line-height: 1.3; }
  .row i { width: 10px; height: 10px; border-radius: 50%; }
  .row .muted { text-align: right; }
  .slim { flex: none; padding: 12px 10px; }
  .opts { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 9px; flex: none; }
  .five { grid-template-columns: repeat(6, minmax(0, 1fr)); }
  .five button { grid-column: span 2; height: 60px !important; gap: 0 !important; }
  .five button:nth-child(4) { grid-column: 2 / span 2; }
  .three { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .tip { color: var(--accent); font-weight: 600; }
  .opts button { position: relative; height: 78px; border-radius: 20px; background: var(--surface); box-shadow: var(--shadow); border: 2px solid transparent; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 3px; font-size: 0.8125rem; font-weight: 500; }
  .wide { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .wide button { height: 54px; flex-direction: row; justify-content: flex-start; gap: 10px; padding: 0 12px; font-size: 1rem; font-weight: 600; text-align: left; line-height: 1.15; }
  .wide .long { font-size: 0.875rem; }
  .wide button:last-child:nth-child(odd) { grid-column: 1 / -1; justify-content: center; }
  .opts :global(.of) { width: 34px; border-radius: 5px; }
  .flagged { grid-template-columns: 30px auto 1fr !important; align-items: center !important; }
  .row :global(.rf) { width: 30px; border-radius: 4px; }
  .target :global(.tf) { width: 34px; border-radius: 5px; align-self: center; }
  .opts b { font-size: 1.5rem; line-height: 1.1; }
  .opts .right { background: var(--good-soft); border-color: var(--good); color: var(--good-text); box-shadow: none; }
  .opts .wrong { background: var(--bad-soft); border-color: var(--bad); color: var(--bad-text); box-shadow: none; }
  .opts .dim { color: var(--muted); }
  .target { flex: none; display: flex; align-items: baseline; gap: 9px; justify-content: center; border-radius: 24px; }
  .target h1 { font-size: 1.5rem; letter-spacing: -.02em; line-height: 1.15; }
  .target span { font-size: 1.125rem; }
  .sym { font-size: 1.125rem; color: var(--muted); }
  .foot { height: 44px; flex: none; display: grid; place-items: center; }
  .pill { background: var(--surface); color: var(--muted); border-radius: 99px; padding: 9px 16px; font-size: 0.9375rem; font-weight: 600; box-shadow: var(--shadow); }
  .pill.ok { color: var(--good); }
  .words { text-align: center; flex: none; padding: 13px 16px 14px; border-radius: 26px; }
  .words h1 { font-size: 1.875rem; letter-spacing: -.03em; }
  .words p { margin-top: 4px; font-size: 1.0625rem; }
  .acts { display: flex; gap: 10px; flex: none; }
  .acts .big { flex: 1; padding: 0 18px; white-space: nowrap; }
  .acts .big + .big { flex: 2; }
</style>
