import { Request, Response } from 'express';
import { PaymentService } from '@services/PaymentService';
import { stripe } from '@utils/stripe';
import { ValidationError } from '@utils/errors';
import Joi from 'joi';

const paymentService = new PaymentService(stripe);

const createPaymentSchema = Joi.object({
  amount: Joi.number().positive().required(),
  currency: Joi.string().length(3).required(),
  paymentMethodId: Joi.string().required(),
  customerId: Joi.string().optional(),
  description: Joi.string().optional(),
  metadata: Joi.object().optional(),
});

export const createPayment = async (req: Request, res: Response): Promise<void> => {
  const { error, value } = createPaymentSchema.validate(req.body);
  if (error) {
    throw new ValidationError('Invalid payment data', { details: error.details });
  }

  const payment = await paymentService.createPayment(value);

  res.status(201).json({
    success: true,
    data: payment,
  });
};

export const getPayment = async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;

  if (!id) {
    throw new ValidationError('Payment ID is required');
  }

  const payment = await paymentService.getPayment(id);

  res.status(200).json({
    success: true,
    data: payment,
  });
};

const refundPaymentSchema = Joi.object({
  amount: Joi.number().positive().optional(),
});

export const refundPayment = async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;
  const { error, value } = refundPaymentSchema.validate(req.body);

  if (error) {
    throw new ValidationError('Invalid refund data', { details: error.details });
  }

  if (!id) {
    throw new ValidationError('Payment ID is required');
  }

  const refund = await paymentService.refundPayment(id, value.amount);

  res.status(200).json({
    success: true,
    data: refund,
  });
};

export const listPayments = async (req: Request, res: Response): Promise<void> => {
  const { limit = '10', starting_after } = req.query;

  const payments = await stripe.paymentIntents.list({
    limit: Math.min(parseInt(limit as string), 100),
    starting_after: starting_after as string,
  });

  res.status(200).json({
    success: true,
    data: payments.data.map((pi) => ({
      id: pi.id,
      amount: pi.amount / 100,
      currency: pi.currency,
      status: pi.status,
      createdAt: pi.created,
    })),
    hasMore: payments.has_more,
  });
};
