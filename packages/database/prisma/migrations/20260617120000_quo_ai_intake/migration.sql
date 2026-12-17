-- CreateEnum
CREATE TYPE "IntegrationEventStatus" AS ENUM ('PENDING', 'PROCESSED', 'FAILED', 'IGNORED');

-- CreateEnum
CREATE TYPE "VoiceIntakeStatus" AS ENUM ('RECEIVED', 'REVIEW_REQUIRED', 'LEAD_CREATED');

-- CreateEnum
CREATE TYPE "NotificationChannel" AS ENUM ('SMS', 'EMAIL');

-- CreateEnum
CREATE TYPE "NotificationStatus" AS ENUM ('PENDING', 'SENT', 'FAILED');

-- CreateTable
CREATE TABLE "external_phone_numbers" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "providerPhoneNumberId" TEXT,
    "phoneNumber" TEXT NOT NULL,
    "label" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "external_phone_numbers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "voice_intakes" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "externalPhoneNumberId" TEXT,
    "leadId" TEXT,
    "provider" TEXT NOT NULL,
    "providerCallId" TEXT NOT NULL,
    "providerConversationId" TEXT,
    "callerPhone" TEXT,
    "businessPhone" TEXT,
    "status" "VoiceIntakeStatus" NOT NULL DEFAULT 'RECEIVED',
    "eventType" TEXT,
    "summary" TEXT,
    "transcript" TEXT,
    "recordingUrl" TEXT,
    "structuredFields" JSONB,
    "reviewReason" TEXT,
    "metadata" JSONB,
    "receivedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "voice_intakes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "integration_events" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT,
    "provider" TEXT NOT NULL,
    "providerEventId" TEXT NOT NULL,
    "eventType" TEXT NOT NULL,
    "status" "IntegrationEventStatus" NOT NULL DEFAULT 'PENDING',
    "payload" JSONB NOT NULL,
    "error" TEXT,
    "receivedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "processedAt" TIMESTAMP(3),

    CONSTRAINT "integration_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notification_deliveries" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "voiceIntakeId" TEXT,
    "leadId" TEXT,
    "provider" TEXT NOT NULL,
    "channel" "NotificationChannel" NOT NULL,
    "recipient" TEXT NOT NULL,
    "status" "NotificationStatus" NOT NULL DEFAULT 'PENDING',
    "subject" TEXT,
    "body" TEXT NOT NULL,
    "providerMessageId" TEXT,
    "error" TEXT,
    "sentAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "notification_deliveries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "assignment_cursors" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "lastAssignedUserId" TEXT,
    "position" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "assignment_cursors_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "external_phone_numbers_provider_providerPhoneNumberId_key" ON "external_phone_numbers"("provider", "providerPhoneNumberId");

-- CreateIndex
CREATE UNIQUE INDEX "external_phone_numbers_provider_phoneNumber_key" ON "external_phone_numbers"("provider", "phoneNumber");

-- CreateIndex
CREATE INDEX "external_phone_numbers_organizationId_idx" ON "external_phone_numbers"("organizationId");

-- CreateIndex
CREATE INDEX "external_phone_numbers_phoneNumber_idx" ON "external_phone_numbers"("phoneNumber");

-- CreateIndex
CREATE UNIQUE INDEX "voice_intakes_providerCallId_key" ON "voice_intakes"("providerCallId");

-- CreateIndex
CREATE INDEX "voice_intakes_organizationId_idx" ON "voice_intakes"("organizationId");

-- CreateIndex
CREATE INDEX "voice_intakes_externalPhoneNumberId_idx" ON "voice_intakes"("externalPhoneNumberId");

-- CreateIndex
CREATE INDEX "voice_intakes_leadId_idx" ON "voice_intakes"("leadId");

-- CreateIndex
CREATE INDEX "voice_intakes_callerPhone_idx" ON "voice_intakes"("callerPhone");

-- CreateIndex
CREATE INDEX "voice_intakes_businessPhone_idx" ON "voice_intakes"("businessPhone");

-- CreateIndex
CREATE INDEX "voice_intakes_status_idx" ON "voice_intakes"("status");

-- CreateIndex
CREATE INDEX "voice_intakes_eventType_idx" ON "voice_intakes"("eventType");

-- CreateIndex
CREATE INDEX "voice_intakes_receivedAt_idx" ON "voice_intakes"("receivedAt");

-- CreateIndex
CREATE UNIQUE INDEX "integration_events_provider_providerEventId_eventType_key" ON "integration_events"("provider", "providerEventId", "eventType");

-- CreateIndex
CREATE INDEX "integration_events_organizationId_idx" ON "integration_events"("organizationId");

-- CreateIndex
CREATE INDEX "integration_events_provider_idx" ON "integration_events"("provider");

-- CreateIndex
CREATE INDEX "integration_events_eventType_idx" ON "integration_events"("eventType");

-- CreateIndex
CREATE INDEX "integration_events_status_idx" ON "integration_events"("status");

-- CreateIndex
CREATE INDEX "integration_events_receivedAt_idx" ON "integration_events"("receivedAt");

-- CreateIndex
CREATE INDEX "notification_deliveries_organizationId_idx" ON "notification_deliveries"("organizationId");

-- CreateIndex
CREATE INDEX "notification_deliveries_voiceIntakeId_idx" ON "notification_deliveries"("voiceIntakeId");

-- CreateIndex
CREATE INDEX "notification_deliveries_leadId_idx" ON "notification_deliveries"("leadId");

-- CreateIndex
CREATE INDEX "notification_deliveries_channel_idx" ON "notification_deliveries"("channel");

-- CreateIndex
CREATE INDEX "notification_deliveries_status_idx" ON "notification_deliveries"("status");

-- CreateIndex
CREATE INDEX "notification_deliveries_createdAt_idx" ON "notification_deliveries"("createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "assignment_cursors_organizationId_name_key" ON "assignment_cursors"("organizationId", "name");

-- CreateIndex
CREATE INDEX "assignment_cursors_lastAssignedUserId_idx" ON "assignment_cursors"("lastAssignedUserId");

-- AddForeignKey
ALTER TABLE "external_phone_numbers" ADD CONSTRAINT "external_phone_numbers_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "voice_intakes" ADD CONSTRAINT "voice_intakes_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "voice_intakes" ADD CONSTRAINT "voice_intakes_externalPhoneNumberId_fkey" FOREIGN KEY ("externalPhoneNumberId") REFERENCES "external_phone_numbers"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "voice_intakes" ADD CONSTRAINT "voice_intakes_leadId_fkey" FOREIGN KEY ("leadId") REFERENCES "leads"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "integration_events" ADD CONSTRAINT "integration_events_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notification_deliveries" ADD CONSTRAINT "notification_deliveries_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notification_deliveries" ADD CONSTRAINT "notification_deliveries_voiceIntakeId_fkey" FOREIGN KEY ("voiceIntakeId") REFERENCES "voice_intakes"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "assignment_cursors" ADD CONSTRAINT "assignment_cursors_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "assignment_cursors" ADD CONSTRAINT "assignment_cursors_lastAssignedUserId_fkey" FOREIGN KEY ("lastAssignedUserId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
