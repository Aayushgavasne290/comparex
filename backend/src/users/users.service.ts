import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { SafeUser, User, UserRole } from './user.entity';

export interface CreateUserParams {
  name: string;
  email: string;
  passwordHash: string;
  role?: UserRole;
}

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly usersRepository: Repository<User>,
  ) {}

  /**
   * Finds a user by normalized lowercase email.
   * Pass includePassword = true only during login verification.
   */
  async findByEmail(email: string, includePassword = false): Promise<User | null> {
    const normalizedEmail = email.trim().toLowerCase();

    if (includePassword) {
      return this.usersRepository
        .createQueryBuilder('user')
        .addSelect('user.passwordHash')
        .where('user.email = :email', { email: normalizedEmail })
        .getOne();
    }

    return this.usersRepository.findOne({ where: { email: normalizedEmail } });
  }

  /**
   * Finds a user by UUID (used by JwtAuthGuard to load the authenticated user).
   */
  async findById(id: string): Promise<User | null> {
    return this.usersRepository.findOne({ where: { id } });
  }

  /**
   * Creates and persists a new user record.
   */
  async create(params: CreateUserParams): Promise<User> {
    const user = this.usersRepository.create({
      name: params.name.trim(),
      email: params.email.trim().toLowerCase(),
      passwordHash: params.passwordHash,
      role: params.role ?? UserRole.USER,
    });

    return this.usersRepository.save(user);
  }

  /**
   * Strips sensitive fields before sending user data in API responses.
   */
  toSafeUser(user: User): SafeUser {
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      createdAt: user.createdAt,
    };
  }
}
