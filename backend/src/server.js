/**
 * Entry point: connect to MongoDB, then start the HTTP server.
 */
import { env } from './config/env.js';
import { connectDB, disconnectDB } from './config/db.js';
import { createApp } from './app.js';

async function start() {
  try {
    await connectDB();
  } catch {
    // connectDB already printed a detailed explanation.
    process.exit(1);
  }

  const app = createApp();
  const server = app.listen(env.PORT, () => {
    console.log(`[api] Smart Pet Care System API listening on http://localhost:${env.PORT}/api`);
    console.log(env.GOOGLE_KEY
      ? '[api] Google Maps: enabled (Vet Locator opens on the Google map)'
      : '[api] Google Maps: disabled (Vet Locator uses our own clinic map)');
  });

  // Graceful shutdown (Ctrl+C locally, SIGTERM on hosting platforms)
  const shutdown = async (signal) => {
    console.log(`\n[api] ${signal} received, shutting down...`);
    server.close();
    await disconnectDB().catch(() => {});
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

start();
