import { Router } from 'express';
import { login, refresh, me } from '../controllers/auth.controller';
import { validateBody } from '../middleware/zodValidation';
import { loginSchema, refreshSchema } from '../schemas/auth.schema';
import { requireAuth } from '../middleware/auth';

const router = Router();

router.post('/login', validateBody(loginSchema), login);
router.post('/refresh', validateBody(refreshSchema), refresh);
router.get('/me', requireAuth, me);

export default router;
