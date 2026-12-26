<script lang="ts">
  import { places, QUIZ_IDS, WORLD_MODES } from '../lib/stage.svelte'
  import { progress } from '../lib/progress.svelte'
  import { tally } from '../core/knowledge'
  import { HUES } from '../globe/palette'
  import { roundLink } from '../lib/router.svelte'
  import Medal from '../lib/Medal.svelte'
  import { levels, run } from '../lib/wins.svelte'
  import { LEVEL_NAMES } from '../core/knowledge'
  import Ring from '../lib/Ring.svelte'
  import Week from '../lib/Week.svelte'
  import Nav from '../lib/Nav.svelte'

  const M = WORLD_MODES, now = Date.now()
  const modes = $derived([['flags', 'Flags', 'accent'], ['capitals', 'Capitals', 'amber'], ['find', 'Places', 'good']].map(([id, label, c]) => ({ id, label, c, ...tally(progress.data, 'geography', [id], QUIZ_IDS, now) })))
  // Only ever goes up. A typed answer is also recorded as a flag, so leave typing out or it counts twice.
  const rights = $derived(Object.entries(progress.data).reduce((n, [k, p]) => (/^geography\/(flags|capitals|find)\//.test(k) ? n + p.right : n), 0))
  const medals = $derived(levels())
  const world = $derived(tally(progress.data, 'geography', M, QUIZ_IDS, now))
  const conts = $derived(Object.keys(HUES).map((g) => {
    const ids = places.filter((p) => p.group === g).map((p) => p.id!), t = tally(progress.data, 'geography', M, ids, now)
    return { g, total: ids.length, have: t.have, bars: modes.map((m) => ({ c: m.c, k: tally(progress.data, 'geography', [m.id], ids, now).have / ids.length })) }
  }))
</script>

<section class="screen scroll">
  <div class="bar-top"><h1>Progress</h1></div>
  <div class="card rings">
    {#each modes as m (m.id)}
      <a href={roundLink('geography', m.id)} aria-label="{m.label}: {m.have} of {QUIZ_IDS.length}. Play">
        <Ring value={m.have / QUIZ_IDS.length} size={78} width={9} font={22} color="var(--{m.c})" track="var(--{m.c}-track)" text={String(m.have)} />
        <span>{m.label}</span>
      </a>
    {/each}
  </div>
  <div class="card conts">
    <div class="head"><h2>Your world</h2><span class="muted"><b>{world.have}</b> / {QUIZ_IDS.length}</span></div>
    {#each conts as c (c.g)}
      <a href={roundLink('geography', 'mix', c.g)}>
        <b>{c.g}</b>
        <span class="bars" aria-hidden="true">{#each c.bars as b (b.c)}<i><i style="width:{b.k ? Math.max(6, b.k * 100) : 0}%;background:var(--{b.c})"></i></i>{/each}</span>
        <span class="muted"><b>{c.have}</b> / {c.total}</span>
      </a>
    {/each}
  </div>
  <div class="card medals">
    {#each [3, 2, 1] as const as l (l)}<div><Medal level={l} size={40} /><b>{medals[l]}</b><span class="muted">{LEVEL_NAMES[l]}</span></div>{/each}
    <p class="muted">Bronze: got it right. Silver: still knew it another day. Gold: flag, capital and place all silver.</p>
  </div>
  <div class="card best"><div><b>{rights}</b><span class="muted">Right answers</span></div><div><b>{run.best}</b><span class="muted">Best run</span></div></div>
  <Week />
  <div class="dock"><Nav at="progress" /></div>
</section>

<style>
  .bar-top { height: 52px; padding-left: 4px; }
  .rings { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); padding: 17px 8px 14px; }
  a { color: inherit; text-decoration: none; }
  .rings a { display: flex; flex-direction: column; align-items: center; gap: 9px; font-weight: 600; font-size: 15px; }
  .conts { padding: 15px 16px 9px; }
  .head { display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 4px; }
  h2 { font-size: 17px; font-weight: 700; }
  .conts a { display: grid; grid-template-columns: 78px 1fr 56px; gap: 10px; align-items: center; min-height: 46px; font-size: 15px; }
  .bars { display: flex; flex-direction: column; gap: 4px; }
  .bars > i { height: 5px; border-radius: 3px; background: var(--track); overflow: hidden; }
  .bars i i { display: block; height: 100%; border-radius: 3px; }
  .conts a > b { font-weight: 600; }
  .conts a > .muted { text-align: right; font-variant-numeric: tabular-nums; }
  span b { color: var(--text); }
  .medals { display: grid; grid-template-columns: repeat(3, 1fr); gap: 0 8px; padding: 18px 16px 15px; }
  .medals div { display: flex; flex-direction: column; align-items: center; font-size: 14px; font-weight: 600; }
  .medals div b { font-size: 22px; margin-top: 7px; font-variant-numeric: tabular-nums; }
  .medals p { grid-column: 1 / -1; font-size: 14px; line-height: 1.4; margin-top: 13px; text-align: center; }
  .best { display: grid; grid-template-columns: 1fr 1fr; padding: 14px 16px; text-align: center; font-size: 14px; font-weight: 600; }
  .best div { display: flex; flex-direction: column; }
  .best b { font-size: 26px; letter-spacing: -.02em; font-variant-numeric: tabular-nums; }
  .dock { position: fixed; left: 0; right: 0; bottom: 0; max-width: 480px; margin: 0 auto; padding: 0 16px calc(16px + env(safe-area-inset-bottom)); }
</style>
