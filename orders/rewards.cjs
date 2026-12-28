// Atlygio skaičiavimas. Visi pinigai – sveikieji centai.
// Grynos funkcijos, testuojamos be serverio ir DB.

// Eskalacijos koeficientas pagal užsakymo amžių (tiesinė interpoliacija).
function escalationFactor(ageMs, table) {
  if (!(ageMs > 0)) return table[0][1]
  for (let i = 1; i < table.length; i++) {
    const [t1, f1] = table[i - 1], [t2, f2] = table[i]
    if (ageMs <= t2) {
      const k = (ageMs - t1) / (t2 - t1)
      return f1 + (f2 - f1) * k
    }
  }
  return table[table.length - 1][1]
}

// Bazinis atlygis: 2,50 € + 0,80 € už maršruto kilometrą.
function baseRewardCents(routeMeters, config) {
  return config.baseCents + Math.round(routeMeters / 1000 * config.perKmCents)
}

// Galutinis atlygis su eskalacija ir (ateityje) papildomais koeficientais.
function rewardCents(baseCents, ageMs, config, multipliers = config.multipliers) {
  const factor = (multipliers.weather || 1) * (multipliers.demand || 1) * (multipliers.tip || 1)
  return Math.max(0, Math.round(baseCents * escalationFactor(ageMs, config.escalation) * factor))
}

module.exports = {escalationFactor, baseRewardCents, rewardCents}
