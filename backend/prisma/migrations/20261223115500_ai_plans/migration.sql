CREATE TABLE "AiDailyQuota" (
  "accountId" TEXT NOT NULL, "day" TEXT NOT NULL, "used" INTEGER NOT NULL DEFAULT 0,
  CONSTRAINT "AiDailyQuota_pkey" PRIMARY KEY ("accountId","day")
);
CREATE TABLE "AiSubscription" (
  "accountId" TEXT NOT NULL, "mode" TEXT NOT NULL, "expiresAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "AiSubscription_pkey" PRIMARY KEY ("accountId")
);
ALTER TABLE "AiDailyQuota" ADD CONSTRAINT "AiDailyQuota_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "Account"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "AiSubscription" ADD CONSTRAINT "AiSubscription_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "Account"("id") ON DELETE CASCADE ON UPDATE CASCADE;
