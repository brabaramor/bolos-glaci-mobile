import bcrypt from 'bcryptjs';

import { prisma } from '../src/database/prismaClient.js';

//mesmos dados que estão em: frontend/src/services/mocks/mockData.ts.

const sizes = [
  { name: 'P', description: 'Pequeno (15cm)', sortOrder: 1 },
  { name: 'M', description: 'Médio (20cm)', sortOrder: 2 },
  { name: 'G', description: 'Grande (25cm)', sortOrder: 3 },
];

const categories = ['Tradicionais', 'Especiais', 'Festa'];

const cakes = [
  {
    name: 'Red Velvet',
    description: 'Massa aveludada com recheio de cream cheese.',
    category: 'Especiais',
    isPublished: true,
    isFeatured: true,
    prices: { P: 90, M: 130, G: 180 },
  },
  {
    name: 'Chocolate Belga',
    description: 'Massa de chocolate com ganache meio amargo.',
    category: 'Tradicionais',
    isPublished: true,
    isFeatured: true,
    prices: { P: 80, M: 120, G: 165 },
  },
  {
    name: 'Ninho com Morango',
    description: 'Creme de leite Ninho com morangos frescos.',
    category: 'Festa',
    isPublished: true,
    isFeatured: false,
    prices: { P: 95, M: 140, G: 190 },
  },
  {
    name: 'Limão Siciliano',
    description: 'Massa cítrica com cobertura de merengue.',
    category: 'Tradicionais',
    isPublished: false, 
    isFeatured: false,
    prices: { P: 75, M: 110, G: 150 },
  },
];

const orders = [
  {
    cake: 'Red Velvet',
    size: 'M',
    status: 'new',
    deliveryDate: '2026-12-10',
    preferredTime: '14:00',
    customerNotes: 'Escrever "Feliz Aniversário, Ana".',
    internalNotes: '',
    customer: { name: 'Cliente Exemplo 1', phone: '(51) 90000-0001', email: 'cliente1@exemplo.com' },
    createdAt: '2026-11-20T10:30:00Z',
  },
  {
    cake: 'Chocolate Belga',
    size: 'G',
    status: 'in_production',
    deliveryDate: '2026-12-05',
    preferredTime: null,
    customerNotes: '',
    internalNotes: 'Cliente pediu pouco açúcar.',
    customer: { name: 'Cliente Exemplo 2', phone: '(51) 90000-0002', email: 'cliente2@exemplo.com' },
    createdAt: '2026-11-21T15:00:00Z',
  },
  {
    cake: 'Ninho com Morango',
    size: 'P',
    status: 'ready',
    deliveryDate: '2026-12-01',
    preferredTime: '10:00',
    customerNotes: '',
    internalNotes: '',
    customer: { name: 'Cliente Exemplo 3', phone: '(51) 90000-0003', email: 'cliente3@exemplo.com' },
    createdAt: '2026-11-22T09:00:00Z',
  },
  {
    cake: 'Red Velvet',
    size: 'P',
    status: 'delivered',
    deliveryDate: '2026-11-25',
    preferredTime: '16:00',
    customerNotes: '',
    internalNotes: '',
    customer: { name: 'Cliente Exemplo 4', phone: '(51) 90000-0004', email: 'cliente4@exemplo.com' },
    createdAt: '2026-11-18T11:00:00Z',
  },
  {
    cake: 'Chocolate Belga',
    size: 'M',
    status: 'cancelled',
    deliveryDate: '2026-11-28',
    preferredTime: null,
    customerNotes: '',
    internalNotes: 'Cancelado a pedido da cliente.',
    customer: { name: 'Cliente Exemplo 5', phone: '(51) 90000-0005', email: 'cliente5@exemplo.com' },
    createdAt: '2026-11-17T14:00:00Z',
  },
] as const;

function requireValue<T>(values: Map<string, T>, key: string): T {
  const value = values.get(key);
  if (value === undefined) throw new Error(`Seed data references an unknown name: ${key}`);
  return value;
}

async function main(): Promise<void> {
  await prisma.$transaction([
    prisma.order.deleteMany(),
    prisma.cakeSizePrice.deleteMany(),
    prisma.cake.deleteMany(),
    prisma.category.deleteMany(),
    prisma.cakeSize.deleteMany(),
    prisma.adminUser.deleteMany(),
  ]);

  const sizeIds = new Map<string, string>();
  const sizeDescriptions = new Map<string, string>();
  for (const size of sizes) {
    const created = await prisma.cakeSize.create({ data: size });
    sizeIds.set(size.name, created.id);
    sizeDescriptions.set(size.name, size.description);
  }

  const categoryIds = new Map<string, string>();
  for (const name of categories) {
    const created = await prisma.category.create({ data: { name } });
    categoryIds.set(name, created.id);
  }

  const cakeIds = new Map<string, string>();
  for (const cake of cakes) {
    const created = await prisma.cake.create({
      data: {
        name: cake.name,
        description: cake.description,
        isPublished: cake.isPublished,
        isFeatured: cake.isFeatured,
        categoryId: requireValue(categoryIds, cake.category),
        sizePrices: {
          create: Object.entries(cake.prices).map(([sizeName, price]) => ({
            sizeId: requireValue(sizeIds, sizeName),
            price,
          })),
        },
      },
    });
    cakeIds.set(cake.name, created.id);
  }

  for (const order of orders) {
    const cake = cakes.find((seedCake) => seedCake.name === order.cake);
    if (!cake) throw new Error(`Seed order references an unknown cake: ${order.cake}`);

    await prisma.order.create({
      data: {
        status: order.status,
        cakeId: requireValue(cakeIds, order.cake),
        sizeId: requireValue(sizeIds, order.size),
        cakeName: cake.name,
        sizeName: requireValue(sizeDescriptions, order.size),
        price: cake.prices[order.size],
        deliveryDate: new Date(order.deliveryDate),
        preferredTime: order.preferredTime,
        customerNotes: order.customerNotes,
        internalNotes: order.internalNotes,
        customerName: order.customer.name,
        customerPhone: order.customer.phone,
        customerEmail: order.customer.email,
        privacyTermsAcceptedAt: new Date(order.createdAt),
        createdAt: new Date(order.createdAt),
      },
    });
  }

  const { SEED_ADMIN_NAME, SEED_ADMIN_EMAIL, SEED_ADMIN_PASSWORD } = process.env;
  if (!SEED_ADMIN_NAME || !SEED_ADMIN_EMAIL || !SEED_ADMIN_PASSWORD) {
    throw new Error('SEED_ADMIN_NAME, SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD must be set in .env');
  }
  await prisma.adminUser.create({
    data: {
      name: SEED_ADMIN_NAME,
      email: SEED_ADMIN_EMAIL,
      passwordHash: await bcrypt.hash(SEED_ADMIN_PASSWORD, 10),
    },
  });

  console.log(
    `Seed done: ${sizes.length} sizes, ${categories.length} categories, ` +
      `${cakes.length} cakes, ${orders.length} orders, 1 admin.`,
  );
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
