import 'express-async-errors';
import express, { Application, Request, Response, NextFunction } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import Sentry from '@sentry/node';

import { logger } from '@utils/logger';
import { errorHandler } from '@middleware/errorHandler';
import { requestLogger } from '@middleware/requestLogger';
import { authMiddleware } from '@middleware/auth';

import paymentRoutes from '@routes/payments';
import customerRoutes from '@routes/customers';
import subscriptionRoutes from '@routes/subscriptions';
import webhookRoutes from '@routes/webhooks';
import healthRoutes from '@routes/health';

const app: Application = express();

// Initialize Sentry
if (process.env.SENTRY_DSN) {
  Sentry.init({
    dsn: process.env.SENTRY_DSN,
    environment: process.env.NODE_ENV,
    tracesSampleRate: process.env.NODE_ENV === 'production' ? 0.1 : 1.0,
  });
  app.use(Sentry.Handlers.requestHandler());
}

// Middleware - Security
if (process.env.ENABLE_HELMET === 'true') {
  app.use(helmet());
}

// Middleware - CORS
if (process.env.ENABLE_CORS === 'true') {
  app.use(
    cors({
      origin: process.env.CORS_ORIGIN?.split(',') || 'http://localhost:5173',
      credentials: true,
      optionsSuccessStatus: 200,
    })
  );
}

// Middleware - Body parsing
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '10mb', extended: true }));

// Middleware - Rate limiting
if (process.env.ENABLE_RATE_LIMITING === 'true') {
  const limiter = rateLimit({
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '15000'),
    max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '100'),
    message: 'Too many requests from this IP, please try again later.',
    standardHeaders: true,
    legacyHeaders: false,
  });
  app.use(limiter);
}

// Middleware - Request logging
app.use(requestLogger);

// Routes - Health check (no auth required)
app.use('/health', healthRoutes);

// Routes - Webhooks (no auth required, signature verification only)
app.use('/api/v1/webhooks', webhookRoutes);

// Middleware - Authentication (for all routes below)
app.use('/api/v1', authMiddleware);

// Routes - API endpoints
app.use('/api/v1/payments', paymentRoutes);
app.use('/api/v1/customers', customerRoutes);
app.use('/api/v1/subscriptions', subscriptionRoutes);

// 404 Handler
app.use((_req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    error: {
      code: 'NOT_FOUND',
      message: 'The requested resource was not found',
    },
  });
});

// Sentry error handler (if enabled)
if (process.env.SENTRY_DSN) {
  app.use(Sentry.Handlers.errorHandler());
}

// Error handler (must be last)
app.use(errorHandler);

export default app;
