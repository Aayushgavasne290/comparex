import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { SafeUser, UserRole } from '../users/user.entity';
import { UsersService } from '../users/users.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { JwtPayload } from './guards/jwt-auth.guard';

const BCRYPT_SALT_ROUNDS = 10;

export interface AuthResult {
  user: SafeUser;
  accessToken: string;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
  ) {}

  /**
   * Registers a new USER account, hashes password with bcrypt (10 rounds),
   * and returns the safe user profile alongside a signed JWT.
   */
  async register(registerDto: RegisterDto): Promise<AuthResult> {
    const email = registerDto.email.trim().toLowerCase();
    const existingUser = await this.usersService.findByEmail(email);

    if (existingUser) {
      throw new ConflictException('An account with this email already exists');
    }

    const passwordHash = await bcrypt.hash(
      registerDto.password,
      BCRYPT_SALT_ROUNDS,
    );

    const createdUser = await this.usersService.create({
      name: registerDto.name.trim(),
      email,
      passwordHash,
      role: UserRole.USER,
    });

    const accessToken = await this.signToken(createdUser.id, createdUser.role);
    return {
      user: this.usersService.toSafeUser(createdUser),
      accessToken,
    };
  }

  /**
   * Authenticates a user by email and password.
   * Always throws the same generic message to prevent email enumeration.
   */
  async login(loginDto: LoginDto): Promise<AuthResult> {
    const email = loginDto.email.trim().toLowerCase();
    const user = await this.usersService.findByEmail(email, true);

    if (!user) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const isPasswordValid = await bcrypt.compare(
      loginDto.password,
      user.passwordHash,
    );

    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const accessToken = await this.signToken(user.id, user.role);
    return {
      user: this.usersService.toSafeUser(user),
      accessToken,
    };
  }

  private async signToken(userId: string, role: UserRole): Promise<string> {
    const payload: JwtPayload = { sub: userId, role };
    return this.jwtService.signAsync(payload);
  }
}
