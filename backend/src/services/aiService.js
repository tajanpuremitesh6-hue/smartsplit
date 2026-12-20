import { z } from 'zod';
import { getGeminiConfig } from '../config/gemini.js';
import { assertGroupMember } from '../middleware/authorize.js';
import { EXPENSE_CATEGORIES, SPLIT_TYPES } from '../utils/constants.js';
import { ApiError } from '../utils/ApiError.js';
import { getAnalyticsData } from './analyticsService.js';

const parsedExpenseResponseSchema = z.object({
  title: z.string().min(1).max(120),
  description: z.string().max(500).optional().default(''),
  amountPaise: z.number().int().positive(),
  category: z.enum(EXPENSE_CATEGORIES).catch('other'),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  payerId: z.string().optional(),
  splitType: z.enum(SPLIT_TYPES).catch('equal'),
  participantIds: z.array(z.string()).optional(),
});

const categorySuggestionSchema = z.object({
  category: z.enum(EXPENSE_CATEGORIES).catch('other'),
  confidence: z.number().min(0).max(1).optional().default(0.8),
});

const insightsResponseSchema = z.object({
  summary: z.string().min(1),
  highlights: z.array(z.string()).max(6).default([]),
  recommendations: z.array(z.string()).max(5).default([]),
});

function extractJsonText(rawText) {
  const trimmed = String(rawText || '').trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  return fenced ? fenced[1].trim() : trimmed;
}

