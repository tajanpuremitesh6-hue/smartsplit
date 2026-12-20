import { createApp } from './src/app.js';
import { connectDB, disconnectDB } from './src/config/db.js';
import { env } from './src/config/env.js';
import { getGeminiConfig } from './src/config/gemini.js';

async function start() {
  try {
    await connectDB(env.MONGODB_URI);
    console.log('✓ Connected to MongoDB');
  } catch (err) {
    console.error('✗ Failed to connect to MongoDB:', err.message);
    process.exit(1);
  }

  const app = createApp();
  const server = app.listen(env.PORT, () => {
    const ai = getGeminiConfig();
    console.log(`✓ SmartSplit API running at http://localhost:${env.PORT}/api/v1`);
    console.log(`  Gemini AI: ${ai.enabled ? `enabled (${ai.model})` : 'not configured (optional)'}`);
  });

  const shutdown = async (signal) => {
    console.log(`\n${signal} received, shutting down gracefully…`);
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

start();
