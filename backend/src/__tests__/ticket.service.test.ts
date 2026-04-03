import { ForbiddenError } from '../errors/AppError';
import { Ticket } from '../models/Ticket';
import { TicketService } from '../services/ticket.service';
import { UserRecord } from '../types';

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

describe('TicketService', () => {
  it('passes organizationId into list queries', async () => {
    const ticketRepository = {
      findAllWithFilters: jest.fn().mockResolvedValue([]),
      findDetailedById: jest.fn(),
      createTicket: jest.fn(),
      updateTicket: jest.fn(),
      delete: jest.fn(),
    };

    const service = new TicketService({
      ticketRepository,
      findUserById: jest.fn(),
    });

    await service.listTickets(authenticatedUser, { status: 'open' });

    expect(ticketRepository.findAllWithFilters).toHaveBeenCalledWith(
      authenticatedUser.organization_id,
      { status: 'open' }
    );
  });

  it('rejects assignees from another organization', async () => {
    const service = new TicketService({
      ticketRepository: {
        findAllWithFilters: jest.fn(),
        findDetailedById: jest.fn(),
        createTicket: jest.fn(),
        updateTicket: jest.fn(),
        delete: jest.fn(),
      },
      findUserById: jest.fn().mockResolvedValue({
        id: '00000000-0000-0000-0000-000000000004',
        organization_id: 'b0000000-0000-0000-0000-000000000002',
      }),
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
    const service = new TicketService({
      ticketRepository: {
        findAllWithFilters: jest.fn(),
        findDetailedById: jest.fn().mockResolvedValue(createTicket({ status: 'open' })),
        createTicket: jest.fn(),
        updateTicket: jest.fn(),
        delete: jest.fn(),
      },
      findUserById: jest.fn(),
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
    const service = new TicketService({
      ticketRepository: {
        findAllWithFilters: jest.fn(),
        findDetailedById: jest.fn().mockResolvedValue(
          createTicket({ created_by_id: '00000000-0000-0000-0000-000000000002' })
        ),
        createTicket: jest.fn(),
        updateTicket: jest.fn(),
        delete: jest.fn(),
      },
      findUserById: jest.fn(),
    });

    await expect(
      service.deleteTicket('10000000-0000-0000-0000-000000000001', authenticatedUser)
    ).rejects.toBeInstanceOf(ForbiddenError);
  });
});