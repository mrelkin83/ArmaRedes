-- AlterEnum
ALTER TYPE "FeedItemType" ADD VALUE 'NEW_MEMBER';

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "referralCampaignId" TEXT,
ADD COLUMN     "referralCode" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "users_referralCode_key" ON "users"("referralCode");
