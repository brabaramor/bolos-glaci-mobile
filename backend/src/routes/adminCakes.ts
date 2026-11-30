import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { requireAdmin } from '../middleware/auth.js';
import { upload } from '../lib/upload.js';
import { formatCake } from '../utils/formatCake.js';

export const adminCakeRouter = Router();
adminCakeRouter.use(requireAdmin);

const PAGE_SIZE = 10;

function id(param: string | string[] | undefined): string {
  return Array.isArray(param) ? param[0]! : (param ?? '');
}

adminCakeRouter.get('/', async (req, res, next) => {
  try {
    const search = req.query.search as string | undefined;
    const category = req.query.category as string | undefined;
    const page = Math.max(1, parseInt(req.query.page as string) || 1);

    const where = {
      ...(category ? { categoryId: category } : {}),
      ...(search ? { name: { contains: search.trim(), mode: 'insensitive' as const } } : {}),
    };

    const [totalItems, cakes] = await Promise.all([
      prisma.cake.count({ where }),
      prisma.cake.findMany({
        where,
        include: { sizePrices: true },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * PAGE_SIZE,
        take: PAGE_SIZE,
      }),
    ]);

    res.json({ items: cakes.map(formatCake), page, pageSize: PAGE_SIZE, totalItems });
  } catch (err) {
    next(err);
  }
});

adminCakeRouter.get('/:id', async (req, res, next) => {
  try {
    const cake = await prisma.cake.findUnique({
      where: { id: id(req.params.id) },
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

const cakeDataSchema = z.object({
  name: z.string().min(1, 'Nome é obrigatório.'),
  description: z.string().min(1, 'Descrição é obrigatória.'),
  categoryId: z.string().min(1, 'Categoria é obrigatória.'),
  isPublished: z.boolean(),
  isFeatured: z.boolean(),
  sizePrices: z
    .array(
      z.object({
        sizeId: z.string().min(1),
        price: z.number().positive('Preço deve ser maior que zero.'),
      }),
    )
    .min(1, 'É necessário informar pelo menos um preço.'),
});

function parseCakeData(body: unknown) {
  if (typeof body !== 'object' || body === null || !('data' in body)) {
    return { success: false as const, error: 'Campo "data" ausente.' };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse((body as Record<string, unknown>).data as string);
  } catch {
    return { success: false as const, error: 'Campo "data" inválido.' };
  }

  const result = cakeDataSchema.safeParse(parsed);
  if (!result.success) {
    return { success: false as const, error: result.error.issues[0]?.message ?? 'Dados inválidos.' };
  }

  return { success: true as const, data: result.data };
}

function imageUrl(filename: string | undefined): string | null {
  if (!filename) return null;
  const base = process.env.API_BASE_URL ?? 'http://localhost:3000';
  return `${base}/uploads/${filename}`;
}

adminCakeRouter.post('/', upload.single('image'), async (req, res, next) => {
  try {
    const parsed = parseCakeData(req.body);
    if (!parsed.success) {
      res.status(400).json({ message: parsed.error });
      return;
    }

    const { name, description, categoryId, isPublished, isFeatured, sizePrices } = parsed.data;

    const allSizes = await prisma.cakeSize.findMany();
    if (sizePrices.length !== allSizes.length) {
      res.status(400).json({ message: 'É necessário informar um preço para cada tamanho cadastrado.' });
      return;
    }

    const cake = await prisma.cake.create({
      data: {
        name,
        description,
        categoryId,
        isPublished,
        isFeatured,
        imageUrl: imageUrl(req.file?.filename),
        sizePrices: {
          create: sizePrices.map((p) => ({ sizeId: p.sizeId, price: p.price })),
        },
      },
      include: { sizePrices: true },
    });

    res.status(201).json(formatCake(cake));
  } catch (err) {
    next(err);
  }
});

adminCakeRouter.put('/:id', upload.single('image'), async (req, res, next) => {
  try {
    const existing = await prisma.cake.findUnique({ where: { id: id(req.params.id) } });
    if (!existing) {
      res.status(404).json({ message: 'Bolo não encontrado.' });
      return;
    }

    const parsed = parseCakeData(req.body);
    if (!parsed.success) {
      res.status(400).json({ message: parsed.error });
      return;
    }

    const { name, description, categoryId, isPublished, isFeatured, sizePrices } = parsed.data;

    const allSizes = await prisma.cakeSize.findMany();
    if (sizePrices.length !== allSizes.length) {
      res.status(400).json({ message: 'É necessário informar um preço para cada tamanho cadastrado.' });
      return;
    }

    const newImageUrl = req.file ? imageUrl(req.file.filename) : existing.imageUrl;

    const cake = await prisma.cake.update({
      where: { id: id(req.params.id) },
      data: {
        name,
        description,
        categoryId,
        isPublished,
        isFeatured,
        imageUrl: newImageUrl,
        sizePrices: {
          deleteMany: {},
          create: sizePrices.map((p) => ({ sizeId: p.sizeId, price: p.price })),
        },
      },
      include: { sizePrices: true },
    });

    res.json(formatCake(cake));
  } catch (err) {
    next(err);
  }
});

adminCakeRouter.patch('/:id/visibility', async (req, res, next) => {
  try {
    const isPublished = req.body?.isPublished;
    if (typeof isPublished !== 'boolean') {
      res.status(400).json({ message: 'Campo "isPublished" deve ser boolean.' });
      return;
    }

    const existing = await prisma.cake.findUnique({ where: { id: id(req.params.id) } });
    if (!existing) {
      res.status(404).json({ message: 'Bolo não encontrado.' });
      return;
    }

    const cake = await prisma.cake.update({
      where: { id: id(req.params.id) },
      data: { isPublished },
      include: { sizePrices: true },
    });

    res.json(formatCake(cake));
  } catch (err) {
    next(err);
  }
});

adminCakeRouter.delete('/:id', async (req, res, next) => {
  try {
    const existing = await prisma.cake.findUnique({ where: { id: id(req.params.id) } });
    if (!existing) {
      res.status(404).json({ message: 'Bolo não encontrado.' });
      return;
    }

    await prisma.cake.delete({ where: { id: id(req.params.id) } });
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});
