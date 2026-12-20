import { createApp } from '../src/app.js';
import { connectDB } from '../src/config/db.js';
import { env } from '../src/config/env.js';

const app = createApp();

export default async function handler(req, res) {
  try {
    await connectDB(env.MONGODB_URI);
  } catch (err) {
    console.error('[Vercel DB Error]', err.message);
    res.status(500).json({
      success: false,
      code: 'DB_CONNECTION_ERROR',
      message: 'Failed to connect to MongoDB. Check MONGODB_URI in Vercel environment variables.',
    });
    return;
  }
  return app(req, res);
}
