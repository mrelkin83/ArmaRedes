-- CreateEnum
CREATE TYPE "MissionPeriod" AS ENUM ('DAILY', 'WEEKLY');

-- AlterEnum
ALTER TYPE "PointsTransactionType" ADD VALUE 'MISSION_BONUS';

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "lastStreakDate" DATE,
ADD COLUMN     "streakFreezes" INTEGER NOT NULL DEFAULT 1;

-- CreateTable
CREATE TABLE "missions" (
    "id" TEXT NOT NULL,
    "campaignId" TEXT,
    "code" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "period" "MissionPeriod" NOT NULL,
    "activityTypeCode" TEXT,
    "targetCount" INTEGER NOT NULL,
    "rewardPoints" INTEGER NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "missions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_missions" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "missionId" TEXT NOT NULL,
    "periodStart" DATE NOT NULL,
    "progress" INTEGER NOT NULL DEFAULT 0,
    "completedAt" TIMESTAMP(3),

    CONSTRAINT "user_missions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "missions_code_key" ON "missions"("code");

-- CreateIndex
CREATE INDEX "missions_period_active_idx" ON "missions"("period", "active");

-- CreateIndex
CREATE INDEX "missions_campaignId_idx" ON "missions"("campaignId");

-- CreateIndex
CREATE INDEX "user_missions_userId_periodStart_idx" ON "user_missions"("userId", "periodStart");

-- CreateIndex
CREATE INDEX "user_missions_missionId_idx" ON "user_missions"("missionId");

-- CreateIndex
CREATE UNIQUE INDEX "user_missions_userId_missionId_periodStart_key" ON "user_missions"("userId", "missionId", "periodStart");

-- AddForeignKey
ALTER TABLE "user_missions" ADD CONSTRAINT "user_missions_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_missions" ADD CONSTRAINT "user_missions_missionId_fkey" FOREIGN KEY ("missionId") REFERENCES "missions"("id") ON DELETE CASCADE ON UPDATE CASCADE;
