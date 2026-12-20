<script lang="ts">
  import Globe from './Globe.svelte'
  import type { Item } from '../core/questions'
  import type { GeoFeature } from '../core/globeHit'
  import { smallPoints } from '../lib/geo'

  let { item, pool, world, onAnswer }: { item: Item; pool: Item[]; world: GeoFeature[]; onAnswer: (correct: boolean, given: string) => void } = $props()

  const points = $derived(smallPoints(pool))
  const nameOf = (id: string | null) => pool.find((c) => c.id === id)?.name as string | undefined
  let fb = $state<{ highlight: string | null; kind: 'accent' | 'good' | 'bad'; focus: [number, number] | null; done: boolean }>({ highlight: null, kind: 'accent', focus: null, done: false })
  let wrongTap = $state<string | null>(null)
  $effect(() => { void item; fb = { highlight: null, kind: 'accent', focus: null, done: false }; wrongTap = null })

  function tap(id: string | null) {
    if (fb.done || !id) return
    const correct = id === item.id
    fb = { highlight: item.id, kind: 'good', focus: correct ? null : (item.center as [number, number]), done: true }
    if (!correct) wrongTap = nameOf(id) ?? null
    navigator.vibrate?.(correct ? 15 : [30, 40, 30])
    setTimeout(() => onAnswer(correct, nameOf(id) ?? '—'), correct ? 800 : 2000)
  }
</script>

<p class="ask">Find <strong>{item.name}</strong></p>
<Globe features={world} {points} highlight={fb.highlight} highlightKind={fb.kind} focus={fb.focus} onTap={tap} />
<p class="feedback" aria-live="polite">
  {#if fb.done && !wrongTap}Correct!{:else if fb.done}You tapped {wrongTap}. Here's {item.name}.{:else}Drag to spin · pinch to zoom{/if}
</p>

<style>
  .ask { font-size: 22px; text-align: center; margin: var(--space-3) 0; }
  .feedback { text-align: center; color: var(--muted); min-height: 1.5em; }
</style>
