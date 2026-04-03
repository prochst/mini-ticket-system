import { Ticket, TicketPriority, TicketStatus } from '../models/Ticket';
import { BaseRepository } from './BaseRepository';

export interface TicketFilters {
  status?: TicketStatus;
  priority?: TicketPriority;
}

export class TicketRepository extends BaseRepository<Ticket> {
  constructor() {
    super(Ticket);
  }

  async findAllWithFilters(organizationId: string, filters: TicketFilters): Promise<Ticket[]> {
    const query = this.modelClass
      .query()
      .where('organization_id', organizationId)
      .withGraphFetched('[creator, assignee]')
      .orderBy('created_at', 'desc');

    if (filters.status) {
      query.where('status', filters.status);
    }

    if (filters.priority) {
      query.where('priority', filters.priority);
    }

    return query as unknown as Ticket[];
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