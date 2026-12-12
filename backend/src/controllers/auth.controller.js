import {
  registerSchema,
  loginSchema,
  validateWithSchema,
} from '../utils/validators.js';
import * as authService from '../services/auth.service.js';

/**
 * Handle POST /api/auth/register.
 */
export async function register(req, res) {
  const input = validateWithSchema(registerSchema, req.body);
  const result = await authService.registerUser(input);
  res.status(201).json(result);
}

/**
 * Handle POST /api/auth/login.
 */
export async function login(req, res) {
  const input = validateWithSchema(loginSchema, req.body);
  const result = await authService.loginUser(input);
  res.status(200).json(result);
}

/**
 * Handle GET /api/auth/me.
 */
export async function me(req, res) {
  const result = await authService.getCurrentUser(req.user.id);
  res.status(200).json(result);
}
