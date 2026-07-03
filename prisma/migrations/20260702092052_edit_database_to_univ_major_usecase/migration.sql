/*
  Warnings:

  - You are about to drop the column `industry` on the `Research` table. All the data in the column will be lost.
  - You are about to drop the column `jobTitle` on the `Research` table. All the data in the column will be lost.
  - You are about to drop the column `level` on the `Research` table. All the data in the column will be lost.
  - Added the required column `career` to the `Research` table without a default value. This is not possible if the table is not empty.
  - Added the required column `major` to the `Research` table without a default value. This is not possible if the table is not empty.
  - Added the required column `university` to the `Research` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "Research" DROP COLUMN "industry",
DROP COLUMN "jobTitle",
DROP COLUMN "level",
ADD COLUMN     "career" TEXT NOT NULL,
ADD COLUMN     "major" TEXT NOT NULL,
ADD COLUMN     "university" TEXT NOT NULL;
