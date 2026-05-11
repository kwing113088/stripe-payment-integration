import Stripe from 'stripe';
import { logger } from './logger';

if (!process.env.STRIPE_SECRET_KEY) {
  throw new Error('STRIPE_SECRET_KEY is not defined');
}

export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
  apiVersion: '2023-10-16',
  appInfo: {
    name: 'Stripe Payment Integration',
    version: '1.0.0',
    url: 'https://github.com/kwing113088/stripe-payment-integration',
  },
});

logger.info('Stripe client initialized');
