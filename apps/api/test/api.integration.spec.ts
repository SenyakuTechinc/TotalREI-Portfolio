import { INestApplication, ValidationPipe } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { createHmac } from "node:crypto";
import { json, Request, Response, urlencoded } from "express";
import {
  ActivityType,
  CallStatus,
  ContactType,
  DealStatus,
  DispositionCampaignStatus,
  MediaAssetKind,
  PrismaClient,
  UserRole
} from "@prisma/client";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { AppModule } from "../src/app.module";
import { ApiExceptionFilter } from "../src/common/filters/api-exception.filter";
import { ResponseEnvelopeInterceptor } from "../src/common/interceptors/response-envelope.interceptor";
import { signQuoWebhookTestPayload } from "../src/providers/quo/quo-signature";

const shouldRun = process.env.RUN_INTEGRATION_TESTS === "true";
const describeIntegration = shouldRun ? describe : describe.skip;

describeIntegration("API integration", () => {
  let app: INestApplication;
  let prisma: PrismaClient;
  let org1LeadId: string;
  let org1AssignedToOtherRepLeadId: string;
  let org1PropertyId: string;
  let org2PropertyId: string;
  let org1DealId: string;
  let org1CampaignId: string;
  let org1BuyerListId: string;

  beforeAll(async () => {
    process.env.ALLOW_DEV_AUTH = "true";
    process.env.RATE_LIMIT_MAX = "1000";
    process.env.WEB_ORIGIN = "http://localhost:3000";
    process.env.MAPS_PROVIDER = "fake";
    process.env.VOICE_PROVIDER = "fake";
    process.env.AI_PROVIDER = "fake";
    process.env.STORAGE_PROVIDER = "mock";
    process.env.QUEUE_PROVIDER = "memory";
    process.env.TWILIO_WEBHOOK_AUTH_TOKEN = "it-twilio-token";
    process.env.TWILIO_WEBHOOK_PUBLIC_URL = "http://127.0.0.1/api/v1/webhooks/twilio/calls";
    process.env.QUO_WEBHOOK_SECRET = `whsec_${Buffer.from("it-quo-secret").toString("base64")}`;
    process.env.QUO_PHONE_NUMBER_ID = "PN-it";
    process.env.QUO_PHONE_NUMBER = "+12165550100";
    process.env.AI_INTAKE_ORG_AUTH_PROVIDER_ID = "org_it_1";
    process.env.AI_INTAKE_ROUND_ROBIN_AUTH_PROVIDER_IDS = "it-rep-1,it-admin-1";
    process.env.AI_INTAKE_ALERT_PHONE = "+12165550999";
    process.env.AI_INTAKE_ALERT_EMAILS = "alerts@example.com";

    prisma = new PrismaClient();
    await seedIntegrationData(prisma);

    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    app.use(json({ verify: captureRawBody }));
    app.use(urlencoded({ extended: true, verify: captureRawBody }));
    app.setGlobalPrefix("api/v1");
    app.useGlobalPipes(new ValidationPipe({ transform: true, whitelist: true, forbidNonWhitelisted: true }));
    app.useGlobalFilters(new ApiExceptionFilter());
    app.useGlobalInterceptors(new ResponseEnvelopeInterceptor());
    await app.init();

    const lead = await prisma.lead.findFirstOrThrow({
      where: { organization: { authProviderOrgId: "org_it_1" }, assignedUser: { authProviderId: "it-admin-1" } },
      include: { property: true }
    });
    org1LeadId = lead.id;
    org1PropertyId = lead.propertyId;
    const otherRepLead = await prisma.lead.findFirstOrThrow({
      where: { organization: { authProviderOrgId: "org_it_1" }, assignedUser: { authProviderId: "it-rep-2" } }
    });
    org1AssignedToOtherRepLeadId = otherRepLead.id;
    const org2Lead = await prisma.lead.findFirstOrThrow({
      where: { organization: { authProviderOrgId: "org_it_2" } },
      include: { property: true }
    });
    org2PropertyId = org2Lead.propertyId;
    const deal = await prisma.deal.findFirstOrThrow({ where: { organizationId: lead.organizationId } });
    org1DealId = deal.id;
    const campaign = await prisma.dispositionCampaign.findFirstOrThrow({ where: { organizationId: lead.organizationId } });
    org1CampaignId = campaign.id;
    const buyerList = await prisma.buyerList.findFirstOrThrow({ where: { organizationId: lead.organizationId } });
    org1BuyerListId = buyerList.id;
  });

  afterAll(async () => {
    process.env.ALLOW_DEV_AUTH = "true";
    await app?.close();
    await cleanupIntegrationData(prisma);
    await prisma?.$disconnect();
  });

  it("rejects protected routes without a JWT when dev auth is disabled", async () => {
    process.env.ALLOW_DEV_AUTH = "false";
    await request(app.getHttpServer()).get("/api/v1/leads").expect(401);
    process.env.ALLOW_DEV_AUTH = "true";
  });

  it("requires JWTs in production even if dev auth is accidentally enabled", async () => {
    const original = process.env.NODE_ENV;
    try {
      process.env.NODE_ENV = "production";
      await request(app.getHttpServer()).get("/api/v1/leads")
        .set("x-auth-provider-id", "it-admin-1").expect(401);
    } finally {
      if (original === undefined) delete process.env.NODE_ENV;
      else process.env.NODE_ENV = original;
    }
  });

  it("blocks dev auth headers when ALLOW_DEV_AUTH=false", async () => {
    process.env.ALLOW_DEV_AUTH = "false";
    await request(app.getHttpServer())
      .get("/api/v1/leads")
      .set("x-auth-provider-id", "it-admin-1")
      .expect(401);
    process.env.ALLOW_DEV_AUTH = "true";
  });

  it("prevents reps from accessing leads assigned to another rep", async () => {
    await request(app.getHttpServer())
      .get(`/api/v1/leads/${org1AssignedToOtherRepLeadId}`)
      .set("x-auth-provider-id", "it-rep-1")
      .expect(403);
  });

  it("prevents cross-org lead access", async () => {
    await request(app.getHttpServer())
      .get(`/api/v1/leads/${org1LeadId}`)
      .set("x-auth-provider-id", "it-admin-2")
      .expect(404);
  });

  it("prevents cross-org property and deal access on new platform routes", async () => {
    await request(app.getHttpServer())
      .get(`/api/v1/properties/${org1PropertyId}`)
      .set("x-auth-provider-id", "it-admin-2")
      .expect(404);

    await request(app.getHttpServer())
      .get(`/api/v1/deals/${org1DealId}/analysis`)
      .set("x-auth-provider-id", "it-admin-2")
      .expect(404);
  });

  it("searches discovery inside the current tenant and persists saved searches", async () => {
    const response = await request(app.getHttpServer())
      .post("/api/v1/leads/discovery/search")
      .set("x-auth-provider-id", "it-admin-1")
      .send({ location: "Tenant Boundary", filters: { highEquity: true }, sort: "equity_desc", limit: 10 })
      .expect(201);

    expect(response.body.data.some((card: { propertyId: string }) => card.propertyId === org1PropertyId)).toBe(true);
    expect(response.body.data.some((card: { propertyId: string }) => card.propertyId === org2PropertyId)).toBe(false);

    await request(app.getHttpServer())
      .post("/api/v1/leads/discovery/save")
      .set("x-auth-provider-id", "it-admin-1")
      .send({ name: "Integration high equity", location: "Cleveland", filters: { highEquity: true }, isShared: true })
      .expect(201);

    const saved = await request(app.getHttpServer())
      .get("/api/v1/leads/discovery/saved")
      .set("x-auth-provider-id", "it-admin-1")
      .expect(200);
    expect(saved.body.data.some((search: { name: string }) => search.name === "Integration high equity")).toBe(true);
  });

  it("rejects mixed-org discovery bulk exports and blocks viewer export attempts", async () => {
    await request(app.getHttpServer())
      .post("/api/v1/leads/discovery/bulk")
      .set("x-auth-provider-id", "it-admin-1")
      .send({ action: "export", propertyIds: [org1PropertyId, org2PropertyId] })
      .expect(400);

    await request(app.getHttpServer())
      .post("/api/v1/leads/discovery/bulk")
      .set("x-auth-provider-id", "it-viewer-1")
      .send({ action: "export", propertyIds: [org1PropertyId] })
      .expect(403);
  });

  it("keeps lead conversion idempotent from discovery", async () => {
    const first = await request(app.getHttpServer())
      .post(`/api/v1/leads/discovery/${org1PropertyId}/convert`)
      .set("x-auth-provider-id", "it-admin-1")
      .expect(201);
    const second = await request(app.getHttpServer())
      .post(`/api/v1/leads/discovery/${org1PropertyId}/convert`)
      .set("x-auth-provider-id", "it-admin-1")
      .expect(201);

    expect(first.body.data.duplicate).toBe(true);
    expect(second.body.data.duplicate).toBe(true);
    expect(second.body.data.lead.id).toBe(org1LeadId);
  });

  it("completes media upload sessions with mocked storage and enqueues analysis jobs", async () => {
    const created = await request(app.getHttpServer())
      .post("/api/v1/media/upload-session")
      .set("x-auth-provider-id", "it-admin-1")
      .send({
        propertyId: org1PropertyId,
        leadId: org1LeadId,
        fileName: "integration-front.jpg",
        contentType: "image/jpeg",
        fileSize: 120000,
        caption: "Integration exterior"
      })
      .expect(201);

    expect(created.body.data.uploadSession.uploadUrl).toContain("mock-storage://");

    const completed = await request(app.getHttpServer())
      .post(`/api/v1/media/upload-session/${created.body.data.uploadSession.id}/complete`)
      .set("x-auth-provider-id", "it-admin-1")
      .send({ checksum: "it-checksum", metadata: { test: true } })
      .expect(201);

    expect(completed.body.data.uploadSession.status).toBe("COMPLETED");
    expect(completed.body.data.mediaAsset.checksum).toBe("it-checksum");
    expect(completed.body.data.queuedJob).toMatchObject({
      queue: "media",
      name: "media.analyze",
      status: "queued"
    });

    await expect(
      prisma.activityTimeline.count({
        where: { organizationId: completed.body.data.mediaAsset.organizationId, mediaAssetId: completed.body.data.mediaAsset.id }
      })
    ).resolves.toBeGreaterThan(0);
  });

  it("blocks unauthorized viewer media, offer, and disposition actions", async () => {
    await request(app.getHttpServer())
      .post("/api/v1/media/upload-session")
      .set("x-auth-provider-id", "it-viewer-1")
      .send({
        propertyId: org1PropertyId,
        fileName: "viewer-blocked.jpg",
        contentType: "image/jpeg"
      })
      .expect(403);

    await request(app.getHttpServer())
      .post(`/api/v1/deals/${org1DealId}/offers`)
      .set("x-auth-provider-id", "it-viewer-1")
      .send({ amount: 65000 })
      .expect(403);

    await request(app.getHttpServer())
      .post(`/api/v1/disposition/${org1CampaignId}/investor-packet`)
      .set("x-auth-provider-id", "it-viewer-1")
      .send({ title: "Viewer blocked packet" })
      .expect(403);
  });

  it("allows disposition managers to create org-scoped campaigns and packets", async () => {
    const campaign = await request(app.getHttpServer())
      .post("/api/v1/disposition/campaigns")
      .set("x-auth-provider-id", "it-dispo-1")
      .send({
        name: "Integration disposition",
        dealId: org1DealId,
        buyerListId: org1BuyerListId,
        subject: "Integration packet",
        message: "Seeded integration campaign"
      })
      .expect(201);

    const packet = await request(app.getHttpServer())
      .post(`/api/v1/disposition/${campaign.body.data.id}/investor-packet`)
      .set("x-auth-provider-id", "it-dispo-1")
      .send({ title: "Integration investor packet", summary: "Generated in integration test." })
      .expect(201);

    expect(packet.body.data.packet.status).toBe("GENERATED");
    await expect(
      prisma.auditLog.count({ where: { entityType: "InvestorPacket", entityId: packet.body.data.packet.id } })
    ).resolves.toBe(1);
  });

  it("detects CSV duplicates inside a tenant without crossing tenant boundaries", async () => {
    const csv = [
      "ownerName,address,city,state,zip,phone,email,estimatedValue",
      "Boundary Seller,100 Tenant Boundary Ave,Cleveland,OH,44105,2165559000,boundary@example.com,99000"
    ].join("\n");

    const firstOrg2Import = await request(app.getHttpServer())
      .post("/api/v1/leads/import/csv")
      .set("x-auth-provider-id", "it-admin-2")
      .attach("file", Buffer.from(csv), "boundary.csv")
      .expect(201);

    expect(firstOrg2Import.body.data.createdLeads).toBe(1);
    expect(firstOrg2Import.body.data.duplicateRows).toBe(0);

    const secondOrg2Import = await request(app.getHttpServer())
      .post("/api/v1/leads/import/csv")
      .set("x-auth-provider-id", "it-admin-2")
      .attach("file", Buffer.from(csv), "boundary.csv")
      .expect(201);

    expect(secondOrg2Import.body.data.createdLeads).toBe(0);
    expect(secondOrg2Import.body.data.duplicateRows).toBe(1);
  });

  it("returns guarded address autocomplete suggestions", async () => {
    const response = await request(app.getHttpServer())
      .get("/api/v1/maps/autocomplete")
      .query({ query: "11805 Buckeye", limit: 2 })
      .set("x-auth-provider-id", "it-admin-1")
      .expect(200);

    expect(response.body.data).toHaveLength(2);
    expect(response.body.data[0].label).toContain("11805 Buckeye");
  });

  it("detects manual lead duplicates using normalized address fields", async () => {
    const payload = {
      property: {
        addressLine1: "900 Normalized Avenue",
        city: "Cleveland",
        state: "OH",
        zip: "44105"
      },
      owner: { fullName: "Normalized Seller" },
      contacts: [{ type: ContactType.PHONE, value: "2165557777", isPrimary: true }]
    };

    const first = await request(app.getHttpServer())
      .post("/api/v1/leads/manual")
      .set("x-auth-provider-id", "it-admin-1")
      .send(payload)
      .expect(201);
    expect(first.body.data.duplicate).toBe(false);

    const duplicate = await request(app.getHttpServer())
      .post("/api/v1/leads/manual")
      .set("x-auth-provider-id", "it-admin-1")
      .send({
        ...payload,
        property: { ...payload.property, addressLine1: "900 Normalized Ave." }
      })
      .expect(201);

    expect(duplicate.body.data.duplicate).toBe(true);
    expect(duplicate.body.data.lead.id).toBe(first.body.data.lead.id);
  });

  it("starts a fake provider call and saves an AI summary without changing lead status", async () => {
    const before = await prisma.lead.findUniqueOrThrow({ where: { id: org1LeadId } });
    const started = await request(app.getHttpServer())
      .post(`/api/v1/leads/${org1LeadId}/calls/start`)
      .set("x-auth-provider-id", "it-admin-1")
      .send({})
      .expect(201);

    expect(started.body.data.provider).toBe("fake");
    expect(started.body.data.status).toBe(CallStatus.QUEUED);

    const summarized = await request(app.getHttpServer())
      .post(`/api/v1/leads/${org1LeadId}/calls/${started.body.data.id}/summary`)
      .set("x-auth-provider-id", "it-admin-1")
      .send({
        transcript:
          "Seller is interested and wants a quick close. Asking price is $85,000. Kitchen needs repairs."
      })
      .expect(201);

    expect(summarized.body.data.leadStatusChanged).toBe(false);
    expect(summarized.body.data.summary.recommendedStatus).toBe("INTERESTED");

    const [after, call, activityCount] = await Promise.all([
      prisma.lead.findUniqueOrThrow({ where: { id: org1LeadId } }),
      prisma.call.findUniqueOrThrow({ where: { id: started.body.data.id } }),
      prisma.leadActivity.count({ where: { leadId: org1LeadId, type: ActivityType.AI_SUMMARY } })
    ]);
    expect(after.status).toBe(before.status);
    expect(call.aiSummary).toContain("Seller is interested");
    expect(call.aiExtractedFields).toBeTruthy();
    expect(activityCount).toBeGreaterThan(0);
  });

  it("accepts signed Twilio call webhooks and syncs call status", async () => {
    const started = await request(app.getHttpServer())
      .post(`/api/v1/leads/${org1LeadId}/calls/start`)
      .set("x-auth-provider-id", "it-admin-1")
      .send({})
      .expect(201);
    const params = {
      CallSid: started.body.data.providerCallId,
      CallStatus: "completed",
      CallDuration: "42",
      RecordingUrl: "https://api.twilio.com/recordings/RE123"
    };
    const signature = signTwilio(
      process.env.TWILIO_WEBHOOK_PUBLIC_URL!,
      params,
      process.env.TWILIO_WEBHOOK_AUTH_TOKEN!
    );

    await request(app.getHttpServer())
      .post("/api/v1/webhooks/twilio/calls")
      .set("X-Twilio-Signature", signature)
      .type("form")
      .send(params)
      .expect(204);

    const synced = await prisma.call.findUniqueOrThrow({ where: { id: started.body.data.id } });
    expect(synced.status).toBe(CallStatus.COMPLETED);
    expect(synced.durationSeconds).toBe(42);
    expect(synced.recordingUrl).toBe(params.RecordingUrl);
  });

  it("accepts signed Quo AI summary webhooks and creates an assigned lead idempotently", async () => {
    const suffix = Date.now();
    const payload = {
      type: "call.summary.completed",
      data: {
        resource: {
          callId: `AC-quo-${suffix}`,
          processingStatus: "completed",
          summary: ["Seller inherited the property and wants a quick close."],
          nextSteps: ["Call back tomorrow morning."],
          fromPhoneNumber: "+12165550123",
          handledByAiAgent: true,
          answeredByUserId: null,
          jobs: [
            {
              name: "Seller Intake",
              result: {
                data: [
                  { name: "Seller Name", value: `Quo Seller ${suffix}` },
                  { name: "Property Street", value: `${suffix.toString().slice(-4)} Quo Intake Ave` },
                  { name: "City", value: "Cleveland" },
                  { name: "State", value: "OH" },
                  { name: "Zip", value: "44120" },
                  { name: "Phone", value: "+12165550123" },
                  { name: "Motivation", value: "Inherited property" },
                  { name: "Timeline", value: "30 days" },
                  { name: "Asking Price", value: "$85,000" }
                ]
              }
            }
          ]
        },
        context: {
          phoneNumberId: "PN-it",
          conversationId: `CN-quo-${suffix}`,
          phoneNumberType: "shared",
          userId: "US-it",
          contacts: { ids: [], lookupStatus: "none" },
          participants: {
            workspace: ["+12165550100"],
            external: ["+12165550123"],
            resolution: "available"
          }
        },
        links: { quo: `https://my.quo.com/inbox/CN-quo-${suffix}` }
      }
    };
    const rawBody = JSON.stringify(payload);
    const webhookId = `msg-quo-${suffix}`;
    const webhookTimestamp = String(Math.floor(Date.now() / 1000));
    const webhookSignature = signQuoWebhookTestPayload({
      webhookId,
      webhookTimestamp,
      rawBody,
      secret: process.env.QUO_WEBHOOK_SECRET!
    });

    const requestBuilder = () =>
      request(app.getHttpServer())
        .post("/api/v1/webhooks/quo")
        .set("Content-Type", "application/json")
        .set("webhook-id", webhookId)
        .set("webhook-timestamp", webhookTimestamp)
        .set("webhook-signature", webhookSignature)
        .send(rawBody);

    await requestBuilder().expect(204);
    await requestBuilder().expect(204);

    const intake = await prisma.voiceIntake.findUniqueOrThrow({
      where: { providerCallId: payload.data.resource.callId }
    });
    expect(intake.status).toBe("LEAD_CREATED");
    expect(intake.leadId).toBeTruthy();

    const lead = await prisma.lead.findUniqueOrThrow({
      where: { id: intake.leadId! },
      include: { assignedUser: true, owner: { include: { contacts: true } }, calls: true }
    });
    expect(lead.source).toBe("quo_ai_intake");
    expect(lead.status).toBe("CONTACTED");
    expect(lead.assignedUser?.authProviderId).toBe("it-rep-1");
    expect(lead.owner.contacts.some((contact) => contact.value === "+12165550123")).toBe(true);
    expect(lead.calls[0].provider).toBe("quo");

    await expect(
      prisma.integrationEvent.count({ where: { provider: "quo", providerEventId: webhookId } })
    ).resolves.toBe(1);
    await expect(
      prisma.notificationDelivery.count({ where: { organizationId: lead.organizationId, voiceIntakeId: intake.id } })
    ).resolves.toBe(2);
  });
});

