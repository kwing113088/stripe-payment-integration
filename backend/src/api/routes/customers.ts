import { Router } from 'express';
import {
  createCustomer,
  getCustomer,
  updateCustomer,
  deleteCustomer,
  listCustomers,
} from '@controllers/customerController';

const router = Router();

// Create a customer
router.post('/', createCustomer);

// Get customer details
router.get('/:id', getCustomer);

// Update customer
router.put('/:id', updateCustomer);

// Delete customer
router.delete('/:id', deleteCustomer);

// List all customers
router.get('/', listCustomers);

export default router;
