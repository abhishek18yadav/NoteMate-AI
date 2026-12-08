// NoteMate AI — Express API entry point.
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { connectDB, disconnectDB } from './config/db.js';
import { env } from './config/env.js';
import { errorHandler, notFound } from './middleware/errorHandler.js';
import routes from './routes/index.js';

const app = express();

app.set('trust proxy', 1); // correct client IPs behind a proxy (for rate limiting)
app.disable('x-powered-by');
app.use(helmet());
app.use(cors({ origin: env.clientUrl.split(',').map((o) => o.trim()) }));
app.use(express.json({ limit: '200kb' }));

app.use('/api', routes);
app.use(notFound);
app.use(errorHandler);

async function start() {
  await connectDB();
  const server = app.listen(env.port, () => {
    console.log(`[server] NoteMate AI API listening on http://localhost:${env.port}`);
    if (!env.geminiApiKey) console.warn('[server] GEMINI_API_KEY is not set. Assistant features are disabled.');
  });

  const shutdown = async () => {
    server.close();
    await disconnectDB();
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

start().catch((err) => {
  console.error('[server] Failed to start:', err);
  process.exit(1);
});
