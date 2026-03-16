import { Model, ModelClass } from 'objection';

export class BaseRepository<T extends Model> {
  constructor(protected modelClass: ModelClass<T>) {}

  async findById(id: string, organizationId: string): Promise<T | undefined> {
    return this.modelClass
      .query()
      .findById(id)
      .where('organization_id', organizationId);
  }

  async findAll(organizationId: string): Promise<T[]> {
    return this.modelClass
      .query()
      .where('organization_id', organizationId);
  }

  async create(data: Partial<T>): Promise<T> {
    return this.modelClass
      .query()
      .insert(data)
      .returning('*') as Promise<T>;
  }

  async update(id: string, organizationId: string, data: Partial<T>): Promise<T | undefined> {
    // First verify the record belongs to this organization
    const existing = await this.findById(id, organizationId);
    if (!existing) return undefined;

    return this.modelClass
      .query()
      .patchAndFetchById(id, data);
  }

  async delete(id: string, organizationId: string): Promise<number> {
    return this.modelClass
      .query()
      .delete()
      .where('id', id)
      .where('organization_id', organizationId);
  }
}
