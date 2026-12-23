-- CreateTable
CREATE TABLE "game_invitations" (
    "id" TEXT NOT NULL,
    "gameId" TEXT NOT NULL,
    "senderId" TEXT NOT NULL,
    "receiverId" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "game_invitations_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "game_invitations_gameId_receiverId_key"
ON "game_invitations"("gameId", "receiverId");

CREATE INDEX "game_invitations_senderId_idx"
ON "game_invitations"("senderId");

CREATE INDEX "game_invitations_receiverId_status_idx"
ON "game_invitations"("receiverId", "status");

-- AddForeignKey
ALTER TABLE "game_invitations"
ADD CONSTRAINT "game_invitations_gameId_fkey"
FOREIGN KEY ("gameId") REFERENCES "games"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "game_invitations"
ADD CONSTRAINT "game_invitations_senderId_fkey"
FOREIGN KEY ("senderId") REFERENCES "users"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "game_invitations"
ADD CONSTRAINT "game_invitations_receiverId_fkey"
FOREIGN KEY ("receiverId") REFERENCES "users"("id")
ON DELETE CASCADE ON UPDATE CASCADE;