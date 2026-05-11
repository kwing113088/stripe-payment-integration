import React, { useState } from 'react';
import { loadStripe } from '@stripe/stripe-js';
import {
  Elements,
  CardElement,
  useStripe,
  useElements,
} from '@stripe/react-stripe-js';
import api from '../services/api';

const stripePromise = loadStripe(import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY || '');

const CheckoutForm: React.FC = () => {
  const stripe = useStripe();
  const elements = useElements();
  const [email, setEmail] = useState('');
  const [amount, setAmount] = useState(19.99);
  const [status, setStatus] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus(null);

    if (!stripe || !elements) return;

    const cardElement = elements.getElement(CardElement);
    if (!cardElement) return;

    // Create payment method
    const { error: pmError, paymentMethod } = await stripe.createPaymentMethod({
      type: 'card',
      card: cardElement,
      billing_details: {
        email,
      },
    });

    if (pmError) {
      setStatus(pmError.message || 'Failed to create payment method');
      return;
    }

    try {
      const resp = await api.post('/api/v1/payments', {
        amount,
        currency: 'usd',
        paymentMethodId: paymentMethod?.id,
        description: 'Order from frontend',
      });

      if (resp.data?.success) {
        setStatus('Payment successful: ' + resp.data.data.id);
      } else {
        setStatus('Payment failed');
      }
    } catch (err: any) {
      setStatus(err?.response?.data?.error?.message || err.message || 'Payment error');
    }
  };

  return (
    <form onSubmit={handleSubmit} style={{ maxWidth: 500 }}>
      <div style={{ marginBottom: 12 }}>
        <label>Email</label>
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          style={{ display: 'block', width: '100%', padding: '8px' }}
        />
      </div>

      <div style={{ marginBottom: 12 }}>
        <label>Amount (USD)</label>
        <input
          type="number"
          step="0.01"
          value={amount}
          onChange={(e) => setAmount(parseFloat(e.target.value))}
          required
          style={{ display: 'block', width: '100%', padding: '8px' }}
        />
      </div>

      <div style={{ marginBottom: 12 }}>
        <label>Card</label>
        <div style={{ padding: '12px', border: '1px solid #ccc', borderRadius: 4 }}>
          <CardElement options={{ hidePostalCode: true }} />
        </div>
      </div>

      <button type="submit" disabled={!stripe} style={{ padding: '8px 16px' }}>
        Pay
      </button>

      {status && <p style={{ marginTop: 12 }}>{status}</p>}
    </form>
  );
};

const Checkout: React.FC = () => {
  return (
    <div>
      <h2>Checkout</h2>
      <Elements stripe={stripePromise}>
        <CheckoutForm />
      </Elements>
    </div>
  );
};

export default Checkout;
