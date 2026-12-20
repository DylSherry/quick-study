<script lang="ts">
  import { getAllTopics, quizModes, type LoadedTopic } from '../lib/topicStore'
  import { topicMastery, progress } from '../lib/progress.svelte'
  import { isFading } from '../core/mastery'
  import { go } from '../lib/router.svelte'
  import { pct } from '../lib/format'
  import TopicIcon from '../lib/TopicIcon.svelte'

  const topicsP = getAllTopics()

  /** Fading items across all topics, and the quiz mode with the most of them. */
  function fading(topics: LoadedTopic[]) {
    const now = Date.now()
    let total = 0, best = { n: 0, href: '' }
    for (const t of topics) for (const m of quizModes(t.manifest)) {
      const n = t.items.filter((i) => { const p = progress.data[`${t.manifest.id}/${m.id}/${i.id}`]; return p && isFading(p, now) }).length
      total += n
      if (n > best.n) best = { n, href: `#/t/${t.manifest.id}/${m.id}` }
    }
    return { total, href: best.href }
  }
</script>

<section class="screen">
  <div class="topbar">
    <h1>Study</h1>
    <button class="icon-btn" aria-label="Settings" onclick={() => go('#/settings')}>
      <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/></svg>
    </button>
  </div>

  {#await topicsP}
    <p class="muted">Loading…</p>
  {:then topics}
    {@const f = fading(topics)}
    {#if f.total > 0}
      <a class="banner" href={f.href}>{f.total} {f.total === 1 ? 'thing is' : 'things are'} fading · Refresh now</a>
    {/if}
    {#each topics as t (t.manifest.id)}
      {@const m = topicMastery(t.manifest.id, quizModes(t.manifest).map((x) => x.id), t.items.map((i) => i.id))}
      <a class="card topic" href="#/t/{t.manifest.id}">
        <TopicIcon id={t.manifest.id} />
        <span class="mid">
          <span class="name">{t.manifest.name}</span>
          <span class="bar"><span style="width: {Math.round(m * 100)}%; background: var(--topic-{t.manifest.id}, var(--accent))"></span></span>
        </span>
        <span class="pct" style="color: var(--topic-{t.manifest.id}, var(--accent))">{pct(m)}</span>
      </a>
    {/each}
  {:catch}
    <p class="muted">Couldn't load topics. Check your connection and reopen the app.</p>
  {/await}
</section>

<style>
  .topic { text-decoration: none; color: inherit; display: flex; gap: var(--space-4); align-items: center; padding: 20px; }
  .mid { flex: 1; display: flex; flex-direction: column; gap: var(--space-2); }
  .bar { display: block; }
  .name { font: 700 19px var(--font-display); }
  .pct { font: 700 20px var(--font-display); }
</style>
