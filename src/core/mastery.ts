// Mastery model: strength (0..1) decays exponentially with time since last seen.
// Pure TS, no UI imports — portable to other languages.

export type ItemProgress = {
  strength: number
  stabilityDays: number
  lastSeen: number
  seen: number
  correct: number
}

export const MASTERY_CONFIG = {
  initialStabilityDays: 2,
  growth: 2.0,
  wrongPenalty: 0.5,
  correctGain: 0.5,
}

const DAY = 86_400_000

export const NEW_ITEM: ItemProgress = {
  strength: 0,
  stabilityDays: MASTERY_CONFIG.initialStabilityDays,
  lastSeen: 0,
  seen: 0,
  correct: 0,
}

export function currentMastery(p: ItemProgress, now: number): number {
  if (p.seen === 0) return 0
  const elapsedDays = Math.max(0, now - p.lastSeen) / DAY
  const m = p.strength * Math.exp(-elapsedDays / Math.max(p.stabilityDays, 0.01))
  return Number.isFinite(m) ? Math.min(1, Math.max(0, m)) : 0
}

export function recordAnswer(p: ItemProgress, correct: boolean, now: number): ItemProgress {
  const c = MASTERY_CONFIG
  // Start from the decayed value, so revising a faded item rebuilds it.
  const base = currentMastery(p, now)
  if (correct) {
    return {
      strength: Math.min(1, base + (1 - base) * c.correctGain),
      stabilityDays: p.seen === 0 ? c.initialStabilityDays : p.stabilityDays * c.growth,
      lastSeen: now,
      seen: p.seen + 1,
      correct: p.correct + 1,
    }
  }
  return {
    strength: Math.max(0, base * c.wrongPenalty),
    stabilityDays: Math.max(c.initialStabilityDays, p.stabilityDays / 2),
    lastSeen: now,
    seen: p.seen + 1,
    correct: p.correct,
  }
}

export function averageMastery(ps: ItemProgress[], now: number): number {
  if (ps.length === 0) return 0
  return ps.reduce((s, p) => s + currentMastery(p, now), 0) / ps.length
}

/** Learned once (answered correctly at least once) but now below half strength: time to revise. */
export function isFading(p: ItemProgress, now: number): boolean {
  return p.correct > 0 && currentMastery(p, now) < 0.5
}
