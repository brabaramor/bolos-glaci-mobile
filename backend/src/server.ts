import 'dotenv/config';
import { createApp } from './app.js';

const PORT = process.env.PORT ?? 3000;

const app = createApp();
app.listen(Number(PORT), '0.0.0.0', () => {
  console.log(`Servidor rodando em http://0.0.0.0:${PORT}`);
});
