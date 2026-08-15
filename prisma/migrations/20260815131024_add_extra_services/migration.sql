-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "PricingRuleType" ADD VALUE 'LUGGAGE_ASSISTANCE';
ALTER TYPE "PricingRuleType" ADD VALUE 'CHILD_SEAT';

-- AlterTable
ALTER TABLE "Booking" ADD COLUMN     "boosterSeatCount" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "infantSeatCount" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "luggageAssistance" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "travelingWithChild" BOOLEAN NOT NULL DEFAULT false;
