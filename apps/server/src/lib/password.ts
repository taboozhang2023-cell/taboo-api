import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';

export function hashPassword(pw: string): Promise<string> {
  return bcrypt.hash(pw, 10);
}

export function verifyPassword(pw: string, hash: string): Promise<boolean> {
  return bcrypt.compare(pw, hash);
}

export function generateToken(): string {
  return crypto.randomBytes(32).toString('base64url');
}

export function generateTokenHash(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function randomString(len = 10): string {
  return crypto.randomBytes(len).toString('base64url').replace(/[-_]/g, '').slice(0, len);
}
