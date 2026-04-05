import jwt from 'jsonwebtoken';
import bcrypt from 'bcrypt';
import { config } from '../config';
import { User } from '../models/User';
import { UnauthorizedError } from '../errors/AppError';
import { JWTPayload } from '../types';

export class AuthService {
  async login(email: string, password: string) {
    const user = await User.query().findOne({ email });
    if (!user) {
      throw new UnauthorizedError('Invalid email or password');
    }

    const isValid = await bcrypt.compare(password, user.password_hash);
    if (!isValid) {
      throw new UnauthorizedError('Invalid email or password');
    }

    const payload: Omit<JWTPayload, 'iat' | 'exp'> = {
      userId: user.id,
      email: user.email,
      organizationId: user.organization_id,
    };

    const accessToken = jwt.sign(payload, config.jwt.secret, {
      expiresIn: config.jwt.expiresIn,
    });
    const refreshToken = jwt.sign(payload, config.jwt.refreshSecret, {
      expiresIn: config.jwt.refreshExpiresIn,
    });

    return {
      accessToken,
      refreshToken,
      user: { id: user.id, email: user.email, name: user.name, organization_id: user.organization_id },
    };
  }

  async refresh(refreshToken: string) {
    try {
      const payload = jwt.verify(refreshToken, config.jwt.refreshSecret) as JWTPayload;

      const user = await User.query().findById(payload.userId).modify('publicFields');
      if (!user) {
        throw new UnauthorizedError('User not found');
      }

      const newPayload: Omit<JWTPayload, 'iat' | 'exp'> = {
        userId: user.id,
        email: user.email,
        organizationId: user.organization_id,
      };

      const accessToken = jwt.sign(newPayload, config.jwt.secret, {
        expiresIn: config.jwt.expiresIn,
      });

      return { accessToken };
    } catch {
      throw new UnauthorizedError('Invalid refresh token');
    }
  }
}
