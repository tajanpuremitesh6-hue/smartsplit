import { asyncHandler } from '../utils/asyncHandler.js';
import {
  generateSpendingInsightsWithAI,
  parseExpenseWithAI,
  suggestCategoryWithAI,
} from '../services/aiService.js';

export const parseExpense = asyncHandler(async (req, res) => {
  const draft = await parseExpenseWithAI({
    userId: req.user._id,
    text: req.body.text,
    groupId: req.body.groupId,
  });
  res.json({ success: true, draft });
});

export const suggestCategory = asyncHandler(async (req, res) => {
  const result = await suggestCategoryWithAI(req.body);
  res.json({ success: true, ...result });
});

export const insights = asyncHandler(async (req, res) => {
  const data = await generateSpendingInsightsWithAI({
    user: req.user,
    range: req.body.range,
    groupId: req.body.groupId,
  });
  res.json({ success: true, insights: data });
});
