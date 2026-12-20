export type Settings = { theme: 'light' | 'dark' | 'system'; timer: boolean }
const KEY = 'study.settings.v1'
const DEFAULTS: Settings = { theme: 'system', timer: false }

function load(): Settings {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? '{}')
    return {
      theme: ['light', 'dark', 'system'].includes(s.theme) ? s.theme : DEFAULTS.theme,
      timer: typeof s.timer === 'boolean' ? s.timer : DEFAULTS.timer,
    }
  } catch {
    return { ...DEFAULTS }
  }
}

export const settings = $state(load())

export function saveSettings() {
  try { localStorage.setItem(KEY, JSON.stringify(settings)) } catch { /* ignore */ }
  applyTheme()
}

export function applyTheme() {
  const dark = settings.theme === 'dark' || (settings.theme === 'system' && matchMedia('(prefers-color-scheme: dark)').matches)
  document.documentElement.dataset.theme = dark ? 'dark' : 'light'
}
