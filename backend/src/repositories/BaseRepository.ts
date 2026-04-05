import { Model, ModelClass, PartialModelObject } from 'objection';

type OrganizationScopedModel = Model & {
  id: string;
  organization_id: string;
};

export class BaseRepository<T extends OrganizationScopedModel> {
  constructor(protected modelClass: ModelClass<T>) {}

  protected get tableName(): string {
    return this.modelClass.tableName;
  }

  protected column(columnName: string): string {
    return `${this.tableName}.${columnName}`;
  }

  protected query() {
    return this.modelClass.query();
  }

  protected queryForOrganization(organizationId: string) {
    return this.query().where(this.column('organization_id'), organizationId);
  }

  async findById(id: string, organizationId: string): Promise<T | undefined> {
    return this.queryForOrganization(organizationId)
      .where(this.column('id'), id)
      .first() as unknown as T | undefined;
  }

  async findAll(organizationId: string): Promise<T[]> {
    return this.queryForOrganization(organizationId) as unknown as T[];
  }

  async create(data: PartialModelObject<T>): Promise<T> {
    return this.query().insertAndFetch(data) as unknown as Promise<T>;
  }

  async update(
    id: string,
    organizationId: string,
    data: PartialModelObject<T>
  ): Promise<T | undefined> {
    const updatedCount = await this.queryForOrganization(organizationId)
      .where(this.column('id'), id)
      .patch(data);

    if (!updatedCount) {
      return undefined;
    }

    return this.findById(id, organizationId);
  }

  async delete(id: string, organizationId: string): Promise<number> {
    return this.queryForOrganization(organizationId)
      .delete()
      .where(this.column('id'), id) as unknown as number;
  }
}
