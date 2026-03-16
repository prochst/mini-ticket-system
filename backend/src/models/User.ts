import { RelationMappings } from 'objection';
import { BaseModel } from './BaseModel';
import { Organization } from './Organization';

export class User extends BaseModel {
  static tableName = 'users';

  email!: string;
  name!: string;
  password_hash!: string;
  organization_id!: string;

  static get relationMappings(): RelationMappings {
    return {
      organization: {
        relation: BaseModel.BelongsToOneRelation,
        modelClass: Organization,
        join: { from: 'users.organization_id', to: 'organizations.id' },
      },
    };
  }
}
