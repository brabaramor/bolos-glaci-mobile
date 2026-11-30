import type { Cake, CakeSizePrice } from '../generated/prisma/client.js';

type CakeWithPrices = Cake & { sizePrices: CakeSizePrice[] };

export function formatCake(cake: CakeWithPrices) {
  return {
    id: cake.id,
    name: cake.name,
    description: cake.description,
    imageUrl: cake.imageUrl,
    categoryId: cake.categoryId,
    isPublished: cake.isPublished,
    isFeatured: cake.isFeatured,
    sizePrices: cake.sizePrices.map((p) => ({
      sizeId: p.sizeId,
      price: Number(p.price),
    })),
  };
}
