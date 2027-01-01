// Užsakymų vietos: paėmimo vietos (restoranai/parduotuvės) ir pristatymo taškai.
// Duomenys generuojami npm run build:orders į server/orders/venues.json – lengva papildyti.
const data = require('./venues.json')

module.exports = {
  pickups: data.pickups,
  dropoffs: data.dropoffs
}
