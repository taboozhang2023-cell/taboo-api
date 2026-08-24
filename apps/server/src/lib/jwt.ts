import jwt from 'jsonwebtoken';
import { env } from '../config/env';

export interface AccessPayload {
  sub: number;
  username: string;
  roleId: number;
  roleCode: string;
  type: 'access';
}

export interface RefreshPayload {
  sub: number;
  type: 'refresh';
}

export function signAccessToken(p: Omit<AccessPayload, 'type'>): string {
  return jwt.sign({ ...p, type: 'access' } as object, env.jwtSecret, {
    expiresIn: env.jwtAccessExpires,
  } as jwt.SignOptions);
}

export function signRefreshToken(sub: number): string {
  return jwt.sign({ sub, type: 'refresh' } as object, env.jwtSecret, {
    expiresIn: env.jwtRefreshExpires,
  } as jwt.SignOptions);
}

export function verifyToken<T = jwt.JwtPayload>(token: string): T {
  return jwt.verify(token, env.jwtSecret) as T;
}
