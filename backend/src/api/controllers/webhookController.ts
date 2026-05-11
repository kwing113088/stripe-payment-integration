import { Request, Response } from 'express';
import { stripe } from '@utils/stripe';
import { logger } from '@utils/logger';
import { StripeError } from '@utils/errors';

export const handleWebhook = async (req: Request, res: Response): Promise<void> => {
  const sig = req.headers['stripe-signature'] as string;
  const body = req.body;

  if (!sig) {
    res.status(400).json({
      success: false,
      error: {
        code: 'MISSING_SIGNATURE',
        message: 'Missing stripe-signature header',
      },
    });
    return;
  }

  let event: any;

  try {
    event = stripe.webhooks.constructEvent(
      JSON.stringify(body),
      sig,
      process.env.STRIPE_WEBHOOK_SECRET || ''
    );
  } catch (error) {
    logger.error('Webhook signature verification failed', error);
    res.status(400).json({
      success: false,
      error: {
        code: 'INVALID_SIGNATURE',
        message: 'Webhook signature verification failed',
      },
    });
    return;
  }

  try {
    logger.info('Processing webhook event', { eventType: event.type, eventId: event.id });

    // Handle different event types
    switch (event.type) {
      case 'payment_intent.succeeded': {
        const paymentIntent = event.data.object;
        logger.info('Payment succeeded', {
          paymentIntentId: paymentIntent.id,
          amount: paymentIntent.amount / 100,
        });
        // TODO: Update database, send confirmation email, etc.
        break;
      }

      case 'payment_intent.payment_failed': {
        const paymentIntent = event.data.object;
        logger.error('Payment failed', {
          paymentIntentId: paymentIntent.id,
          errorMessage: paymentIntent.last_payment_error?.message,
        });
        // TODO: Update database, send failure notification, etc.
        break;
      }

      case 'customer.subscription.created': {
        const subscription = event.data.object;
        logger.info('Subscription created', {
          subscriptionId: subscription.id,
          customerId: subscription.customer,
        });
        // TODO: Update database, send welcome email, etc.
        break;
      }

      case 'customer.subscription.updated': {
        const subscription = event.data.object;
        logger.info('Subscription updated', {
          subscriptionId: subscription.id,
          status: subscription.status,
        });
        // TODO: Update database, send update notification, etc.
        break;
      }

      case 'customer.subscription.deleted': {
        const subscription = event.data.object;
        logger.info('Subscription deleted', {
          subscriptionId: subscription.id,
          customerId: subscription.customer,
        });
        // TODO: Update database, send cancellation confirmation, etc.
        break;
      }

      case 'charge.refunded': {
        const charge = event.data.object;
        logger.info('Charge refunded', {
          chargeId: charge.id,
          amountRefunded: charge.amount_refunded / 100,
        });
        // TODO: Update database, send refund confirmation, etc.
        break;
      }

      case 'invoice.paid': {
        const invoice = event.data.object;
        logger.info('Invoice paid', {
          invoiceId: invoice.id,
          customerId: invoice.customer,
        });
        // TODO: Update database, send receipt, etc.
        break;
      }

      case 'invoice.payment_failed': {
        const invoice = event.data.object;
        logger.error('Invoice payment failed', {
          invoiceId: invoice.id,
          customerId: invoice.customer,
        });
        // TODO: Update database, send retry notification, etc.
        break;
      }

      case 'charge.dispute.created': {
        const dispute = event.data.object;
        logger.warn('Dispute created', {
          disputeId: dispute.id,
          chargeId: dispute.charge,
          reason: dispute.reason,
        });
        // TODO: Update database, notify support, etc.
        break;
      }

      case 'charge.dispute.closed': {
        const dispute = event.data.object;
        logger.info('Dispute closed', {
          disputeId: dispute.id,
          status: dispute.status,
        });
        // TODO: Update database, notify relevant parties, etc.
        break;
      }

      default:
        logger.debug('Unhandled webhook event', { eventType: event.type });
    }

    // Return successful response
    res.status(200).json({
      success: true,
      message: 'Webhook processed successfully',
    });
  } catch (error) {
    logger.error('Error processing webhook', error);
    res.status(500).json({
      success: false,
      error: {
        code: 'WEBHOOK_PROCESSING_ERROR',
        message: 'Error processing webhook',
      },
    });
  }
};
