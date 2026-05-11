import { Router } from 'express';
import { handleWebhook } from '@controllers/webhookController';

const router = Router();

// Webhook endpoint
router.post('/', handleWebhook);

export default router;
