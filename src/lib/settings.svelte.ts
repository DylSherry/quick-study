export type Settings = { theme: 'light' | 'dark' | 'system'; timer: boolean; sound: boolean; buzz: boolean; intro: boolean }
const KEY = 'study.settings.v1'
const DEFAULTS: Settings = { theme: 'system', timer: false, sound: false, buzz: true, intro: true }

function load(): Settings {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? '{}')
    return {
      theme: ['light', 'dark', 'system'].includes(s.theme) ? s.theme : DEFAULTS.theme,
      timer: typeof s.timer === 'boolean' ? s.timer : DEFAULTS.timer,
      sound: typeof s.sound === 'boolean' ? s.sound : DEFAULTS.sound,
      buzz: typeof s.buzz === 'boolean' ? s.buzz : DEFAULTS.buzz,
      intro: typeof s.intro === 'boolean' ? s.intro : DEFAULTS.intro,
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

const night = matchMedia('(prefers-color-scheme: dark)')
export const isDark = (theme: Settings['theme']) => theme === 'dark' || (theme === 'system' && night.matches)

export function applyTheme() {
  const dark = isDark(settings.theme)
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#0d1117' : '#f4f5f9')
  document.documentElement.dataset.theme = dark ? 'dark' : 'light'
}
