import { AppError, ForbiddenError } from '../errors/AppError';
import { Ticket, TicketPriority, TicketStatus } from '../models/Ticket';
import { PaginatedResult, UserRecord } from '../types';
import { TicketFilters, TicketRepository } from '../repositories/ticket.repository';
import { PublicUserRecord, UserRepository } from '../repositories/user.repository';

export interface CreateTicketInput {
  title: string;
  description?: string | null;
  priority?: TicketPriority;
  assignedToId?: string | null;
}

export interface UpdateTicketInput {
  title?: string;
  description?: string | null;
  priority?: TicketPriority;
  assignedToId?: string | null;
}

export interface ChangeTicketStatusInput {
  status: TicketStatus;
}

interface TicketServiceDependencies {
  ticketRepository: Pick<
    TicketRepository,
    'findAllWithFilters' | 'findDetailedById' | 'createTicket' | 'updateTicket' | 'delete'
  >;
  userRepository: Pick<UserRepository, 'findPublicByIdInOrganization'>;
}

const ALLOWED_STATUS_TRANSITIONS: Record<TicketStatus, TicketStatus[]> = {
  open: ['in_progress'],
  in_progress: ['resolved'],
  resolved: ['in_progress', 'closed'],
  closed: [],
};

function createTicketNotFoundError(): AppError {
  return new AppError(404, 'TICKET_NOT_FOUND', 'Ticket not found');
}

function createInvalidAssigneeError(): AppError {
  return new AppError(400, 'INVALID_ASSIGNEE', 'Assigned user must belong to the same organization');
}

function createInvalidTransitionError(from: TicketStatus, to: TicketStatus): AppError {
  return new AppError(
    400,
    'INVALID_STATUS_TRANSITION',
    `Cannot transition from '${from}' to '${to}'`
  );
}

export class TicketService {
  private readonly ticketRepository: TicketServiceDependencies['ticketRepository'];
  private readonly userRepository: TicketServiceDependencies['userRepository'];

  constructor(dependencies?: Partial<TicketServiceDependencies>) {
    this.ticketRepository = dependencies?.ticketRepository ?? new TicketRepository();
    this.userRepository = dependencies?.userRepository ?? new UserRepository();
  }

  async listTickets(user: UserRecord, filters: TicketFilters): Promise<PaginatedResult<Ticket>> {
    return this.ticketRepository.findAllWithFilters(user.organization_id, filters);
  }

  async getTicket(id: string, user: UserRecord): Promise<Ticket> {
    const ticket = await this.ticketRepository.findDetailedById(id, user.organization_id);
    if (!ticket) {
      throw createTicketNotFoundError();
    }

    return ticket;
  }

  async createTicket(user: UserRecord, input: CreateTicketInput): Promise<Ticket> {
    await this.assertValidAssignee(input.assignedToId ?? null, user.organization_id);

    return this.ticketRepository.createTicket({
      title: input.title,
      description: input.description ?? null,
      priority: input.priority ?? 'medium',
      status: 'open',
      organization_id: user.organization_id,
      created_by_id: user.id,
      assigned_to_id: input.assignedToId ?? null,
    });
  }

  async updateTicket(id: string, user: UserRecord, input: UpdateTicketInput): Promise<Ticket> {
    const existingTicket = await this.ticketRepository.findDetailedById(id, user.organization_id);
    if (!existingTicket) {
      throw createTicketNotFoundError();
    }

    if (input.assignedToId !== undefined) {
      await this.assertValidAssignee(input.assignedToId, user.organization_id);
    }

    const updatedTicket = await this.ticketRepository.updateTicket(id, user.organization_id, {
      title: input.title,
      description: input.description,
      priority: input.priority,
      assigned_to_id: input.assignedToId,
    });

    if (!updatedTicket) {
      throw createTicketNotFoundError();
    }

    return updatedTicket;
  }

  async changeStatus(
    id: string,
    user: UserRecord,
    input: ChangeTicketStatusInput
  ): Promise<Ticket> {
    const existingTicket = await this.ticketRepository.findDetailedById(id, user.organization_id);
    if (!existingTicket) {
      throw createTicketNotFoundError();
    }

    const allowedTransitions = ALLOWED_STATUS_TRANSITIONS[existingTicket.status];
    if (!allowedTransitions.includes(input.status)) {
      throw createInvalidTransitionError(existingTicket.status, input.status);
    }

    const updatedTicket = await this.ticketRepository.updateTicket(id, user.organization_id, {
      status: input.status,
    });

    if (!updatedTicket) {
      throw createTicketNotFoundError();
    }

    return updatedTicket;
  }

  async deleteTicket(id: string, user: UserRecord): Promise<void> {
    const existingTicket = await this.ticketRepository.findDetailedById(id, user.organization_id);
    if (!existingTicket) {
      throw createTicketNotFoundError();
    }

    if (existingTicket.created_by_id !== user.id) {
      throw new ForbiddenError('Only the ticket creator can delete this ticket');
    }

    await this.ticketRepository.delete(id, user.organization_id);
  }

  private async assertValidAssignee(
    assignedToId: string | null | undefined,
    organizationId: string
  ): Promise<void> {
    if (!assignedToId) {
      return;
    }

    const assignee = await this.userRepository.findPublicByIdInOrganization(
      assignedToId,
      organizationId
    );

    if (!assignee) {
      throw createInvalidAssigneeError();
    }
  }
}