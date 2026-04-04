import apiClient from './apiClient';
import {
  ApiResponse,
  CreateTicketInput,
  PaginatedResult,
  Ticket,
  TicketListFilters,
  TicketStatus,
  User,
} from '../types';

function unwrapResponse<T>(response: { data: ApiResponse<T> }): T {
  if (response.data.data === undefined) {
    throw new Error(response.data.message || 'Missing response data');
  }

  return response.data.data;
}

export async function listTickets(filters: TicketListFilters): Promise<PaginatedResult<Ticket>> {
  const response = await apiClient.get<ApiResponse<PaginatedResult<Ticket>>>('/tickets', {
    params: filters,
  });

  return unwrapResponse(response);
}

export async function getTicket(ticketId: string): Promise<Ticket> {
  const response = await apiClient.get<ApiResponse<Ticket>>(`/tickets/${ticketId}`);
  return unwrapResponse(response);
}

export async function createTicket(input: CreateTicketInput): Promise<Ticket> {
  const response = await apiClient.post<ApiResponse<Ticket>>('/tickets', input);
  return unwrapResponse(response);
}

export async function changeTicketStatus(ticketId: string, status: TicketStatus): Promise<Ticket> {
  const response = await apiClient.patch<ApiResponse<Ticket>>(`/tickets/${ticketId}/status`, { status });
  return unwrapResponse(response);
}

export async function deleteTicket(ticketId: string): Promise<void> {
  await apiClient.delete<ApiResponse<null>>(`/tickets/${ticketId}`);
}

export async function listOrganizationUsers(): Promise<User[]> {
  const response = await apiClient.get<ApiResponse<User[]>>('/users');
  return unwrapResponse(response);
}