-- Add optional phone and password hash fields to users.
ALTER TABLE "users"
ADD COLUMN "phone" TEXT,
ADD COLUMN "passwordHash" TEXT;

-- Ensure phone numbers are unique when provided.
CREATE UNIQUE INDEX "users_phone_key" ON "users"("phone");
