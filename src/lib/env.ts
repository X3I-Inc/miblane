import "server-only";

/**
 * Centralized environment access with lazy validation.
 * Server-only secrets are read here; public values use NEXT_PUBLIC_.
 */

function required(name: string): string {
  const v = process.env[name];
  if (!v && process.env.NODE_ENV === "production") {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return v ?? "";
}

export const env = {
  appUrl: process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
  siteName: process.env.NEXT_PUBLIC_SITE_NAME || "MiB Lane",
  companyPhone: process.env.NEXT_PUBLIC_COMPANY_PHONE || "+1 (650) 580-5650",
  companyEmail:
    process.env.NEXT_PUBLIC_COMPANY_EMAIL || "Booking@miblane.com",
  companyAddress:
    process.env.NEXT_PUBLIC_COMPANY_ADDRESS ||
    "One Sansome Street, San Francisco, CA 94104",

  get databaseUrl() {
    return required("DATABASE_URL");
  },
  get authSecret() {
    return required("AUTH_SECRET");
  },

  get stripeSecret() {
    return required("STRIPE_SECRET_KEY");
  },
  stripePublishable: process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY || "",
  get stripeWebhookSecret() {
    return required("STRIPE_WEBHOOK_SECRET");
  },

  googleMapsPublicKey: process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || "",
  get googleMapsServerKey() {
    return (
      process.env.GOOGLE_MAPS_SERVER_API_KEY ||
      process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY ||
      ""
    );
  },

  get resendKey() {
    return required("RESEND_API_KEY");
  },
  emailFrom: process.env.EMAIL_FROM || "MiB Lane <Booking@miblane.com>",
  emailAdmin: process.env.EMAIL_ADMIN_NOTIFICATIONS || "Booking@miblane.com",
} as const;

export const isProd = process.env.NODE_ENV === "production";
