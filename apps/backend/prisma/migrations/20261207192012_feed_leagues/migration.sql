-- CreateEnum
CREATE TYPE "FeedItemType" AS ENUM ('RANK_UP', 'BADGE_EARNED', 'MISSION_COMPLETED', 'STREAK_MILESTONE', 'LEAGUE_PODIUM', 'ANNOUNCEMENT');

-- CreateEnum
CREATE TYPE "ReactionType" AS ENUM ('CLAP', 'FIRE', 'STRONG', 'HEART');

-- AlterEnum
ALTER TYPE "PointsTransactionType" ADD VALUE 'LEAGUE_BONUS';

-- CreateTable
CREATE TABLE "feed_items" (
    "id" TEXT NOT NULL,
    "campaignId" TEXT NOT NULL,
    "actorId" TEXT NOT NULL,
    "type" "FeedItemType" NOT NULL,
    "payload" JSONB NOT NULL,
    "pinnedUntil" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "feed_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "feed_reactions" (
    "id" TEXT NOT NULL,
    "feedItemId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "type" "ReactionType" NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "feed_reactions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "feed_items_campaignId_createdAt_idx" ON "feed_items"("campaignId", "createdAt" DESC);

-- CreateIndex
CREATE INDEX "feed_items_actorId_idx" ON "feed_items"("actorId");

-- CreateIndex
CREATE INDEX "feed_reactions_userId_idx" ON "feed_reactions"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "feed_reactions_feedItemId_userId_type_key" ON "feed_reactions"("feedItemId", "userId", "type");

-- AddForeignKey
ALTER TABLE "feed_items" ADD CONSTRAINT "feed_items_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "feed_reactions" ADD CONSTRAINT "feed_reactions_feedItemId_fkey" FOREIGN KEY ("feedItemId") REFERENCES "feed_items"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "feed_reactions" ADD CONSTRAINT "feed_reactions_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
