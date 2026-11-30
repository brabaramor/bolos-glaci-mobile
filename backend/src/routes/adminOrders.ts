import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { requireAdmin } from '../middleware/auth.js';
import { formatOrder } from '../utils/formatOrder.js';

export const adminOrderRouter = Router();
adminOrderRouter.use(requireAdmin);

function paramId(param: string | string[] | undefined): string {
  return Array.isArray(param) ? param[0]! : (param ?? '');
}

adminOrderRouter.get('/', async (req, res, next) => {
  try {
    const status = req.query.status as string | undefined;

    const validStatuses = ['new', 'in_production', 'ready', 'delivered', 'cancelled'];
    if (status && !validStatuses.includes(status)) {
      res.status(400).json({ message: 'Status inválido.' });
      return;
    }

    const orders = await prisma.order.findMany({
      where: status ? { status: status as any } : undefined,
      include: { size: true },
      orderBy: { createdAt: 'desc' },
    });

    res.json(orders.map(formatOrder));
  } catch (err) {
    next(err);
  }
});

adminOrderRouter.get('/:id', async (req, res, next) => {
  try {
    const order = await prisma.order.findUnique({
      where: { id: paramId(req.params.id) },
      include: { size: true },
    });

    if (!order) {
      res.status(404).json({ message: 'Pedido não encontrado.' });
      return;
    }

    res.json(formatOrder(order));
  } catch (err) {
    next(err);
  }
});

const updateOrderSchema = z.object({
  status: z.enum(['new', 'in_production', 'ready', 'delivered', 'cancelled']).optional(),
  internalNotes: z.string().optional(),
});

adminOrderRouter.patch('/:id', async (req, res, next) => {
  try {
    const result = updateOrderSchema.safeParse(req.body);
    if (!result.success) {
      res.status(400).json({ message: result.error.issues[0]?.message ?? 'Dados inválidos.' });
      return;
    }

    const existing = await prisma.order.findUnique({ where: { id: paramId(req.params.id) } });
    if (!existing) {
      res.status(404).json({ message: 'Pedido não encontrado.' });
      return;
    }

    const order = await prisma.order.update({
      where: { id: paramId(req.params.id) },
      data: result.data,
      include: { size: true },
    });

    res.json(formatOrder(order));
  } catch (err) {
    next(err);
  }
});
