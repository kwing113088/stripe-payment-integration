import { Router } from 'express';
import {
  createSubscription,
  getSubscription,
  updateSubscription,
  cancelSubscription,
  listSubscriptions,
} from '@controllers/subscriptionController';

const router = Router();

// Create a subscription
router.post('/', createSubscription);

// Get subscription details
router.get('/:id', getSubscription);

// Update subscription
router.put('/:id', updateSubscription);

// Cancel subscription
router.delete('/:id', cancelSubscription);

// List all subscriptions
router.get('/', listSubscriptions);

export default router;
