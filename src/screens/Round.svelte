<script lang="ts" module>
  export type Won = { id: string; name: string; image: string | null }
</script>

<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { getTopic, quizModes, type LoadedTopic } from '../lib/topicStore'
  import { stage, globe, dress, gained, nextRegion, viewGroup, closeUp, isAtlas, showLandmarks, ATLASES, type AtlasId } from '../lib/stage.svelte'
  import { progress, answer, finishToday } from '../lib/progress.svelte'
  import { settings } from '../lib/settings.svelte'
  import { asset } from '../lib/asset'
  import { go, roundLink, tabLink } from '../lib/router.svelte'
  import { VIEWS, hue } from '../globe/palette'
  import { placed } from '../core/lessons'
  import Tile from '../lib/Tile.svelte'
  import { quizFlag } from '../core/quizFlags'
  import { itemState, placeState, placeLevel, tally, isTricky, trickyCount, LEVEL_NAMES, type Level } from '../core/knowledge'
  import { buildRound, todayRound, refreshRound, trickyRound, requeue, weave, type Ask } from '../core/round'
  import { makeChoiceQuestion, type ChoiceQuestion } from '../core/questions'
  import SegBar, { type Mark } from '../lib/SegBar.svelte'
  import GlobeSlot from '../lib/GlobeSlot.svelte'
  import Flag from '../lib/Flag.svelte'
  import TypeBox from '../lib/TypeBox.svelte'
  import { tips, skipped } from '../lib/tips.svelte'
  import Sign from '../lib/Sign.svelte'
  import { mixed, mixupsOf } from '../lib/mixups'
  import { exact, judge, type Named } from '../core/typing'
  import { lookalikes, tooAlike } from '../core/lookalikes'
  import Celebrate from './Celebrate.svelte'
  import { newWins, run, keepRun } from '../lib/wins.svelte'
  import { ding, thud } from '../lib/sfx'
  import { buzz } from '../lib/buzz'
  import { pack, unpack } from '../core/paused'
  import { pauseAt, forget, halfRound } from '../lib/paused.svelte'
  import { offerGuide } from '../lib/install.svelte'
  import Meet from './Meet.svelte'
  import Results, { type Miss } from './Results.svelte'

  let { topic, mode, group }: { topic: string; mode: string; group: string | null } = $props()
  const LEN = 10
  /** Finding with nothing labelled. */
  // svelte-ignore state_referenced_locally
  const blank = mode === 'hard', kind = blank ? 'find' : mode
  // svelte-ignore state_referenced_locally
  const map = isAtlas(topic) ? ATLASES[topic] : null
  const elem = !!map?.flat, places = map?.places ?? [], HUES = map?.hues ?? {}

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
  let back = $state(0)
  let rose = $state<(Won & { level: Level })[]>([])
  let wins = $state<string[]>([])
  /** No longer tricky after this round. */
  let beaten = $state<Won[]>([])
  let added = $state<Record<string, number>>({ flags: 0, capitals: 0, find: 0, symbols: 0, outlines: 0 })
  const SKILL: Record<string, string> = { flags: 'Flag', capitals: 'Capital', find: 'Place', symbols: 'Symbol', outlines: 'Shape' }
  let bestBefore = 0
  let over = $state(false)
  let left = $state(0)
  let typed = $state('')
  let hint = $state('')
  let shake = $state(0)
  /** The country you mixed this one up with, shown beside it. */
  let other = $state<{ name: string; flag: string } | null>(null)
  let room = $state<{ h: number; top: number } | null>(null)
  let clock: ReturnType<typeof setInterval> | undefined, wait: ReturnType<typeof setTimeout> | undefined

  const ask = $derived(asks[at] as Ask | undefined)
  const cfg = $derived(t?.manifest.modes.find((m) => m.id === ask?.modeId))
  const today = $derived(mode === 'today')
  const refresh = $derived(mode === 'refresh')
  const tricky = $derived(mode === 'tricky')
  const total = $derived(asks.filter((a) => !a.retry && !a.meet).length)
  const slotOf = (i: number) => asks.slice(0, i + 1).filter((a) => !a.retry && !a.meet).length - 1
  /** The short break before the retries. */
  let pause = $state(false)
  const retries = $derived(asks.filter((a) => a.retry).length)
  const retrying = $derived(!!ask?.retry && !over)
  const meeting = $derived(!!ask?.meet && !over)
  const finding = $derived(cfg?.mode === 'globe-find' && !over && !meeting && !pause)
  const typing = $derived(cfg?.mode === 'type-answer' && !over && !meeting && !pause)
  const home = $derived(topic === 'birds' ? '#/birds' : map ? tabLink(map.topic as AtlasId, 'home') : '#/')
  const unit = $derived(map?.unit ?? 'birds')
  /** Country outlines, fetched with the first round that needs them. */
  let shapes = $state.raw<Record<string, string> | null>(null)
  const pic = (i: Ask['item']) => (i.flag ? String(i.flag) : i.photo ? String(i.photo) : null)
  const label = $derived(cfg?.label === 'Photo ID' ? 'Birds' : (cfg?.label ?? ''))
  const modeIds = (x: LoadedTopic) => quizModes(x.manifest).map((m) => m.id)
  const fadingLeft = $derived(over && refresh && map ? tally(progress.data, topic, map.modes, map.ids, Date.now()).fading.length : 0)
  const called = (i: Ask['item']) => (i.symbol ? `${i.name} (${i.symbol})` : String(i.name))
  const trickyLeft = $derived(over && tricky && map ? trickyCount(progress.data, topic, map.modes, map.places.filter((p) => p.id && (!group || p.group === group)).map((p) => p.id!), Date.now()) : 0)
  /** The one part of the world this round is about, if it is all in one. */
  const where = $derived(new Set(asks.map((a) => a.item.group)).size === 1 ? asks[0].item.group : null)
  const canFind = () => stage.status !== 'no-webgl' && stage.status !== 'failed'

  /** Fetch and decode a picture before it's needed. */
  function ahead(p: string) { const i = new Image(); i.src = asset(p); i.decode?.().catch(() => { /* Flag tries again */ }) }

  const title = $derived(today ? "Today's 10" : refresh ? 'Refresh' : tricky ? 'Tricky ones' : mode === 'mix' ? 'Mix' : blank ? 'Find, no clues' : label)
  /** Remember the place, from the first answer on, so leaving never loses it. */
  function save(from: number) {
    if (!results.length) return
    const a = $state.snapshot({ results, misses, won, rose, beaten, added, back })
    pauseAt({ kind: 'round', topic, mode, group, asks: pack(asks), at: from, done: results.length, total, label: title, tally: { ...a, bestBefore }, when: Date.now() })
  }
  /** Carry on with this same round if it was left halfway. */
  function resume(): boolean {
    const p = halfRound(topic, mode, group), all = modeIds(t!).filter((m) => (m !== 'find' || canFind()) && (m !== 'outlines' || shapes)), back_ = p && unpack(p.asks, t!.items, all)
    if (!p || !back_) return false
    const d = p.tally as { results: Mark[]; misses: typeof misses; won: Won[]; rose: typeof rose; beaten: Won[]; added: typeof added; back: number; bestBefore: number }
    asks = back_; at = p.at; ({ results, misses, won, rose, beaten, added, back, bestBefore } = d)
    pictures(); ready()
    return true
  }
  // Fetch the round's pictures now so none pop in late.
  const pictures = () => { for (const a of asks) { const p = pic(a.item); if (p) { ahead(p); if (quizFlag(a.item.id, p) !== p) ahead(quizFlag(a.item.id, p)) } } }

  function start() {
    if (!t) return
    clearTimeout(wait)
    const all = modeIds(t).filter((m) => (m !== 'find' || canFind()) && (m !== 'outlines' || shapes)), one = all.includes(kind)
    const items = group ? t.items.filter((i) => i.group === group) : t.items
    const o = { items, topic, modes: one ? [kind] : all, progress: progress.data, now: Date.now(), n: LEN, rng: Math.random }
    asks = refresh ? refreshRound(o) : tricky ? trickyRound(o) : today ? todayRound({ ...o, region: map ? nextRegion(map.topic as AtlasId) : '' }) : buildRound(o)
    // Nobody can recall what they've never seen, so new ones get a card first.
    if (settings.intro && map) asks = weave(asks, unseen, Math.random)
    at = 0; results = []; misses = []; won = []; rose = []; beaten = []; added = { flags: 0, capitals: 0, find: 0, symbols: 0, outlines: 0 }; wins = []; bestBefore = run.best; back = 0; over = false; pause = false
    if (!asks.length && (refresh || tricky)) { go(home); return }
    if (!asks.length) { problem = 'This round has no questions.'; return }
    pictures(); ready()
  }

  /** A lesson already introduced it, so it needs no card. */
  const seenIn = (id: string, m: string) => !!progress.data[`${topic}/${m}/${id}`]?.seen || (m === 'find' && placed(progress.data, id))
  /** New in this mode. Typing only needs a card if the country itself is new. */
  const unseen = (a: Ask) => (a.modeId === 'type' ? !modeIds(t!).some((m) => seenIn(a.item.id, m)) : !seenIn(a.item.id, a.modeId))

  function ready() {
    clearInterval(clock)
    if (ask!.meet) { q = null; told = null; return }
    picked = -1; told = null; typed = ''; hint = ''; shake = 0; other = null
    const m = t!.manifest.modes.find((x) => x.id === ask!.modeId)!
    q = m.mode === 'choice-quiz' ? makeChoiceQuestion(ask!.item, t!.items, m.prompt!, m.answer!, Math.random, m.prompt === 'flag' ? rivals(ask!.item.id) : m.prompt === 'symbol' ? alike(ask!.item) : [], (id) => m.prompt === 'flag' && tooAlike(ask!.item.id, id)) : null
    clearInterval(clock)
    left = m.mode === 'type-answer' ? 30 : 15
    if (settings.timer) clock = setInterval(() => { if (--left <= 0) settle(false, 'Out of time') }, 1000)
  }

  /** Wrong answers get harder as you improve: strangers first, then flags that look alike or that you've mixed up. */
  function rivals(id: string): string[] {
    const s = itemState(progress.data[`${topic}/flags/${id}`], Date.now())
    if (s === 'new') return []
    const pick = [...lookalikes(id)].sort(() => Math.random() - 0.5)
    return [...new Set([...mixupsOf(id).filter((x) => !tooAlike(id, x)), ...pick])].slice(0, s === 'learning' || s === 'lost' ? 1 : 2)
  }

  /** Tin, titanium or thallium for Ti: names that could plausibly go with the symbol. */
  function alike(item: Ask['item']): string[] {
    const c = String(item.symbol)[0], ok = t!.items.filter((x) => x.id !== item.id && Number(x.tier) <= Math.max(2, Number(item.tier)) && (String(x.symbol)[0] === c || String(x.name)[0] === c))
    return ok.sort(() => Math.random() - 0.5).slice(0, 2).map((x) => x.id)
  }

  function settle(ok: boolean, given: string, said = given === 'Out of time' ? given : `You said ${given}`) {
    if (told || !ask || ask.meet || !t) return
    clearInterval(clock)
    const { item, modeId } = ask, ms = modeIds(t), name = String(item.name), now = Date.now()
    const before = placeState(progress.data, topic, ms, item.id, now)
    const seen = ms.some((m) => progress.data[`${topic}/${m}/${item.id}`]?.right)
    const firstOfSkill = !!map && map.skills.length > 1 && !!SKILL[modeId] && !progress.data[`${topic}/${modeId}/${item.id}`]?.right
    const was = placeLevel(progress.data, topic, ms, item.id, now)
    const hard = isTricky(progress.data[`${topic}/${modeId}/${item.id}`])
    answer(`${topic}/${modeId}/${item.id}`, ok, seen ? 'known' : 'new')
    if (hard && !isTricky(progress.data[`${topic}/${modeId}/${item.id}`])) beaten.push({ id: `${modeId}/${item.id}`, name: called(item), image: pic(item) })
    // Repeats of a missed question neither build a run nor break one.
    if (!ask.retry) keepRun(ok)
    if (ok) ding(run.now); else thud()
    // Recalling the name proves you can spot the flag too.
    if (ok && modeId === 'type') answer(`${topic}/${elem ? 'symbols' : 'flags'}/${item.id}`, true)
    const after = placeState(progress.data, topic, ms, item.id, now)
    const slot = slotOf(ask.first ?? at)
    if (!ask.retry) results.push(ok ? 'good' : 'bad')
    else if (ok) { results[slot] = 'fixed'; const m = misses.find((x) => x.slot === slot); if (m) m.fixed = true }
    if (!ok) asks = requeue(asks, at)
    // Only say something when the buttons or globe don't already show it.
    let text = ''
    if (ok) {
      const w = { id: item.id, name: called(item), image: pic(item) }, level = placeLevel(progress.data, topic, ms, item.id, now)
      if (was && level > was) { rose.push({ ...w, level }); text = LEVEL_NAMES[level] }
      else if (!seen) { won.push(w); text = `New ${map?.one ?? 'bird'}` }
      else if (before !== after && ['fading', 'lost'].includes(before)) back++
      // Something new about a country you already have.
      if (seen && firstOfSkill) { added[modeId]++; text ||= `+ ${SKILL[modeId]}` }
      if (map && after !== before && !gained.includes(item.id)) gained.push(item.id)
    } else {
      const wrong = t.items.find((x) => x.id !== item.id && String(cfg?.answer === 'capital' ? x.capital : x.name) === given)
      if (cfg?.prompt === 'flag' && wrong) { other = { name: given, flag: String(wrong.flag) }; mixed(item.id, wrong.id) }
      text = finding && given !== 'Out of time' ? `That was ${given}` : typing && !other ? `It's ${name}` : given === 'Out of time' ? given : cfg?.answer === 'capital' && wrong ? `${given} is in ${wrong.name}` : cfg?.prompt === 'symbol' && wrong ? `${given} is ${wrong.symbol}` : ''
      if (!ask.retry) misses.push({ slot, title: cfg?.answer === 'capital' ? `${name}: ${item.capital}` : called(item), image: pic(item), given: said })
    }
    told = { ok, text }
    // Leaving now, even before the next question shows, comes back to the one after this.
    if (at + 1 < asks.length) save(at + 1); else forget()
    toldAt = Date.now()
    buzz(ok ? 10 + Math.min(run.now, 12) * 2 : [25, 40, 25])
    if (finding && globe) {
      const i = map!.indexOf.get(item.id)!
      globe.paint(i, HUES[places[i].group!], !ok)
      globe.select(i)
      if (!ok) globe.flyTo(i, topic === 'us' ? Math.max(2.6, Math.min(globe.zoom, closeUp(places[i]))) : Math.max(1.6, Math.min(globe.zoom, 3), closeUp(places[i]) > 3 ? closeUp(places[i]) : 0))
    }
    wait = setTimeout(next, ok ? 900 : other ? 3600 : finding ? 2900 : 2300)
  }

  function next() {
    clearTimeout(wait)
    if (pause) { pause = false; ready(); return }
    if (!told && !ask?.meet) return
    if (ask?.meet && at + 1 < asks.length) save(at + 1)
    if (at + 1 >= asks.length) { over = true; forget(); if (isAtlas(topic)) { if (today) finishToday(topic); wins = newWins(topic) }; return }
    at++
    if (asks[at].retry && !asks[at - 1].retry) {
      clearInterval(clock)
      told = null; other = null; q = null; pause = true; toldAt = Date.now()
      wait = setTimeout(next, 1900)
      return
    }
    ready()
  }

  /** Tap anywhere to move on, but not with the same tap that answered. */
  const skip = () => { if ((told || pause) && Date.now() - toldAt > 250) { if (told && !told.ok) skipped(); next() } }

  function choose(i: number) {
    if (told || !q) return
    picked = i
    settle(i === q.answerIndex, q.options[i])
  }

  // Typing: a full match is accepted at once, the rest is checked on enter.
  const target = () => ask!.item as unknown as Named
  function onType() { hint = ''; if (!told && exact(typed, target())) settle(true, typed) }
  function onEnter() {
    if (told) return skip()
    if (!typed.trim()) return
    const v = judge(typed, target(), t!.items as unknown as Named[])
    if (v.kind === 'right') settle(true, typed)
    else if (v.kind === 'typo') { settle(true, typed); told = { ok: true, text: `Spelled ${ask!.item.name}` }; clearTimeout(wait); wait = setTimeout(next, 2000) }
    else if (v.kind === 'other') settle(false, v.other.name)
    else { hint = v.kind === 'twin' ? `${v.other.name} has the same flag. Which other country?` : 'Check the spelling'; shake++ }
  }

  // Keep everything above the phone's keyboard.
  $effect(() => {
    const v = window.visualViewport
    if (!typing || !v) { room = null; return }
    const fit = () => { room = { h: v.height, top: v.offsetTop } }
    fit()
    v.addEventListener('resize', fit); v.addEventListener('scroll', fit)
    return () => { v.removeEventListener('resize', fit); v.removeEventListener('scroll', fit) }
  })

  // Finding: the globe goes grey for each question, and a tap is the answer.
  $effect(() => {
    void at
    if (!finding || stage.status !== 'ready' || !globe) return
    const g = globe
    // Untracked: saving an answer must not re-run this and wipe the country that just lit up.
    untrack(() => {
      g.select(-1); dress('plain')
      // Coming from cards, step back so the globe doesn't give the answer away.
      if (elem) { if (!blank) showLandmarks(asks[at].item.id); viewGroup(null) }
      else if (at === 0 || asks[at - 1]?.meet) viewGroup(group)
      else if (topic === 'us') { if (g.zoom > 3.6 && !group) viewGroup(null) }
      else { const rest = group ? VIEWS[group][2] : 1.4; if (g.zoom > rest * 1.5) group ? viewGroup(group) : g.zoomTo(rest) }
    })
    g.onTap = (i) => { if (told) skip(); else if (i >= 0 && places[i].id && !('isMarked' in g && g.isMarked(i))) settle(places[i].id === asks[at].item.id, places[i].name) }
    g.onCrowd = () => { if (told) { skip(); return false } hint = 'Now tap it'; return true }
    hint = ''
    return () => { g.onTap = () => {}; g.onCrowd = null }
  })

  onMount(() => {
    Promise.all([getTopic(topic), topic === 'geography' && ['outlines', 'mix', 'today', 'refresh', 'tricky'].includes(mode) ? import('../globe/shapes.json').then((x) => x.default as Record<string, string>, () => null) : null]).then(([x, s]) => { shapes = s; t = x; if (!resume()) start() }).catch(() => (problem = "This round doesn't exist."))
    return () => { clearInterval(clock); clearTimeout(wait) }
  })
