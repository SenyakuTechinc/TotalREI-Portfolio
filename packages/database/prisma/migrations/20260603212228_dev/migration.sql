-- AlterTable
ALTER TABLE "calls" ADD COLUMN     "aiExtractedFields" JSONB;

-- AlterTable
ALTER TABLE "comparable_properties" ADD COLUMN     "formattedAddress" TEXT,
ADD COLUMN     "geocodedAt" TIMESTAMP(3),
ADD COLUMN     "googlePlaceId" TEXT,
ADD COLUMN     "latitude" DECIMAL(10,7),
ADD COLUMN     "longitude" DECIMAL(10,7),
ADD COLUMN     "normalizedAddressLine1" TEXT,
ADD COLUMN     "normalizedCity" TEXT,
ADD COLUMN     "normalizedState" TEXT,
ADD COLUMN     "normalizedZip" TEXT;

-- AlterTable
ALTER TABLE "properties" ADD COLUMN     "formattedAddress" TEXT,
ADD COLUMN     "geocodedAt" TIMESTAMP(3),
ADD COLUMN     "googlePlaceId" TEXT,
ADD COLUMN     "normalizedAddressLine1" TEXT,
ADD COLUMN     "normalizedCity" TEXT,
ADD COLUMN     "normalizedState" TEXT,
ADD COLUMN     "normalizedZip" TEXT;

-- CreateIndex
CREATE INDEX "comparable_properties_leadId_normalizedAddressLine1_normali_idx" ON "comparable_properties"("leadId", "normalizedAddressLine1", "normalizedZip");

-- CreateIndex
CREATE INDEX "properties_organizationId_normalizedAddressLine1_normalized_idx" ON "properties"("organizationId", "normalizedAddressLine1", "normalizedZip");

-- CreateIndex
CREATE INDEX "properties_googlePlaceId_idx" ON "properties"("googlePlaceId");
