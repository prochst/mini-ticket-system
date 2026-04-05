import { RelationMappings } from 'objection';
import { BaseModel } from './BaseModel';
import { Ticket } from './Ticket';
import { User } from './User';

export class Organization extends BaseModel {
  static tableName = 'organizations';

  name!: string;

  users?: User[];
  tickets?: Ticket[];

  static get relationMappings(): RelationMappings {
    return {
      users: {
        relation: BaseModel.HasManyRelation,
        modelClass: User,
        join: { from: 'organizations.id', to: 'users.organization_id' },
      },
      tickets: {
        relation: BaseModel.HasManyRelation,
        modelClass: Ticket,
        join: { from: 'organizations.id', to: 'tickets.organization_id' },
      },
    };
  }
}
