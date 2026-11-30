import type { Order, CakeSize } from '../generated/prisma/client.js';

type OrderWithSize = Order & { size: CakeSize | null };

export function formatOrder(order: OrderWithSize) {
  return {
    id: order.id,
    orderNumber: order.orderNumber,
    status: order.status,
    cakeId: order.cakeId,
    sizeId: order.sizeId,
    cakeName: order.cakeName,
    sizeName: order.sizeName,
    price: Number(order.price),
    deliveryDate: order.deliveryDate.toISOString().slice(0, 10),
    preferredTime: order.preferredTime,
    customerNotes: order.customerNotes,
    internalNotes: order.internalNotes,
    customer: {
      name: order.customerName,
      phone: order.customerPhone,
      email: order.customerEmail,
    },
    createdAt: order.createdAt.toISOString(),
  };
}
