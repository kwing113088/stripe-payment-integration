import { Request, Response, NextFunction } from 'express';
import { logger } from '@utils/logger';

export const requestLogger = (
  req: Request,
  _res: Response,
  next: NextFunction
): void => {
  const startTime = Date.now();

  // Log request
  logger.debug('Incoming request', {
    method: req.method,
    path: req.path,
    query: req.query,
    ip: req.ip,
    userAgent: req.get('user-agent'),
  });

  // Log response time
  const originalJson = _res.json;
  _res.json = function (data: unknown) {
    const duration = Date.now() - startTime;
    logger.debug('Outgoing response', {
      method: req.method,
      path: req.path,
      statusCode: _res.statusCode,
      duration: `${duration}ms`,
    });
    return originalJson.call(this, data);
  };

  next();
};
