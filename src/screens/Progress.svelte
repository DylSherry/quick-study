<script lang="ts">
  import { places, QUIZ_IDS, WORLD_MODES } from '../lib/stage.svelte'
  import { progress } from '../lib/progress.svelte'
  import { tally } from '../core/knowledge'
  import { HUES, hue } from '../globe/palette'
  import { roundLink } from '../lib/router.svelte'
  import Medal from '../lib/Medal.svelte'
  import { levels, run } from '../lib/wins.svelte'
  import { LEVEL_NAMES } from '../core/knowledge'
  import Ring from '../lib/Ring.svelte'
  import Week from '../lib/Week.svelte'
  import Nav from '../lib/Nav.svelte'

  const M = WORLD_MODES, TICKS = 24, now = Date.now()
  const ticks = (k: number) => (k ? Math.max(1, Math.floor(k * TICKS)) : 0)
  const modes = $derived([['flags', 'Flags', 'accent'], ['type', 'Type', 'violet'], ['capitals', 'Capitals', 'amber'], ['find', 'Find', 'good']].map(([id, label, c]) => ({ id, label, c, ...tally(progress.data, 'geography', [id], QUIZ_IDS, now) })))
  const medals = $derived(levels())
  const world = $derived(tally(progress.data, 'geography', M, QUIZ_IDS, now))
  const conts = $derived(Object.keys(HUES).map((g) => {
    const ids = places.filter((p) => p.group === g).map((p) => p.id!), t = tally(progress.data, 'geography', M, ids, now)
    return { g, total: ids.length, have: t.have, on: ticks(t.have / ids.length), soon: ticks((t.have + t.coming) / ids.length) }
  }))
</script>

<section class="screen scroll">
  <div class="bar-top"><h1>Progress</h1></div>
  <div class="card rings">
    {#each modes as m (m.id)}
      <a href={roundLink('geography', m.id)} aria-label="{m.label}: {m.have} of {QUIZ_IDS.length}. Play">
        <Ring value={m.have / QUIZ_IDS.length} soon={(m.have + m.coming) / QUIZ_IDS.length} size={68} width={8} font={19} color="var(--{m.c})" track="var(--{m.c}-track)" text={String(m.have)} />
        <span>{m.label}</span>
      </a>
    {/each}
  </div>
  <div class="card conts">
    <div class="head"><h2>Your world</h2><span class="muted"><b>{world.have}</b> / {QUIZ_IDS.length}</span></div>
    {#each conts as c (c.g)}
      <a href={roundLink('geography', 'mix', c.g)}>
        <b>{c.g}</b>
        <svg viewBox="0 0 144 16" stroke-width="3" stroke-linecap="round" aria-hidden="true">{#each { length: TICKS } as _, i}<path d="M{3 + i * 6} 3v10" stroke={i < Math.max(c.on, c.soon) ? hue(c.g) : 'var(--track)'} opacity={i >= c.on && i < c.soon ? 0.4 : 1} />{/each}</svg>
        <span class="muted"><b>{c.have}</b> / {c.total}</span>
      </a>
    {/each}
  </div>
  <div class="card medals">
    {#each [3, 2, 1] as const as l (l)}<div><Medal level={l} size={40} /><b>{medals[l]}</b><span class="muted">{LEVEL_NAMES[l]}</span></div>{/each}
    <p class="muted">Bronze is right on two days. Silver sticks for a week, gold for three.</p>
  </div>
  {#if run.best >= 3}<div class="card best"><span class="muted">Best run</span><b>{run.best} in a row</b></div>{/if}
  {#if world.coming}<p class="muted key">Paler means on the way. Get a country right on a second day and it's yours.</p>{/if}
  <Week />
  <div class="dock"><Nav at="progress" /></div>
</section>

<style>
  .bar-top { height: 52px; padding-left: 4px; }
  .rings { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); padding: 17px 8px 14px; }
  a { color: inherit; text-decoration: none; }
  .rings a { display: flex; flex-direction: column; align-items: center; gap: 9px; font-weight: 600; font-size: 15px; }
  .conts { padding: 15px 16px 9px; }
  .head { display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 4px; }
  h2 { font-size: 17px; font-weight: 700; }
  .conts a { display: grid; grid-template-columns: 78px 1fr 56px; gap: 10px; align-items: center; min-height: 44px; font-size: 15px; }
  .conts svg { width: 100%; height: 16px; }
  .conts a > b { font-weight: 600; }
  .conts span { text-align: right; font-variant-numeric: tabular-nums; }
  span b { color: var(--text); }
  .medals { display: grid; grid-template-columns: repeat(3, 1fr); gap: 0 8px; padding: 18px 16px 15px; }
  .medals div { display: flex; flex-direction: column; align-items: center; font-size: 14px; font-weight: 600; }
  .medals div b { font-size: 22px; margin-top: 7px; font-variant-numeric: tabular-nums; }
  .medals p { grid-column: 1 / -1; font-size: 14px; line-height: 1.4; margin-top: 13px; text-align: center; }
  .best { display: flex; justify-content: space-between; font-size: 17px; }
  .key { font-size: 14px; line-height: 1.4; padding: 0 6px; }
  .dock { position: fixed; left: 0; right: 0; bottom: 0; max-width: 480px; margin: 0 auto; padding: 0 16px calc(16px + env(safe-area-inset-bottom)); }
</style>
