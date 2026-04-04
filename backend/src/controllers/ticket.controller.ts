import { NextFunction, Request, Response } from 'express';
import { AuthenticatedRequest } from '../types';
import { TicketService } from '../services/ticket.service';
import { TicketFilters } from '../repositories/ticket.repository';

const ticketService = new TicketService();

function getTicketId(req: Request): string {
  return (req.params as { id: string }).id;
}

export async function listTickets(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = (req as AuthenticatedRequest).user;
    const filters = req.query as unknown as TicketFilters;
    const tickets = await ticketService.listTickets(user, filters);

    res.json({ success: true, data: tickets, message: 'Tickets fetched successfully' });
  } catch (error) {
    next(error);
  }
}

export async function getTicket(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = (req as AuthenticatedRequest).user;
    const ticket = await ticketService.getTicket(getTicketId(req), user);

    res.json({ success: true, data: ticket, message: 'Ticket fetched successfully' });
  } catch (error) {
    next(error);
  }
}

export async function createTicket(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = (req as AuthenticatedRequest).user;
    const ticket = await ticketService.createTicket(user, req.body);

    res.status(201).json({ success: true, data: ticket, message: 'Ticket created successfully' });
  } catch (error) {
    next(error);
  }
}

export async function updateTicket(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = (req as AuthenticatedRequest).user;
    const ticket = await ticketService.updateTicket(getTicketId(req), user, req.body);

    res.json({ success: true, data: ticket, message: 'Ticket updated successfully' });
  } catch (error) {
    next(error);
  }
}

export async function changeTicketStatus(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = (req as AuthenticatedRequest).user;
    const ticket = await ticketService.changeStatus(getTicketId(req), user, req.body);

    res.json({ success: true, data: ticket, message: 'Ticket status updated successfully' });
  } catch (error) {
    next(error);
  }
}

export async function deleteTicket(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = (req as AuthenticatedRequest).user;
    await ticketService.deleteTicket(getTicketId(req), user);

    res.json({ success: true, data: null, message: 'Ticket deleted successfully' });
  } catch (error) {
    next(error);
  }
}