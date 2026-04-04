import { Request } from 'express';
import { TicketPriority, TicketStatus } from '../models/Ticket';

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

export interface UserRecord {
  id: string;
  email: string;
  name: string;
  organization_id: string;
  created_at: string;
  updated_at: string;
}

export interface OrganizationRecord {
  id: string;
  name: string;
  created_at: string;
  updated_at: string;
}

export interface TicketRecord {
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
}

export interface AuthenticatedRequest extends Request {
  user: UserRecord;
}

export interface JWTPayload {
  userId: string;
  email: string;
  organizationId: string;
  iat?: number;
  exp?: number;
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}
