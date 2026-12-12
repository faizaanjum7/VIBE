import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { z } from 'zod';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const backendRoot = path.resolve(__dirname, '../..');

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(5000),
  DATABASE_URL: z
    .string({ error: 'DATABASE_URL is required' })
    .trim()
    .min(1, 'DATABASE_URL is required')
    .refine(
      (val) => val.startsWith('postgres://') || val.startsWith('postgresql://'),
      'DATABASE_URL must be a PostgreSQL connection string'
    ),
  JWT_SECRET: z
    .string({ error: 'JWT_SECRET is required' })
    .min(16, 'JWT_SECRET must be at least 16 characters'),
  JWT_EXPIRES_IN: z.string().trim().min(1).default('7d'),
  BCRYPT_ROUNDS: z.coerce.number().int().min(4).max(15).default(10),
  ADMIN_NAME: z.string().trim().min(1).default('Admin'),
  ADMIN_EMAIL: z
    .string()
    .trim()
    .email('ADMIN_EMAIL must be a valid email address')
    .transform((val) => val.toLowerCase())
    .default('admin@example.com'),
  ADMIN_PASSWORD: z
    .string()
    .min(6, 'ADMIN_PASSWORD must be at least 6 characters')
    .optional(),
});

/**
 * Return the dotenv filename corresponding to the given NODE_ENV.
 * @param {string | undefined} nodeEnv
 * @returns {string}
 */
export function getEnvFileName(nodeEnv) {
  return nodeEnv === 'test' ? '.env.test' : '.env';
}

/**
 * Validate and normalize an environment object into a frozen config object.
 * @param {Record<string, string | undefined>} [source=process.env]
 * @returns {Readonly<z.infer<typeof envSchema>>}
 */
export function parseEnv(source = process.env) {
  const result = envSchema.safeParse(source);
  if (!result.success) {
    const details = result.error.issues
      .map((issue) => `${issue.path.join('.') || 'env'}: ${issue.message}`)
      .join('; ');
    throw new Error(`Invalid environment variables: ${details}`);
  }
  return Object.freeze(result.data);
}

/**
 * Load the appropriate dotenv file and return the validated config.
 * @returns {Readonly<z.infer<typeof envSchema>>}
 */
export function loadEnv() {
  const envFile = getEnvFileName(process.env.NODE_ENV);
  dotenv.config({ path: path.resolve(backendRoot, envFile), quiet: true });
  return parseEnv(process.env);
}

export const env = loadEnv();
