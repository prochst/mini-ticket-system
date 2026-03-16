import { Request } from 'express';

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
