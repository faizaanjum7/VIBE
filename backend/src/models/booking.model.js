import { pool } from '../config/db.js';

/**
 * Normalize numeric PostgreSQL fields on a booking row.
 * @param {object | undefined} row
 */
function formatBooking(row) {
  if (!row) return null;
  const formatted = {
    ...row,
    id: Number(row.id),
    user_id: Number(row.user_id),
    event_id: Number(row.event_id),
    tickets: Number(row.tickets),
    total_price: Number(row.total_price),
  };
  if (row.event_price !== undefined) {
    formatted.event_price = Number(row.event_price);
  }
  return formatted;
}

/**
 * Insert a confirmed booking record.
 * @param {{ userId: number, eventId: number, tickets: number, totalPrice: number }} params
 * @param {import('pg').Pool | import('pg').PoolClient} [db=pool]
 */
export async function create(
  { userId, eventId, tickets, totalPrice },
  db = pool
) {
  const { rows } = await db.query(
    `INSERT INTO bookings (user_id, event_id, tickets, total_price, status)
     VALUES ($1, $2, $3, $4, 'confirmed')
     RETURNING *`,
    [userId, eventId, tickets, totalPrice]
  );
  return formatBooking(rows[0]);
}

/**
 * Fetch all bookings for a user joined with event details, newest first.
 * @param {number | string} userId
 * @param {import('pg').Pool | import('pg').PoolClient} [db=pool]
 */
export async function findByUserId(userId, db = pool) {
  const { rows } = await db.query(
    `SELECT b.*,
            e.event_code,
            e.name AS event_name,
            e.category,
            e.venue,
            e.event_date,
            e.price AS event_price
     FROM bookings b
     JOIN events e ON e.id = b.event_id
     WHERE b.user_id = $1
     ORDER BY b.booked_at DESC, b.id DESC`,
    [userId]
  );
  return rows.map(formatBooking);
}

/**
 * Lock a booking row and its associated event row for transactional cancellation.
 * @param {number | string} id
 * @param {import('pg').PoolClient} client
 */
export async function findByIdWithEventForUpdate(id, client) {
  const { rows } = await client.query(
    `SELECT b.*,
            e.event_date
     FROM bookings b
     JOIN events e ON e.id = b.event_id
     WHERE b.id = $1
     FOR UPDATE OF b, e`,
    [id]
  );
  return formatBooking(rows[0]);
}

/**
 * Mark a booking as cancelled.
 * @param {number | string} id
 * @param {import('pg').Pool | import('pg').PoolClient} [db=pool]
 */
export async function markCancelled(id, db = pool) {
  const { rows } = await db.query(
    `UPDATE bookings
     SET status = 'cancelled'
     WHERE id = $1
     RETURNING *`,
    [id]
  );
  return formatBooking(rows[0]);
}
