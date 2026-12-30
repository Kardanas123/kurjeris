const {createHash, randomBytes} = require('node:crypto')
const {readFileSync} = require('node:fs')
const {isIP} = require('node:net')
const argon2 = require('argon2')
const {Pool} = require('pg')

const sessionAge = 30 * 24 * 60 * 60
const passwordOptions = {type: argon2.argon2id, memoryCost: 19456, timeCost: 2, parallelism: 1}
const sessionQuery = `
  SELECT s.token_hash, p.id, p.nickname, p.is_admin, p.balance_cents
  FROM kurjeris.sessions s JOIN kurjeris.players p ON p.id = s.player_id
  WHERE s.expires_at > now() AND NOT p.is_blocked`

function createPool(env) {
  const url = new URL(env.DATABASE_URL)
  if (!['postgres:', 'postgresql:'].includes(url.protocol)) throw new Error('Invalid DATABASE_URL protocol')
  const ssl = {rejectUnauthorized: true}
  if (env.DATABASE_CA_FILE) ssl.ca = readFileSync(env.DATABASE_CA_FILE, 'utf8')
  // Pass TLS options explicitly so URL query parameters cannot override them.
  return new Pool({
    host: url.hostname, port: Number(url.port || 5432),
    database: decodeURIComponent(url.pathname.slice(1)),
    user: decodeURIComponent(url.username), password: decodeURIComponent(url.password),
    ssl, max: 5, connectionTimeoutMillis: 5000, statement_timeout: 5000
  })
}

function publicPlayer(row) {
  return {id: row.id, nickname: row.nickname, isAdmin: row.is_admin, balanceCents: Number(row.balance_cents)}
}

function digest(token) {
  return createHash('sha256').update(token).digest('hex')
}

function error(status, message) {
  return Object.assign(new Error(message), {status})
}

async function credentials(req) {
  if (req.headers['content-type']?.split(';')[0] !== 'application/json') {
    throw error(415, 'Tikėtasi JSON užklausos.')
  }
  const chunks = []
  let size = 0
  // Drain excess input without buffering it, so the client can receive a 413.
  for await (const chunk of req) {
    size += chunk.length
    if (size <= 2048) chunks.push(chunk)
  }
  if (size > 2048) throw error(413, 'Užklausa per didelė.')
  let body
  try { body = JSON.parse(Buffer.concat(chunks).toString('utf8')) }
  catch { throw error(400, 'Netinkama užklausa.') }
  const nickname = typeof body?.nickname === 'string' ? body.nickname.trim().normalize('NFC') : ''
  if (!/^[\p{L}\p{N}_. -]{1,18}$/u.test(nickname)) {
    throw error(400, 'Slapyvardžiui naudok 1–18 raidžių, skaičių, tarpų arba . _ -')
  }
  const password = body.password
  if (typeof password !== 'string' || Buffer.byteLength(password) < 1 ||
      Buffer.byteLength(password) > 256) {
    throw error(400, 'Netinkamas slaptažodžio ilgis.')
  }
  return {nickname, key: nickname.toLowerCase().normalize('NFC'), password}
}

