import http from 'http';
import { env } from './config/env.js';
import { connectDatabase } from './config/db.js';
import { createApp } from './app.js';
import { initSocket } from './sockets/socketManager.js';
import { seedDatabaseIfEmpty } from './utils/seed.js';

async function start() {
  await connectDatabase();
  if (env.useInMemoryDb) {
    await seedDatabaseIfEmpty();
  }

  const app = createApp();
  const server = http.createServer(app);
  initSocket(server);

  server.listen(env.port, () => {
    console.log(`[Backend] SmartReach API + Socket.IO running on port ${env.port}`);
  });
}

start().catch((err) => {
  console.error('[Startup Error]', err);
  process.exit(1);
});
