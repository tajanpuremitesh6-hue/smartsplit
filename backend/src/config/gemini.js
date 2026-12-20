import { env } from './env.js';

export function getGeminiConfig() {
  return {
    apiKey: env.GEMINI_API_KEY?.trim() || '',
    model: env.GEMINI_MODEL || 'gemini-3.5-flash-lite',
    enabled: Boolean(env.GEMINI_API_KEY?.trim()),
    endpoint(model = env.GEMINI_MODEL || 'gemini-3.5-flash-lite') {
      return `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
    },
  };
}
