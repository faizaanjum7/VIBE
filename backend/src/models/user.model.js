import { pool } from '../config/db.js';

/**
 * Find a user record (including hashed password) by email.
 * @param {string} email
 */
export async function findByEmail(email) {
  const { rows } = await pool.query(
    `SELECT id, name, email, password, role, created_at
     FROM users
     WHERE email = $1`,
    [email]
  );
  return rows[0] ?? null;
}

/**
 * Find a public user record (excluding password) by id.
 * @param {number | string} id
 */
export async function findById(id) {
  const { rows } = await pool.query(
    `SELECT id, name, email, role, created_at
     FROM users
     WHERE id = $1`,
    [id]
  );
  return rows[0] ?? null;
}

/**
 * Insert a new user row and return public user columns.
 * @param {{ name: string, email: string, password: string, role: string }} params
 */
export async function create({ name, email, password, role }) {
  const { rows } = await pool.query(
    `INSERT INTO users (name, email, password, role)
     VALUES ($1, $2, $3, $4)
     RETURNING id, name, email, role, created_at`,
    [name, email, password, role]
  );
  return rows[0];
}
