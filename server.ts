import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Fixed unlock instant: January 5, 2027 at 12:00:00 AM Asia/Kolkata (IST, UTC+05:30)
const UNLOCK_TIMESTAMP_MS = Date.parse('2027-01-05T00:00:00+05:30');
const PORT = Number(process.env.PORT) || 3000;

async function startServer() {
  const app = express();
  app.set('trust proxy', true);

  // Authoritative server clock endpoint — never trusts client device time
  app.get('/api/unlock-status', (_req, res) => {
    const serverNowMs = Date.now();
    const remainingMs = Math.max(0, UNLOCK_TIMESTAMP_MS - serverNowMs);
    const unlocked = serverNowMs >= UNLOCK_TIMESTAMP_MS;

    res.set({
      'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
      Pragma: 'no-cache',
      Expires: '0',
      'Surrogate-Control': 'no-store',
    });

    res.json({
      serverNowMs,
      unlockAtMs: UNLOCK_TIMESTAMP_MS,
      unlockAtIsoIst: '2027-01-05T00:00:00+05:30',
      remainingMs,
      unlocked,
    });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Not found');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
