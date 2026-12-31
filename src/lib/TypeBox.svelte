<script lang="ts">
  import { onMount } from 'svelte'
  let { what = 'country', value = $bindable(''), state, shake, onType, onEnter, onSkip }: { what?: string; value: string; state: '' | 'ok' | 'no'; shake: number; onType: () => void; onEnter: () => void; onSkip: () => void } = $props()
  let input: HTMLInputElement
  onMount(() => input.focus({ preventScroll: true }))
</script>

<form onsubmit={(e) => { e.preventDefault(); onEnter() }}>
  <input bind:this={input} bind:value oninput={onType} class={[state, { shake: shake % 2 === 1, shake2: shake > 0 && shake % 2 === 0 }]} aria-label="Type the {what}" placeholder="Type the {what}" type="text" autocomplete="off" autocorrect="off" autocapitalize="words" spellcheck="false" enterkeyhint="done" />
  {#if state === ''}
    {#if value.trim()}<button class="go" aria-label="Check"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.500l4.500 4.500L19 7.500" /></svg></button>
    {:else}<button class="skip" type="button" onclick={onSkip}>Don't know</button>{/if}
  {/if}
</form>

<style>
  form { position: relative; flex: none; }
  input { width: 100%; height: 64px; border-radius: 32px; border: 2px solid transparent; background: var(--surface); box-shadow: var(--shadow); color: var(--text); font: 600 1.1875rem var(--font); padding: 0 132px 0 24px; outline: none; }
  input:focus { border-color: var(--accent); }
  input::placeholder { color: var(--muted); font-weight: 400; }
  .ok { border-color: var(--good) !important; background: var(--good-soft); color: var(--good-text); }
  .no { border-color: var(--bad) !important; background: var(--bad-soft); color: var(--bad-text); }
  button { position: absolute; right: 8px; top: 8px; height: 48px; border-radius: 24px; font: 600 0.9375rem var(--font); }
  .skip { padding: 0 16px; background: var(--soft); color: var(--text); }
  .go { width: 48px; background: var(--accent); color: var(--on-accent); display: grid; place-items: center; }
  .go .ic { stroke-width: 3; }
  .shake { animation: shake .3s; }
  .shake2 { animation: shake2 .3s; }
  @keyframes shake2 { 25% { transform: translateX(-7px); } 60% { transform: translateX(6px); } 85% { transform: translateX(-3px); } }
  @keyframes shake { 25% { transform: translateX(-7px); } 60% { transform: translateX(6px); } 85% { transform: translateX(-3px); } }
</style>
