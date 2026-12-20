import { Router } from 'express';
import * as groupController from '../controllers/groupController.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { addMemberSchema, createGroupSchema, updateGroupSchema } from '../utils/validators.js';

const router = Router();

router.use(requireAuth);

router.get('/', groupController.list);
router.post('/', validate(createGroupSchema), groupController.create);
router.get('/:groupId', groupController.getOne);
router.patch('/:groupId', validate(updateGroupSchema), groupController.update);
router.delete('/:groupId', groupController.remove);
router.post('/:groupId/members', validate(addMemberSchema), groupController.addMember);
router.delete('/:groupId/members/:userId', groupController.removeMember);

export default router;
