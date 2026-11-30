import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { formatOrder } from '../utils/formatOrder.js';

export const orderRouter = Router();

const phoneRegex = /^\d{10,11}$/;

const createOrderSchema = z.object({
  cakeId: z.string().min(1),
  sizeId: z.string().min(1),
  deliveryDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Data inválida.'),
  preferredTime: z.string().nullable().optional(),
  customerNotes: z.string().default(''),
  hasAcceptedPrivacyTerms: z.literal(true).check((ctx) => {
    if (ctx.value !== true) ctx.issues.push({ code: 'custom', message: 'É necessário aceitar os termos de privacidade.', input: ctx.value });
  }),
  customer: z.object({
    name: z.string().min(1, 'Nome é obrigatório.'),
    phone: z.string().transform((v) => v.replace(/\D/g, '')).pipe(
      z.string().regex(phoneRegex, 'Telefone deve ter 10 ou 11 dígitos.'),
    ),
    email: z.string().email('E-mail inválido.'),
  }),
});

orderRouter.post('/', async (req, res, next) => {
  try {
    const result = createOrderSchema.safeParse(req.body);
    if (!result.success) {
      const message = result.error.issues[0]?.message ?? 'Dados inválidos.';
      res.status(400).json({ message });
      return;
    }

    const { cakeId, sizeId, deliveryDate, preferredTime, customerNotes, customer } = result.data;

    const deliveryDateObj = new Date(deliveryDate + 'T00:00:00');
    const minDate = new Date();
    minDate.setDate(minDate.getDate() + 2);
    minDate.setHours(0, 0, 0, 0);

    if (deliveryDateObj < minDate) {
      res.status(400).json({ message: 'A data de entrega deve ter pelo menos 2 dias de antecedência.' });
      return;
    }

    const cake = await prisma.cake.findFirst({
      where: { id: cakeId, isPublished: true },
      include: { sizePrices: true },
    });

    if (!cake) {
      res.status(400).json({ message: 'Bolo não encontrado ou indisponível.' });
      return;
    }

    const sizePrice = cake.sizePrices.find((p) => p.sizeId === sizeId);
    if (!sizePrice) {
      res.status(400).json({ message: 'Tamanho inválido para este bolo.' });
      return;
    }

    const size = await prisma.cakeSize.findUnique({ where: { id: sizeId } });
    if (!size) {
      res.status(400).json({ message: 'Tamanho não encontrado.' });
      return;
    }

    const order = await prisma.order.create({
      data: {
        cakeId,
        sizeId,
        cakeName: cake.name,
        sizeName: size.description,
        price: sizePrice.price,
        deliveryDate: deliveryDateObj,
        preferredTime: preferredTime ?? null,
        customerNotes,
        customerName: customer.name,
        customerPhone: customer.phone,
        customerEmail: customer.email,
        privacyTermsAcceptedAt: new Date(),
      },
      include: { size: true },
    });

    res.status(201).json(formatOrder(order));
  } catch (err) {
    next(err);
  }
});
