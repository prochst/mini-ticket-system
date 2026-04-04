import { NextFunction, Request, Response } from 'express';
import { AuthenticatedRequest } from '../types';
import { UserService } from '../services/user.service';

const userService = new UserService();

export async function listUsers(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = (req as AuthenticatedRequest).user;
    const users = await userService.listOrganizationUsers(user, req.query as { includeSelf?: boolean });

    res.json({ success: true, data: users, message: 'Users fetched successfully' });
  } catch (error) {
    next(error);
  }
}