</script>

{#snippet head()}
  <div class="bar-top">
    <button class="round" aria-label={over ? 'Close' : 'Quit round'} onclick={() => go(home)}><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg></button>
    <div class="what">{#if retrying}<b class="redo"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 11a8 8 0 1 0-2.300 6.300M20 5v6h-6" /></svg>Retry</b>{:else}<b>{title}</b>{/if}{#if meeting}<span class="again">New to you</span>{:else if retrying}<span class="muted">You missed {pause && retries > 1 ? 'these' : 'this one'}</span>{:else if told && !told.ok && tips.tap}<span class="again">Tap to go on</span>{:else}<span class="muted">{group ?? where ?? (topic === 'birds' ? 'All birds' : topic === 'us' ? 'North America' : map?.whole)}</span>{/if}</div>
    {#if run.now >= 3 && !over && !meeting && !retrying}{#key run.now}<span class="run" title="In a row">{run.now}<small>in a row</small></span>{/key}{/if}
    {#if settings.timer && !over && !pause}<span class={['time', { low: left <= 5 }]}>{left}s</span>{/if}
    {#if retrying}{#if !pause}<span class="muted of"><b>{retries - (asks.length - 1 - at)}</b> / {retries}</span>{/if}
    {:else}<span class="muted of"><b>{over ? total : Math.min(total, slotOf(at) + (meeting ? 2 : 1))}</b> / {total}</span>{/if}
  </div>
  <SegBar {results} {total} asking={!ask?.retry && !meeting} retrying={retrying && !pause ? slotOf(ask!.first!) : -1} />
{/snippet}

{#snippet verdict()}
  <p class="verdict" aria-live="polite">
    {#if hint && !told}<span>{hint}</span>{/if}
    {#if told?.text}<span class={{ ok: told.ok }}>{#if told.ok}<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.500l4.500 4.500L19 7.500" /></svg>{/if}{told.text}</span>{/if}
  </p>
{/snippet}

<svelte:window onclick={(e) => { if (!finding && !over && !(e.target as Element).closest('.round')) skip() }} onmousedown={(e) => { if (typing && !(e.target as Element).closest('input')) e.preventDefault() }} />

<section class={['screen', { over: finding || meeting || (over && wins.length > 0), bare: over && wins.length > 0, short: room && room.h < 560 }]} style={room ? `height:${room.h}px;transform:translateY(${room.top}px)` : ''}>
  {#if problem}
    <div class="card note"><p>{problem}</p><button class="big primary" onclick={() => go(home)}>Back</button></div>
  {:else if t && ask}
    {#if over && wins.length}
      {#key wins[0]}<div class="party"><Celebrate win={wins[0]} onNext={() => (wins = wins.slice(1))} /></div>{/key}
    {:else if over}
      {@render head()}
      <Results {beaten} score={results.filter((r) => r === 'good').length} total={results.length} {misses} {won} {rose} world={map ? tally(progress.data, topic, map.modes, map.ids, Date.now()).have : 0} best={run.best > bestBefore && run.best >= 5 ? run.best : 0} {back} {added} {unit} again={today ? 'Another 10' : refresh && fadingLeft ? 'Refresh more' : tricky ? (trickyLeft ? `${trickyLeft} to go` : "Today's 10") : 'Play again'} onAgain={() => ((refresh && !fadingLeft) || (tricky && !trickyLeft) ? go(roundLink(topic, 'today')) : start())} onDone={() => { go(home); offerGuide() }} />
    {:else if pause}
      {@render head()}
      <div class="card ask break"><span class="count">{retries}</span><h1>to retry</h1><p class="muted">One more try {retries === 1 ? 'at it' : 'at each'}</p></div>
    {:else if meeting}
      <div class="card tight">{@render head()}</div>
      <Meet id={ask.item.id} focus={cfg?.answer === 'capital' ? 'capital' : cfg?.mode === 'globe-find' || cfg?.prompt === 'shape' ? 'place' : 'flag'} onNext={next} />
    {:else if finding}
      <div class="card tight">{@render head()}</div>
      <GlobeSlot />
      <div class="card target"><span class="muted">Find</span><h1>{ask.item.name}</h1></div>
      {@render verdict()}
    {:else if q || typing}
      {@render head()}
      <div class="card ask">
        {#key at}
          {#if other}
            <div class="pair">
              <figure class="yes"><Flag src={String(ask.item.flag)} class="half" /><figcaption>{ask.item.name}</figcaption></figure>
              <figure><Flag src={other.flag} class="half" /><figcaption>{other.name}</figcaption></figure>
            </div>
          {:else if cfg?.prompt === 'shape'}<svg class="shape" viewBox="0 0 300 300" role="img" aria-label="The outline to identify"><path fill-rule="evenodd" style={told ? `fill:${hue(ask.item.group)}` : ''} d={shapes?.[ask.item.id]} /></svg>
          {:else if cfg?.prompt === 'symbol'}
            <Tile symbol={String(ask.item.symbol)} number={told ? Number(ask.item.number) : 0} colour={told ? HUES[ask.item.group] : null} size={room && room.h < 560 ? 92 : 148} />
          {:else if cfg?.prompt === 'flag'}<Flag src={told ? String(ask.item.flag) : quizFlag(ask.item.id, String(ask.item.flag))} alt="The flag to identify" class="hero" />
          {:else if q && cfg?.prompt === 'photo'}<img class="photo" src={asset(q.prompt)} alt="The bird to identify" />
            {@const c = (ask.item.photos as any[])?.[0]}{#if c}<small class="muted">{c.credit} · {c.licence}</small>{/if}
          {:else if q}<Flag src={String(ask.item.flag)} class="mid" /><p class="name">{q.prompt}</p>{/if}
        {/key}
        <h1>{told && elem ? ask.item.name : other ? 'Spot the difference' : cfg?.answer === 'capital' ? "What's the capital?" : cfg?.prompt === 'photo' ? 'Which bird is this?' : `Which ${map?.one} is this?`}</h1>
        {#if elem}<p class="muted fact">{told ? (ask.item.from ? `${ask.item.symbol} is from ${ask.item.from}` : ask.item.note) : ''}</p>{/if}
      </div>
      {@render verdict()}
      {#if typing}<TypeBox what={map?.one} bind:value={typed} state={told ? (told.ok ? 'ok' : 'no') : ''} {shake} {onType} {onEnter} onSkip={() => settle(false, '', "Didn't know it")} />
      {:else if q}
      <div class="opts">
        {#each q.options as o, i (o)}
          <button class={{ right: told && i === q?.answerIndex, wrong: told && i === picked && i !== q?.answerIndex, dim: told && i !== q?.answerIndex && i !== picked, small: o.length > 15 }} onclick={() => choose(i)}>{o}{#if told && (i === q?.answerIndex || i === picked)}<Sign ok={i === q?.answerIndex} />{/if}</button>
        {/each}
      </div>
      {/if}
    {/if}
  {/if}
</section>

<style>
  .what { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 1px; font-size: 0.9375rem; }
  .what b { font-size: 1.125rem; }
  .run { flex: none; display: flex; align-items: center; gap: 5px; background: var(--good-soft); color: var(--good-text); border-radius: 99px; padding: 5px 11px; font-weight: 700; font-size: 1rem; font-variant-numeric: tabular-nums; animation: bump .3s cubic-bezier(.2, 1.7, .4, 1); }
  .run small { margin: 0; font-size: 0.8125rem; font-weight: 600; }
  @keyframes bump { from { transform: scale(1.25); } }
  .bare { padding: 0 !important; }
  .redo { display: inline-flex; align-items: center; gap: 6px; align-self: flex-start; background: var(--amber); color: #2b1a00; border-radius: 99px; padding: 2px 12px 2px 9px; }
  .redo .ic { width: 17px; height: 17px; stroke-width: 2.6; }
  .break { animation: brk .3s cubic-bezier(.2, .9, .25, 1); }
  .break .count { font-size: 112px; line-height: .95; font-weight: 700; letter-spacing: -.05em; color: var(--amber); }
  .break p { font-size: 1.0625rem; }
  @keyframes brk { from { transform: scale(.94); opacity: 0; } }
  .again { color: var(--accent); font-weight: 600; }
  .of { font-size: 1.0625rem; font-variant-numeric: tabular-nums; }
  .of b { font-size: 1.375rem; color: var(--text); }
  .time { font-weight: 700; font-variant-numeric: tabular-nums; background: var(--soft); border-radius: 99px; padding: 6px 11px; }
  .time.low { background: var(--bad-soft); color: var(--bad-text); }
  .tight { padding: 10px 16px 14px 10px; border-radius: 30px; display: flex; flex-direction: column; gap: 12px; flex: none; }
  .tight :global(.segbar) { padding-left: 6px; }
  .tight .round { box-shadow: none; background: var(--soft); }
  .ask { container-type: size; flex: 1; min-height: 0; border-radius: 28px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 24px; text-align: center; margin-top: 4px; }
  .ask h1 { font-size: 1.4375rem; font-weight: 700; letter-spacing: -.02em; }
  .ask :global(.hero) { width: min(284px, 86cqw, 84cqh); border-radius: 16px; box-shadow: 0 0 0 1px rgb(20 30 50 / .08), 0 10px 28px rgb(20 30 50 / .18); animation: in .25s; }
  .pair { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; width: 100%; animation: in .2s; }
  figure { margin: 0; display: flex; flex-direction: column; align-items: center; gap: 10px; min-width: 0; }
  .pair :global(.half) { width: min(100%, 80cqh); border-radius: 12px; }
  .yes :global(.half) { box-shadow: 0 0 0 3px var(--surface), 0 0 0 6px var(--good); }
  figcaption { font-size: 1.0625rem; font-weight: 600; line-height: 1.2; color: var(--muted); overflow-wrap: anywhere; }
  .yes figcaption { color: var(--text); font-weight: 700; }
  .short { gap: 8px; padding-top: calc(8px + env(safe-area-inset-top)); padding-bottom: 10px; }
  .short .ask { padding: 10px 16px; margin-top: 0; border-radius: 24px; }
  .short .ask h1 { display: none; }
  .short .ask :global(.hero) { width: min(284px, 86cqw, 122cqh); }
  .ask :global(.mid) { width: 96px; border-radius: 10px; }
  .shape { width: min(270px, 80cqw, 74cqh); aspect-ratio: 1; animation: in .25s; }
  .shape path { fill: var(--text); transition: fill .25s; }
  .fact { min-height: 1.3em; margin-top: -14px; font-size: 1.0625rem; }
  .short .fact { display: none; }
  .photo { max-width: 100%; min-height: 0; flex: 0 1 auto; border-radius: 16px; object-fit: contain; }
  small { margin-top: -16px; font-size: 0.8125rem; }
  .name { font-size: 2.125rem; line-height: 1.12; font-weight: 700; letter-spacing: -.03em; margin: -6px 0 -10px; }
  @keyframes in { from { transform: scale(.94); } }
  .verdict { height: 28px; flex: none; display: grid; place-items: center; font-size: 0.9375rem; font-weight: 600; color: var(--muted); }
  .verdict span { display: flex; align-items: center; gap: 6px; animation: in .2s; }
  .over .verdict span { background: var(--surface); border-radius: 99px; padding: 5px 13px; box-shadow: var(--shadow); }
  .verdict .ic { width: 17px; height: 17px; stroke-width: 3; color: var(--good); }
  .opts { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; flex: none; }
  .opts button { position: relative; min-height: 76px; border-radius: var(--r-btn); background: var(--surface); box-shadow: var(--shadow); font-weight: 600; font-size: 1.125rem; line-height: 1.2; padding: 8px 12px; overflow-wrap: break-word; border: 2px solid transparent; }
  .opts .small { font-size: 1rem; }
  .opts .right { background: var(--good-soft); border-color: var(--good); color: var(--good-text); box-shadow: none; }
  .opts .wrong { background: var(--bad-soft); border-color: var(--bad); color: var(--bad-text); box-shadow: none; }
  .opts .dim { color: var(--muted); }
  .target { flex: none; display: flex; align-items: baseline; gap: 9px; justify-content: center; border-radius: 24px; }
  .target h1 { font-size: 1.5rem; letter-spacing: -.02em; line-height: 1.15; }
  .target span { font-size: 1.125rem; }
  .note { margin: auto 0; display: flex; flex-direction: column; gap: 18px; text-align: center; font-size: 1.125rem; }
  @media (max-height: 640px) { .opts button { min-height: 58px; } .ask { gap: 14px; padding: 10px; } .name { font-size: 1.6875rem; } }
</style>
