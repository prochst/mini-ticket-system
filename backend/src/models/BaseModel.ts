import { Model } from 'objection';

export class BaseModel extends Model {
  id!: string;
  created_at!: string;
  updated_at!: string;

  $beforeUpdate(): void {
    this.updated_at = new Date().toISOString();
  }
}
