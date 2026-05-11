import { Request, Response } from 'express';
import { SubscriptionService } from '@services/SubscriptionService';
import { stripe } from '@utils/stripe';
import { ValidationError } from '@utils/errors';
import Joi from 'joi';

const subscriptionService = new SubscriptionService(stripe);

const createSubscriptionSchema = Joi.object({
  customerId: Joi.string().required(),
  items: Joi.array()
    .items(
      Joi.object({
        priceId: Joi.string().required(),
        quantity: Joi.number().optional(),
      })
    )
    .required(),
  paymentBehavior: Joi.string().optional(),
  collectionMethod: Joi.string().optional(),
  metadata: Joi.object().optional(),
});

export const createSubscription = async (req: Request, res: Response): Promise<void> => {
  const { error, value } = createSubscriptionSchema.validate(req.body);
  if (error) {
    throw new ValidationError('Invalid subscription data', { details: error.details });
  }

  const subscription = await subscriptionService.createSubscription(value);

  res.status(201).json({
    success: true,
    data: subscription,
  });
};

export const getSubscription = async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;

  if (!id) {
    throw new ValidationError('Subscription ID is required');
  }

  const subscription = await subscriptionService.getSubscription(id);

  res.status(200).json({
    success: true,
    data: subscription,
  });
};

const updateSubscriptionSchema = Joi.object({
  items: Joi.array()
    .items(
      Joi.object({
        priceId: Joi.string().required(),
        quantity: Joi.number().optional(),
      })
    )
    .optional(),
  metadata: Joi.object().optional(),
});

export const updateSubscription = async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;
  const { error, value } = updateSubscriptionSchema.validate(req.body);

  if (error) {
    throw new ValidationError('Invalid subscription data', { details: error.details });
  }

  if (!id) {
    throw new ValidationError('Subscription ID is required');
  }

  const subscription = await subscriptionService.updateSubscription(id, value);

  res.status(200).json({
    success: true,
    data: subscription,
  });
};

export const cancelSubscription = async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;

  if (!id) {
    throw new ValidationError('Subscription ID is required');
  }

  const subscription = await subscriptionService.cancelSubscription(id);

  res.status(200).json({
    success: true,
    data: subscription,
  });
};

export const listSubscriptions = async (req: Request, res: Response): Promise<void> => {
  const { limit = '10', starting_after, customer } = req.query;

  const subscriptions = await stripe.subscriptions.list({
    limit: Math.min(parseInt(limit as string), 100),
    starting_after: starting_after as string,
    customer: customer as string,
  });

  res.status(200).json({
    success: true,
    data: subscriptions.data.map((sub) => ({
      id: sub.id,
      customerId: sub.customer,
      status: sub.status,
      createdAt: sub.created,
    })),
    hasMore: subscriptions.has_more,
  });
};
