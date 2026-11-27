-- Upgrade 0.2.x to 0.3.0 once, with the application stopped and a verified backup.
-- Additive only: existing prizes, spins, codes, users and reservations are preserved.
BEGIN IMMEDIATE;
ALTER TABLE "WheelPrize" ADD COLUMN "probabilityBps" INTEGER;
ALTER TABLE "WheelPrize" ADD COLUMN "archived" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Spin" ADD COLUMN "decisionSource" TEXT NOT NULL DEFAULT 'RANDOM';
ALTER TABLE "Spin" ADD COLUMN "ruleInterval" INTEGER;
-- CreateTable
CREATE TABLE "WheelUserRule" (
    "userId" TEXT NOT NULL PRIMARY KEY,
    "prizeId" TEXT NOT NULL,
    "everyN" INTEGER NOT NULL,
    "otherSpins" TEXT NOT NULL DEFAULT 'OTHER_PRIZES',
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "progress" INTEGER NOT NULL DEFAULT 0,
    "awards" INTEGER NOT NULL DEFAULT 0,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "WheelUserRule_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "WheelUserRule_prizeId_fkey" FOREIGN KEY ("prizeId") REFERENCES "WheelPrize" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);


CREATE INDEX "WheelUserRule_prizeId_enabled_idx" ON "WheelUserRule"("prizeId", "enabled");
COMMIT;