async function callGeminiJSON({ systemPrompt, userPrompt }) {
  const cfg = getGeminiConfig();
  if (!cfg.enabled) {
    throw new ApiError(
      503,
      'Gemini AI is not configured yet. Add GEMINI_API_KEY in backend/.env to enable AI features.',
      { code: 'AI_NOT_CONFIGURED' }
    );
  }

  let res;
  try {
    res = await fetch(`${cfg.endpoint(cfg.model)}?key=${encodeURIComponent(cfg.apiKey)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
        generationConfig: {
          temperature: 0.2,
          responseMimeType: 'application/json',
        },
      }),
    });
  } catch (err) {
    throw new ApiError(502, `Could not reach Gemini API: ${err.message}`, {
      code: 'AI_NETWORK_ERROR',
    });
  }

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new ApiError(res.status === 429 ? 429 : 502, `Gemini API error (${res.status}): ${errText.slice(0, 200)}`, {
      code: res.status === 429 ? 'AI_RATE_LIMITED' : 'AI_UPSTREAM_ERROR',
    });
  }

  const json = await res.json();
  const text = json?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) {
    throw new ApiError(502, 'Gemini returned an empty response.', { code: 'AI_EMPTY_RESPONSE' });
  }

  try {
    return JSON.parse(extractJsonText(text));
  } catch {
    throw new ApiError(502, 'Gemini returned invalid JSON.', { code: 'AI_PARSE_ERROR' });
  }
}

/**
 * Parse natural language text into an unsaved expense draft for user confirmation.
 * NEVER writes to the database.
 */
export async function parseExpenseWithAI({ userId, text, groupId }) {
  const group = await assertGroupMember(groupId, userId, { populate: true });
  const members = (group.members || []).map((m) => ({
    id: String(m.user._id),
    name: m.user.name,
    isCurrentUser: String(m.user._id) === String(userId),
  }));
  const today = new Date().toISOString().slice(0, 10);

  const systemPrompt = [
    'You extract structured shared-expense drafts in Indian Rupees (INR) from natural language.',
    'Return ONLY valid JSON matching this exact schema:',
    '{ "title": string, "description": string, "amountPaise": integer, "category": string, "date": "YYYY-MM-DD", "payerId": string, "splitType": "equal"|"exact"|"percentage"|"unequal", "participantIds": string[] }',
    `Allowed categories: ${EXPENSE_CATEGORIES.join(', ')}.`,
    'Convert rupees to integer paise (e.g. ₹1,250.50 -> 125050).',
    'If the payer is "I" or "me" or unspecified, use the member where isCurrentUser is true.',
    'If participants are unspecified or "everyone", include all member IDs.',
    `Today's date is ${today}.`,
  ].join('\n');

  const userPrompt = `Group: ${group.name}\nMembers: ${JSON.stringify(members)}\nUser input: ${text}`;

  const raw = await callGeminiJSON({ systemPrompt, userPrompt });
  const parsed = parsedExpenseResponseSchema.safeParse(raw);
  if (!parsed.success) {
    throw new ApiError(502, 'AI could not produce a valid expense draft from that description.', {
      code: 'AI_SCHEMA_ERROR',
      details: parsed.error.issues,
    });
  }

  const memberIdSet = new Set(members.map((m) => m.id));
  const payerId = memberIdSet.has(parsed.data.payerId) ? parsed.data.payerId : String(userId);
  const payerName = members.find((m) => m.id === payerId)?.name || 'You';
  const validParticipants = (parsed.data.participantIds || []).filter((id) => memberIdSet.has(id));
  const participantIds = validParticipants.length ? [...new Set(validParticipants)] : members.map((m) => m.id);

  return {
    title: parsed.data.title,
    description: parsed.data.description,
    amountPaise: parsed.data.amountPaise,
    category: parsed.data.category,
    date: parsed.data.date || today,
    payer: payerId,
    payerName,
    splitType: parsed.data.splitType,
    participants: participantIds.map((id) => ({ user: id })),
    requiresConfirmation: true,
  };
}

export async function suggestCategoryWithAI({ title, description = '' }) {
  const systemPrompt = [
    'Classify an expense into the single best category.',
    `Allowed categories: ${EXPENSE_CATEGORIES.join(', ')}.`,
    'Return ONLY valid JSON: { "category": string, "confidence": number (0..1) }.',
  ].join('\n');

  const raw = await callGeminiJSON({
    systemPrompt,
    userPrompt: `Title: ${title}\nDescription: ${description || 'None'}`,
  });

  const parsed = categorySuggestionSchema.safeParse(raw);
  if (!parsed.success) {
    return { category: 'other', confidence: 0 };
  }
  return parsed.data;
}

export async function generateSpendingInsightsWithAI({ user, range = '6m', groupId }) {
  const analytics = await getAnalyticsData({
    userId: user._id,
    range,
    groupId,
  });

  // Send only anonymized aggregate figures (never emails/tokens/passwords)
  const aggregatePayload = {
    range,
    monthlyBudgetRupees: user.preferences?.budgetLimitPaise
      ? user.preferences.budgetLimitPaise / 100
      : null,
    summaryRupees: {
      totalGroupSpend: analytics.summary.totalGroupSpendPaise / 100,
      yourShare: analytics.summary.yourSharePaise / 100,
      totalPaidByYou: analytics.summary.totalPaidByYouPaise / 100,
      expenseCount: analytics.summary.expenseCount,
    },
    categoriesRupees: analytics.categoryBreakdown.map((c) => ({
      category: c.category,
      yourShare: c.totalPaise / 100,
    })),
    monthlyTrendRupees: analytics.monthlyTrend.map((m) => ({
      month: m.month,
      groupTotal: m.totalPaise / 100,
      yourShare: m.yourSharePaise / 100,
    })),
    groupComparisonRupees: analytics.groupComparison.map((g) => ({
      group: g.name,
      totalSpend: g.totalPaise / 100,
      yourShare: g.yourSharePaise / 100,
    })),
  };

  const systemPrompt = [
    'You are a concise, practical personal finance coach analyzing shared-expense analytics in INR (₹).',
    'Return ONLY valid JSON: { "summary": string, "highlights": string[], "recommendations": string[] }.',
    'Keep highlights (2-4 items) and recommendations (2-4 items) concrete, data-backed, and under 25 words each.',
    'If there are zero expenses, kindly encourage adding the first expense.',
  ].join('\n');

  const raw = await callGeminiJSON({
    systemPrompt,
    userPrompt: JSON.stringify(aggregatePayload),
  });

  const parsed = insightsResponseSchema.safeParse(raw);
  if (!parsed.success) {
    throw new ApiError(502, 'AI returned insights in an unexpected format.', {
      code: 'AI_SCHEMA_ERROR',
    });
  }
  return parsed.data;
}
