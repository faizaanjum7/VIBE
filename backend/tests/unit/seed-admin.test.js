import { describe, it, expect, vi } from 'vitest';
import bcrypt from 'bcryptjs';
import { seedAdmin } from '../../db/seed-admin.js';

describe('seedAdmin', () => {
  it('creates an admin user with a bcrypt-hashed password when none exists', async () => {
    const createdUser = {
      id: 1,
      name: 'Site Admin',
      email: 'admin@example.com',
      role: 'admin',
      created_at: '2026-12-12T00:00:00.000Z',
    };

    const db = {
      query: vi
        .fn()
        .mockResolvedValueOnce({ rows: [] })
        .mockResolvedValueOnce({ rows: [createdUser] }),
    };

    const result = await seedAdmin({
      db,
      name: '  Site Admin  ',
      email: '  Admin@Example.COM ',
      password: 'SecretPassword123',
      saltRounds: 4,
      nodeEnv: 'test',
    });

    expect(result).toEqual({
      created: true,
      user: createdUser,
    });
    expect(db.query).toHaveBeenCalledTimes(2);

    const [selectSql, selectParams] = db.query.mock.calls[0];
    expect(selectSql).toMatch(/SELECT/i);
    expect(selectParams).toEqual(['admin@example.com']);

    const [insertSql, insertParams] = db.query.mock.calls[1];
    expect(insertSql).toMatch(/INSERT INTO users/i);
    expect(insertSql).toMatch(/ON CONFLICT \(email\) DO NOTHING/i);
    expect(insertParams[0]).toBe('Site Admin');
    expect(insertParams[1]).toBe('admin@example.com');
    expect(insertParams[2]).not.toBe('SecretPassword123');
    expect(await bcrypt.compare('SecretPassword123', insertParams[2])).toBe(
      true
    );
  });

  it('is idempotent and returns existing admin without inserting again', async () => {
    const existingAdmin = {
      id: 1,
      name: 'Admin',
      email: 'admin@example.com',
      role: 'admin',
      created_at: '2026-12-12T00:00:00.000Z',
    };

    const db = {
      query: vi.fn().mockResolvedValueOnce({ rows: [existingAdmin] }),
    };

    const result = await seedAdmin({
      db,
      email: 'admin@example.com',
      password: 'SecretPassword123',
      saltRounds: 4,
      nodeEnv: 'test',
    });

    expect(result).toEqual({
      created: false,
      user: existingAdmin,
    });
    expect(db.query).toHaveBeenCalledTimes(1);
  });

  it('handles concurrent insert conflict gracefully by returning existing admin', async () => {
    const existingAdmin = {
      id: 1,
      name: 'Admin',
      email: 'admin@example.com',
      role: 'admin',
      created_at: '2026-12-12T00:00:00.000Z',
    };

    const db = {
      query: vi
        .fn()
        .mockResolvedValueOnce({ rows: [] })
        .mockResolvedValueOnce({ rows: [] })
        .mockResolvedValueOnce({ rows: [existingAdmin] }),
    };

    const result = await seedAdmin({
      db,
      name: 'Admin',
      email: 'admin@example.com',
      password: 'SecretPassword123',
      saltRounds: 4,
      nodeEnv: 'test',
    });

    expect(result).toEqual({
      created: false,
      user: existingAdmin,
    });
    expect(db.query).toHaveBeenCalledTimes(3);
  });

  it('throws when a non-admin user already exists with the target email', async () => {
    const db = {
      query: vi.fn().mockResolvedValueOnce({
        rows: [
          {
            id: 2,
            name: 'Regular User',
            email: 'admin@example.com',
            role: 'user',
          },
        ],
      }),
    };

    await expect(
      seedAdmin({
        db,
        email: 'admin@example.com',
        password: 'SecretPassword123',
        saltRounds: 4,
        nodeEnv: 'test',
      })
    ).rejects.toThrow(/role/i);
  });

  it('uses default dev/test password when ADMIN_PASSWORD is omitted outside production', async () => {
    const createdUser = {
      id: 1,
      name: 'Admin',
      email: 'admin@example.com',
      role: 'admin',
      created_at: '2026-12-12T00:00:00.000Z',
    };

    const db = {
      query: vi
        .fn()
        .mockResolvedValueOnce({ rows: [] })
        .mockResolvedValueOnce({ rows: [createdUser] }),
    };

    const result = await seedAdmin({
      db,
      name: 'Admin',
      email: 'admin@example.com',
      password: undefined,
      saltRounds: 4,
      nodeEnv: 'development',
    });

    expect(result.created).toBe(true);
    const hashed = db.query.mock.calls[1][1][2];
    expect(typeof hashed).toBe('string');
    expect(hashed.length).toBeGreaterThan(20);
  });

  it('throws when password is omitted in production', async () => {
    const db = { query: vi.fn() };

    await expect(
      seedAdmin({
        db,
        name: 'Admin',
        email: 'admin@example.com',
        password: undefined,
        nodeEnv: 'production',
      })
    ).rejects.toThrow(/ADMIN_PASSWORD/);
    expect(db.query).not.toHaveBeenCalled();
  });

  it('throws on invalid name, email, or short password', async () => {
    const db = { query: vi.fn() };

    await expect(
      seedAdmin({ db, name: '   ', email: 'admin@example.com', password: 'Password123' })
    ).rejects.toThrow(/name/i);

    await expect(
      seedAdmin({ db, name: 'Admin', email: 'invalid-email', password: 'Password123' })
    ).rejects.toThrow(/email/i);

    await expect(
      seedAdmin({ db, name: 'Admin', email: 'admin@example.com', password: '123' })
    ).rejects.toThrow(/password/i);

    expect(db.query).not.toHaveBeenCalled();
  });
});
