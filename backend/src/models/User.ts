import { QueryBuilder, RelationMappings } from 'objection';
import { BaseModel } from './BaseModel';
import { Organization } from './Organization';
import { Ticket } from './Ticket';

export class User extends BaseModel {
  static tableName = 'users';

  static modifiers = {
    publicFields(builder: QueryBuilder<User, User[]>) {
      builder.clearSelect().select('id', 'name', 'email', 'organization_id');
    },
    sessionFields(builder: QueryBuilder<User, User[]>) {
      builder.clearSelect().select(
        'id',
        'email',
        'name',
        'organization_id',
        'created_at',
        'updated_at'
      );
    },
  };

  email!: string;
  name!: string;
  password_hash!: string;
  organization_id!: string;

  organization?: Organization;
  createdTickets?: Ticket[];
  assignedTickets?: Ticket[];

  $formatJson(json: Record<string, unknown>): Record<string, unknown> {
    const serialized = super.$formatJson(json) as Record<string, unknown>;
    delete serialized.password_hash;
    return serialized;
  }

  static get relationMappings(): RelationMappings {
    return {
      organization: {
        relation: BaseModel.BelongsToOneRelation,
        modelClass: Organization,
        join: { from: 'users.organization_id', to: 'organizations.id' },
      },
      createdTickets: {
        relation: BaseModel.HasManyRelation,
        modelClass: Ticket,
        join: { from: 'users.id', to: 'tickets.created_by_id' },
      },
      assignedTickets: {
        relation: BaseModel.HasManyRelation,
        modelClass: Ticket,
        join: { from: 'users.id', to: 'tickets.assigned_to_id' },
      },
    };
  }
}
