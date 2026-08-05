-- AlterTable
ALTER TABLE "Booking" ADD COLUMN     "balanceChargeFailedAt" TIMESTAMP(3),
ADD COLUMN     "balanceChargedAt" TIMESTAMP(3),
ADD COLUMN     "stripeCustomerId" TEXT,
ADD COLUMN     "stripePaymentMethodId" TEXT;
