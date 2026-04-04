export interface User {
  id: string;
  email: string;
  name: string;
  organization_id: string;
}

export type TicketStatus = 'open' | 'in_progress' | 'resolved' | 'closed';

export type TicketPriority = 'low' | 'medium' | 'high' | 'critical';

export interface Ticket {
  id: string;
  title: string;
  description?: string | null;
  status: TicketStatus;
  priority: TicketPriority;
  organization_id: string;
  created_by_id: string;
  assigned_to_id?: string | null;
  created_at: string;
  updated_at: string;
  creator?: User;
  assignee?: User | null;
}

export interface PaginationMeta {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface PaginatedResult<T> {
  items: T[];
  meta: PaginationMeta;
}

export interface TicketListFilters {
  status?: TicketStatus;
  priority?: TicketPriority;
  page: number;
  pageSize: 10 | 25 | 50;
}

export interface CreateTicketInput {
  title: string;
  description?: string | null;
  priority?: TicketPriority;
  assignedToId?: string | null;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  user: User;
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
  details?: Array<{ field: string; message: string }>;
}
