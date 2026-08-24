import type { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import { AppError } from '../lib/errors';

export function notFoundHandler(req: Request, res: Response): void {
  res.status(404).json({ error: { code: 'NOT_FOUND', message: `接口不存在: ${req.method} ${req.path}` } });
}

export function errorHandler(err: unknown, req: Request, res: Response, _next: NextFunction): void {
  if (err instanceof ZodError) {
    res.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: err.issues.map((i) => i.message).join('；') || '参数校验失败',
        details: err.issues,
      },
    });
    return;
  }
  if (err instanceof AppError) {
    res.status(err.status).json({ error: { code: err.code, message: err.message, details: err.details } });
    return;
  }
  // 唯一约束等数据库错误
  const anyErr = err as { code?: string; message?: string };
  if (anyErr?.code === 'SQLITE_CONSTRAINT_UNIQUE' || anyErr?.code === 'ER_DUP_ENTRY' || anyErr?.code === '23505') {
    res.status(409).json({ error: { code: 'CONFLICT', message: '值已存在（唯一约束冲突）' } });
    return;
  }
  // multer 上传错误（如超出大小限制）
  if (anyErr?.code === 'LIMIT_FILE_SIZE') {
    res.status(413).json({ error: { code: 'FILE_TOO_LARGE', message: '文件大小超过限制' } });
    return;
  }
  // eslint-disable-next-line no-console
  console.error('未处理错误:', err);
  res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: '服务器内部错误' } });
}
