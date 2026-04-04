import { User } from '../models/User';
import { UserRecord } from '../types';
import { OrganizationUserFilters, UserRepository } from '../repositories/user.repository';

interface UserServiceDependencies {
  userRepository: Pick<UserRepository, 'findByOrganization'>;
}

export class UserService {
  private readonly userRepository: UserServiceDependencies['userRepository'];

  constructor(dependencies?: Partial<UserServiceDependencies>) {
    this.userRepository = dependencies?.userRepository ?? new UserRepository();
  }

  async listOrganizationUsers(
    user: UserRecord,
    filters: OrganizationUserFilters
  ): Promise<Array<Pick<User, 'id' | 'name' | 'email' | 'organization_id'>>> {
    return this.userRepository.findByOrganization(user.organization_id, {
      ...filters,
      currentUserId: user.id,
    });
  }
}