import { describe, expect, it, jest } from '@jest/globals';
import { ForbiddenError } from '../errors/AppError';
import { Ticket } from '../models/Ticket';
import { User } from '../models/User';
import { TicketFilters } from '../repositories/ticket.repository';
import { TicketService } from '../services/ticket.service';
import { PaginatedResult, UserRecord } from '../types';

type TicketRepositoryMock = {
  findAllWithFilters: jest.MockedFunction<
    (organizationId: string, filters: TicketFilters) => Promise<PaginatedResult<Ticket>>
  >;
  findDetailedById: jest.MockedFunction<
    (id: string, organizationId: string) => Promise<Ticket | undefined>
  >;
  createTicket: jest.MockedFunction<(data: Partial<Ticket>) => Promise<Ticket>>;
  updateTicket: jest.MockedFunction<
    (id: string, organizationId: string, data: Partial<Ticket>) => Promise<Ticket | undefined>
  >;
  delete: jest.MockedFunction<(id: string, organizationId: string) => Promise<number>>;
};

type FindUserByIdMock = jest.MockedFunction<
  (userId: string) => Promise<Pick<User, 'id' | 'organization_id'> | undefined>
>;

const authenticatedUser: UserRecord = {
  id: '00000000-0000-0000-0000-000000000001',
  email: 'alice@acme.com',
  name: 'Alice Johnson',
  organization_id: 'a0000000-0000-0000-0000-000000000001',
  created_at: '2026-03-16T00:00:00.000Z',
  updated_at: '2026-03-16T00:00:00.000Z',
};

function createTicket(overrides: Partial<Ticket> = {}): Ticket {
  return {
    id: '10000000-0000-0000-0000-000000000001',
    title: 'Broken login',
    description: 'Cannot sign in',
    status: 'open',
    priority: 'medium',
    organization_id: authenticatedUser.organization_id,
    created_by_id: authenticatedUser.id,
    assigned_to_id: null,
    created_at: '2026-03-16T00:00:00.000Z',
    updated_at: '2026-03-16T00:00:00.000Z',
    ...overrides,
  } as Ticket;
}

function createTicketRepositoryMock(): TicketRepositoryMock {
  return {
    findAllWithFilters: jest.fn() as TicketRepositoryMock['findAllWithFilters'],
    findDetailedById: jest.fn() as TicketRepositoryMock['findDetailedById'],
    createTicket: jest.fn() as TicketRepositoryMock['createTicket'],
    updateTicket: jest.fn() as TicketRepositoryMock['updateTicket'],
    delete: jest.fn() as TicketRepositoryMock['delete'],
  };
}

function createFindUserByIdMock(): FindUserByIdMock {
  return jest.fn() as FindUserByIdMock;
}

describe('TicketService', () => {
  it('passes organizationId into list queries', async () => {
    const ticketRepository = createTicketRepositoryMock();
    const findUserById = createFindUserByIdMock();

    ticketRepository.findAllWithFilters.mockResolvedValue({
      items: [],
      meta: { page: 1, pageSize: 10, total: 0, totalPages: 1 },
    });

    const service = new TicketService({
      ticketRepository,
      findUserById,
    });

    await service.listTickets(authenticatedUser, { status: 'open', page: 1, pageSize: 10 });

    expect(ticketRepository.findAllWithFilters).toHaveBeenCalledWith(
      authenticatedUser.organization_id,
      { status: 'open', page: 1, pageSize: 10 }
    );
  });

  it('rejects assignees from another organization', async () => {
    const ticketRepository = createTicketRepositoryMock();
    const findUserById = createFindUserByIdMock();
    findUserById.mockResolvedValue({
      id: '00000000-0000-0000-0000-000000000004',
      organization_id: 'b0000000-0000-0000-0000-000000000002',
    });

    const service = new TicketService({
      ticketRepository,
      findUserById,
    });

    await expect(
      service.createTicket(authenticatedUser, {
        title: 'Cross-org assignment',
        assignedToId: '00000000-0000-0000-0000-000000000004',
      })
    ).rejects.toMatchObject({
      code: 'INVALID_ASSIGNEE',
      statusCode: 400,
    });
  });

  it('rejects invalid status transitions', async () => {
    const ticketRepository = createTicketRepositoryMock();
    const findUserById = createFindUserByIdMock();
    ticketRepository.findDetailedById.mockResolvedValue(createTicket({ status: 'open' }));

    const service = new TicketService({
      ticketRepository,
      findUserById,
    });

    await expect(
      service.changeStatus('10000000-0000-0000-0000-000000000001', authenticatedUser, {
        status: 'closed',
      })
    ).rejects.toMatchObject({
      code: 'INVALID_STATUS_TRANSITION',
      statusCode: 400,
    });
  });

  it('allows only the creator to delete a ticket', async () => {
    const ticketRepository = createTicketRepositoryMock();
    const findUserById = createFindUserByIdMock();
    ticketRepository.findDetailedById.mockResolvedValue(
      createTicket({ created_by_id: '00000000-0000-0000-0000-000000000002' })
    );

    const service = new TicketService({
      ticketRepository,
      findUserById,
    });

    await expect(
      service.deleteTicket('10000000-0000-0000-0000-000000000001', authenticatedUser)
    ).rejects.toBeInstanceOf(ForbiddenError);
  });
});