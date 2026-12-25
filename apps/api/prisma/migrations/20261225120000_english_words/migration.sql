-- A work's title and description on the English page. Both may be empty, so the code that is live before
-- this migration keeps reading and writing every row.

-- AlterTable
ALTER TABLE "works" ADD COLUMN     "description_en" VARCHAR(200),
ADD COLUMN     "title_en" VARCHAR(80);
