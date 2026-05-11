import Stripe from 'stripe';
import { logger } from '@utils/logger';
import { StripeError } from '@utils/errors';

export interface CustomerInput {
  email: string;
  name?: string;
  description?: string;
  paymentMethod?: string;
  metadata?: Record<string, string>;
}

export interface CustomerResponse {
  id: string;
  email: string;
  name?: string;
  description?: string;
  defaultPaymentMethod?: string;
  metadata?: Record<string, string>;
  createdAt: number;
}

export class CustomerService {
  private stripe: Stripe;

  constructor(stripe: Stripe) {
    this.stripe = stripe;
  }

  async createCustomer(input: CustomerInput): Promise<CustomerResponse> {
    try {
      logger.info('Creating customer', { email: input.email });

      const customer = await this.stripe.customers.create({
        email: input.email,
        name: input.name,
        description: input.description,
        payment_method: input.paymentMethod,
        invoice_settings: input.paymentMethod ? { default_payment_method: input.paymentMethod } : undefined,
        metadata: input.metadata,
      });

      logger.info('Customer created successfully', { customerId: customer.id });

      return {
        id: customer.id,
        email: customer.email || '',
        name: customer.name || undefined,
        description: customer.description || undefined,
        defaultPaymentMethod: customer.invoice_settings?.default_payment_method as string,
        metadata: customer.metadata,
        createdAt: customer.created,
      };
    } catch (error) {
      logger.error('Failed to create customer', error);
      throw this.handleStripeError(error);
    }
  }

  async getCustomer(customerId: string): Promise<CustomerResponse> {
    try {
      logger.info('Fetching customer', { customerId });

      const customer = await this.stripe.customers.retrieve(customerId);

      if (customer.deleted) {
        throw new StripeError(404, 'CUSTOMER_DELETED', 'Customer has been deleted');
      }

      return {
        id: customer.id,
        email: customer.email || '',
        name: customer.name || undefined,
        description: customer.description || undefined,
        defaultPaymentMethod: customer.invoice_settings?.default_payment_method as string,
        metadata: customer.metadata,
        createdAt: customer.created,
      };
    } catch (error) {
      logger.error('Failed to fetch customer', error);
      throw this.handleStripeError(error);
    }
  }

  async updateCustomer(customerId: string, input: Partial<CustomerInput>): Promise<CustomerResponse> {
    try {
      logger.info('Updating customer', { customerId });

      const customer = await this.stripe.customers.update(customerId, {
        email: input.email,
        name: input.name,
        description: input.description,
        metadata: input.metadata,
      });

      logger.info('Customer updated successfully', { customerId });

      return {
        id: customer.id,
        email: customer.email || '',
        name: customer.name || undefined,
        description: customer.description || undefined,
        defaultPaymentMethod: customer.invoice_settings?.default_payment_method as string,
        metadata: customer.metadata,
        createdAt: customer.created,
      };
    } catch (error) {
      logger.error('Failed to update customer', error);
      throw this.handleStripeError(error);
    }
  }

  async deleteCustomer(customerId: string): Promise<void> {
    try {
      logger.info('Deleting customer', { customerId });
      await this.stripe.customers.del(customerId);
      logger.info('Customer deleted successfully', { customerId });
    } catch (error) {
      logger.error('Failed to delete customer', error);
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
