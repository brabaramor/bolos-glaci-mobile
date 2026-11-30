import type { Request, Response, NextFunction } from 'express';
import { verifyToken } from '../lib/jwt.js';

export function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    res.status(401).json({ message: 'Token de autenticação não informado.' });
    return;
  }

  const token = authHeader.slice(7);
  try {
    const payload = verifyToken(token);
    res.locals.userId = payload.userId;
    next();
  } catch {
    res.status(401).json({ message: 'Token inválido ou expirado.' });
  }
}
