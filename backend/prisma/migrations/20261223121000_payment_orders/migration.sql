CREATE TABLE "PaymentOrder" (
 "id" TEXT NOT NULL,"accountId" TEXT NOT NULL,"provider" TEXT NOT NULL,"amount" INTEGER NOT NULL,"state" INTEGER NOT NULL DEFAULT 0,
 "pendingKey" TEXT,"providerTxn" TEXT,"providerDoc" TEXT,"merchantNumber" SERIAL NOT NULL,"checkoutUrl" TEXT,"providerTime" TIMESTAMP(3),"initiatedAt" TIMESTAMP(3),"performedAt" TIMESTAMP(3),"cancelledAt" TIMESTAMP(3),"reason" INTEGER,"accessUntil" TIMESTAMP(3),"expiresAt" TIMESTAMP(3) NOT NULL,"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,"updatedAt" TIMESTAMP(3) NOT NULL,
 CONSTRAINT "PaymentOrder_pkey" PRIMARY KEY ("id"));
CREATE UNIQUE INDEX "PaymentOrder_merchantNumber_key" ON "PaymentOrder"("merchantNumber");
CREATE UNIQUE INDEX "PaymentOrder_pendingKey_key" ON "PaymentOrder"("pendingKey");
CREATE UNIQUE INDEX "PaymentOrder_providerTxn_key" ON "PaymentOrder"("providerTxn");
CREATE INDEX "PaymentOrder_accountId_state_accessUntil_idx" ON "PaymentOrder"("accountId","state","accessUntil");
CREATE INDEX "PaymentOrder_provider_providerTime_idx" ON "PaymentOrder"("provider","providerTime");
ALTER TABLE "PaymentOrder" ADD CONSTRAINT "PaymentOrder_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "Account"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
