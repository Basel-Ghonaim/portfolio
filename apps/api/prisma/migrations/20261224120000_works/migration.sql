-- CreateEnum
CREATE TYPE "Sector" AS ENUM ('restaurant', 'education', 'store', 'company');

-- CreateTable
CREATE TABLE "works" (
    "id" SERIAL NOT NULL,
    "title" VARCHAR(80) NOT NULL,
    "client" VARCHAR(60),
    "sector" "Sector" NOT NULL,
    "description" VARCHAR(200),
    "video_url" TEXT NOT NULL,
    "cover_url" TEXT NOT NULL,
    "width" INTEGER NOT NULL,
    "height" INTEGER NOT NULL,
    "position" INTEGER NOT NULL,
    "visible" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "works_pkey" PRIMARY KEY ("id")
);