async function seedIntegrationData(prisma: PrismaClient) {
  await cleanupIntegrationData(prisma);

  const org1 = await prisma.organization.create({
    data: { name: "Integration Org 1", authProviderOrgId: "org_it_1" }
  });
  const org2 = await prisma.organization.create({
    data: { name: "Integration Org 2", authProviderOrgId: "org_it_2" }
  });

  const [admin1, rep1, rep2, viewer1, dispo1, admin2] = await Promise.all([
    prisma.user.create({
      data: {
        organizationId: org1.id,
        authProviderId: "it-admin-1",
        name: "IT Admin 1",
        email: "it-admin-1@example.com",
        role: UserRole.ADMIN
      }
    }),
    prisma.user.create({
      data: {
        organizationId: org1.id,
        authProviderId: "it-rep-1",
        name: "IT Rep 1",
        email: "it-rep-1@example.com",
        role: UserRole.ACQUISITION_REP
      }
    }),
    prisma.user.create({
      data: {
        organizationId: org1.id,
        authProviderId: "it-rep-2",
        name: "IT Rep 2",
        email: "it-rep-2@example.com",
        role: UserRole.ACQUISITION_REP
      }
    }),
    prisma.user.create({
      data: {
        organizationId: org1.id,
        authProviderId: "it-viewer-1",
        name: "IT Viewer 1",
        email: "it-viewer-1@example.com",
        role: UserRole.VIEWER
      }
    }),
    prisma.user.create({
      data: {
        organizationId: org1.id,
        authProviderId: "it-dispo-1",
        name: "IT Dispo 1",
        email: "it-dispo-1@example.com",
        role: UserRole.DISPOSITION_MANAGER
      }
    }),
    prisma.user.create({
      data: {
        organizationId: org2.id,
        authProviderId: "it-admin-2",
        name: "IT Admin 2",
        email: "it-admin-2@example.com",
        role: UserRole.ADMIN
      }
    })
  ]);

  const org1Lead = await createLead(prisma, org1.id, admin1.id, "Boundary Seller", "100 Tenant Boundary Ave");
  await createLead(prisma, org1.id, rep2.id, "Assigned Seller", "200 Rep Lock Ave");
  const org2Lead = await createLead(prisma, org2.id, admin2.id, "Other Org Seller", "300 Other Org Ave");
  await createPlatformIntegrationFixture(prisma, {
    org1Id: org1.id,
    org2Id: org2.id,
    org1LeadId: org1Lead.id,
    org1PropertyId: org1Lead.propertyId,
    org1OwnerId: org1Lead.ownerId,
    org2LeadId: org2Lead.id,
    org2PropertyId: org2Lead.propertyId,
    org2OwnerId: org2Lead.ownerId,
    admin1Id: admin1.id,
    viewer1Id: viewer1.id,
    dispo1Id: dispo1.id
  });
}

