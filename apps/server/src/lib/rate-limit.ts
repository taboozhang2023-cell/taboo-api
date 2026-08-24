import type { NextFunction, Request, Response } from 'express';
import { AppError } from './errors';

/**
 * 进程内滑动窗口限流器（零依赖）。
 * 适用单实例部署；多实例部署需换 Redis 等外置存储。
 */

interface Bucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, Bucket>();

/** 命中一次计数；返回是否放行与建议重试秒数 */
function hit(key: string, windowMs: number, max: number): { ok: boolean; retryAfterSec: number } {
  const now = Date.now();
  // 惰性清理过期桶，避免 Map 无限增长
  if (buckets.size > 10000) {
    for (const [k, b] of buckets) {
      if (b.resetAt <= now) buckets.delete(k);
    }
  }
  const b = buckets.get(key);
  if (!b || b.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { ok: true, retryAfterSec: 0 };
  }
  b.count += 1;
  if (b.count > max) return { ok: false, retryAfterSec: Math.ceil((b.resetAt - now) / 1000) };
  return { ok: true, retryAfterSec: 0 };
}

/** 通用限流中间件工厂 */
export function rateLimit(opts: {
  windowMs: number;
  max: number;
  keyOf: (req: Request) => string;
  message?: string;
}) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const r = hit(opts.keyOf(req), opts.windowMs, opts.max);
    if (!r.ok) {
      res.set('Retry-After', String(r.retryAfterSec));
      res.status(429).json({
        error: { code: 'TOO_MANY_REQUESTS', message: opts.message || '请求过于频繁，请稍后再试' },
      });
      return;
    }
    next();
  };
}

// ===== 登录防暴力破解 =====
// 双保险：
// 1) 「IP+账号」尝试窗口 —— 15 分钟内最多 10 次（无论成败），拖慢撞库；
// 2) 「账号」失败锁定 —— 15 分钟内失败 5 次，锁定 10 分钟，任何 IP 都不能试。

const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const LOGIN_MAX_ATTEMPTS = 10;
const FAIL_LOCK_THRESHOLD = 5;
const FAIL_LOCK_MS = 10 * 60 * 1000;

function safeIdentifier(raw: unknown): string {
  return typeof raw === 'string' ? raw.trim().toLowerCase().slice(0, 120) : '';
}

/** 登录前检查：尝试窗口 + 账号锁定 */
export function loginAttemptGuard(req: Request, _res: Response, next: NextFunction): void {
  const ip = req.ip || 'unknown';
  const identifier = safeIdentifier(req.body?.identifier);
  const attempt = hit(`login-attempt:${ip}:${identifier}`, LOGIN_WINDOW_MS, LOGIN_MAX_ATTEMPTS);
  if (!attempt.ok) {
    throw new AppError(429, 'TOO_MANY_REQUESTS', `尝试次数过多，请 ${Math.ceil(attempt.retryAfterSec / 60)} 分钟后再试`);
  }
  const failBucket = buckets.get(`login-fail:${identifier}`);
  if (identifier && failBucket && failBucket.resetAt > Date.now() && failBucket.count >= FAIL_LOCK_THRESHOLD) {
    throw new AppError(
      429,
      'TOO_MANY_REQUESTS',
      `该账号已被临时锁定，请 ${Math.ceil((failBucket.resetAt - Date.now()) / 60000)} 分钟后再试`,
    );
  }
  next();
}

/** 记录一次登录失败（凭据错误时调用） */
export function recordLoginFailure(identifier: string): void {
  const id = safeIdentifier(identifier);
  if (!id) return;
  hit(`login-fail:${id}`, FAIL_LOCK_MS, FAIL_LOCK_THRESHOLD - 1);
}

/** 登录成功后清除该账号的失败计数 */
export function clearLoginFailures(identifier: string): void {
  const id = safeIdentifier(identifier);
  if (id) buckets.delete(`login-fail:${id}`);
}
