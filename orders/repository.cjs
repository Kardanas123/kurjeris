// DB prieiga užsakymų sistemai. Visi rašymai – „best-effort": jei lentelė dar
// nesukurta ar DB nepasiekiama, žaidimas nesustabdomas (autoritetinga būsena – atmintyje).
module.exports = function createRepository({db, warn = () => {}}) {
  async function safe(fn, fallback = null) {
    if (!db) return fallback
    try { return await fn() } catch (err) { warn(err); return fallback }
  }

  const ts = ms => new Date(ms).toISOString()

  return {
    created: order => safe(() => db.query(`
      INSERT INTO kurjeris.orders
        (id, status, venue_id, pickup_x, pickup_y, dropoff_x, dropoff_y,
         route_meters, base_reward_cents, reward_cents, created_at, expires_at)
      VALUES ($1,'AVAILABLE',$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
      ON CONFLICT (id) DO NOTHING`, [
      order.id, order.pickup.venueId, order.pickup.x, order.pickup.y,
      order.dropoff.x, order.dropoff.y, order.routeMeters, order.baseCents,
      order.rewardCents, ts(order.createdAt), ts(order.expiresAt)])),

    accepted: order => safe(() => db.query(
      `UPDATE kurjeris.orders SET status='ACCEPTED', player_id=$2, accepted_at=$3, reward_cents=$4 WHERE id=$1`,
      [order.id, order.playerId, ts(order.acceptedAt), order.rewardCents])),

    pickedUp: order => safe(() => db.query(
      `UPDATE kurjeris.orders SET status='PICKED_UP', picked_up_at=$2 WHERE id=$1`,
      [order.id, ts(order.pickedUpAt)])),

    delivered: order => safe(() => db.query(
      `UPDATE kurjeris.orders SET status='DELIVERED', delivered_at=$2 WHERE id=$1`,
      [order.id, ts(order.deliveredAt)])),

    expired: order => safe(() => db.query(
      `UPDATE kurjeris.orders SET status='EXPIRED' WHERE id=$1`, [order.id])),

    cancelled: order => safe(() => db.query(
      `UPDATE kurjeris.orders SET status='CANCELLED', cancelled_at=$2, cancel_reason=$3 WHERE id=$1`,
      [order.id, ts(order.cancelledAt), order.cancelReason])),

    returned: order => safe(() => db.query(
      `UPDATE kurjeris.orders SET status='AVAILABLE', player_id=NULL, accepted_at=NULL, reward_cents=$2 WHERE id=$1`,
      [order.id, order.rewardCents])),

    // Atlygio įskaitymas: viena atominė DB operacija. Idempotenciją užtikrina
    // atminties būsenų mašina (deliver tik iš PICKED_UP, vieną kartą).
    credit: async (playerId, rewardCents) => {
      if (!db) return null
      const {rows} = await db.query(
        `UPDATE kurjeris.players SET balance_cents = balance_cents + $2 WHERE id = $1 RETURNING balance_cents`,
        [playerId, rewardCents])
      return rows[0] ? Number(rows[0].balance_cents) : null
    }
  }
}
