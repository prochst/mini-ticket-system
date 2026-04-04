import { Router } from 'express';
import { requireAuth } from '../middleware/auth';
import { validateQuery } from '../middleware/zodValidation';
import { listUsers } from '../controllers/user.controller';
import { listUsersQuerySchema } from '../schemas/user.schema';

const router = Router();

router.use(requireAuth);

router.get('/', validateQuery(listUsersQuerySchema), listUsers);

export default router;