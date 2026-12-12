import path from 'path';
import { fileURLToPath } from 'url';
import bcrypt from 'bcryptjs';
import { env } from '../src/config/env.js';
import { pool } from '../src/config/db.js';

const DEFAULT_DEV_ADMIN_PASSWORD = 'Admin123!';
const SELECT_USER_BY_EMAIL_SQL =
  'SELECT id, name, email, role, created_at FROM users WHERE email = $1';
const INSERT_ADMIN_SQL = `
  INSERT INTO users (name, email, password, role)
  VALUES ($1, $2, $3, 'admin')
  ON CONFLICT (email) DO NOTHING
  RETURNING id, name, email, role, created_at
`;

/**
 * Validate and normalize admin seed inputs.
 * @param {object} input
 * @returns {{ name: string, email: string, password: string }}
 */
function resolveSeedInput({ name, email, password, nodeEnv }) {
  const normalizedName = String(name ?? '').trim();
  if (!normalizedName) {
    throw new Error('Admin name is required');
  }

  const normalizedEmail = String(email ?? '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    throw new Error('Valid admin email is required');
  }

  let resolvedPassword = password;
  if (resolvedPassword === undefined || resolvedPassword === '') {
    if (nodeEnv === 'production') {
      throw new Error('ADMIN_PASSWORD is required in production');
    }
    resolvedPassword = DEFAULT_DEV_ADMIN_PASSWORD;
  }

  if (String(resolvedPassword).length < 6) {
    throw new Error('Admin password must be at least 6 characters');
  }

  return {
    name: normalizedName,
    email: normalizedEmail,
    password: String(resolvedPassword),
  };
}

/**
 * Find an existing user by normalized email and ensure its role is admin.
 * @param {{ query: Function }} db
 * @param {string} email
 * @returns {Promise<object | null>}
 */
async function findExistingAdmin(db, email) {
  const { rows } = await db.query(SELECT_USER_BY_EMAIL_SQL, [email]);
  if (rows.length === 0) {
    return null;
  }

  const existing = rows[0];
  if (existing.role !== 'admin') {
    throw new Error(
      `Cannot seed admin: user with email ${email} already exists with role '${existing.role}'`
    );
  }

  return existing;
}

/**
 * Idempotently seed an admin user into the users table.
 * @param {object} [options]
 * @returns {Promise<{ created: boolean, user: object }>}
 */
export async function seedAdmin({
  db = pool,
  name = env.ADMIN_NAME,
  email = env.ADMIN_EMAIL,
  password = env.ADMIN_PASSWORD,
  saltRounds = env.BCRYPT_ROUNDS,
  nodeEnv = env.NODE_ENV,
} = {}) {
  const resolved = resolveSeedInput({ name, email, password, nodeEnv });

  const existing = await findExistingAdmin(db, resolved.email);
  if (existing) {
    return { created: false, user: existing };
  }

  const hashedPassword = await bcrypt.hash(resolved.password, saltRounds);
  const { rows } = await db.query(INSERT_ADMIN_SQL, [
    resolved.name,
    resolved.email,
    hashedPassword,
  ]);

  if (rows.length > 0) {
    return { created: true, user: rows[0] };
  }

  // Handle concurrent seed execution where another process inserted first.
  const concurrentUser = await findExistingAdmin(db, resolved.email);
  return { created: false, user: concurrentUser };
}

const isMain =
  Boolean(process.argv[1]) &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isMain) {
  seedAdmin()
    .then(async ({ created, user }) => {
      const action = created ? 'Created admin user' : 'Admin user already exists';
      console.log(`${action}: ${user.email}`);
      await pool.end();
    })
    .catch(async (err) => {
      console.error('Admin seed failed:', err);
      await pool.end();
      process.exit(1);
    });
}
