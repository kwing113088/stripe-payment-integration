import Stripe from 'stripe';
import { logger } from '@utils/logger';
import { StripeError } from '@utils/errors';

export interface SubscriptionInput {
  customerId: string;
  items: Array<{
    priceId: string;
    quantity?: number;
  }>;
  paymentBehavior?: string;
  collectionMethod?: string;
  metadata?: Record<string, string>;
}

export interface SubscriptionResponse {
  id: string;
  customerId: string;
  status: string;
  currentPeriodStart: number;
  currentPeriodEnd: number;
  items: Array<{
    id: string;
    priceId: string;
    quantity: number;
  }>;
  metadata?: Record<string, string>;
  createdAt: number;
}

export class SubscriptionService {
  private stripe: Stripe;

  constructor(stripe: Stripe) {
    this.stripe = stripe;
  }

  async createSubscription(input: SubscriptionInput): Promise<SubscriptionResponse> {
    try {
      logger.info('Creating subscription', { customerId: input.customerId });

      const subscription = await this.stripe.subscriptions.create({
        customer: input.customerId,
        items: input.items,
        payment_behavior: (input.paymentBehavior as any) || 'default',
        collection_method: (input.collectionMethod as any) || 'charge_automatically',
        metadata: input.metadata,
      });

      logger.info('Subscription created successfully', { subscriptionId: subscription.id });

      return {
        id: subscription.id,
        customerId: subscription.customer as string,
        status: subscription.status,
        currentPeriodStart: subscription.current_period_start,
        currentPeriodEnd: subscription.current_period_end,
        items: (subscription.items.data || []).map((item: any) => ({
          id: item.id,
          priceId: item.price.id,
          quantity: item.quantity || 1,
        })),
        metadata: subscription.metadata,
        createdAt: subscription.created,
      };
    } catch (error) {
      logger.error('Failed to create subscription', error);
      throw this.handleStripeError(error);
    }
  }

  async getSubscription(subscriptionId: string): Promise<SubscriptionResponse> {
    try {
      logger.info('Fetching subscription', { subscriptionId });

      const subscription = await this.stripe.subscriptions.retrieve(subscriptionId);

      return {
        id: subscription.id,
        customerId: subscription.customer as string,
        status: subscription.status,
        currentPeriodStart: subscription.current_period_start,
        currentPeriodEnd: subscription.current_period_end,
        items: (subscription.items.data || []).map((item: any) => ({
          id: item.id,
          priceId: item.price.id,
          quantity: item.quantity || 1,
        })),
        metadata: subscription.metadata,
        createdAt: subscription.created,
      };
    } catch (error) {
      logger.error('Failed to fetch subscription', error);
      throw this.handleStripeError(error);
    }
  }

  async updateSubscription(
    subscriptionId: string,
    input: Partial<SubscriptionInput>
  ): Promise<SubscriptionResponse> {
    try {
      logger.info('Updating subscription', { subscriptionId });

      const subscription = await this.stripe.subscriptions.update(subscriptionId, {
        items: input.items,
        metadata: input.metadata,
      });

      logger.info('Subscription updated successfully', { subscriptionId });

      return {
        id: subscription.id,
        customerId: subscription.customer as string,
        status: subscription.status,
        currentPeriodStart: subscription.current_period_start,
        currentPeriodEnd: subscription.current_period_end,
        items: (subscription.items.data || []).map((item: any) => ({
          id: item.id,
          priceId: item.price.id,
          quantity: item.quantity || 1,
        })),
        metadata: subscription.metadata,
        createdAt: subscription.created,
      };
    } catch (error) {
      logger.error('Failed to update subscription', error);
      throw this.handleStripeError(error);
    }
  }

  async cancelSubscription(subscriptionId: string): Promise<SubscriptionResponse> {
    try {
      logger.info('Cancelling subscription', { subscriptionId });

      const subscription = await this.stripe.subscriptions.del(subscriptionId);

      logger.info('Subscription cancelled successfully', { subscriptionId });

      return {
        id: subscription.id,
        customerId: subscription.customer as string,
        status: subscription.status,
        currentPeriodStart: subscription.current_period_start,
        currentPeriodEnd: subscription.current_period_end,
        items: (subscription.items.data || []).map((item: any) => ({
          id: item.id,
          priceId: item.price.id,
          quantity: item.quantity || 1,
        })),
        metadata: subscription.metadata,
        createdAt: subscription.created,
      };
    } catch (error) {
      logger.error('Failed to cancel subscription', error);
      throw this.handleStripeError(error);
    }
  }

  private handleStripeError(error: unknown): StripeError {
    if (error instanceof Stripe.errors.StripeInvalidRequestError) {
      return new StripeError(400, error.code || 'INVALID_REQUEST', error.message);
    } else if (error instanceof Stripe.errors.StripeAuthenticationError) {
      return new StripeError(401, 'AUTHENTICATION_ERROR', error.message);
    } else if (error instanceof Stripe.errors.StripeAPIError) {
      return new StripeError(500, 'API_ERROR', error.message);
    }
    return new StripeError(500, 'UNKNOWN_ERROR', 'An unknown error occurred');
  }
}
