import "server-only";
import Stripe from "stripe";
import { env } from "./env";

let _stripe: Stripe | null = null;

export function getStripe(): Stripe {
  if (!_stripe) {
    _stripe = new Stripe(env.stripeSecret, {
      // Pin to the SDK's bundled API version to stay type-safe across upgrades.
      apiVersion: "2025-02-24.acacia" as Stripe.LatestApiVersion,
      appInfo: { name: "MiB Lane", version: "1.0.0" },
      typescript: true,
    });
  }
  return _stripe;
}

export const DOLLARS_TO_CENTS = (n: number) => Math.round(n * 100);
export const CENTS_TO_DOLLARS = (n: number) => n / 100;
