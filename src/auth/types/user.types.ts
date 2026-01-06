import { UserRole } from '../../users/entities/user.entity';

export interface JwtPayload {
  sub: string;
  email: string;
  role: UserRole;
}

export interface AuthenticatedUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  defaultLunch: boolean;
  defaultSnacks: boolean;
  createdAt: Date;
  updatedAt: Date;
}
