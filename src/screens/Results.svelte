<script lang="ts">
  export type Miss = { label: string; image: string | null; correct: string; given: string }
  let { score, total, misses, onAgain, onBack }: { score: number; total: number; misses: Miss[]; onAgain: () => void; onBack: () => void } = $props()
</script>

<section class="screen">
  <h1 class="score">{score} / {total}</h1>
  <p class="muted">{score === total ? 'Perfect round.' : misses.length === 1 ? '1 to review' : `${misses.length} to review`}</p>

  {#if misses.length}
    <ul class="misses">
      {#each misses as m}
        <li class="card miss">
          {#if m.image}<img src={m.image} alt="" class="thumb" />{/if}
          <div class="miss-text">
            {#if m.label}<span class="label">{m.label}</span>{/if}
            <span class="correct">{m.correct}</span>
            <span class="given">You said <s>{m.given}</s></span>
          </div>
        </li>
      {/each}
    </ul>
  {/if}

  <div class="actions">
    <button class="btn primary" onclick={onAgain}>Play again</button>
    <button class="btn" onclick={onBack}>Back</button>
  </div>
</section>

<style>
  .score { font-size: 52px; font-weight: 700; margin: var(--space-5) 0 0; text-align: center; }
  .muted { text-align: center; color: var(--muted); margin: 0; }
  .misses { list-style: none; padding: 0; margin: var(--space-4) 0; display: flex; flex-direction: column; gap: var(--space-2); }
  .miss { display: flex; gap: var(--space-3); align-items: center; }
  .thumb { width: 64px; height: 44px; object-fit: cover; border-radius: 6px; }
  .miss-text { display: flex; flex-direction: column; gap: 2px; }
  .label { font-size: 13px; color: var(--muted); }
  .correct { font-weight: 700; color: var(--good); }
  .given { font-size: 13px; color: var(--muted); }
  .actions { display: flex; flex-direction: column; gap: var(--space-2); margin-top: auto; }
</style>
