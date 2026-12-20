import { Router } from 'express';
import * as expenseController from '../controllers/expenseController.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { createExpenseSchema, updateExpenseSchema } from '../utils/validators.js';

const router = Router();

router.use(requireAuth);

router.get('/', expenseController.list);
router.post('/', validate(createExpenseSchema), expenseController.create);
router.get('/:expenseId', expenseController.getOne);
router.patch('/:expenseId', validate(updateExpenseSchema), expenseController.update);
router.delete('/:expenseId', expenseController.remove);

export default router;
