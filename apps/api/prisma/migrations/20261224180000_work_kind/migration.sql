-- The public page sorts the works by kind. Everything here is additive: the code that is live before
-- this migration keeps writing `sector`, never sees `kind`, and still reads every row written after it.

-- CreateEnum
CREATE TYPE "Kind" AS ENUM ('editing', 'motion', 'people', 'characters');

-- AlterTable
ALTER TABLE "works" ADD COLUMN     "clip_url" TEXT,
ADD COLUMN     "kind" "Kind" NOT NULL DEFAULT 'editing',
ALTER COLUMN "sector" SET DEFAULT 'company';
