import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import TicketsPage from '../pages/TicketsPage';
import { useAuth } from '../contexts/AuthContext';
import * as ticketApi from '../services/ticketApi';

vi.mock('../contexts/AuthContext', () => ({
  useAuth: vi.fn(),
}));

vi.mock('../services/ticketApi', async () => {
  const actual = await vi.importActual<typeof import('../services/ticketApi')>('../services/ticketApi');
  return {
    ...actual,
    listTickets: vi.fn(),
    getTicket: vi.fn(),
    createTicket: vi.fn(),
    changeTicketStatus: vi.fn(),
    deleteTicket: vi.fn(),
    listOrganizationUsers: vi.fn(),
  };
});

const mockedUseAuth = vi.mocked(useAuth);

describe('TicketsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();

    mockedUseAuth.mockReturnValue({
      user: { id: '1', email: 'alice@acme.com', name: 'Alice', organization_id: 'org-1' },
      isLoading: false,
      isAuthenticated: true,
      login: vi.fn(),
      logout: vi.fn(),
    });

    vi.mocked(ticketApi.listOrganizationUsers).mockResolvedValue([]);
  });

  it('renders the empty state when no tickets are returned', async () => {
    vi.mocked(ticketApi.listTickets).mockResolvedValue({
      items: [],
      meta: { page: 1, pageSize: 5, total: 0, totalPages: 1 },
    });

    render(
      <MemoryRouter
        initialEntries={['/tickets']}
        future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
      >
        <TicketsPage />
      </MemoryRouter>
    );

    expect(await screen.findByText('No tickets yet')).toBeInTheDocument();
  });

  it('renders an API error when the list request fails', async () => {
    vi.mocked(ticketApi.listTickets).mockRejectedValue(new Error('Unable to load tickets.'));

    render(
      <MemoryRouter
        initialEntries={['/tickets']}
        future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
      >
        <TicketsPage />
      </MemoryRouter>
    );

    expect(await screen.findByText('Unable to load tickets.')).toBeInTheDocument();
  });
});