import { BaseModel } from './BaseModel';

export class Organization extends BaseModel {
  static tableName = 'organizations';

  name!: string;
}
