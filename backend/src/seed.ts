import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from './generated/prisma/client.js';

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });

async function main() {
  const categories = await Promise.all([
    prisma.category.upsert({ where: { name: 'Aniversário' }, create: { name: 'Aniversário' }, update: {} }),
    prisma.category.upsert({ where: { name: 'Casamento' }, create: { name: 'Casamento' }, update: {} }),
    prisma.category.upsert({ where: { name: 'Infantil' }, create: { name: 'Infantil' }, update: {} }),
    prisma.category.upsert({ where: { name: 'Especial' }, create: { name: 'Especial' }, update: {} }),
  ]);

  const sizes = await Promise.all([
    prisma.cakeSize.upsert({
      where: { name: 'P' },
      create: { name: 'P', description: 'Pequeno (15cm)', sortOrder: 1 },
      update: {},
    }),
    prisma.cakeSize.upsert({
      where: { name: 'M' },
      create: { name: 'M', description: 'Médio (20cm)', sortOrder: 2 },
      update: {},
    }),
    prisma.cakeSize.upsert({
      where: { name: 'G' },
      create: { name: 'G', description: 'Grande (25cm)', sortOrder: 3 },
      update: {},
    }),
  ]);

  const passwordHash = await bcrypt.hash('admin123', 10);
  await prisma.adminUser.upsert({
    where: { email: 'glaci@bolosglaci.com.br' },
    create: { name: 'Glaci', email: 'glaci@bolosglaci.com.br', passwordHash },
    update: {},
  });

  console.log('Seed concluído.');
  console.log(`Categorias: ${categories.map((c) => c.name).join(', ')}`);
  console.log(`Tamanhos: ${sizes.map((s) => s.name).join(', ')}`);
  console.log('Admin: glaci@bolosglaci.com.br / admin123');
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
