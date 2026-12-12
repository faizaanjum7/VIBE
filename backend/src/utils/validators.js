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

const emptyToUndefined = (val) =>
  typeof val === 'string' && val.trim() === '' ? undefined : val;

const validDateString = z
  .string({ error: 'Date is required' })
  .trim()
  .refine((val) => !Number.isNaN(Date.parse(val)), 'Invalid date format');

export const positiveIdSchema = z.coerce
  .number({ error: 'ID must be a positive integer' })
  .int('ID must be a positive integer')
  .positive('ID must be a positive integer');

export const createEventSchema = z.object({
  event_code: z
    .string({ error: 'Event code is required' })
    .trim()
    .min(1, 'Event code is required')
    .max(50, 'Event code must be at most 50 characters'),
  name: z
    .string({ error: 'Event name is required' })
    .trim()
    .min(1, 'Event name is required')
    .max(200, 'Event name must be at most 200 characters'),
  category: z
    .string({ error: 'Category is required' })
    .trim()
    .min(1, 'Category is required')
    .max(50, 'Category must be at most 50 characters'),
  description: z
    .string()
    .trim()
    .nullable()
    .optional()
    .transform((val) => val ?? null),
  venue: z
    .string({ error: 'Venue is required' })
    .trim()
    .min(1, 'Venue is required')
    .max(255, 'Venue must be at most 255 characters'),
  event_date: validDateString,
  total_seats: z.coerce
    .number({ error: 'Total seats must be a positive integer' })
    .int('Total seats must be a whole number')
    .positive('Total seats must be greater than 0'),
  price: z.coerce
    .number({ error: 'Price must be a non-negative number' })
    .refine(Number.isFinite, 'Price must be a valid number')
    .refine((val) => val >= 0, 'Price must be 0 or greater'),
});

export const updateEventSchema = createEventSchema
  .partial()
  .refine((obj) => Object.keys(obj).length > 0, {
    message: 'At least one field must be provided to update',
  });

export const bookEventSchema = z.object({
  tickets: z
    .number({ error: 'Tickets must be a whole number of at least 1' })
    .int('Tickets must be a whole number')
    .positive('Tickets must be at least 1'),
});

export const addSeatsSchema = z.object({
  seats: z
    .number({ error: 'Seats must be a whole number of at least 1' })
    .int('Seats must be a whole number')
    .positive('Seats must be at least 1'),
});

export const searchEventsQuerySchema = z
  .object({
    name: z.preprocess(emptyToUndefined, z.string().trim().min(1).optional()),
    venue: z.preprocess(emptyToUndefined, z.string().trim().min(1).optional()),
    category: z.preprocess(emptyToUndefined, z.string().trim().min(1).optional()),
    startDate: z.preprocess(emptyToUndefined, validDateString.optional()),
    endDate: z.preprocess(emptyToUndefined, validDateString.optional()),
    minPrice: z.preprocess(
      emptyToUndefined,
      z.coerce
        .number()
        .refine(Number.isFinite, 'minPrice must be a valid number')
        .refine((val) => val >= 0, 'minPrice must be 0 or greater')
        .optional()
    ),
    maxPrice: z.preprocess(
      emptyToUndefined,
      z.coerce
        .number()
        .refine(Number.isFinite, 'maxPrice must be a valid number')
        .refine((val) => val >= 0, 'maxPrice must be 0 or greater')
        .optional()
    ),
  })
  .refine(
    (q) =>
      q.minPrice === undefined ||
      q.maxPrice === undefined ||
      q.minPrice <= q.maxPrice,
    { message: 'minPrice cannot be greater than maxPrice', path: ['minPrice'] }
  )
  .refine(
    (q) =>
      q.startDate === undefined ||
      q.endDate === undefined ||
      Date.parse(q.startDate) <= Date.parse(q.endDate),
    {
      message: 'startDate cannot be after endDate',
      path: ['startDate'],
    }
  );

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
