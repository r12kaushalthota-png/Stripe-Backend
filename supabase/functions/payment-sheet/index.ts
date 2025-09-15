import Stripe from 'https://esm.sh/stripe@12.18.0?target=deno';
import { serve } from 'https://deno.land/std@0.224.0/http/server.ts';

const STRIPE_SECRET_KEY = Deno.env.get('STRIPE_SECRET_KEY_DEV')!;
const stripe = new Stripe(STRIPE_SECRET_KEY, { apiVersion: '2024-06-20' });

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'content-type, authorization',
  'Content-Type': 'application/json',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  try {
    const { amount } = await req.json();
    if (typeof amount !== 'number' || amount < 50) {
      return new Response(JSON.stringify({ error: 'Invalid amount' }), { status: 400, headers: CORS });
    }
    const customer = await stripe.customers.create();
    const ek = await stripe.ephemeralKeys.create({ customer: customer.id }, { apiVersion: '2024-06-20' });
    const pi = await stripe.paymentIntents.create({
      amount, currency: 'usd', customer: customer.id,
      automatic_payment_methods: { enabled: true },
    });
    return new Response(JSON.stringify({
      paymentIntent: pi.client_secret,
      ephemeralKey: ek.secret,
      customer: customer.id,
    }), { headers: CORS });
  } catch (e: any) {
    return new Response(JSON.stringify({ error: e?.message ?? 'Unknown error' }), { status: 400, headers: CORS });
  }
});
