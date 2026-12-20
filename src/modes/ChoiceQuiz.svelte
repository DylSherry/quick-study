<script lang="ts">
  import { makeChoiceQuestion, type Item } from '../core/questions'
  import type { ModeConfig } from '../core/topics'
  import { asset } from '../lib/asset'

  let { item, pool, config, onAnswer }: { item: Item; pool: Item[]; config: ModeConfig; onAnswer: (correct: boolean, given: string) => void } = $props()

  const imageField = (f?: string) => f === 'flag' || f === 'photo'
  const q = $derived(makeChoiceQuestion(item, pool, config.prompt!, config.answer!, Math.random))
  let picked = $state<number | null>(null)
  $effect(() => { void item; picked = null })

  const photoMeta = $derived((item.photos as any[] | undefined)?.find((p) => p.file === item.photo))

  function pick(i: number) {
    if (picked !== null) return
    picked = i
    const correct = i === q.answerIndex
    navigator.vibrate?.(correct ? 15 : [30, 40, 30])
    setTimeout(() => onAnswer(correct, q.options[i]), correct ? 700 : 1500)
  }
</script>

<div class="prompt card">
  {#if imageField(config.prompt)}
    <img class={config.prompt} src={asset(q.prompt)} alt={config.prompt === 'flag' ? 'Flag to identify' : 'Bird to identify'} />
    {#if photoMeta}<small class="credit">{photoMeta.credit} · {photoMeta.licence}</small>{/if}
  {:else}
    <p class="text">{q.prompt}</p>
  {/if}
  <p class="ask">{config.answer === 'capital' ? 'What is the capital?' : config.prompt === 'photo' ? 'Which bird is this?' : 'Which country is this?'}</p>
</div>

<div class={["options", { grid: q.options.every((o) => o.length <= 16) }]}>
  {#each q.options as opt, i}
    <button
      class={['btn', { good: picked !== null && i === q.answerIndex, bad: picked === i && i !== q.answerIndex }]}
      disabled={picked !== null && i !== q.answerIndex && i !== picked}
      onclick={() => pick(i)}>{opt}</button>
  {/each}
</div>

<style>
  .prompt { display: flex; flex-direction: column; align-items: center; gap: var(--space-4); margin-top: var(--space-3); padding: var(--space-6) var(--space-5); border-radius: 20px; }
  .flag { width: min(270px, 70vw); aspect-ratio: 4 / 3; object-fit: cover; border-radius: 8px; box-shadow: var(--shadow-prompt); }
  .photo { width: 100%; max-height: 42vh; object-fit: cover; border-radius: var(--radius); }
  .credit { color: var(--muted); font-size: 11px; align-self: flex-end; }
  .text { font: 700 30px var(--font-display); margin: 0; text-align: center; }
  .ask { font: 700 20px var(--font-display); margin: 0; text-align: center; }
  .photo + .credit + .ask, .photo + .ask { font-size: 18px; }
  .options { display: flex; flex-direction: column; gap: var(--space-3); margin-top: auto; }
  .options.grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .options.grid .btn { min-height: 72px; }
  .btn:disabled { opacity: .5; }
</style>
