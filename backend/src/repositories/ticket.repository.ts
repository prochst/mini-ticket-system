import { Ticket, TicketPriority, TicketStatus } from '../models/Ticket';
import { BaseRepository } from './BaseRepository';
import { PaginatedResult } from '../types';

export interface TicketFilters {
  status?: TicketStatus;
  priority?: TicketPriority;
  page: number;
  pageSize: 10 | 25 | 50;
}

export class TicketRepository extends BaseRepository<Ticket> {
  constructor() {
    super(Ticket);
  }

  async findAllWithFilters(
    organizationId: string,
    filters: TicketFilters
  ): Promise<PaginatedResult<Ticket>> {
    const baseQuery = this.modelClass
      .query()
      .where('organization_id', organizationId)
      .orderBy('created_at', 'desc');

    if (filters.status) {
      baseQuery.where('status', filters.status);
    }

    if (filters.priority) {
      baseQuery.where('priority', filters.priority);
    }

    const page = filters.page - 1;
    const result = await baseQuery
      .clone()
      .withGraphFetched('[creator, assignee]')
      .page(page, filters.pageSize);

    return {
      items: result.results as unknown as Ticket[],
      meta: {
        page: filters.page,
        pageSize: filters.pageSize,
        total: result.total,
        totalPages: Math.max(1, Math.ceil(result.total / filters.pageSize)),
      },
    };
  }

  async findDetailedById(id: string, organizationId: string): Promise<Ticket | undefined> {
    return this.modelClass
      .query()
      .where('id', id)
      .where('organization_id', organizationId)
      .withGraphFetched('[creator, assignee]')
      .first() as unknown as Ticket | undefined;
  }

  async createTicket(data: Partial<Ticket>): Promise<Ticket> {
    const ticket = await this.create(data);
    return this.findDetailedById(ticket.id, ticket.organization_id) as Promise<Ticket>;
  }

  async updateTicket(
    id: string,
    organizationId: string,
    data: Partial<Ticket>
  ): Promise<Ticket | undefined> {
    const updated = await this.update(id, organizationId, data);
    if (!updated) {
      return undefined;
    }

    return this.findDetailedById(id, organizationId);
  }
}