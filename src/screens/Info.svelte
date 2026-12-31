<script lang="ts">
  let { page }: { page: 'privacy' | 'countries' } = $props()
  const HELP = 'https://github.com/DylSherry/quick-study/issues'
</script>

<section class="screen scroll">
  <div class="bar-top"><a class="round" href="#/settings" aria-label="Back"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg></a><h1>{page === 'privacy' ? 'Privacy' : 'Countries and capitals'}</h1></div>
  {#if page === 'privacy'}
    <div class="card"><h2>What the app keeps</h2><p>Your answers, medals and settings, on this device only. There are no accounts, no ads and no tracking, and your answers are never sent anywhere.</p></div>
    <div class="card"><h2>Loading the app</h2><p>The app is hosted on GitHub Pages. Like any web host, GitHub sees the internet address of whoever loads or updates it. <a href="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement" target="_blank" rel="noopener">GitHub's privacy statement</a></p></div>
    <div class="card"><h2>Backups</h2><p>A backup is a file you save yourself. It holds your progress, and it goes only where you put it.</p></div>
    <div class="card"><h2>Deleting it all</h2><p>Settings, then Start over. Removing the app's data in your browser does the same.</p></div>
    <div class="card"><h2>Questions</h2><p><a href={HELP} target="_blank" rel="noopener">Ask on the project page</a>. Anyone can read what you write there.</p></div>
  {:else}
    <div class="card"><h2>Which countries</h2><p>All 193 members of the United Nations, its two observers (Palestine and Vatican City), and Kosovo and Taiwan, which govern themselves but aren't members. That makes 197.</p></div>
    <div class="card"><h2>Borders</h2><p>They come from Natural Earth, which draws who controls the ground rather than who claims it. Including a place or a border isn't taking a side.</p></div>
    <div class="card"><h2>Capitals</h2><p>The one each country names, even where the government works from another city or others disagree. South Africa, Bolivia, Israel and others have a note on their page.</p></div>
    <div class="card"><h2>Continents</h2><p>Each country is in one, though some, such as Turkey and Russia, stretch over two.</p></div>
    <div class="card"><h2>Seen a mistake?</h2><p><a href={HELP} target="_blank" rel="noopener">Tell me on the project page</a></p></div>
  {/if}
</section>

<style>
  .round { color: var(--text); }
  h2 { font-size: 1.0625rem; }
  p { font-size: 1rem; line-height: 1.45; margin-top: 5px; }
  p a { font-weight: 600; }
</style>
