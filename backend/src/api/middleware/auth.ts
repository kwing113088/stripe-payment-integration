import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { UnauthorizedError } from '@utils/errors';

export interface AuthRequest extends Request {
  user?: {
    id: string;
    email: string;
    role: string;
  };
  apiKey?: string;
}

export const authMiddleware = (req: AuthRequest, res: Response, next: NextFunction): void => {
  const authHeader = req.headers.authorization;

  if (!authHeader) {
    throw new UnauthorizedError('Missing authorization header');
  }

  const [scheme, credentials] = authHeader.split(' ');

  if (scheme.toLowerCase() === 'bearer') {
    // JWT token authentication
    try {
      const decoded = jwt.verify(credentials, process.env.JWT_SECRET || '') as {
        id: string;
        email: string;
        role: string;
      };
      req.user = decoded;
      next();
    } catch (error) {
      throw new UnauthorizedError('Invalid or expired token');
    }
  } else if (scheme.toLowerCase() === 'apikey') {
    // API key authentication
    req.apiKey = credentials;
    next();
  } else {
    throw new UnauthorizedError('Invalid authorization scheme');
  }
};
