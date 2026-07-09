import jwt from 'jsonwebtoken';
import { config } from '../config';

export interface UserPayload {
  userId: string;
  email: string;
}

export const generateAccessToken = (payload: UserPayload): string => {
  return jwt.sign(payload, config.jwtAccessSecret, { expiresIn: '15m' });
};

export const generateRefreshToken = (payload: UserPayload): string => {
  return jwt.sign(payload, config.jwtRefreshSecret, { expiresIn: '7d' });
};

export const verifyAccessToken = (token: string): UserPayload => {
  return jwt.verify(token, config.jwtAccessSecret) as UserPayload;
};

export const verifyRefreshToken = (token: string): UserPayload => {
  return jwt.verify(token, config.jwtRefreshSecret) as UserPayload;
};

export const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: config.nodeEnv === 'production',
  // Strict SameSite locally prevents CSRF. None SameSite in production enables cross-domain cookie sending.
  sameSite: config.nodeEnv === 'production' ? ('none' as const) : ('strict' as const),
  path: '/',
};

export const ACCESS_COOKIE_MAX_AGE = 15 * 60 * 1000; // 15 minutes in ms
export const REFRESH_COOKIE_MAX_AGE = 7 * 24 * 60 * 60 * 1000; // 7 days in ms
