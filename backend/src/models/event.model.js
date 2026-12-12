import { pool } from '../config/db.js';

const UPDATABLE_COLUMNS = new Set([
  'event_code',
  'name',
  'category',
  'description',
  'venue',
  'event_date',
  'total_seats',
  'available_seats',
  'price',
]);

/**
 * Normalize numeric PostgreSQL types on an event row.
 * @param {object | undefined} row
 */
function formatEvent(row) {
  if (!row) return null;
  return {
    ...row,
    id: Number(row.id),
    total_seats: Number(row.total_seats),
    available_seats: Number(row.available_seats),
    price: Number(row.price),
  };
}

/**
 * Find an event by primary key.
 * @param {number | string} id
 */
export async function findById(id) {
  const { rows } = await pool.query('SELECT * FROM events WHERE id = $1', [id]);
  return formatEvent(rows[0]);
}

/**
 * Find an event by unique event_code.
 * @param {string} eventCode
 */
export async function findByEventCode(eventCode) {
  const { rows } = await pool.query(
    'SELECT * FROM events WHERE event_code = $1',
    [eventCode]
  );
  return formatEvent(rows[0]);
}

/**
 * List upcoming events ordered chronologically.
 */
export async function findUpcoming() {
  const { rows } = await pool.query(
    `SELECT * FROM events
     WHERE event_date > NOW()
     ORDER BY event_date ASC, id ASC`
  );
  return rows.map(formatEvent);
}

/**
 * Search upcoming events using optional filters.
 * @param {object} filters
 */
export async function searchUpcoming(filters) {
  const conditions = ['event_date > NOW()'];
  const params = [];

  const filterSpecs = [
    { value: filters.name, clause: (p) => `name ILIKE ${p}`, map: (v) => `%${v}%` },
    { value: filters.venue, clause: (p) => `venue ILIKE ${p}`, map: (v) => `%${v}%` },
    { value: filters.category, clause: (p) => `LOWER(category) = LOWER(${p})`, map: (v) => v },
    { value: filters.startDate, clause: (p) => `event_date >= ${p}`, map: (v) => v },
    { value: filters.endDate, clause: (p) => `event_date <= ${p}`, map: (v) => v },
    { value: filters.minPrice, clause: (p) => `price >= ${p}`, map: (v) => v },
    { value: filters.maxPrice, clause: (p) => `price <= ${p}`, map: (v) => v },
  ];

  for (const spec of filterSpecs) {
    if (spec.value !== undefined) {
      params.push(spec.map(spec.value));
      conditions.push(spec.clause(`$${params.length}`));
    }
  }

  const sql = `
    SELECT * FROM events
    WHERE ${conditions.join(' AND ')}
    ORDER BY event_date ASC, id ASC
  `;
  const { rows } = await pool.query(sql, params);
  return rows.map(formatEvent);
}

/**
 * Insert a new event row.
 * @param {object} data
 */
export async function create({
  event_code,
  name,
  category,
  description,
  venue,
  event_date,
  total_seats,
  available_seats,
  price,
}) {
  const { rows } = await pool.query(
    `INSERT INTO events (
       event_code, name, category, description, venue, event_date, total_seats, available_seats, price
     )
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
     RETURNING *`,
    [
      event_code,
      name,
      category,
      description,
      venue,
      event_date,
      total_seats,
      available_seats,
      price,
    ]
  );
  return formatEvent(rows[0]);
}

/**
 * Update allowed columns on an existing event row.
 * @param {number | string} id
 * @param {Record<string, unknown>} fields
 */
export async function updateById(id, fields) {
  const entries = Object.entries(fields).filter(
    ([key, value]) => UPDATABLE_COLUMNS.has(key) && value !== undefined
  );
  if (entries.length === 0) {
    return findById(id);
  }

  const assignments = entries.map(([key], idx) => `${key} = $${idx + 1}`);
  const params = entries.map(([, value]) => value);
  params.push(id);

  const { rows } = await pool.query(
    `UPDATE events
     SET ${assignments.join(', ')}
     WHERE id = $${params.length}
     RETURNING *`,
    params
  );
  return formatEvent(rows[0]);
}

/**
 * Delete an event by id.
 * @param {number | string} id
 */
export async function deleteById(id) {
  const { rows } = await pool.query(
    'DELETE FROM events WHERE id = $1 RETURNING id',
    [id]
  );
  return rows[0] ? Number(rows[0].id) : null;
}

/**
 * Lock an event row inside an active transaction using FOR UPDATE.
 * @param {number | string} id
 * @param {import('pg').PoolClient} client
 */
export async function findByIdForUpdate(id, client) {
  const { rows } = await client.query(
    'SELECT * FROM events WHERE id = $1 FOR UPDATE',
    [id]
  );
  return formatEvent(rows[0]);
}

/**
 * Adjust available_seats by delta (positive or negative) inside a transaction.
 * @param {number | string} id
 * @param {number} delta
 * @param {import('pg').Pool | import('pg').PoolClient} [db=pool]
 */
export async function adjustAvailableSeats(id, delta, db = pool) {
  const { rows } = await db.query(
    `UPDATE events
     SET available_seats = available_seats + $2
     WHERE id = $1
     RETURNING *`,
    [id, delta]
  );
  return formatEvent(rows[0]);
}

/**
 * Increment both total_seats and available_seats by seats.
 * @param {number | string} id
 * @param {number} seats
 * @param {import('pg').Pool | import('pg').PoolClient} [db=pool]
 */
export async function addSeats(id, seats, db = pool) {
  const { rows } = await db.query(
    `UPDATE events
     SET total_seats = total_seats + $2,
         available_seats = available_seats + $2
     WHERE id = $1
     RETURNING *`,
    [id, seats]
  );
  return formatEvent(rows[0]);
}
