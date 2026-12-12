import { describe, it, expect } from 'vitest';
import {
  registerSchema,
  loginSchema,
  validateWithSchema,
} from '../../src/utils/validators.js';

describe('validators', () => {
  describe('registerSchema', () => {
    it('validates and normalizes valid registration input', () => {
      const result = validateWithSchema(registerSchema, {
        name: '  Alice Johnson  ',
        email: '  Alice@Example.COM ',
        password: 'Password123',
      });

      expect(result).toEqual({
        name: 'Alice Johnson',
        email: 'alice@example.com',
        password: 'Password123',
      });
    });

    it('strips unexpected fields like role so callers cannot escalate privileges', () => {
      const result = validateWithSchema(registerSchema, {
        name: 'Alice',
        email: 'alice@example.com',
        password: 'Password123',
        role: 'admin',
      });

      expect(result).not.toHaveProperty('role');
    });

    it('rejects empty name, invalid email, and short password with AppError 400', () => {
      expect(() =>
        validateWithSchema(registerSchema, {
          name: '   ',
          email: 'alice@example.com',
          password: 'Password123',
        })
      ).toThrow(/Validation failed/);

      expect(() =>
        validateWithSchema(registerSchema, {
          name: 'Alice',
          email: 'not-an-email',
          password: 'Password123',
        })
      ).toThrow(/Validation failed/);

      expect(() =>
        validateWithSchema(registerSchema, {
          name: 'Alice',
          email: 'alice@example.com',
          password: '123',
        })
      ).toThrow(/Validation failed/);
    });
  });

  describe('loginSchema', () => {
    it('validates and normalizes login credentials', () => {
      const result = validateWithSchema(loginSchema, {
        email: '  USER@Example.COM ',
        password: 'secret',
      });

      expect(result).toEqual({
        email: 'user@example.com',
        password: 'secret',
      });
    });

    it('rejects missing password or invalid email', () => {
      expect(() =>
        validateWithSchema(loginSchema, {
          email: 'bad-email',
          password: 'secret',
        })
      ).toThrow(/Validation failed/);

      expect(() =>
        validateWithSchema(loginSchema, {
          email: 'user@example.com',
          password: '',
        })
      ).toThrow(/Validation failed/);
    });
  });
});