async function createLead(
  prisma: PrismaClient,
  organizationId: string,
  assignedUserId: string,
  ownerName: string,
  addressLine1: string
) {
  const property = await prisma.property.create({
    data: {
      organizationId,
      addressLine1,
      city: "Cleveland",
      state: "OH",
      zip: "44105",
      estimatedValue: 90000
    }
  });
  const owner = await prisma.owner.create({
    data: {
      organizationId,
      fullName: ownerName,
      mailingAddress: addressLine1,
      mailingZip: "44105",
      contacts: {
        create: {
          type: ContactType.PHONE,
          value: `+1216555${Math.floor(Math.random() * 9000 + 1000)}`,
          isPrimary: true,
          source: "integration_test"
        }
      }
    },
    include: { contacts: true }
  });
  return prisma.lead.create({
    data: {
      organizationId,
      propertyId: property.id,
      ownerId: owner.id,
      assignedUserId,
      source: "integration_test"
    }
  });
}

async function createPlatformIntegrationFixture(
  prisma: PrismaClient,
  input: {
    org1Id: string;
    org2Id: string;
    org1LeadId: string;
    org1PropertyId: string;
    org1OwnerId: string;
    org2LeadId: string;
    org2PropertyId: string;
    org2OwnerId: string;
    admin1Id: string;
    viewer1Id: string;
    dispo1Id: string;
  }
) {
  await prisma.propertyValuationSnapshot.createMany({
    data: [
      {
        organizationId: input.org1Id,
        propertyId: input.org1PropertyId,
        estimatedValue: 118000,
        arv: 162000,
        lowValue: 104000,
        highValue: 126000,
        confidenceScore: 84,
        valuePerSqft: 105,
        source: "integration_avm",
        providerRunId: "it-avm-1",
        rawData: { provider: "integration" },
        createdById: input.admin1Id,
        updatedById: input.admin1Id
      },
      {
        organizationId: input.org2Id,
        propertyId: input.org2PropertyId,
        estimatedValue: 119000,
        arv: 164000,
        lowValue: 105000,
        highValue: 127000,
        confidenceScore: 82,
        valuePerSqft: 106,
        source: "integration_avm",
        providerRunId: "it-avm-2",
        rawData: { provider: "integration" }
      }
    ]
  });

  await prisma.propertyMortgage.create({
    data: {
      organizationId: input.org1Id,
      propertyId: input.org1PropertyId,
      lenderName: "Integration Bank",
      borrowerName: "Boundary Seller",
      loanAmount: 72000,
      estimatedBalance: 42000,
      recordingDate: new Date("2020-01-15"),
      documentNumber: "IT-MORT-1",
      isOpen: true,
      source: "integration"
    }
  });

  await prisma.propertyDiscoverySnapshot.createMany({
    data: [
      {
        organizationId: input.org1Id,
        propertyId: input.org1PropertyId,
        provider: "integration_provider",
        badges: ["High Equity", "Vacant", "Absentee"],
        metrics: { estimatedValue: 118000, mortgageBalance: 42000, equity: 76000 },
        ownerSummary: { name: "Boundary Seller", absentee: true },
        rawData: { provider: "integration", tenant: "org1" },
        createdById: input.admin1Id,
        updatedById: input.admin1Id
      },
      {
        organizationId: input.org2Id,
        propertyId: input.org2PropertyId,
        provider: "integration_provider",
        badges: ["High Equity", "Shadow Tenant"],
        metrics: { estimatedValue: 119000, equity: 79000 },
        ownerSummary: { name: "Other Org Seller", absentee: true },
        rawData: { provider: "integration", tenant: "org2" }
      }
    ]
  });

  await prisma.sellerProfile.create({
    data: {
      organizationId: input.org1Id,
      ownerId: input.org1OwnerId,
      leadId: input.org1LeadId,
      motivation: "Integration seller motivation",
      timeline: "30 days",
      askingPrice: 85000,
      conditionNotes: "Needs exterior and kitchen repairs.",
      preferredContactMethod: "phone",
      source: "integration",
      createdById: input.admin1Id,
      updatedById: input.admin1Id
    }
  });

  const deal = await prisma.deal.create({
    data: {
      organizationId: input.org1Id,
      propertyId: input.org1PropertyId,
      leadId: input.org1LeadId,
      ownerId: input.org1OwnerId,
      title: "Integration Boundary Deal",
      status: DealStatus.OFFER_READY,
      stage: "analysis",
      exitStrategy: "Wholesale",
      assignedUserId: input.admin1Id,
      createdById: input.admin1Id,
      updatedById: input.admin1Id
    }
  });

  await prisma.dealAnalysis.create({
    data: {
      organizationId: input.org1Id,
      dealId: deal.id,
      arv: 162000,
      mao: 62000,
      repairEstimate: 28000,
      equity: 76000,
      mortgageBalance: 42000,
      offerLow: 59000,
      offerHigh: 62000,
      exitStrategy: "Wholesale",
      confidenceScore: 81,
      inputs: { source: "integration" },
      createdById: input.admin1Id,
      updatedById: input.admin1Id
    }
  });

  await prisma.repairEstimate.create({
    data: {
      organizationId: input.org1Id,
      dealId: deal.id,
      propertyId: input.org1PropertyId,
      leadId: input.org1LeadId,
      scope: "Integration rehab",
      lowEstimate: 22000,
      highEstimate: 33000,
      totalEstimate: 28000,
      lineItems: { kitchen: 9000, roof: 7000, exterior: 4500 },
      source: "integration",
      createdById: input.admin1Id,
      updatedById: input.admin1Id
    }
  });

  await prisma.mediaAsset.create({
    data: {
      organizationId: input.org1Id,
      propertyId: input.org1PropertyId,
      leadId: input.org1LeadId,
      dealId: deal.id,
      uploadedById: input.admin1Id,
      kind: MediaAssetKind.PHOTO,
      fileName: "integration-seed.jpg",
      contentType: "image/jpeg",
      fileSize: 100000,
      storageKey: `organizations/${input.org1Id}/media/integration-seed.jpg`,
      source: "integration",
      createdById: input.admin1Id,
      updatedById: input.admin1Id
    }
  });

  const buyer = await prisma.buyer.create({
    data: {
      organizationId: input.org1Id,
      name: "Integration Buyer",
      companyName: "Integration Buyer LLC",
      email: "buyer@example.com",
      phone: "+12165550099",
      markets: ["Cleveland"],
      buyBox: { maxPrice: 175000 },
      createdById: input.dispo1Id,
      updatedById: input.dispo1Id
    }
  });

  const buyerList = await prisma.buyerList.create({
    data: {
      organizationId: input.org1Id,
      name: "Integration Buyers",
      criteria: { market: "Cleveland" },
      createdById: input.dispo1Id,
      updatedById: input.dispo1Id,
      members: {
        create: {
          organizationId: input.org1Id,
          buyerId: buyer.id,
          createdById: input.dispo1Id,
          updatedById: input.dispo1Id
        }
      }
    }
  });

  await prisma.dispositionCampaign.create({
    data: {
      organizationId: input.org1Id,
      dealId: deal.id,
      buyerListId: buyerList.id,
      name: "Integration Campaign",
      status: DispositionCampaignStatus.DRAFT,
      subject: "Integration packet",
      message: "Integration campaign body",
      createdById: input.dispo1Id,
      updatedById: input.dispo1Id
    }
  });

  await prisma.savedSearch.create({
    data: {
      organizationId: input.org1Id,
      name: "Integration saved discovery",
      location: { query: "Tenant Boundary" },
      filters: { highEquity: true },
      sort: "equity_desc",
      createdById: input.admin1Id,
      updatedById: input.admin1Id
    }
  });

  await prisma.activityTimeline.create({
    data: {
      organizationId: input.org1Id,
      propertyId: input.org1PropertyId,
      ownerId: input.org1OwnerId,
      leadId: input.org1LeadId,
      dealId: deal.id,
      userId: input.admin1Id,
      type: "integration.fixture_created",
      title: "Integration fixture created",
      description: "New platform records are ready for hardening tests.",
      createdById: input.admin1Id,
      updatedById: input.admin1Id
    }
  });
}

async function cleanupIntegrationData(prisma: PrismaClient) {
  await prisma.integrationEvent.deleteMany({ where: { provider: "quo" } });
  await prisma.organization.deleteMany({
    where: { authProviderOrgId: { in: ["org_it_1", "org_it_2"] } }
  });
}

function signTwilio(url: string, params: Record<string, string>, authToken: string) {
  const payload =
    url +
    Object.keys(params)
      .sort()
      .map((key) => `${key}${params[key]}`)
      .join("");
  return createHmac("sha1", authToken).update(payload).digest("base64");
}

function captureRawBody(request: Request & { rawBody?: Buffer }, _response: Response, buffer: Buffer) {
  if (buffer.length) request.rawBody = Buffer.from(buffer);
}
