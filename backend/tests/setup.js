import { beforeAll, beforeEach, afterAll } from 'vitest';
import { pool } from '../src/config/db.js';
import { env } from '../src/config/env.js';
import { runMigrations } from '../db/migrate.js';

/**
 * Truncate all application tables and reset identity sequences.
 */
export async function truncateAllTables() {
  if (env.NODE_ENV !== 'test') {
    throw new Error('Refusing to truncate database outside NODE_ENV=test');
  }
  await pool.query(
    'TRUNCATE TABLE bookings, events, users RESTART IDENTITY CASCADE'
  );
}

beforeAll(async () => {
  if (env.NODE_ENV !== 'test') {
    throw new Error('Integration tests must run with NODE_ENV=test');
  }
  await runMigrations();
});

beforeEach(async () => {
  await truncateAllTables();
});

afterAll(async () => {
  await pool.end();
});
