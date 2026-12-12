import { describe, it, expect, vi } from 'vitest';
import express from 'express';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import '../setup.js';
import { app } from '../../src/app.js';
import { pool } from '../../src/config/db.js';
import { env } from '../../src/config/env.js';
import { createUser, createAdmin } from '../helpers.js';
import { authenticate } from '../../src/middleware/authenticate.js';
import { requireAdmin } from '../../src/middleware/requireAdmin.js';
import { errorHandler } from '../../src/middleware/errorHandler.js';

describe('Auth API & Middleware', () => {
  describe('POST /api/auth/register', () => {
    it('registers a new user with role forced to user and hashed password', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Alice Tester',
        email: 'Alice@Example.com',
        password: 'Password123!',
        role: 'admin',
      });

      expect(res.status).toBe(201);
      expect(res.body.token).toEqual(expect.any(String));
      expect(res.body.user).toMatchObject({
        name: 'Alice Tester',
        email: 'alice@example.com',
        role: 'user',
      });
      expect(res.body.user).not.toHaveProperty('password');

      const { rows } = await pool.query(
        'SELECT id, name, email, password, role FROM users WHERE email = $1',
        ['alice@example.com']
      );
      expect(rows).toHaveLength(1);
      expect(rows[0].role).toBe('user');
      expect(rows[0].password).not.toBe('Password123!');
      expect(await bcrypt.compare('Password123!', rows[0].password)).toBe(true);
    });

    it('rejects duplicate email with 409', async () => {
      await createUser({ email: 'alice@example.com' });

      const res = await request(app).post('/api/auth/register').send({
        name: 'Another Alice',
        email: 'ALICE@example.com',
        password: 'Password123!',
      });

      expect(res.status).toBe(409);
      expect(res.body.error).toMatch(/already/i);
    });

    it('rejects invalid registration input with 400', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: '',
        email: 'invalid-email',
        password: '123',
      });

      expect(res.status).toBe(400);
      expect(res.body.error).toBe('Validation failed');
    });
  });

  describe('POST /api/auth/login', () => {
    it('verifies password and returns JWT and sanitized user', async () => {
      await createUser({
        name: 'Bob Login',
        email: 'bob@example.com',
        password: 'SecretPass123!',
      });

      const res = await request(app).post('/api/auth/login').send({
        email: '  BOB@Example.com ',
        password: 'SecretPass123!',
      });

      expect(res.status).toBe(200);
      expect(res.body.token).toEqual(expect.any(String));
      expect(res.body.user).toMatchObject({
        name: 'Bob Login',
        email: 'bob@example.com',
        role: 'user',
      });
      expect(res.body.user).not.toHaveProperty('password');

      const decoded = jwt.verify(res.body.token, env.JWT_SECRET);
      expect(decoded.email).toBe('bob@example.com');
      expect(decoded.role).toBe('user');
    });

    it('rejects wrong password with 401', async () => {
      await createUser({
        email: 'bob@example.com',
        password: 'SecretPass123!',
      });

      const res = await request(app).post('/api/auth/login').send({
        email: 'bob@example.com',
        password: 'WrongPassword!',
      });

      expect(res.status).toBe(401);
      expect(res.body.error).toMatch(/invalid/i);
    });

    it('rejects unknown email with 401', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: 'nobody@example.com',
        password: 'SecretPass123!',
      });

      expect(res.status).toBe(401);
      expect(res.body.error).toMatch(/invalid/i);
    });
  });

  describe('authenticate & requireAdmin middleware', () => {
    function buildProtectedTestApp() {
      const testApp = express();
      testApp.get('/protected', authenticate, (req, res) => {
        res.status(200).json({ user: req.user });
      });
      testApp.get('/admin-only', authenticate, requireAdmin, (req, res) => {
        res.status(200).json({ ok: true, user: req.user });
      });
      testApp.use(errorHandler);
      return testApp;
    }

    it('attaches req.user for valid Bearer token on /api/auth/me', async () => {
      const { user, token } = await createUser({ email: 'me@example.com' });

      const res = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.user).toMatchObject({
        id: Number(user.id),
        email: 'me@example.com',
        role: 'user',
      });
    });

    it('rejects missing, malformed, or invalid JWT tokens with 401', async () => {
      const testApp = buildProtectedTestApp();

      const missing = await request(testApp).get('/protected');
      expect(missing.status).toBe(401);

      const badScheme = await request(testApp)
        .get('/protected')
        .set('Authorization', 'Basic abc123');
      expect(badScheme.status).toBe(401);

      const badToken = await request(testApp)
        .get('/protected')
        .set('Authorization', 'Bearer not.a.valid.jwt');
      expect(badToken.status).toBe(401);
    });

    it('blocks non-admin users with 403 and allows admins through requireAdmin', async () => {
      const testApp = buildProtectedTestApp();
      const { token: userToken } = await createUser();
      const { token: adminToken } = await createAdmin();

      const userRes = await request(testApp)
        .get('/admin-only')
        .set('Authorization', `Bearer ${userToken}`);
      expect(userRes.status).toBe(403);

      const adminRes = await request(testApp)
        .get('/admin-only')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(adminRes.status).toBe(200);
      expect(adminRes.body.ok).toBe(true);
    });

    it('returns 401 when requireAdmin is called without req.user', () => {
      const next = vi.fn();
      requireAdmin({}, {}, next);

      expect(next).toHaveBeenCalledTimes(1);
      const err = next.mock.calls[0][0];
      expect(err.statusCode).toBe(401);
    });
  });
});
