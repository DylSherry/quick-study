<script lang="ts">
  import { getTopic } from '../lib/topicStore'
  import { loadWorld } from '../lib/geo'
  import { progress, keyFor, answer } from '../lib/progress.svelte'
  import { settings } from '../lib/settings.svelte'
  import { pickRoundItems, type Item } from '../core/questions'
  import { go } from '../lib/router.svelte'
  import { asset } from '../lib/asset'
  import ChoiceQuiz from '../modes/ChoiceQuiz.svelte'
  import GlobeFind from '../modes/GlobeFind.svelte'
  import LearnGlobe from '../modes/LearnGlobe.svelte'
  import PhotoLearn from '../modes/PhotoLearn.svelte'
  import Results, { type Miss } from './Results.svelte'
  import SegBar from '../lib/SegBar.svelte'

  let { topic, modeId, group }: { topic: string; modeId: string; group: string | null } = $props()

  const ROUND = 10
  const TIME_LIMIT = 15
  const loaded = $derived(
    getTopic(topic).then(async (t) => {
      const config = t.manifest.modes.find((m) => m.id === modeId)
      if (!config) throw new Error('mode')
      const needsWorld = config.mode === 'globe-find' || config.mode === 'learn-globe'
      return { ...t, config, world: needsWorld ? await loadWorld() : [] }
    }),
  )

  let round = $state<Item[]>([])
  let index = $state(0)
  let score = $state(0)
  let misses = $state<Miss[]>([])
  let results = $state<boolean[]>([])
  let finished = $state(false)
  let timeLeft = $state(TIME_LIMIT)
  let timer: ReturnType<typeof setInterval> | undefined

  function start(items: Item[]) {
    const pool = group ? items.filter((i) => i.group === group) : items
    round = pickRoundItems(pool, progress.data, keyFor(topic, modeId), ROUND, Date.now(), Math.random)
    index = 0; score = 0; misses = []; results = []; finished = false; answered = false
    startTimer()
  }

  function startTimer() {
    clearInterval(timer)
    if (!settings.timer) return
    timeLeft = TIME_LIMIT
    timer = setInterval(() => { if (--timeLeft <= 0) onAnswer(false, 'Out of time', 1200) }, 1000)
  }

  // Modes report the answer as soon as it's given; Play records it once, stops the timer,
  // then advances after the mode's feedback delay.
  let answered = false
  function onAnswer(correct: boolean, given: string, delayMs = 0) {
    if (answered) return
    answered = true
    clearInterval(timer)
    const item = round[index]
    if (!item) return
    answer(keyFor(topic, modeId)(item.id), correct)
    results.push(correct)
    if (correct) score++
    else misses.push(missFor(item, given))
    setTimeout(next, delayMs)
  }

  function next() {
    if (index + 1 >= round.length) { finished = true; return }
    index++
    answered = false
    startTimer()
  }

  let config: { prompt?: string; answer?: string; mode: string } | null = null
  function missFor(item: Item, given: string): Miss {
    const c = config!
    if (c.mode === 'globe-find') return { label: '', image: null, correct: String(item.name), given }
    const img = c.prompt === 'flag' || c.prompt === 'photo' ? asset(String(item[c.prompt])) : null
    return { label: img ? '' : String(item[c.prompt!]), image: img, correct: String(item[c.answer!]), given }
  }
  $effect(() => {
    loaded.then((t) => {
      config = t.config
      if (t.config.mode === 'choice-quiz' || t.config.mode === 'globe-find') start(t.items)
    }, () => {})
    return () => clearInterval(timer)
  })
  const back = () => go(`#/t/${topic}`)
</script>

<section class="screen">
  {#await loaded}
    <p class="muted">Loading…</p>
  {:then t}
    {@const pool = group ? t.items.filter((i) => i.group === group) : t.items}
    {#if t.config.mode === 'learn-globe' || t.config.mode === 'photo-learn'}
      <div class="topbar">
        <button class="icon-btn" aria-label="Back" onclick={back}><svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M15 6l-6 6 6 6"/></svg></button>
        <h1>{t.config.label}</h1>
      </div>
      {#if t.config.mode === 'learn-globe'}<LearnGlobe items={pool} world={t.world} />{:else}<PhotoLearn items={pool} />{/if}
    {:else}
      {#if finished}
        <Results {score} total={round.length} {misses} onAgain={() => start(t.items)} onBack={back} />
      {:else if round[index]}
        <div class="topbar">
          <button class="icon-btn" aria-label="Quit round" onclick={back}><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
          <span class="where">{t.config.label}{group ? ` · ${group}` : ''}</span>
          {#if settings.timer}<span class={["timer", { low: timeLeft <= 5 }]}>{timeLeft}s</span>{/if}
          <span class="count">{index + 1} / {round.length}</span>
        </div>
        <SegBar {results} total={round.length} />
        {#key index}
          {#if t.config.mode === 'globe-find'}
            <GlobeFind item={round[index]} {pool} world={t.world} {onAnswer} />
          {:else}
            <ChoiceQuiz item={round[index]} {pool} config={t.config} {onAnswer} />
          {/if}
        {/key}
      {/if}
    {/if}
  {:catch}
    <p class="muted">That mode doesn't exist.</p>
    <button class="btn" onclick={() => go('#/')}>Home</button>
  {/await}
</section>

<style>
  .where { flex: 1; font-weight: 600; font-size: 14px; color: var(--muted); }
  .count { font-variant-numeric: tabular-nums; font-size: 14px; font-weight: 600; color: var(--muted); }
  .timer { font-weight: 700; font-variant-numeric: tabular-nums; }
  .timer.low { color: var(--bad); }
</style>