function createAccounts({env = process.env, db = createPool(env)} = {}) {
  const publicUrl = new URL(env.PUBLIC_ORIGIN || 'http://127.0.0.1:8787')
  const origin = publicUrl.origin
  const secure = publicUrl.protocol === 'https:'
  if (!secure && (publicUrl.protocol !== 'http:' ||
      !['localhost', '127.0.0.1', '[::1]'].includes(publicUrl.hostname))) {
    throw new Error('PUBLIC_ORIGIN must use HTTPS outside local development')
  }
  const cookie = secure ? '__Host-kurjeris_session' : 'kurjeris_session'
  const attempts = new Map()
  let working = 0
  let dummyHash
  db.on?.('error', err => console.error('PostgreSQL pool:', err.code || 'connection error'))

  function sessionKey(req) {
    const token = (req.headers.cookie || '').split(';').map(part => part.trim())
      .find(part => part.startsWith(cookie + '='))?.slice(cookie.length + 1)
    if (token && /^[A-Za-z0-9_-]{43}$/.test(token)) return digest(token)
    return null
  }

  function setCookie(res, token, age) {
    res.setHeader('Set-Cookie',
      `${cookie}=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${age}${secure ? '; Secure' : ''}`)
  }

  function send(res, status, body) {
    res.writeHead(status, {'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store'})
    res.end(JSON.stringify(body))
  }

  function throttle(key, limit) {
    const now = Date.now()
    if (attempts.size >= 4096) {
      for (const [id, entry] of attempts) if (entry.until <= now) attempts.delete(id)
    }
    let entry = attempts.get(key)
    if (!entry || entry.until <= now) {
      if (!entry && attempts.size >= 4096) throw error(429, 'Bandyk vėliau.')
      entry = {count: 0, until: now + 60_000}
      attempts.set(key, entry)
    }
    if (++entry.count > limit) throw error(429, 'Per daug bandymų. Palauk minutę.')
  }

  async function activeSessions(keys) {
    if (!keys.length) return new Map()
    const {rows} = await db.query(sessionQuery + ' AND s.token_hash = ANY($1::text[])', [keys])
    return new Map(rows.map(row => [row.token_hash, publicPlayer(row)]))
  }

  async function authenticate(req) {
    const key = sessionKey(req)
    if (!key) return null
    const player = (await activeSessions([key])).get(key)
    return player ? {key, player} : null
  }

  async function route(req, res, path, disconnect) {
    try {
      if (path === '/api/me' && req.method === 'GET') {
        const session = await authenticate(req)
        if (!session) throw error(401, 'Prisijunk iš naujo.')
        return send(res, 200, session.player)
      }
      if (!['/api/register', '/api/login', '/api/logout'].includes(path)) {
        throw error(404, 'Nerasta.')
      }
      if (req.method !== 'POST' || req.headers.origin !== origin) {
        throw error(403, 'Užklausa neleidžiama.')
      }
      const oldKey = sessionKey(req)
      if (path === '/api/logout') {
        if (oldKey) await db.query('DELETE FROM kurjeris.sessions WHERE token_hash = $1', [oldKey])
        setCookie(res, '', 0)
        disconnect(oldKey)
        return send(res, 200, {})
      }
      const forwarded = req.headers['x-real-ip']
      const ip = env.TRUST_PROXY === '1' && typeof forwarded === 'string' && isIP(forwarded)
        ? forwarded : req.socket.remoteAddress
      throttle('ip:' + ip, 30)
      const {nickname, key, password} = await credentials(req)
      throttle(`login:${ip}:${key}`, 8)
      if (path === '/api/register' && [...password].length < 8) {
        throw error(400, 'Slaptažodžiui naudok bent 8 simbolius.')
      }
      if (working >= 4) throw error(429, 'Serveris užimtas. Bandyk vėliau.')
      working++
      let row
      const token = randomBytes(32).toString('base64url')
      const tokenHash = digest(token)
      try {
        if (path === '/api/register') {
          const hash = await argon2.hash(password, passwordOptions)
          const created = await db.query(`
            WITH player AS (
              INSERT INTO kurjeris.players (nickname, nickname_key, password_hash)
              VALUES ($1, $2, $3) ON CONFLICT (nickname_key) DO NOTHING
              RETURNING id, nickname, is_admin, balance_cents
            ), session AS (
              INSERT INTO kurjeris.sessions (token_hash, player_id, expires_at)
              SELECT $4, id, now() + $5 * interval '1 second' FROM player
            ), previous AS (
              DELETE FROM kurjeris.sessions WHERE token_hash = $6 AND EXISTS (SELECT 1 FROM player)
            )
            SELECT * FROM player`, [nickname, key, hash, tokenHash, sessionAge, oldKey])
          row = created.rows[0]
          if (!row) throw error(409, 'Šis slapyvardis jau užimtas.')
        } else {
          const found = await db.query(`
            SELECT id, nickname, is_admin, password_hash, is_blocked
            FROM kurjeris.players WHERE nickname_key = $1`, [key])
          const player = found.rows[0]
          if (!player) dummyHash ||= argon2.hash(randomBytes(32), passwordOptions)
          const valid = await argon2.verify(player?.password_hash || await dummyHash, password)
          if (!valid || !player || player.is_blocked) {
            throw error(401, 'Netinkami prisijungimo duomenys arba paskyra užblokuota.')
          }
          const loggedIn = await db.query(`
            WITH player AS (
              SELECT id, nickname, is_admin, balance_cents FROM kurjeris.players WHERE id = $1 AND NOT is_blocked
            ), session AS (
              INSERT INTO kurjeris.sessions (token_hash, player_id, expires_at)
              SELECT $2, id, now() + $3 * interval '1 second' FROM player
            ), previous AS (
              DELETE FROM kurjeris.sessions WHERE token_hash = $4 AND EXISTS (SELECT 1 FROM player)
            )
            SELECT * FROM player`, [player.id, tokenHash, sessionAge, oldKey])
          row = loggedIn.rows[0]
          if (!row) throw error(401, 'Netinkami prisijungimo duomenys arba paskyra užblokuota.')
        }
      } finally {
        working--
      }
      disconnect(oldKey)
      setCookie(res, token, sessionAge)
      return send(res, path === '/api/register' ? 201 : 200, publicPlayer(row))
    } catch (err) {
      if (!err.status) console.error('Accounts:', err.code || 'request failed')
      return send(res, err.status || 503, {error: err.status ? err.message : 'Paskyros paslauga laikinai nepasiekiama.'})
    }
  }

  async function logAdminAction(key, action, details) {
    const {rowCount} = await db.query(`
      INSERT INTO kurjeris.admin_logs (player_id, action, details)
      SELECT id, $3, $2::jsonb FROM (${sessionQuery}
        AND s.token_hash = $1 AND p.is_admin) AS admin`, [key, JSON.stringify(details), action])
    return rowCount === 1
  }

  return {
    origin, route, authenticate, activeSessions, db,
    logPursuit: (key, details) => logAdminAction(key, 'police_chase_all', details),
    logWorldChange: (key, details) => logAdminAction(key, 'set_world', details),
    logVetraRequest: (key, details) => logAdminAction(key, 'request_vetra', details),
    cleanSessions: () => db.query('DELETE FROM kurjeris.sessions WHERE expires_at <= now()'),
    close: () => db.end()
  }
}

module.exports = createAccounts
