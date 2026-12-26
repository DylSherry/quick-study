/** A population you can take in at a glance: 1.4 billion, 41 million, 5.2 million, 640,000, 800. */
export function people(n: number): string {
  const short = (x: number) => (x < 9.95 ? x.toFixed(1).replace(/\.0$/, '') : String(Math.round(x)))
  if (n >= 999.5e6) return `${(n / 1e9).toFixed(1).replace(/\.0$/, '')} billion`
  if (n >= 999_500) return `${short(n / 1e6)} million`
  const step = n >= 100_000 ? 10_000 : n >= 10_000 ? 1000 : 100
  return (Math.round(n / step) * step).toLocaleString('en-US')
}
