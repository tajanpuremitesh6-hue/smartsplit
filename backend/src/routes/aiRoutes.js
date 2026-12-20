import { Router } from 'express';
import * as aiController from '../controllers/aiController.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { aiRateLimiter } from '../middleware/rateLimiter.js';
import {
  aiInsightsSchema,
  aiParseExpenseSchema,
  aiSuggestCategorySchema,
} from '../utils/validators.js';

const router = Router();

router.use(requireAuth);
router.use(aiRateLimiter);

router.post('/parse-expense', validate(aiParseExpenseSchema), aiController.parseExpense);
router.post('/suggest-category', validate(aiSuggestCategorySchema), aiController.suggestCategory);
router.post('/insights', validate(aiInsightsSchema), aiController.insights);

export default router;
