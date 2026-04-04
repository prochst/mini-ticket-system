import { User } from '../models/User';

export interface OrganizationUserFilters {
  includeSelf?: boolean;
  currentUserId?: string;
}

export class UserRepository {
  async findByOrganization(
    organizationId: string,
    filters: OrganizationUserFilters = {}
  ): Promise<Array<Pick<User, 'id' | 'name' | 'email' | 'organization_id'>>> {
    const query = User.query()
      .select('id', 'name', 'email', 'organization_id')
      .where('organization_id', organizationId)
      .orderBy('name', 'asc');

    if (filters.includeSelf === false && filters.currentUserId) {
      query.whereNot('id', filters.currentUserId);
    }

    return query as unknown as Array<Pick<User, 'id' | 'name' | 'email' | 'organization_id'>>;
  }
}