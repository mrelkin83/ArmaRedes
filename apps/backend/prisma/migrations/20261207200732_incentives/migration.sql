-- CreateEnum
CREATE TYPE "WorkLedgerReason" AS ENUM ('VERIFIED_ACTIVITY', 'REDEMPTION_HOLD', 'REDEMPTION_REFUND', 'ADJUSTMENT');

-- CreateEnum
CREATE TYPE "IncentiveCategory" AS ENUM ('OPERATIONAL_SUPPORT', 'PERFORMANCE_BONUS');

-- CreateEnum
CREATE TYPE "RedemptionStatus" AS ENUM ('PENDING', 'APPROVED', 'DELIVERED', 'REJECTED', 'CANCELLED');

-- AlterTable
ALTER TABLE "activity_types" ADD COLUMN     "isPaidWork" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "workPoints" INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "incentive_settings" (
    "id" TEXT NOT NULL,
    "campaignId" TEXT NOT NULL,
    "enabled" BOOLEAN NOT NULL DEFAULT false,
    "legalReviewConfirmedAt" TIMESTAMP(3),
    "legalReviewConfirmedBy" TEXT,
    "monthlyCapCOP" INTEGER NOT NULL DEFAULT 300000,
    "blackoutStart" TIMESTAMP(3),
    "blackoutEnd" TIMESTAMP(3),
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "incentive_settings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "service_agreement_templates" (
    "id" TEXT NOT NULL,
    "campaignId" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "service_agreement_templates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "service_agreement_acceptances" (
    "id" TEXT NOT NULL,
    "campaignId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "templateId" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "fullName" TEXT NOT NULL,
    "documentType" TEXT NOT NULL,
    "documentNumber" TEXT NOT NULL,
    "bodySha256" TEXT NOT NULL,
    "acceptedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "ip" TEXT,
    "userAgent" TEXT,
    "revokedAt" TIMESTAMP(3),
    "revokedReason" TEXT,

    CONSTRAINT "service_agreement_acceptances_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "work_points_ledger" (
    "id" TEXT NOT NULL,
    "campaignId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "amount" INTEGER NOT NULL,
    "balanceAfter" INTEGER NOT NULL,
    "reason" "WorkLedgerReason" NOT NULL,
    "activityId" TEXT,
    "redemptionId" TEXT,
    "createdById" TEXT,
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "work_points_ledger_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "incentive_items" (
    "id" TEXT NOT NULL,
    "campaignId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "category" "IncentiveCategory" NOT NULL,
    "unitValueCOP" INTEGER NOT NULL,
    "workPointsCost" INTEGER NOT NULL,
    "stock" INTEGER,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "incentive_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "incentive_redemptions" (
    "id" TEXT NOT NULL,
    "campaignId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "itemId" TEXT NOT NULL,
    "itemName" TEXT NOT NULL,
    "category" "IncentiveCategory" NOT NULL,
    "unitValueCOP" INTEGER NOT NULL,
    "workPointsSpent" INTEGER NOT NULL,
    "status" "RedemptionStatus" NOT NULL DEFAULT 'PENDING',
    "agreementAcceptanceId" TEXT NOT NULL,
    "requestedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "reviewedById" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "reviewNote" TEXT,
    "deliveredById" TEXT,
    "deliveredAt" TIMESTAMP(3),
    "deliveryNote" TEXT,

    CONSTRAINT "incentive_redemptions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "incentive_settings_campaignId_key" ON "incentive_settings"("campaignId");

-- CreateIndex
CREATE INDEX "service_agreement_templates_campaignId_active_idx" ON "service_agreement_templates"("campaignId", "active");

-- CreateIndex
CREATE UNIQUE INDEX "service_agreement_templates_campaignId_version_key" ON "service_agreement_templates"("campaignId", "version");

-- CreateIndex
CREATE INDEX "service_agreement_acceptances_userId_campaignId_acceptedAt_idx" ON "service_agreement_acceptances"("userId", "campaignId", "acceptedAt");

-- CreateIndex
CREATE UNIQUE INDEX "work_points_ledger_activityId_key" ON "work_points_ledger"("activityId");

-- CreateIndex
CREATE INDEX "work_points_ledger_userId_createdAt_idx" ON "work_points_ledger"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "incentive_items_campaignId_active_idx" ON "incentive_items"("campaignId", "active");

-- CreateIndex
CREATE INDEX "incentive_redemptions_campaignId_status_idx" ON "incentive_redemptions"("campaignId", "status");

-- CreateIndex
CREATE INDEX "incentive_redemptions_userId_requestedAt_idx" ON "incentive_redemptions"("userId", "requestedAt");

-- AddForeignKey
ALTER TABLE "service_agreement_acceptances" ADD CONSTRAINT "service_agreement_acceptances_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "service_agreement_acceptances" ADD CONSTRAINT "service_agreement_acceptances_templateId_fkey" FOREIGN KEY ("templateId") REFERENCES "service_agreement_templates"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "work_points_ledger" ADD CONSTRAINT "work_points_ledger_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "incentive_redemptions" ADD CONSTRAINT "incentive_redemptions_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "incentive_redemptions" ADD CONSTRAINT "incentive_redemptions_itemId_fkey" FOREIGN KEY ("itemId") REFERENCES "incentive_items"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "incentive_redemptions" ADD CONSTRAINT "incentive_redemptions_agreementAcceptanceId_fkey" FOREIGN KEY ("agreementAcceptanceId") REFERENCES "service_agreement_acceptances"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
