import { Router } from 'express';
import * as settlementController from '../controllers/settlementController.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { createSettlementSchema } from '../utils/validators.js';

const router = Router();

router.use(requireAuth);

router.get('/', settlementController.list);
router.post('/', validate(createSettlementSchema), settlementController.create);
router.delete('/:settlementId', settlementController.remove);

export default router;
