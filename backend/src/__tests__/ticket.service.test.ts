import { describe, expect, it, jest } from '@jest/globals';
import { ForbiddenError } from '../errors/AppError';
import { Ticket, TicketStatus } from '../models/Ticket';
import { TicketFilters } from '../repositories/ticket.repository';
import { TicketService } from '../services/ticket.service';
import { PaginatedResult, UserRecord } from '../types';
import { PublicUserRecord } from '../repositories/user.repository';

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

type UserRepositoryMock = {
  findPublicByIdInOrganization: jest.MockedFunction<
    (userId: string, organizationId: string) => Promise<PublicUserRecord | undefined>
  >;
};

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

function createUserRepositoryMock(): UserRepositoryMock {
  return {
    findPublicByIdInOrganization: jest.fn() as UserRepositoryMock['findPublicByIdInOrganization'],
  };
}

const allowedTransitions: Array<[TicketStatus, TicketStatus]> = [
  ['open', 'in_progress'],
  ['in_progress', 'resolved'],
  ['resolved', 'in_progress'],
  ['resolved', 'closed'],
];

const invalidTransitions: Array<[TicketStatus, TicketStatus]> = [
  ['open', 'resolved'],
  ['open', 'closed'],
  ['in_progress', 'open'],
  ['in_progress', 'closed'],
  ['resolved', 'open'],
  ['closed', 'open'],
  ['closed', 'in_progress'],
  ['closed', 'resolved'],
];

describe('TicketService', () => {
  it('passes organizationId into list queries', async () => {
    const ticketRepository = createTicketRepositoryMock();
    const userRepository = createUserRepositoryMock();

    ticketRepository.findAllWithFilters.mockResolvedValue({
      items: [],
      meta: { page: 1, pageSize: 15, total: 0, totalPages: 1 },
    });

    const service = new TicketService({
      ticketRepository,
      userRepository,
    });

    await service.listTickets(authenticatedUser, { status: 'open', page: 1, pageSize: 15 });

    expect(ticketRepository.findAllWithFilters).toHaveBeenCalledWith(
      authenticatedUser.organization_id,
      { status: 'open', page: 1, pageSize: 15 }
    );
  });

  it('rejects assignees from another organization', async () => {
    const ticketRepository = createTicketRepositoryMock();
    const userRepository = createUserRepositoryMock();
    userRepository.findPublicByIdInOrganization.mockResolvedValue(undefined);

    const service = new TicketService({
      ticketRepository,
      userRepository,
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

  it.each(allowedTransitions)('allows status transition %s -> %s', async (fromStatus, toStatus) => {
    const ticketRepository = createTicketRepositoryMock();
    const userRepository = createUserRepositoryMock();
    const updatedTicket = createTicket({ status: toStatus });

    ticketRepository.findDetailedById.mockResolvedValue(createTicket({ status: fromStatus }));
    ticketRepository.updateTicket.mockResolvedValue(updatedTicket);

    const service = new TicketService({
      ticketRepository,
      userRepository,
    });

    await expect(
      service.changeStatus('10000000-0000-0000-0000-000000000001', authenticatedUser, {
        status: toStatus,
      })
    ).resolves.toEqual(updatedTicket);

    expect(ticketRepository.updateTicket).toHaveBeenCalledWith(
      '10000000-0000-0000-0000-000000000001',
      authenticatedUser.organization_id,
      { status: toStatus }
    );
  });

  it.each(invalidTransitions)(
    'rejects invalid status transition %s -> %s',
    async (fromStatus, toStatus) => {
      const ticketRepository = createTicketRepositoryMock();
      const userRepository = createUserRepositoryMock();
      ticketRepository.findDetailedById.mockResolvedValue(createTicket({ status: fromStatus }));

      const service = new TicketService({
        ticketRepository,
        userRepository,
      });

      await expect(
        service.changeStatus('10000000-0000-0000-0000-000000000001', authenticatedUser, {
          status: toStatus,
        })
      ).rejects.toMatchObject({
        code: 'INVALID_STATUS_TRANSITION',
        statusCode: 400,
      });

      expect(ticketRepository.updateTicket).not.toHaveBeenCalled();
    }
  );

  it('allows only the creator to delete a ticket', async () => {
    const ticketRepository = createTicketRepositoryMock();
    const userRepository = createUserRepositoryMock();
    ticketRepository.findDetailedById.mockResolvedValue(
      createTicket({ created_by_id: '00000000-0000-0000-0000-000000000002' })
    );

    const service = new TicketService({
      ticketRepository,
      userRepository,
    });

    await expect(
      service.deleteTicket('10000000-0000-0000-0000-000000000001', authenticatedUser)
    ).rejects.toBeInstanceOf(ForbiddenError);
  });
});