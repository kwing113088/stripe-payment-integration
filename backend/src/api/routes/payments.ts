import { Router } from 'express';
import {
  createPayment,
  getPayment,
  refundPayment,
  listPayments,
} from '@controllers/paymentController';

const router = Router();

// Create a payment
router.post('/', createPayment);

// Get payment details
router.get('/:id', getPayment);

// Refund a payment
router.post('/:id/refund', refundPayment);

// List all payments
router.get('/', listPayments);

export default router;
