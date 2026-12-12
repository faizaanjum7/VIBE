import { z } from 'zod';
import { AppError } from './AppError.js';

export const registerSchema = z.object({
  name: z
    .string({ error: 'Name is required' })
    .trim()
    .min(1, 'Name is required')
    .max(100, 'Name must be at most 100 characters'),
  email: z
    .string({ error: 'Email is required' })
    .trim()
    .email('Invalid email address')
    .max(255, 'Email must be at most 255 characters')
    .transform((val) => val.toLowerCase()),
  password: z
    .string({ error: 'Password is required' })
    .min(6, 'Password must be at least 6 characters')
    .max(255, 'Password must be at most 255 characters'),
});

export const loginSchema = z.object({
  email: z
    .string({ error: 'Email is required' })
    .trim()
    .email('Invalid email address')
    .transform((val) => val.toLowerCase()),
  password: z
    .string({ error: 'Password is required' })
    .min(1, 'Password is required'),
});

/**
 * Validate input data against a Zod schema, throwing an operational 400 AppError on failure.
 * @template T
 * @param {z.ZodType<T>} schema
 * @param {unknown} data
 * @returns {T}
 */
export function validateWithSchema(schema, data) {
  const result = schema.safeParse(data);
  if (!result.success) {
    const details = result.error.issues.map((issue) => ({
      field: issue.path.join('.'),
      message: issue.message,
    }));
    throw new AppError('Validation failed', 400, details);
  }
  return result.data;
}
