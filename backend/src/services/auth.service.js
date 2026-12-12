import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';
import * as userModel from '../models/user.model.js';

/**
 * Strip sensitive fields and normalize user id for API responses.
 * @param {object} user
 */
function sanitizeUser(user) {
  return {
    id: Number(user.id),
    name: user.name,
    email: user.email,
    role: user.role,
    created_at: user.created_at,
  };
}

/**
 * Sign a JWT token for the authenticated user.
 * @param {object} user
 * @returns {string}
 */
function signAuthToken(user) {
  return jwt.sign(
    {
      sub: String(user.id),
      email: user.email,
      role: user.role,
    },
    env.JWT_SECRET,
    { expiresIn: env.JWT_EXPIRES_IN }
  );
}

/**
 * Register a new standard user account (role is always forced to 'user').
 * @param {{ name: string, email: string, password: string }} input
 */
export async function registerUser({ name, email, password }) {
  const existing = await userModel.findByEmail(email);
  if (existing) {
    throw new AppError('Email is already registered', 409);
  }

  const hashedPassword = await bcrypt.hash(password, env.BCRYPT_ROUNDS);
  const createdUser = await userModel.create({
    name,
    email,
    password: hashedPassword,
    role: 'user',
  });

  const user = sanitizeUser(createdUser);
  return {
    token: signAuthToken(user),
    user,
  };
}

/**
 * Authenticate a user by email and password and issue a JWT.
 * @param {{ email: string, password: string }} input
 */
export async function loginUser({ email, password }) {
  const existing = await userModel.findByEmail(email);
  if (!existing) {
    throw new AppError('Invalid email or password', 401);
  }

  const passwordMatches = await bcrypt.compare(password, existing.password);
  if (!passwordMatches) {
    throw new AppError('Invalid email or password', 401);
  }

  const user = sanitizeUser(existing);
  return {
    token: signAuthToken(user),
    user,
  };
}

/**
 * Retrieve the currently authenticated user profile.
 * @param {number | string} userId
 */
export async function getCurrentUser(userId) {
  const existing = await userModel.findById(userId);
  if (!existing) {
    throw new AppError('User not found', 404);
  }
  return { user: sanitizeUser(existing) };
}
