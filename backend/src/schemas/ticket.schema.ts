import { z } from 'zod';
import { TICKET_PRIORITIES, TICKET_STATUSES } from '../models/Ticket';

const nullableTrimmedString = z
  .string()
  .trim()
  .transform((value) => value || null)
  .nullable();

export const ticketStatusSchema = z.enum(TICKET_STATUSES);
export const ticketPrioritySchema = z.enum(TICKET_PRIORITIES);

export const ticketIdParamsSchema = z.object({
  id: z.string().uuid(),
});

export const listTicketsQuerySchema = z.object({
  status: ticketStatusSchema.optional(),
  priority: ticketPrioritySchema.optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().pipe(z.union([z.literal(10), z.literal(25), z.literal(50)])).default(10),
});

export const createTicketSchema = z.object({
  title: z.string().trim().min(1).max(255),
  description: nullableTrimmedString.optional(),
  priority: ticketPrioritySchema.optional(),
  assignedToId: z.string().uuid().nullable().optional(),
});

export const updateTicketSchema = z
  .object({
    title: z.string().trim().min(1).max(255).optional(),
    description: nullableTrimmedString.optional(),
    priority: ticketPrioritySchema.optional(),
    assignedToId: z.string().uuid().nullable().optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: 'At least one field must be provided',
  });

export const changeTicketStatusSchema = z.object({
  status: ticketStatusSchema,
});