import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { formatCake } from '../utils/formatCake.js';

export const cakeRouter = Router();

const querySchema = z.object({
  search: z.string().optional(),
  category: z.string().optional(),
  sort: z.enum(['popular', 'price_asc', 'newest']).optional(),
});

cakeRouter.get('/', async (req, res, next) => {
  try {
    const query = querySchema.parse(req.query);

    const cakes = await prisma.cake.findMany({
      where: {
        isPublished: true,
        ...(query.category ? { categoryId: query.category } : {}),
        ...(query.search ? { name: { contains: query.search.trim(), mode: 'insensitive' } } : {}),
      },
      include: { sizePrices: true },
      orderBy: query.sort === 'newest' ? { createdAt: 'desc' } : { name: 'asc' },
    });

    let result = cakes.map(formatCake);

    if (query.sort === 'popular') {
      result = result.sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured));
    } else if (query.sort === 'price_asc') {
      result = result.sort((a, b) => {
        const minA = Math.min(...a.sizePrices.map((p: { price: number }) => p.price));
        const minB = Math.min(...b.sizePrices.map((p: { price: number }) => p.price));
        return minA - minB;
      });
    }

    res.json(result);
  } catch (err) {
    next(err);
  }
});

cakeRouter.get('/:id', async (req, res, next) => {
  try {
    const cakeId = Array.isArray(req.params.id) ? req.params.id[0]! : req.params.id;
    const cake = await prisma.cake.findFirst({
      where: { id: cakeId, isPublished: true },
      include: { sizePrices: true },
    });

    if (!cake) {
      res.status(404).json({ message: 'Bolo não encontrado.' });
      return;
    }

    res.json(formatCake(cake));
  } catch (err) {
    next(err);
  }
});
