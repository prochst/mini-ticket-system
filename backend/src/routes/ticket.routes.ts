import { Router } from 'express';
import {
  changeTicketStatus,
  createTicket,
  deleteTicket,
  getTicket,
  listTickets,
  updateTicket,
} from '../controllers/ticket.controller';
import { requireAuth } from '../middleware/auth';
import { validateBody, validateParams, validateQuery } from '../middleware/zodValidation';
import {
  changeTicketStatusSchema,
  createTicketSchema,
  listTicketsQuerySchema,
  ticketIdParamsSchema,
  updateTicketSchema,
} from '../schemas/ticket.schema';

const router = Router();

router.use(requireAuth);

router.get('/', validateQuery(listTicketsQuerySchema), listTickets);
router.get('/:id', validateParams(ticketIdParamsSchema), getTicket);
router.post('/', validateBody(createTicketSchema), createTicket);
router.patch('/:id', validateParams(ticketIdParamsSchema), validateBody(updateTicketSchema), updateTicket);
router.patch(
  '/:id/status',
  validateParams(ticketIdParamsSchema),
  validateBody(changeTicketStatusSchema),
  changeTicketStatus
);
router.delete('/:id', validateParams(ticketIdParamsSchema), deleteTicket);

export default router;