-- When a hidden work shows by itself, and the owner's own note on it. Both may be empty, so the code
-- that is live before this migration keeps reading and writing every row.

-- AlterTable
ALTER TABLE "works" ADD COLUMN     "note" VARCHAR(200),
ADD COLUMN     "show_at" TIMESTAMPTZ(3);
