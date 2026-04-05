import { RelationMappings } from 'objection';
import { BaseModel } from './BaseModel';
import { Organization } from './Organization';
import { User } from './User';

export const TICKET_STATUSES = ['open', 'in_progress', 'resolved', 'closed'] as const;
export const TICKET_PRIORITIES = ['low', 'medium', 'high', 'critical'] as const;

export type TicketStatus = (typeof TICKET_STATUSES)[number];
export type TicketPriority = (typeof TICKET_PRIORITIES)[number];

export class Ticket extends BaseModel {
  static tableName = 'tickets';

  title!: string;
  description?: string | null;
  status!: TicketStatus;
  priority!: TicketPriority;
  organization_id!: string;
  created_by_id!: string;
  assigned_to_id?: string | null;

  organization?: Organization;
  creator?: User;
  assignee?: User | null;

  static get relationMappings(): RelationMappings {
    return {
      organization: {
        relation: BaseModel.BelongsToOneRelation,
        modelClass: Organization,
        join: { from: 'tickets.organization_id', to: 'organizations.id' },
      },
      creator: {
        relation: BaseModel.BelongsToOneRelation,
        modelClass: User,
        join: { from: 'tickets.created_by_id', to: 'users.id' },
      },
      assignee: {
        relation: BaseModel.BelongsToOneRelation,
        modelClass: User,
        join: { from: 'tickets.assigned_to_id', to: 'users.id' },
      },
    };
  }
}