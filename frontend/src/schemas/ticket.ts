import { z } from 'zod';

export const ticketStatuses = ['open', 'in_progress', 'resolved', 'closed'] as const;
export const ticketPriorities = ['low', 'medium', 'high', 'critical'] as const;
export const pageSizes = [10, 25, 50] as const;

export const ticketStatusSchema = z.enum(ticketStatuses);
export const ticketPrioritySchema = z.enum(ticketPriorities);

const nullableTrimmedString = z
  .string()
  .trim()
  .transform((value) => value || null)
  .nullable();

export const ticketFormSchema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(255, 'Title must be 255 characters or less'),
  description: nullableTrimmedString.optional(),
  priority: ticketPrioritySchema.default('medium'),
  assignedToId: z.string().uuid().nullable().optional(),
});

export type TicketFormValues = z.infer<typeof ticketFormSchema>;