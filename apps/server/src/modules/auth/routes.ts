import { Router } from 'express';
import { asyncHandler } from '../../lib/asyncHandler';
import { badRequest } from '../../lib/errors';
import { requireAuth } from '../../middleware/auth';
import * as svc from './service';

export const authRouter = Router();

const REFRESH_COOKIE = 'taboo_refresh';
const REFRESH_MAX_AGE_MS = 7 * 24 * 3600 * 1000;

authRouter.post(
  '/login',
  asyncHandler(async (req, res) => {
    const { identifier, password, rememberMe } = req.body || {};
    if (!identifier || !password) throw badRequest('请输入账号和密码');
    const result = await svc.login(String(identifier), String(password), !!rememberMe);
    if (result.refreshToken) {
      res.cookie(REFRESH_COOKIE, result.refreshToken, {
        httpOnly: true,
        sameSite: 'lax',
        maxAge: REFRESH_MAX_AGE_MS,
        path: '/',
      });
    }
    res.json(result);
  }),
);

authRouter.post(
  '/refresh',
  asyncHandler(async (req, res) => {
    const token = req.cookies?.[REFRESH_COOKIE];
    if (!token) throw badRequest('没有可用的刷新令牌');
    const result = await svc.refresh(String(token));
    res.json(result);
  }),
);

authRouter.post(
  '/logout',
  asyncHandler(async (_req, res) => {
    res.clearCookie(REFRESH_COOKIE, { path: '/' });
    res.json({ data: { ok: true } });
  }),
);

authRouter.get(
  '/me',
  requireAuth,
  asyncHandler(async (req, res) => {
    const user = await svc.getMe(Number(req.auth!.userId));
    res.json({ data: user });
  }),
);

authRouter.post(
  '/change-password',
  requireAuth,
  asyncHandler(async (req, res) => {
    const { oldPassword, newPassword } = req.body || {};
    if (!oldPassword || !newPassword) throw badRequest('请输入原密码和新密码');
    await svc.changePassword(Number(req.auth!.userId), String(oldPassword), String(newPassword));
    res.clearCookie(REFRESH_COOKIE, { path: '/' });
    res.json({ data: { ok: true } });
  }),
);
