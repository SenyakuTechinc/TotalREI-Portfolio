-- Enable geospatial indexes for discovery map searches.
CREATE EXTENSION IF NOT EXISTS postgis;

-- CreateEnum
CREATE TYPE "DealStatus" AS ENUM ('DRAFT', 'ANALYZING', 'OFFER_READY', 'OFFER_SENT', 'UNDER_CONTRACT', 'DISPOSITION', 'CLOSED', 'DEAD');

-- CreateEnum
CREATE TYPE "OfferStatus" AS ENUM ('DRAFT', 'PENDING_APPROVAL', 'SENT', 'ACCEPTED', 'REJECTED', 'WITHDRAWN');

-- CreateEnum
CREATE TYPE "MediaAssetKind" AS ENUM ('PHOTO', 'VIDEO', 'DOCUMENT', 'AUDIO', 'OTHER');

-- CreateEnum
CREATE TYPE "UploadSessionStatus" AS ENUM ('PENDING', 'COMPLETED', 'EXPIRED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "MediaRequestStatus" AS ENUM ('DRAFT', 'SENT', 'OPENED', 'COMPLETED', 'EXPIRED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "MediaAnalysisStatus" AS ENUM ('PENDING', 'COMPLETED', 'FAILED');

-- CreateEnum
CREATE TYPE "DispositionCampaignStatus" AS ENUM ('DRAFT', 'SENDING', 'SENT', 'PAUSED', 'COMPLETED');

-- CreateEnum
CREATE TYPE "InvestorPacketStatus" AS ENUM ('DRAFT', 'GENERATED', 'PUBLISHED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "InvestorPacketEventType" AS ENUM ('CREATED', 'SENT', 'OPENED', 'CLICKED', 'INTERESTED', 'DOWNLOADED');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "UserRole" ADD VALUE 'OWNER';
ALTER TYPE "UserRole" ADD VALUE 'ACQUISITIONS_MANAGER';
ALTER TYPE "UserRole" ADD VALUE 'FIELD_REP';
ALTER TYPE "UserRole" ADD VALUE 'DISPOSITION_MANAGER';

-- CreateTable
CREATE TABLE "property_characteristics" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "propertyId" TEXT NOT NULL,
    "propertyClass" TEXT,
    "propertyType" TEXT,
    "landUseCode" TEXT,
    "zoning" TEXT,
    "totalRooms" INTEGER,
    "bedrooms" INTEGER,
    "bathrooms" DECIMAL(4,1),
    "livingArea" INTEGER,
    "buildingArea" INTEGER,
    "taxableArea" INTEGER,
    "garageArea" INTEGER,
    "lotSize" INTEGER,
    "yearBuilt" INTEGER,
    "stories" DECIMAL(4,1),
    "conditionGrade" TEXT,
    "heatingType" TEXT,
    "coolingType" TEXT,
    "roofType" TEXT,
    "basementType" TEXT,
    "waterSource" TEXT,
    "sewerType" TEXT,
    "legalDescription" TEXT,
    "source" TEXT,
    "rawData" JSONB,
    "createdById" TEXT,
    "updatedById" TEXT,
    "deletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "property_characteristics_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "property_tax_records" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "propertyId" TEXT NOT NULL,
    "taxYear" INTEGER NOT NULL,
    "assessmentYear" INTEGER,
    "assessedTotalValue" DECIMAL(12,2),
    "assessedLandValue" DECIMAL(12,2),
    "assessedImprovementValue" DECIMAL(12,2),
    "marketTotalValue" DECIMAL(12,2),
    "marketLandValue" DECIMAL(12,2),
    "marketImprovementValue" DECIMAL(12,2),
    "annualTaxAmount" DECIMAL(12,2),
    "jurisdiction" TEXT,
    "delinquentAmount" DECIMAL(12,2),
    "isTaxDelinquent" BOOLEAN NOT NULL DEFAULT false,
    "source" TEXT,
    "rawData" JSONB,
    "createdById" TEXT,
    "updatedById" TEXT,
    "deletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "property_tax_records_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "property_valuation_snapshots" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "propertyId" TEXT NOT NULL,
    "estimatedValue" DECIMAL(12,2),
    "arv" DECIMAL(12,2),
    "lowValue" DECIMAL(12,2),
    "highValue" DECIMAL(12,2),
    "confidenceScore" INTEGER,
    "valuePerSqft" DECIMAL(10,2),
    "source" TEXT,
    "providerRunId" TEXT,
    "rawData" JSONB,
    "effectiveAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdById" TEXT,
    "updatedById" TEXT,
    "deletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "property_valuation_snapshots_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "property_mortgages" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "propertyId" TEXT NOT NULL,
    "lenderName" TEXT,
    "borrowerName" TEXT,
    "loanAmount" DECIMAL(12,2),
    "estimatedBalance" DECIMAL(12,2),
    "recordingDate" TIMESTAMP(3),
    "maturityDate" TIMESTAMP(3),
    "documentNumber" TEXT,
    "loanType" TEXT,
    "position" INTEGER,
    "isOpen" BOOLEAN NOT NULL DEFAULT true,
    "source" TEXT,
    "rawData" JSONB,
    "createdById" TEXT,
    "updatedById" TEXT,
    "deletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "property_mortgages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "property_liens" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "propertyId" TEXT NOT NULL,
    "lienType" TEXT,
    "creditorName" TEXT,
    "amount" DECIMAL(12,2),
    "recordingDate" TIMESTAMP(3),
    "releaseDate" TIMESTAMP(3),
    "documentNumber" TEXT,
    "isOpen" BOOLEAN NOT NULL DEFAULT true,
    "source" TEXT,
    "rawData" JSONB,
    "createdById" TEXT,
    "updatedById" TEXT,
    "deletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "property_liens_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "property_transfers" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "propertyId" TEXT NOT NULL,
    "saleDate" TIMESTAMP(3),
    "recordingDate" TIMESTAMP(3),
    "salePrice" DECIMAL(12,2),
    "buyerName" TEXT,
    "sellerName" TEXT,
    "deedType" TEXT,
    "documentNumber" TEXT,
    "isArmsLength" BOOLEAN,
    "source" TEXT,
    "rawData" JSONB,
    "createdById" TEXT,
    "updatedById" TEXT,
    "deletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "property_transfers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "property_comps" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "subjectPropertyId" TEXT NOT NULL,
    "comparablePropertyId" TEXT,
    "addressLine1" TEXT NOT NULL,
    "city" TEXT NOT NULL,
    "state" TEXT NOT NULL,
    "zip" TEXT NOT NULL,
    "latitude" DECIMAL(10,7),
    "longitude" DECIMAL(10,7),
    "distanceMiles" DECIMAL(6,2),
    "beds" INTEGER,
    "baths" DECIMAL(4,1),
    "squareFeet" INTEGER,
    "salePrice" DECIMAL(12,2),
    "saleDate" TIMESTAMP(3),
    "pricePerSqft" DECIMAL(10,2),
    "source" TEXT,
    "rawData" JSONB,
    "createdById" TEXT,
    "updatedById" TEXT,
    "deletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "property_comps_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "provider_payload_snapshots" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT,
    "externalId" TEXT,
    "payload" JSONB NOT NULL,
    "payloadHash" TEXT,
    "fetchedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "provider_payload_snapshots_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "saved_searches" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "scope" TEXT NOT NULL DEFAULT 'discovery',
    "location" JSONB,
    "viewport" JSONB,
    "polygon" JSONB,
    "filters" JSONB NOT NULL,
    "sort" TEXT,
    "isShared" BOOLEAN NOT NULL DEFAULT false,
    "createdById" TEXT,
    "updatedById" TEXT,
    "deletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "saved_searches_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "search_filters" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "savedSearchId" TEXT,
    "filterKey" TEXT NOT NULL,
    "operator" TEXT,
    "value" JSONB NOT NULL,
    "createdById" TEXT,
    "updatedById" TEXT,
    "deletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "search_filters_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "search_result_cache" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "cacheKey" TEXT NOT NULL,
    "request" JSONB NOT NULL,
    "response" JSONB NOT NULL,
    "resultCount" INTEGER NOT NULL,
    "provider" TEXT,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdById" TEXT,
    "updatedById" TEXT,
    "deletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "search_result_cache_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "property_discovery_snapshots" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "propertyId" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "badges" JSONB,
    "metrics" JSONB,
    "ownerSummary" JSONB,
    "rawData" JSONB,
    "expiresAt" TIMESTAMP(3),
    "createdById" TEXT,
    "updatedById" TEXT,
    "deletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "property_discovery_snapshots_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "seller_profiles" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "ownerId" TEXT NOT NULL,
    "leadId" TEXT,
    "motivation" TEXT,
    "timeline" TEXT,
    "askingPrice" DECIMAL(12,2),
    "conditionNotes" TEXT,
    "preferredContactMethod" TEXT,
    "lastContactedAt" TIMESTAMP(3),
    "source" TEXT,
    "createdById" TEXT,
    "updatedById" TEXT,
    "deletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "seller_profiles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "lead_tags" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "color" TEXT,
    "createdById" TEXT,
    "updatedById" TEXT,
    "deletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "lead_tags_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "lead_tag_assignments" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "leadId" TEXT NOT NULL,
    "tagId" TEXT NOT NULL,
    "createdById" TEXT,
    "updatedById" TEXT,
    "deletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "lead_tag_assignments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "lead_assignments" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "leadId" TEXT NOT NULL,
    "assignedUserId" TEXT,
    "assignedById" TEXT,
    "reason" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "assignedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "releasedAt" TIMESTAMP(3),
    "createdById" TEXT,
    "updatedById" TEXT,
    "deletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "lead_assignments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "lead_status_history" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "leadId" TEXT NOT NULL,
    "fromStatus" "LeadStatus",
    "toStatus" "LeadStatus" NOT NULL,
    "changedById" TEXT,
    "reason" TEXT,
    "metadata" JSONB,
    "createdById" TEXT,
    "updatedById" TEXT,
    "deletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "lead_status_history_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "activity_timeline" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "leadId" TEXT,
    "propertyId" TEXT,
    "ownerId" TEXT,
    "dealId" TEXT,
    "offerId" TEXT,
    "buyerId" TEXT,
    "mediaAssetId" TEXT,
    "dispositionCampaignId" TEXT,
    "userId" TEXT,
    "type" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "metadata" JSONB,
    "occurredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdById" TEXT,
    "updatedById" TEXT,
    "deletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "activity_timeline_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "deals" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "propertyId" TEXT NOT NULL,
    "leadId" TEXT,
    "ownerId" TEXT,
    "title" TEXT NOT NULL,
    "status" "DealStatus" NOT NULL DEFAULT 'DRAFT',
    "stage" TEXT NOT NULL DEFAULT 'analysis',
    "exitStrategy" TEXT,
    "assignedUserId" TEXT,
    "targetCloseDate" TIMESTAMP(3),
    "notes" TEXT,
    "createdById" TEXT,
    "updatedById" TEXT,
    "deletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "deals_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "deal_analysis" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "dealId" TEXT NOT NULL,
    "arv" DECIMAL(12,2),
    "mao" DECIMAL(12,2),
    "repairEstimate" DECIMAL(12,2),
    "equity" DECIMAL(12,2),
    "mortgageBalance" DECIMAL(12,2),
    "offerLow" DECIMAL(12,2),
    "offerHigh" DECIMAL(12,2),
    "exitStrategy" TEXT,
    "confidenceScore" INTEGER,
    "inputs" JSONB,
    "createdById" TEXT,
    "updatedById" TEXT,
    "deletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "deal_analysis_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "repair_estimates" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "dealId" TEXT,
    "propertyId" TEXT,
    "leadId" TEXT,
    "scope" TEXT,
    "lowEstimate" DECIMAL(12,2),
    "highEstimate" DECIMAL(12,2),
    "totalEstimate" DECIMAL(12,2),
    "lineItems" JSONB,
    "source" TEXT,
    "notes" TEXT,
    "createdById" TEXT,
    "updatedById" TEXT,
    "deletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "repair_estimates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "offers" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "dealId" TEXT NOT NULL,
    "leadId" TEXT,
    "amount" DECIMAL(12,2) NOT NULL,
    "status" "OfferStatus" NOT NULL DEFAULT 'DRAFT',
    "sellerName" TEXT,
    "buyerName" TEXT,
    "terms" JSONB,
    "sentAt" TIMESTAMP(3),
    "acceptedAt" TIMESTAMP(3),
    "rejectedAt" TIMESTAMP(3),
    "createdById" TEXT,
    "updatedById" TEXT,
    "deletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "offers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "buyers" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "companyName" TEXT,
    "email" TEXT,
    "phone" TEXT,
    "markets" TEXT[],
    "buyBox" JSONB,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "notes" TEXT,
    "createdById" TEXT,
    "updatedById" TEXT,
    "deletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "buyers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "buyer_lists" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "criteria" JSONB,
    "createdById" TEXT,
    "updatedById" TEXT,
    "deletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "buyer_lists_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "buyer_list_members" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "buyerListId" TEXT NOT NULL,
    "buyerId" TEXT NOT NULL,
    "createdById" TEXT,
    "updatedById" TEXT,
    "deletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "buyer_list_members_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "disposition_campaigns" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "dealId" TEXT,
    "buyerListId" TEXT,
    "name" TEXT NOT NULL,
    "status" "DispositionCampaignStatus" NOT NULL DEFAULT 'DRAFT',
    "subject" TEXT,
    "message" TEXT,
    "sentAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "metadata" JSONB,
    "createdById" TEXT,
    "updatedById" TEXT,
    "deletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "disposition_campaigns_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "investor_packets" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "dealId" TEXT NOT NULL,
    "campaignId" TEXT,
    "publicSlug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "summary" TEXT,
    "content" JSONB,
    "generatedFileId" TEXT,
    "status" "InvestorPacketStatus" NOT NULL DEFAULT 'DRAFT',
    "publishedAt" TIMESTAMP(3),
    "createdById" TEXT,
    "updatedById" TEXT,
    "deletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "investor_packets_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "investor_packet_events" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "investorPacketId" TEXT NOT NULL,
    "campaignId" TEXT,
    "buyerId" TEXT,
    "eventType" "InvestorPacketEventType" NOT NULL,
    "metadata" JSONB,
    "occurredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdById" TEXT,
    "updatedById" TEXT,
    "deletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "investor_packet_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "media_assets" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "propertyId" TEXT,
    "leadId" TEXT,
    "dealId" TEXT,
    "uploadedById" TEXT,
    "kind" "MediaAssetKind" NOT NULL DEFAULT 'OTHER',
    "fileName" TEXT NOT NULL,
    "contentType" TEXT,
    "fileSize" INTEGER,
    "storageKey" TEXT NOT NULL,
    "checksum" TEXT,
    "caption" TEXT,
    "source" TEXT,
    "isPrivate" BOOLEAN NOT NULL DEFAULT true,
    "metadata" JSONB,
    "createdById" TEXT,
    "updatedById" TEXT,
    "deletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "media_assets_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "media_upload_sessions" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "mediaRequestId" TEXT,
    "propertyId" TEXT,
    "leadId" TEXT,
    "dealId" TEXT,
    "sellerProfileId" TEXT,
    "tokenHash" TEXT NOT NULL,
    "status" "UploadSessionStatus" NOT NULL DEFAULT 'PENDING',
    "uploadUrl" TEXT,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "completedAt" TIMESTAMP(3),
    "metadata" JSONB,
    "createdById" TEXT,
    "updatedById" TEXT,
    "deletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "media_upload_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "media_requests" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "propertyId" TEXT,
    "leadId" TEXT,
    "sellerProfileId" TEXT,
    "requestedById" TEXT,
    "recipientName" TEXT,
    "recipientPhone" TEXT,
    "recipientEmail" TEXT,
    "status" "MediaRequestStatus" NOT NULL DEFAULT 'DRAFT',
    "message" TEXT,
    "expiresAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "metadata" JSONB,
    "createdById" TEXT,
    "updatedById" TEXT,
    "deletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "media_requests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "media_analysis_results" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "mediaAssetId" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "status" "MediaAnalysisStatus" NOT NULL DEFAULT 'PENDING',
    "conditionScore" INTEGER,
    "repairEstimate" DECIMAL(12,2),
    "labels" JSONB,
    "summary" TEXT,
    "rawResult" JSONB,
    "createdById" TEXT,
    "updatedById" TEXT,
    "deletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "media_analysis_results_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "property_characteristics_organizationId_idx" ON "property_characteristics"("organizationId");

-- CreateIndex
CREATE INDEX "property_characteristics_propertyId_idx" ON "property_characteristics"("propertyId");

-- CreateIndex
CREATE INDEX "property_characteristics_propertyType_idx" ON "property_characteristics"("propertyType");

-- CreateIndex
CREATE INDEX "property_characteristics_zoning_idx" ON "property_characteristics"("zoning");

-- CreateIndex
CREATE INDEX "property_tax_records_organizationId_idx" ON "property_tax_records"("organizationId");

-- CreateIndex
CREATE INDEX "property_tax_records_propertyId_idx" ON "property_tax_records"("propertyId");

-- CreateIndex
CREATE INDEX "property_tax_records_taxYear_idx" ON "property_tax_records"("taxYear");

-- CreateIndex
CREATE INDEX "property_tax_records_isTaxDelinquent_idx" ON "property_tax_records"("isTaxDelinquent");

-- CreateIndex
CREATE UNIQUE INDEX "property_tax_records_propertyId_taxYear_key" ON "property_tax_records"("propertyId", "taxYear");

-- CreateIndex
CREATE INDEX "property_valuation_snapshots_organizationId_idx" ON "property_valuation_snapshots"("organizationId");

-- CreateIndex
CREATE INDEX "property_valuation_snapshots_propertyId_idx" ON "property_valuation_snapshots"("propertyId");

-- CreateIndex
CREATE INDEX "property_valuation_snapshots_estimatedValue_idx" ON "property_valuation_snapshots"("estimatedValue");

-- CreateIndex
CREATE INDEX "property_valuation_snapshots_effectiveAt_idx" ON "property_valuation_snapshots"("effectiveAt");

-- CreateIndex
CREATE INDEX "property_mortgages_organizationId_idx" ON "property_mortgages"("organizationId");

-- CreateIndex
CREATE INDEX "property_mortgages_propertyId_idx" ON "property_mortgages"("propertyId");

-- CreateIndex
CREATE INDEX "property_mortgages_isOpen_idx" ON "property_mortgages"("isOpen");

-- CreateIndex
CREATE INDEX "property_mortgages_recordingDate_idx" ON "property_mortgages"("recordingDate");

-- CreateIndex
CREATE INDEX "property_liens_organizationId_idx" ON "property_liens"("organizationId");

-- CreateIndex
CREATE INDEX "property_liens_propertyId_idx" ON "property_liens"("propertyId");

-- CreateIndex
CREATE INDEX "property_liens_lienType_idx" ON "property_liens"("lienType");

-- CreateIndex
CREATE INDEX "property_liens_isOpen_idx" ON "property_liens"("isOpen");

-- CreateIndex
CREATE INDEX "property_transfers_organizationId_idx" ON "property_transfers"("organizationId");

-- CreateIndex
CREATE INDEX "property_transfers_propertyId_idx" ON "property_transfers"("propertyId");

-- CreateIndex
CREATE INDEX "property_transfers_saleDate_idx" ON "property_transfers"("saleDate");

-- CreateIndex
CREATE INDEX "property_transfers_recordingDate_idx" ON "property_transfers"("recordingDate");

-- CreateIndex
CREATE INDEX "property_comps_organizationId_idx" ON "property_comps"("organizationId");

-- CreateIndex
CREATE INDEX "property_comps_subjectPropertyId_idx" ON "property_comps"("subjectPropertyId");

-- CreateIndex
CREATE INDEX "property_comps_comparablePropertyId_idx" ON "property_comps"("comparablePropertyId");

-- CreateIndex
CREATE INDEX "property_comps_saleDate_idx" ON "property_comps"("saleDate");

-- CreateIndex
CREATE INDEX "property_comps_source_idx" ON "property_comps"("source");

-- CreateIndex
CREATE INDEX "provider_payload_snapshots_organizationId_idx" ON "provider_payload_snapshots"("organizationId");

-- CreateIndex
CREATE INDEX "provider_payload_snapshots_provider_idx" ON "provider_payload_snapshots"("provider");

-- CreateIndex
CREATE INDEX "provider_payload_snapshots_entityType_entityId_idx" ON "provider_payload_snapshots"("entityType", "entityId");

-- CreateIndex
CREATE INDEX "provider_payload_snapshots_externalId_idx" ON "provider_payload_snapshots"("externalId");

-- CreateIndex
CREATE INDEX "provider_payload_snapshots_expiresAt_idx" ON "provider_payload_snapshots"("expiresAt");

-- CreateIndex
CREATE INDEX "saved_searches_organizationId_idx" ON "saved_searches"("organizationId");

-- CreateIndex
CREATE INDEX "saved_searches_scope_idx" ON "saved_searches"("scope");

-- CreateIndex
CREATE INDEX "saved_searches_createdById_idx" ON "saved_searches"("createdById");

-- CreateIndex
CREATE INDEX "saved_searches_deletedAt_idx" ON "saved_searches"("deletedAt");

-- CreateIndex
CREATE INDEX "search_filters_organizationId_idx" ON "search_filters"("organizationId");

-- CreateIndex
CREATE INDEX "search_filters_savedSearchId_idx" ON "search_filters"("savedSearchId");

-- CreateIndex
CREATE INDEX "search_filters_filterKey_idx" ON "search_filters"("filterKey");

-- CreateIndex
CREATE INDEX "search_result_cache_organizationId_idx" ON "search_result_cache"("organizationId");

-- CreateIndex
CREATE INDEX "search_result_cache_expiresAt_idx" ON "search_result_cache"("expiresAt");

-- CreateIndex
CREATE UNIQUE INDEX "search_result_cache_organizationId_cacheKey_key" ON "search_result_cache"("organizationId", "cacheKey");

-- CreateIndex
CREATE INDEX "property_discovery_snapshots_organizationId_idx" ON "property_discovery_snapshots"("organizationId");

-- CreateIndex
CREATE INDEX "property_discovery_snapshots_propertyId_idx" ON "property_discovery_snapshots"("propertyId");

-- CreateIndex
CREATE INDEX "property_discovery_snapshots_provider_idx" ON "property_discovery_snapshots"("provider");

-- CreateIndex
CREATE INDEX "property_discovery_snapshots_expiresAt_idx" ON "property_discovery_snapshots"("expiresAt");

-- CreateIndex
CREATE INDEX "seller_profiles_organizationId_idx" ON "seller_profiles"("organizationId");

-- CreateIndex
CREATE INDEX "seller_profiles_ownerId_idx" ON "seller_profiles"("ownerId");

-- CreateIndex
CREATE INDEX "seller_profiles_leadId_idx" ON "seller_profiles"("leadId");

-- CreateIndex
CREATE INDEX "seller_profiles_lastContactedAt_idx" ON "seller_profiles"("lastContactedAt");

-- CreateIndex
CREATE INDEX "lead_tags_organizationId_idx" ON "lead_tags"("organizationId");

-- CreateIndex
CREATE UNIQUE INDEX "lead_tags_organizationId_name_key" ON "lead_tags"("organizationId", "name");

-- CreateIndex
CREATE INDEX "lead_tag_assignments_organizationId_idx" ON "lead_tag_assignments"("organizationId");

-- CreateIndex
CREATE INDEX "lead_tag_assignments_leadId_idx" ON "lead_tag_assignments"("leadId");

-- CreateIndex
CREATE INDEX "lead_tag_assignments_tagId_idx" ON "lead_tag_assignments"("tagId");

-- CreateIndex
CREATE UNIQUE INDEX "lead_tag_assignments_leadId_tagId_key" ON "lead_tag_assignments"("leadId", "tagId");

-- CreateIndex
CREATE INDEX "lead_assignments_organizationId_idx" ON "lead_assignments"("organizationId");

-- CreateIndex
CREATE INDEX "lead_assignments_leadId_idx" ON "lead_assignments"("leadId");

-- CreateIndex
CREATE INDEX "lead_assignments_assignedUserId_idx" ON "lead_assignments"("assignedUserId");

-- CreateIndex
CREATE INDEX "lead_assignments_isActive_idx" ON "lead_assignments"("isActive");

-- CreateIndex
CREATE INDEX "lead_status_history_organizationId_idx" ON "lead_status_history"("organizationId");

-- CreateIndex
CREATE INDEX "lead_status_history_leadId_idx" ON "lead_status_history"("leadId");

-- CreateIndex
CREATE INDEX "lead_status_history_toStatus_idx" ON "lead_status_history"("toStatus");

-- CreateIndex
CREATE INDEX "lead_status_history_createdAt_idx" ON "lead_status_history"("createdAt");

-- CreateIndex
CREATE INDEX "activity_timeline_organizationId_idx" ON "activity_timeline"("organizationId");

-- CreateIndex
CREATE INDEX "activity_timeline_leadId_occurredAt_idx" ON "activity_timeline"("leadId", "occurredAt");

-- CreateIndex
CREATE INDEX "activity_timeline_propertyId_occurredAt_idx" ON "activity_timeline"("propertyId", "occurredAt");

-- CreateIndex
CREATE INDEX "activity_timeline_ownerId_occurredAt_idx" ON "activity_timeline"("ownerId", "occurredAt");

-- CreateIndex
CREATE INDEX "activity_timeline_dealId_occurredAt_idx" ON "activity_timeline"("dealId", "occurredAt");

-- CreateIndex
CREATE INDEX "activity_timeline_buyerId_occurredAt_idx" ON "activity_timeline"("buyerId", "occurredAt");

-- CreateIndex
CREATE INDEX "activity_timeline_type_idx" ON "activity_timeline"("type");

-- CreateIndex
CREATE INDEX "activity_timeline_occurredAt_idx" ON "activity_timeline"("occurredAt");

-- CreateIndex
CREATE INDEX "deals_organizationId_idx" ON "deals"("organizationId");

-- CreateIndex
CREATE INDEX "deals_propertyId_idx" ON "deals"("propertyId");

-- CreateIndex
CREATE INDEX "deals_leadId_idx" ON "deals"("leadId");

-- CreateIndex
CREATE INDEX "deals_ownerId_idx" ON "deals"("ownerId");

-- CreateIndex
CREATE INDEX "deals_status_idx" ON "deals"("status");

-- CreateIndex
CREATE INDEX "deals_stage_idx" ON "deals"("stage");

-- CreateIndex
CREATE INDEX "deals_assignedUserId_idx" ON "deals"("assignedUserId");

-- CreateIndex
CREATE INDEX "deal_analysis_organizationId_idx" ON "deal_analysis"("organizationId");

-- CreateIndex
CREATE INDEX "deal_analysis_dealId_idx" ON "deal_analysis"("dealId");

-- CreateIndex
CREATE INDEX "deal_analysis_createdAt_idx" ON "deal_analysis"("createdAt");

-- CreateIndex
CREATE INDEX "repair_estimates_organizationId_idx" ON "repair_estimates"("organizationId");

-- CreateIndex
CREATE INDEX "repair_estimates_dealId_idx" ON "repair_estimates"("dealId");

-- CreateIndex
CREATE INDEX "repair_estimates_propertyId_idx" ON "repair_estimates"("propertyId");

-- CreateIndex
CREATE INDEX "repair_estimates_leadId_idx" ON "repair_estimates"("leadId");

-- CreateIndex
CREATE INDEX "offers_organizationId_idx" ON "offers"("organizationId");

-- CreateIndex
CREATE INDEX "offers_dealId_idx" ON "offers"("dealId");

-- CreateIndex
CREATE INDEX "offers_leadId_idx" ON "offers"("leadId");

-- CreateIndex
CREATE INDEX "offers_status_idx" ON "offers"("status");

-- CreateIndex
CREATE INDEX "offers_createdAt_idx" ON "offers"("createdAt");

-- CreateIndex
CREATE INDEX "buyers_organizationId_idx" ON "buyers"("organizationId");

-- CreateIndex
CREATE INDEX "buyers_email_idx" ON "buyers"("email");

-- CreateIndex
CREATE INDEX "buyers_phone_idx" ON "buyers"("phone");

-- CreateIndex
CREATE INDEX "buyers_isActive_idx" ON "buyers"("isActive");

-- CreateIndex
CREATE INDEX "buyer_lists_organizationId_idx" ON "buyer_lists"("organizationId");

-- CreateIndex
CREATE UNIQUE INDEX "buyer_lists_organizationId_name_key" ON "buyer_lists"("organizationId", "name");

-- CreateIndex
CREATE INDEX "buyer_list_members_organizationId_idx" ON "buyer_list_members"("organizationId");

-- CreateIndex
CREATE INDEX "buyer_list_members_buyerListId_idx" ON "buyer_list_members"("buyerListId");

-- CreateIndex
CREATE INDEX "buyer_list_members_buyerId_idx" ON "buyer_list_members"("buyerId");

-- CreateIndex
CREATE UNIQUE INDEX "buyer_list_members_buyerListId_buyerId_key" ON "buyer_list_members"("buyerListId", "buyerId");

-- CreateIndex
CREATE INDEX "disposition_campaigns_organizationId_idx" ON "disposition_campaigns"("organizationId");

-- CreateIndex
CREATE INDEX "disposition_campaigns_dealId_idx" ON "disposition_campaigns"("dealId");

-- CreateIndex
CREATE INDEX "disposition_campaigns_buyerListId_idx" ON "disposition_campaigns"("buyerListId");

-- CreateIndex
CREATE INDEX "disposition_campaigns_status_idx" ON "disposition_campaigns"("status");

-- CreateIndex
CREATE UNIQUE INDEX "investor_packets_publicSlug_key" ON "investor_packets"("publicSlug");

-- CreateIndex
CREATE INDEX "investor_packets_organizationId_idx" ON "investor_packets"("organizationId");

-- CreateIndex
CREATE INDEX "investor_packets_dealId_idx" ON "investor_packets"("dealId");

-- CreateIndex
CREATE INDEX "investor_packets_campaignId_idx" ON "investor_packets"("campaignId");

-- CreateIndex
CREATE INDEX "investor_packets_status_idx" ON "investor_packets"("status");

-- CreateIndex
CREATE INDEX "investor_packet_events_organizationId_idx" ON "investor_packet_events"("organizationId");

-- CreateIndex
CREATE INDEX "investor_packet_events_investorPacketId_idx" ON "investor_packet_events"("investorPacketId");

-- CreateIndex
CREATE INDEX "investor_packet_events_campaignId_idx" ON "investor_packet_events"("campaignId");

-- CreateIndex
CREATE INDEX "investor_packet_events_buyerId_idx" ON "investor_packet_events"("buyerId");

-- CreateIndex
CREATE INDEX "investor_packet_events_eventType_idx" ON "investor_packet_events"("eventType");

-- CreateIndex
CREATE INDEX "investor_packet_events_occurredAt_idx" ON "investor_packet_events"("occurredAt");

-- CreateIndex
CREATE INDEX "media_assets_organizationId_idx" ON "media_assets"("organizationId");

-- CreateIndex
CREATE INDEX "media_assets_propertyId_idx" ON "media_assets"("propertyId");

-- CreateIndex
CREATE INDEX "media_assets_leadId_idx" ON "media_assets"("leadId");

-- CreateIndex
CREATE INDEX "media_assets_dealId_idx" ON "media_assets"("dealId");

-- CreateIndex
CREATE INDEX "media_assets_uploadedById_idx" ON "media_assets"("uploadedById");

-- CreateIndex
CREATE INDEX "media_assets_kind_idx" ON "media_assets"("kind");

-- CreateIndex
CREATE INDEX "media_assets_storageKey_idx" ON "media_assets"("storageKey");

-- CreateIndex
CREATE INDEX "media_upload_sessions_organizationId_idx" ON "media_upload_sessions"("organizationId");

-- CreateIndex
CREATE INDEX "media_upload_sessions_mediaRequestId_idx" ON "media_upload_sessions"("mediaRequestId");

-- CreateIndex
CREATE INDEX "media_upload_sessions_propertyId_idx" ON "media_upload_sessions"("propertyId");

-- CreateIndex
CREATE INDEX "media_upload_sessions_leadId_idx" ON "media_upload_sessions"("leadId");

-- CreateIndex
CREATE INDEX "media_upload_sessions_dealId_idx" ON "media_upload_sessions"("dealId");

-- CreateIndex
CREATE INDEX "media_upload_sessions_sellerProfileId_idx" ON "media_upload_sessions"("sellerProfileId");

-- CreateIndex
CREATE INDEX "media_upload_sessions_status_idx" ON "media_upload_sessions"("status");

-- CreateIndex
CREATE INDEX "media_upload_sessions_expiresAt_idx" ON "media_upload_sessions"("expiresAt");

-- CreateIndex
CREATE INDEX "media_requests_organizationId_idx" ON "media_requests"("organizationId");

-- CreateIndex
CREATE INDEX "media_requests_propertyId_idx" ON "media_requests"("propertyId");

-- CreateIndex
CREATE INDEX "media_requests_leadId_idx" ON "media_requests"("leadId");

-- CreateIndex
CREATE INDEX "media_requests_sellerProfileId_idx" ON "media_requests"("sellerProfileId");

-- CreateIndex
CREATE INDEX "media_requests_requestedById_idx" ON "media_requests"("requestedById");

-- CreateIndex
CREATE INDEX "media_requests_status_idx" ON "media_requests"("status");

-- CreateIndex
CREATE INDEX "media_analysis_results_organizationId_idx" ON "media_analysis_results"("organizationId");

-- CreateIndex
CREATE INDEX "media_analysis_results_mediaAssetId_idx" ON "media_analysis_results"("mediaAssetId");

-- CreateIndex
CREATE INDEX "media_analysis_results_provider_idx" ON "media_analysis_results"("provider");

-- CreateIndex
CREATE INDEX "media_analysis_results_status_idx" ON "media_analysis_results"("status");

-- AddForeignKey
ALTER TABLE "property_characteristics" ADD CONSTRAINT "property_characteristics_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "property_characteristics" ADD CONSTRAINT "property_characteristics_propertyId_fkey" FOREIGN KEY ("propertyId") REFERENCES "properties"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "property_tax_records" ADD CONSTRAINT "property_tax_records_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "property_tax_records" ADD CONSTRAINT "property_tax_records_propertyId_fkey" FOREIGN KEY ("propertyId") REFERENCES "properties"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "property_valuation_snapshots" ADD CONSTRAINT "property_valuation_snapshots_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "property_valuation_snapshots" ADD CONSTRAINT "property_valuation_snapshots_propertyId_fkey" FOREIGN KEY ("propertyId") REFERENCES "properties"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "property_mortgages" ADD CONSTRAINT "property_mortgages_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "property_mortgages" ADD CONSTRAINT "property_mortgages_propertyId_fkey" FOREIGN KEY ("propertyId") REFERENCES "properties"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "property_liens" ADD CONSTRAINT "property_liens_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "property_liens" ADD CONSTRAINT "property_liens_propertyId_fkey" FOREIGN KEY ("propertyId") REFERENCES "properties"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "property_transfers" ADD CONSTRAINT "property_transfers_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "property_transfers" ADD CONSTRAINT "property_transfers_propertyId_fkey" FOREIGN KEY ("propertyId") REFERENCES "properties"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "property_comps" ADD CONSTRAINT "property_comps_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "property_comps" ADD CONSTRAINT "property_comps_subjectPropertyId_fkey" FOREIGN KEY ("subjectPropertyId") REFERENCES "properties"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "property_comps" ADD CONSTRAINT "property_comps_comparablePropertyId_fkey" FOREIGN KEY ("comparablePropertyId") REFERENCES "properties"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "provider_payload_snapshots" ADD CONSTRAINT "provider_payload_snapshots_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "saved_searches" ADD CONSTRAINT "saved_searches_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "search_filters" ADD CONSTRAINT "search_filters_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "search_filters" ADD CONSTRAINT "search_filters_savedSearchId_fkey" FOREIGN KEY ("savedSearchId") REFERENCES "saved_searches"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "search_result_cache" ADD CONSTRAINT "search_result_cache_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "property_discovery_snapshots" ADD CONSTRAINT "property_discovery_snapshots_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "property_discovery_snapshots" ADD CONSTRAINT "property_discovery_snapshots_propertyId_fkey" FOREIGN KEY ("propertyId") REFERENCES "properties"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "seller_profiles" ADD CONSTRAINT "seller_profiles_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "seller_profiles" ADD CONSTRAINT "seller_profiles_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "owners"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "seller_profiles" ADD CONSTRAINT "seller_profiles_leadId_fkey" FOREIGN KEY ("leadId") REFERENCES "leads"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lead_tags" ADD CONSTRAINT "lead_tags_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lead_tag_assignments" ADD CONSTRAINT "lead_tag_assignments_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lead_tag_assignments" ADD CONSTRAINT "lead_tag_assignments_leadId_fkey" FOREIGN KEY ("leadId") REFERENCES "leads"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lead_tag_assignments" ADD CONSTRAINT "lead_tag_assignments_tagId_fkey" FOREIGN KEY ("tagId") REFERENCES "lead_tags"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lead_assignments" ADD CONSTRAINT "lead_assignments_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lead_assignments" ADD CONSTRAINT "lead_assignments_leadId_fkey" FOREIGN KEY ("leadId") REFERENCES "leads"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lead_status_history" ADD CONSTRAINT "lead_status_history_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lead_status_history" ADD CONSTRAINT "lead_status_history_leadId_fkey" FOREIGN KEY ("leadId") REFERENCES "leads"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "activity_timeline" ADD CONSTRAINT "activity_timeline_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "activity_timeline" ADD CONSTRAINT "activity_timeline_leadId_fkey" FOREIGN KEY ("leadId") REFERENCES "leads"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "activity_timeline" ADD CONSTRAINT "activity_timeline_propertyId_fkey" FOREIGN KEY ("propertyId") REFERENCES "properties"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "activity_timeline" ADD CONSTRAINT "activity_timeline_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "owners"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "activity_timeline" ADD CONSTRAINT "activity_timeline_dealId_fkey" FOREIGN KEY ("dealId") REFERENCES "deals"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "activity_timeline" ADD CONSTRAINT "activity_timeline_offerId_fkey" FOREIGN KEY ("offerId") REFERENCES "offers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "activity_timeline" ADD CONSTRAINT "activity_timeline_buyerId_fkey" FOREIGN KEY ("buyerId") REFERENCES "buyers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "activity_timeline" ADD CONSTRAINT "activity_timeline_mediaAssetId_fkey" FOREIGN KEY ("mediaAssetId") REFERENCES "media_assets"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "activity_timeline" ADD CONSTRAINT "activity_timeline_dispositionCampaignId_fkey" FOREIGN KEY ("dispositionCampaignId") REFERENCES "disposition_campaigns"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "deals" ADD CONSTRAINT "deals_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "deals" ADD CONSTRAINT "deals_propertyId_fkey" FOREIGN KEY ("propertyId") REFERENCES "properties"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "deals" ADD CONSTRAINT "deals_leadId_fkey" FOREIGN KEY ("leadId") REFERENCES "leads"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "deals" ADD CONSTRAINT "deals_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "owners"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "deal_analysis" ADD CONSTRAINT "deal_analysis_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "deal_analysis" ADD CONSTRAINT "deal_analysis_dealId_fkey" FOREIGN KEY ("dealId") REFERENCES "deals"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "repair_estimates" ADD CONSTRAINT "repair_estimates_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "repair_estimates" ADD CONSTRAINT "repair_estimates_dealId_fkey" FOREIGN KEY ("dealId") REFERENCES "deals"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "repair_estimates" ADD CONSTRAINT "repair_estimates_propertyId_fkey" FOREIGN KEY ("propertyId") REFERENCES "properties"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "repair_estimates" ADD CONSTRAINT "repair_estimates_leadId_fkey" FOREIGN KEY ("leadId") REFERENCES "leads"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "offers" ADD CONSTRAINT "offers_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "offers" ADD CONSTRAINT "offers_dealId_fkey" FOREIGN KEY ("dealId") REFERENCES "deals"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "offers" ADD CONSTRAINT "offers_leadId_fkey" FOREIGN KEY ("leadId") REFERENCES "leads"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "buyers" ADD CONSTRAINT "buyers_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "buyer_lists" ADD CONSTRAINT "buyer_lists_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "buyer_list_members" ADD CONSTRAINT "buyer_list_members_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "buyer_list_members" ADD CONSTRAINT "buyer_list_members_buyerListId_fkey" FOREIGN KEY ("buyerListId") REFERENCES "buyer_lists"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "buyer_list_members" ADD CONSTRAINT "buyer_list_members_buyerId_fkey" FOREIGN KEY ("buyerId") REFERENCES "buyers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "disposition_campaigns" ADD CONSTRAINT "disposition_campaigns_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "disposition_campaigns" ADD CONSTRAINT "disposition_campaigns_dealId_fkey" FOREIGN KEY ("dealId") REFERENCES "deals"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "disposition_campaigns" ADD CONSTRAINT "disposition_campaigns_buyerListId_fkey" FOREIGN KEY ("buyerListId") REFERENCES "buyer_lists"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "investor_packets" ADD CONSTRAINT "investor_packets_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "investor_packets" ADD CONSTRAINT "investor_packets_dealId_fkey" FOREIGN KEY ("dealId") REFERENCES "deals"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "investor_packets" ADD CONSTRAINT "investor_packets_campaignId_fkey" FOREIGN KEY ("campaignId") REFERENCES "disposition_campaigns"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "investor_packet_events" ADD CONSTRAINT "investor_packet_events_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "investor_packet_events" ADD CONSTRAINT "investor_packet_events_investorPacketId_fkey" FOREIGN KEY ("investorPacketId") REFERENCES "investor_packets"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "investor_packet_events" ADD CONSTRAINT "investor_packet_events_campaignId_fkey" FOREIGN KEY ("campaignId") REFERENCES "disposition_campaigns"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "investor_packet_events" ADD CONSTRAINT "investor_packet_events_buyerId_fkey" FOREIGN KEY ("buyerId") REFERENCES "buyers"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "media_assets" ADD CONSTRAINT "media_assets_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "media_assets" ADD CONSTRAINT "media_assets_propertyId_fkey" FOREIGN KEY ("propertyId") REFERENCES "properties"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "media_assets" ADD CONSTRAINT "media_assets_leadId_fkey" FOREIGN KEY ("leadId") REFERENCES "leads"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "media_assets" ADD CONSTRAINT "media_assets_dealId_fkey" FOREIGN KEY ("dealId") REFERENCES "deals"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "media_assets" ADD CONSTRAINT "media_assets_uploadedById_fkey" FOREIGN KEY ("uploadedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "media_upload_sessions" ADD CONSTRAINT "media_upload_sessions_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "media_upload_sessions" ADD CONSTRAINT "media_upload_sessions_mediaRequestId_fkey" FOREIGN KEY ("mediaRequestId") REFERENCES "media_requests"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "media_upload_sessions" ADD CONSTRAINT "media_upload_sessions_propertyId_fkey" FOREIGN KEY ("propertyId") REFERENCES "properties"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "media_upload_sessions" ADD CONSTRAINT "media_upload_sessions_leadId_fkey" FOREIGN KEY ("leadId") REFERENCES "leads"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "media_upload_sessions" ADD CONSTRAINT "media_upload_sessions_dealId_fkey" FOREIGN KEY ("dealId") REFERENCES "deals"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "media_upload_sessions" ADD CONSTRAINT "media_upload_sessions_sellerProfileId_fkey" FOREIGN KEY ("sellerProfileId") REFERENCES "seller_profiles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "media_requests" ADD CONSTRAINT "media_requests_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "media_requests" ADD CONSTRAINT "media_requests_propertyId_fkey" FOREIGN KEY ("propertyId") REFERENCES "properties"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "media_requests" ADD CONSTRAINT "media_requests_leadId_fkey" FOREIGN KEY ("leadId") REFERENCES "leads"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "media_requests" ADD CONSTRAINT "media_requests_sellerProfileId_fkey" FOREIGN KEY ("sellerProfileId") REFERENCES "seller_profiles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "media_analysis_results" ADD CONSTRAINT "media_analysis_results_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "media_analysis_results" ADD CONSTRAINT "media_analysis_results_mediaAssetId_fkey" FOREIGN KEY ("mediaAssetId") REFERENCES "media_assets"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- PostGIS expression indexes for map search and comp distance filters.
CREATE INDEX IF NOT EXISTS "properties_location_gist_idx"
ON "properties" USING GIST (ST_SetSRID(ST_MakePoint("longitude"::double precision, "latitude"::double precision), 4326))
WHERE "latitude" IS NOT NULL AND "longitude" IS NOT NULL;

CREATE INDEX IF NOT EXISTS "property_comps_location_gist_idx"
ON "property_comps" USING GIST (ST_SetSRID(ST_MakePoint("longitude"::double precision, "latitude"::double precision), 4326))
WHERE "latitude" IS NOT NULL AND "longitude" IS NOT NULL;
