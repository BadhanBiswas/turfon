ALTER TABLE "games" ADD COLUMN IF NOT EXISTS "sport" TEXT NOT NULL DEFAULT 'Football';

CREATE TABLE IF NOT EXISTS "matches" (
  "id" TEXT NOT NULL,
  "tournamentId" TEXT NOT NULL,
  "round" INTEGER NOT NULL,
  "homeTeamId" TEXT NOT NULL,
  "awayTeamId" TEXT NOT NULL,
  "scheduledAt" TIMESTAMP(3),
  "venue" TEXT,
  "homeScore" INTEGER,
  "awayScore" INTEGER,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "matches_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "matches_tournamentId_fkey" FOREIGN KEY ("tournamentId")
    REFERENCES "Tournament"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "matches_homeTeamId_fkey" FOREIGN KEY ("homeTeamId")
    REFERENCES "teams"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "matches_awayTeamId_fkey" FOREIGN KEY ("awayTeamId")
    REFERENCES "teams"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "matches_tournamentId_round_idx" ON "matches"("tournamentId", "round");
