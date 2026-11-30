import { Router } from 'express';
import { prisma } from '../lib/prisma.js';

export const sizeRouter = Router();

sizeRouter.get('/', async (_req, res, next) => {
  try {
    const sizes = await prisma.cakeSize.findMany({
      orderBy: { sortOrder: 'asc' },
    });
    res.json(sizes);
  } catch (err) {
    next(err);
  }
});
