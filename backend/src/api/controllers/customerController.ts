import { Request, Response } from 'express';
import { CustomerService } from '@services/CustomerService';
import { stripe } from '@utils/stripe';
import { ValidationError } from '@utils/errors';
import Joi from 'joi';

const customerService = new CustomerService(stripe);

const createCustomerSchema = Joi.object({
  email: Joi.string().email().required(),
  name: Joi.string().optional(),
  description: Joi.string().optional(),
  paymentMethod: Joi.string().optional(),
  metadata: Joi.object().optional(),
});

export const createCustomer = async (req: Request, res: Response): Promise<void> => {
  const { error, value } = createCustomerSchema.validate(req.body);
  if (error) {
    throw new ValidationError('Invalid customer data', { details: error.details });
  }

  const customer = await customerService.createCustomer(value);

  res.status(201).json({
    success: true,
    data: customer,
  });
};

export const getCustomer = async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;

  if (!id) {
    throw new ValidationError('Customer ID is required');
  }

  const customer = await customerService.getCustomer(id);

  res.status(200).json({
    success: true,
    data: customer,
  });
};

const updateCustomerSchema = Joi.object({
  email: Joi.string().email().optional(),
  name: Joi.string().optional(),
  description: Joi.string().optional(),
  metadata: Joi.object().optional(),
});

export const updateCustomer = async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;
  const { error, value } = updateCustomerSchema.validate(req.body);

  if (error) {
    throw new ValidationError('Invalid customer data', { details: error.details });
  }

  if (!id) {
    throw new ValidationError('Customer ID is required');
  }

  const customer = await customerService.updateCustomer(id, value);

  res.status(200).json({
    success: true,
    data: customer,
  });
};

export const deleteCustomer = async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;

  if (!id) {
    throw new ValidationError('Customer ID is required');
  }

  await customerService.deleteCustomer(id);

  res.status(204).send();
};

export const listCustomers = async (req: Request, res: Response): Promise<void> => {
  const { limit = '10', starting_after } = req.query;

  const customers = await stripe.customers.list({
    limit: Math.min(parseInt(limit as string), 100),
    starting_after: starting_after as string,
  });

  res.status(200).json({
    success: true,
    data: customers.data.map((customer) => ({
      id: customer.id,
      email: customer.email,
      name: customer.name,
      createdAt: customer.created,
    })),
    hasMore: customers.has_more,
  });
};
