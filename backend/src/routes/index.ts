import { Router } from 'express';
import authRoutes from './auth.routes';

const router = Router();

router.use('/auth', authRoutes);

// Candidates: add your ticket routes here
// router.use('/tickets', ticketRoutes);

export default router;
