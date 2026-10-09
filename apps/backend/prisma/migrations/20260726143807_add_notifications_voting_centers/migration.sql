/*
  Warnings:

  - Added the required column `updatedAt` to the `electoral_posts` table without a default value. This is not possible if the table is not empty.
  - Added the required column `updatedAt` to the `electoral_results` table without a default value. This is not possible if the table is not empty.
  - Added the required column `updatedAt` to the `electoral_witnesses` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "WitnessType" AS ENUM ('MESA', 'MOVIL', 'REEMPLAZO');

-- CreateEnum
CREATE TYPE "VotingCenterType" AS ENUM ('URBANO', 'RURAL');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "WitnessStatus" ADD VALUE 'PENDIENTE';
ALTER TYPE "WitnessStatus" ADD VALUE 'CONFIRMADO';
ALTER TYPE "WitnessStatus" ADD VALUE 'RECHAZADO';
ALTER TYPE "WitnessStatus" ADD VALUE 'ASISTIO';
ALTER TYPE "WitnessStatus" ADD VALUE 'NO_ASISTIO';

-- DropForeignKey
ALTER TABLE "electoral_posts" DROP CONSTRAINT "electoral_posts_territoryId_fkey";

-- DropForeignKey
ALTER TABLE "electoral_witnesses" DROP CONSTRAINT "electoral_witnesses_postId_fkey";

-- AlterTable
ALTER TABLE "electoral_posts" ADD COLUMN     "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "postNumber" TEXT,
ADD COLUMN     "totalVoters" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "votingCenterId" TEXT,
ALTER COLUMN "address" SET DEFAULT '',
ALTER COLUMN "territoryId" DROP NOT NULL,
ALTER COLUMN "geoLocation" DROP NOT NULL;

-- AlterTable
ALTER TABLE "electoral_results" ADD COLUMN     "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "verified" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "verifiedAt" TIMESTAMP(3),
ADD COLUMN     "verifiedBy" TEXT;

-- AlterTable
ALTER TABLE "electoral_witnesses" ADD COLUMN     "assignedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "confirmedAt" TIMESTAMP(3),
ADD COLUMN     "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "emergencyContact" TEXT,
ADD COLUMN     "emergencyPhone" TEXT,
ADD COLUMN     "metadata" JSONB,
ADD COLUMN     "type" "WitnessType" NOT NULL DEFAULT 'MESA',
ADD COLUMN     "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "votingCenterId" TEXT,
ALTER COLUMN "postId" DROP NOT NULL,
ALTER COLUMN "status" DROP DEFAULT;

-- CreateTable
CREATE TABLE "voting_centers" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "type" "VotingCenterType" NOT NULL DEFAULT 'URBANO',
    "address" TEXT NOT NULL,
    "latitude" DOUBLE PRECISION,
    "longitude" DOUBLE PRECISION,
    "municipality" TEXT NOT NULL,
    "department" TEXT NOT NULL,
    "territoryId" TEXT,
    "totalPosts" INTEGER NOT NULL DEFAULT 0,
    "totalVoters" INTEGER NOT NULL DEFAULT 0,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "voting_centers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notifications" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "channels" JSONB NOT NULL DEFAULT '["IN_APP"]',
    "data" JSONB,
    "actionUrl" TEXT,
    "imageUrl" TEXT,
    "isRead" BOOLEAN NOT NULL DEFAULT false,
    "readAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "notifications_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "voting_centers_code_key" ON "voting_centers"("code");

-- CreateIndex
CREATE INDEX "voting_centers_territoryId_idx" ON "voting_centers"("territoryId");

-- CreateIndex
CREATE INDEX "voting_centers_municipality_idx" ON "voting_centers"("municipality");

-- CreateIndex
CREATE INDEX "notifications_userId_isRead_idx" ON "notifications"("userId", "isRead");

-- CreateIndex
CREATE INDEX "notifications_userId_createdAt_idx" ON "notifications"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "notifications_type_idx" ON "notifications"("type");

-- CreateIndex
CREATE INDEX "electoral_posts_votingCenterId_idx" ON "electoral_posts"("votingCenterId");

-- CreateIndex
CREATE INDEX "electoral_witnesses_votingCenterId_idx" ON "electoral_witnesses"("votingCenterId");

-- AddForeignKey
ALTER TABLE "voting_centers" ADD CONSTRAINT "voting_centers_territoryId_fkey" FOREIGN KEY ("territoryId") REFERENCES "territories"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "electoral_posts" ADD CONSTRAINT "electoral_posts_territoryId_fkey" FOREIGN KEY ("territoryId") REFERENCES "territories"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "electoral_posts" ADD CONSTRAINT "electoral_posts_votingCenterId_fkey" FOREIGN KEY ("votingCenterId") REFERENCES "voting_centers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "electoral_witnesses" ADD CONSTRAINT "electoral_witnesses_postId_fkey" FOREIGN KEY ("postId") REFERENCES "electoral_posts"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "electoral_witnesses" ADD CONSTRAINT "electoral_witnesses_votingCenterId_fkey" FOREIGN KEY ("votingCenterId") REFERENCES "voting_centers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "electoral_results" ADD CONSTRAINT "electoral_results_electoralPostId_fkey" FOREIGN KEY ("electoralPostId") REFERENCES "electoral_posts"("id") ON DELETE CASCADE ON UPDATE CASCADE;
