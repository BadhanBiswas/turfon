-- CreateTable
CREATE TABLE "game_payments" (
    "id" TEXT NOT NULL,
    "transactionId" TEXT NOT NULL,
    "gameId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "invitationId" TEXT,
    "provider" TEXT NOT NULL DEFAULT 'TURFON_SANDBOX',
    "method" "PaymentMethod" NOT NULL,
    "amount" DOUBLE PRECISION NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'BDT',
    "status" "PaymentStatus" NOT NULL DEFAULT 'PENDING',
    "gatewayRef" TEXT,
    "signature" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "paidAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "game_payments_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "game_payments_transactionId_key"
ON "game_payments"("transactionId");

CREATE INDEX "game_payments_gameId_status_expiresAt_idx"
ON "game_payments"("gameId", "status", "expiresAt");

CREATE INDEX "game_payments_userId_status_idx"
ON "game_payments"("userId", "status");

CREATE INDEX "game_payments_invitationId_idx"
ON "game_payments"("invitationId");

-- AddForeignKey
ALTER TABLE "game_payments"
ADD CONSTRAINT "game_payments_gameId_fkey"
FOREIGN KEY ("gameId") REFERENCES "games"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "game_payments"
ADD CONSTRAINT "game_payments_userId_fkey"
FOREIGN KEY ("userId") REFERENCES "users"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "game_payments"
ADD CONSTRAINT "game_payments_invitationId_fkey"
FOREIGN KEY ("invitationId") REFERENCES "game_invitations"("id")
ON DELETE SET NULL ON UPDATE CASCADE;