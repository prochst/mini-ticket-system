import { Ticket, TicketPriority, TicketStatus } from '../models/Ticket';
import { BaseRepository } from './BaseRepository';
import { PaginatedResult } from '../types';

const TICKET_GRAPH = '[creator(publicFields), assignee(publicFields)]';

export interface TicketFilters {
  status?: TicketStatus;
  priority?: TicketPriority;
  page: number;
  pageSize: 5 | 15 | 30;
}

export class TicketRepository extends BaseRepository<Ticket> {
  constructor() {
    super(Ticket);
  }

  private withOrganizationScopedGraph(
    query: Ticket['QueryBuilderType'],
    organizationId: string
  ): Ticket['QueryBuilderType'] {
    return query
      .withGraphFetched(TICKET_GRAPH)
      .modifyGraph('creator', (builder) => {
        builder.where('users.organization_id', organizationId);
      })
      .modifyGraph('assignee', (builder) => {
        builder.where('users.organization_id', organizationId);
      });
  }

  async findAllWithFilters(
    organizationId: string,
    filters: TicketFilters
  ): Promise<PaginatedResult<Ticket>> {
    const baseQuery = this.queryForOrganization(organizationId).orderBy(this.column('created_at'), 'desc');

    if (filters.status) {
      baseQuery.where(this.column('status'), filters.status);
    }

    if (filters.priority) {
      baseQuery.where(this.column('priority'), filters.priority);
    }

    const page = filters.page - 1;
    const result = await this.withOrganizationScopedGraph(baseQuery.clone(), organizationId).page(
      page,
      filters.pageSize
    );

    return {
      items: result.results as Ticket[],
      meta: {
        page: filters.page,
        pageSize: filters.pageSize,
        total: result.total,
        totalPages: Math.max(1, Math.ceil(result.total / filters.pageSize)),
      },
    };
  }

  async findDetailedById(id: string, organizationId: string): Promise<Ticket | undefined> {
    const ticket = await this.withOrganizationScopedGraph(
      this.queryForOrganization(organizationId).where(this.column('id'), id),
      organizationId
    ).first();

    return ticket as Ticket | undefined;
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