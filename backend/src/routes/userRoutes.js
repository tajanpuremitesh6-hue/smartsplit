import { Router } from 'express';
import * as authController from '../controllers/authController.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { changePasswordSchema, updateProfileSchema } from '../utils/validators.js';

const router = Router();

router.use(requireAuth);
router.patch('/me', validate(updateProfileSchema), authController.updateProfile);
router.patch('/me/password', validate(changePasswordSchema), authController.changePassword);
router.get('/lookup', authController.lookupUser);

export default router;
