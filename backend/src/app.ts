import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';

import { authRouter } from './routes/auth.js';
import { cakeRouter } from './routes/cakes.js';
import { sizeRouter } from './routes/sizes.js';
import { categoryRouter } from './routes/categories.js';
import { orderRouter } from './routes/orders.js';
import { adminOrderRouter } from './routes/adminOrders.js';
import { adminCakeRouter } from './routes/adminCakes.js';
import { errorHandler } from './middleware/errorHandler.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export function createApp() {
  const app = express();

  app.use(cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      const allowed = ['http://localhost:5173', 'http://localhost:8100', 'https://localhost', 'capacitor://localhost'];
      if (allowed.includes(origin)) return callback(null, true);
      callback(new Error(`CORS: origin ${origin} not allowed`));
    },
  }));
  app.use(express.json());

  app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

  app.use('/api/auth', authRouter);
  app.use('/api/cakes', cakeRouter);
  app.use('/api/sizes', sizeRouter);
  app.use('/api/categories', categoryRouter);
  app.use('/api/orders', orderRouter);
  app.use('/api/admin/orders', adminOrderRouter);
  app.use('/api/admin/cakes', adminCakeRouter);

  app.use(errorHandler);

  return app;
}
