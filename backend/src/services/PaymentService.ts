import Stripe from 'stripe';
import { logger } from '@utils/logger';
import { StripeError } from '@utils/errors';

export interface PaymentInput {
  amount: number;
  currency: string;
  paymentMethodId: string;
  customerId?: string;
  description?: string;
  metadata?: Record<string, string>;
}

export interface PaymentResponse {
  id: string;
  amount: number;
  currency: string;
  status: string;
  customerId?: string;
  description?: string;
  metadata?: Record<string, string>;
  createdAt: number;
}

export class PaymentService {
  private stripe: Stripe;

  constructor(stripe: Stripe) {
    this.stripe = stripe;
  }

  async createPayment(input: PaymentInput): Promise<PaymentResponse> {
    try {
      logger.info('Creating payment', { amount: input.amount, currency: input.currency });

      const paymentIntent = await this.stripe.paymentIntents.create({
        amount: Math.round(input.amount * 100),
        currency: input.currency,
        payment_method: input.paymentMethodId,
        customer: input.customerId,
        confirm: true,
        description: input.description,
        metadata: input.metadata,
      });

      logger.info('Payment created successfully', { paymentIntentId: paymentIntent.id });

      return {
        id: paymentIntent.id,
        amount: paymentIntent.amount / 100,
        currency: paymentIntent.currency,
        status: paymentIntent.status,
        customerId: paymentIntent.customer as string,
        description: paymentIntent.description || undefined,
        metadata: paymentIntent.metadata,
        createdAt: paymentIntent.created,
      };
    } catch (error) {
      logger.error('Failed to create payment', error);
      throw this.handleStripeError(error);
    }
  }

  async getPayment(paymentId: string): Promise<PaymentResponse> {
    try {
      logger.info('Fetching payment', { paymentId });

      const paymentIntent = await this.stripe.paymentIntents.retrieve(paymentId);

      return {
        id: paymentIntent.id,
        amount: paymentIntent.amount / 100,
        currency: paymentIntent.currency,
        status: paymentIntent.status,
        customerId: paymentIntent.customer as string,
        description: paymentIntent.description || undefined,
        metadata: paymentIntent.metadata,
        createdAt: paymentIntent.created,
      };
    } catch (error) {
      logger.error('Failed to fetch payment', error);
      throw this.handleStripeError(error);
    }
  }

  async refundPayment(paymentId: string, amount?: number): Promise<Record<string, unknown>> {
    try {
      logger.info('Refunding payment', { paymentId, amount });

      const refund = await this.stripe.refunds.create({
        payment_intent: paymentId,
        amount: amount ? Math.round(amount * 100) : undefined,
      });

      logger.info('Payment refunded successfully', { refundId: refund.id });

      return {
        id: refund.id,
        amount: refund.amount / 100,
        status: refund.status,
        createdAt: refund.created,
      };
    } catch (error) {
      logger.error('Failed to refund payment', error);
      throw this.handleStripeError(error);
    }
  }

  private handleStripeError(error: unknown): StripeError {
    if (error instanceof Stripe.errors.StripeInvalidRequestError) {
      return new StripeError(400, error.code || 'INVALID_REQUEST', error.message);
    } else if (error instanceof Stripe.errors.StripeAuthenticationError) {
      return new StripeError(401, 'AUTHENTICATION_ERROR', error.message);
    } else if (error instanceof Stripe.errors.StripeCardError) {
      return new StripeError(402, error.code || 'CARD_ERROR', error.message);
    } else if (error instanceof Stripe.errors.StripeRateLimitError) {
      return new StripeError(429, 'RATE_LIMIT_ERROR', error.message);
    } else if (error instanceof Stripe.errors.StripeAPIError) {
      return new StripeError(500, 'API_ERROR', error.message);
    }
    return new StripeError(500, 'UNKNOWN_ERROR', 'An unknown error occurred');
  }
}
