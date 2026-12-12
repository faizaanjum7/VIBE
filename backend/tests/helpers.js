import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { pool } from '../src/config/db.js';
import { env } from '../src/config/env.js';

let sequence = 0;

function nextSeq() {
  sequence += 1;
  return sequence;
}

/**
 * Sign a JWT for a user record in tests.
 * @param {{ id: number | string, email: string, role: string }} user
 * @returns {string}
 */
export function signTestToken(user) {
  return jwt.sign(
    {
      sub: String(user.id),
      email: user.email,
      role: user.role,
    },
    env.JWT_SECRET,
    { expiresIn: env.JWT_EXPIRES_IN }
  );
}

/**
 * Insert a user directly into the test database and return user, raw password, and JWT.
 * @param {object} [overrides]
 */
export async function createUser(overrides = {}) {
  const n = nextSeq();
  const password = overrides.password ?? 'Password123!';
  const name = overrides.name ?? `Test User ${n}`;
  const email = overrides.email ?? `user${n}@example.com`;
  const role = overrides.role ?? 'user';

  const hashedPassword = await bcrypt.hash(password, 4);
  const { rows } = await pool.query(
    `INSERT INTO users (name, email, password, role)
     VALUES ($1, $2, $3, $4)
     RETURNING id, name, email, role, created_at`,
    [name, email.toLowerCase(), hashedPassword, role]
  );

  const user = rows[0];
  return {
    user,
    password,
    token: signTestToken(user),
  };
}

/**
 * Insert an admin user directly into the test database.
 * @param {object} [overrides]
 */
export async function createAdmin(overrides = {}) {
  const n = nextSeq();
  return createUser({
    name: `Admin User ${n}`,
    email: `admin${n}@example.com`,
    role: 'admin',
    ...overrides,
  });
}

/**
 * Insert an event directly into the test database.
 * @param {object} [overrides]
 */
export async function createEvent(overrides = {}) {
  const n = nextSeq();
  const totalSeats = overrides.total_seats ?? 100;
  const availableSeats = overrides.available_seats ?? totalSeats;
  const futureDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

  const { rows } = await pool.query(
    `INSERT INTO events (
       event_code, name, category, description, venue, event_date, total_seats, available_seats, price
     )
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
     RETURNING *`,
    [
      overrides.event_code ?? `EVT-${n}-${Date.now()}`,
      overrides.name ?? `Test Event ${n}`,
      overrides.category ?? 'Concert',
      overrides.description ?? 'Test event description',
      overrides.venue ?? 'Main Arena',
      overrides.event_date ?? futureDate,
      totalSeats,
      availableSeats,
      overrides.price ?? 50.0,
    ]
  );

  return rows[0];
}

/**
 * Insert a booking directly into the test database.
 * @param {object} params
 */
export async function createBooking({
  userId,
  eventId,
  tickets = 1,
  totalPrice = 50.0,
  status = 'confirmed',
}) {
  const { rows } = await pool.query(
    `INSERT INTO bookings (user_id, event_id, tickets, total_price, status)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING *`,
    [userId, eventId, tickets, totalPrice, status]
  );

  return rows[0];
}
