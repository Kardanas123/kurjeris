// Kurjerių užsakymų sistemos balanso konfigūracija.
// Tai vienintelė vieta, kur keičiami visi užsakymų parametrai.
module.exports = {
  // Užsakymų generavimas pagal prisijungusių žaidėjų skaičių.
  // [minŽaidėjų, maxŽaidėjų, maksLaisvų, minIntervalasMs, maxIntervalasMs]
  // 0 žaidėjų – negeneruojama (limit 0).
  tiers: [
    [0, 0, 0, 0, 0],
    [1, 1, 2, 30000, 60000],
    [2, 2, 3, 25000, 45000],
    [3, 5, 4, 15000, 35000],
    [6, 10, 6, 10000, 25000],
    [11, 15, 8, 8000, 18000],
    [16, 20, 12, 5000, 15000],
    [21, 32, 16, 4000, 10000]
  ],
  // Pirmam žaidėjui prisijungus užsakymas atsiranda per 5–10 s.
  firstOrderDelay: [5000, 10000],
  // Laisvo užsakymo galiojimas.
  expiryMs: 180000,
  // Nepaimto užsakymo atlygio eskalacija: [amžiusMs, koeficientas].
  // Tarp taškų koeficientas interpoliuojamas tiesiškai.
  escalation: [[0, 1], [30000, 1.1], [60000, 1.2], [90000, 1.3], [120000, 1.5], [150000, 1.6]],
  // Atlygis centais: bazė + už maršruto kilometrą.
  baseCents: 250,
  perKmCents: 80,
  // Maršruto ilgio ribos generuojant užsakymą (metrais).
  minRouteMeters: 400,
  maxRouteMeters: 9000,
  // Koeficientai, rezervuoti ateičiai (oras, paklausa, arbatpinigiai).
  multipliers: {weather: 1, demand: 1, tip: 1},
  // Atsijungus žaidėjui užsakymas rezervuojamas šiam laikui.
  reservationMs: 60000,
  // Priartėjimo prie taško spindulys ir sustojimo greitis.
  arrivalRadius: 18,
  stopSpeed: 1.5,
  // Serverio tikrinimo ciklas.
  tickMs: 1000,
  // Apsauga nuo piktnaudžiavimo (rezervavimas + atšaukimas).
  abuseWindowMs: 300000,
  abuseMaxCancels: 3,
  abuseCooldownMs: 60000
}
