import { User } from '../models/User';
import { BaseRepository } from './BaseRepository';

export interface OrganizationUserFilters {
  includeSelf?: boolean;
  currentUserId?: string;
}

export type PublicUserRecord = Pick<User, 'id' | 'name' | 'email' | 'organization_id'>;

export class UserRepository extends BaseRepository<User> {
  constructor() {
    super(User);
  }

  async findByOrganization(
    organizationId: string,
    filters: OrganizationUserFilters = {}
  ): Promise<PublicUserRecord[]> {
    const query = this.queryForOrganization(organizationId)
      .modify('publicFields')
      .orderBy('name', 'asc');

    if (filters.includeSelf === false && filters.currentUserId) {
      query.whereNot('id', filters.currentUserId);
    }

    return query as unknown as PublicUserRecord[];
  }

  async findPublicByIdInOrganization(
    userId: string,
    organizationId: string
  ): Promise<PublicUserRecord | undefined> {
    return this.queryForOrganization(organizationId)
      .modify('publicFields')
      .where(this.column('id'), userId)
      .first() as unknown as PublicUserRecord | undefined;
  }
}