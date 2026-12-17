import { expect, test } from "@playwright/test";
import { ActivityType, AnalyticsEventType, ContactType, PrismaClient, UserRole } from "@prisma/client";

test.skip(process.env.RUN_E2E_TESTS !== "true", "Set RUN_E2E_TESTS=true with DATABASE_URL to run UI E2E tests.");

test("lead workflow and CSV import persist through the UI", async ({ page }) => {
  const prisma = new PrismaClient();
  const suffix = Date.now();
  const ownerName = `E2E Seller ${suffix}`;
  const address = `${suffix.toString().slice(-4)} QA Garden Ave`;

  await page.goto("/leads/new");
  await page.getByLabel("Address", { exact: true }).fill(address);
  await page.getByLabel("City").fill("Cleveland");
  await page.getByLabel("State").fill("OH");
  await page.getByLabel("Zip").fill("44105");
  await page.getByLabel("Estimated Value").fill("112000");
  await page.getByLabel("Beds").fill("3");
  await page.getByLabel("Baths").fill("1.5");
  await page.getByLabel("Square Feet").fill("1320");
  await page.getByLabel("Owner Name").fill(ownerName);
  await page.getByLabel("Phone").fill("2165550123");
  await page.getByLabel("Email").fill(`e2e-${suffix}@example.com`);
  await page.getByLabel("Notes").fill("Needs repair and wants a quick close.");
  await page.getByRole("button", { name: "Save Lead" }).click();
  await page.waitForURL((url) => url.pathname.startsWith("/leads/") && url.pathname !== "/leads/new");
  await expect(page.getByRole("heading", { name: ownerName })).toBeVisible();

  const lead = await prisma.lead.findFirstOrThrow({
    where: { owner: { fullName: ownerName } },
    include: { organization: true }
  });

  await page.getByLabel("Lead status").selectOption("SKIP_TRACED");
  await page.getByPlaceholder("Optional follow-up title").fill("Verify skip trace");
  await page.locator('input[name="followUpDueDate"]').fill("2026-06-05T10:00");
  await Promise.all([
    page.waitForResponse((response) => response.url().includes(`/leads/${lead.id}/status`) && response.status() < 400),
    page.getByRole("button", { name: "Update Status" }).click()
  ]);

  await page.getByLabel("ARV").fill("165000");
  await page.getByLabel("Repairs").fill("35000");
  await page.getByLabel("Investor Rule").fill("70");
  await page.getByLabel("Assignment Fee").fill("9000");
  await page.getByLabel("Closing Costs").fill("5000");
  await Promise.all([
    page.waitForResponse((response) => response.url().includes(`/leads/${lead.id}/mao`) && response.status() < 400),
    page.getByRole("button", { name: "Save MAO" }).click()
  ]);

  await page.getByLabel("Address", { exact: true }).fill("123 Comparable St");
  await page.getByLabel("City").fill("Cleveland");
  await page.getByLabel("State").fill("OH");
  await page.getByLabel("Zip").fill("44105");
  await page.getByLabel("Sale Price").fill("158000");
  await page.getByLabel("Sq Ft").fill("1280");
  await page.getByLabel("Miles").fill("0.5");
  await Promise.all([
    page.waitForResponse((response) => response.url().includes(`/leads/${lead.id}/comps`) && response.status() < 400),
    page.getByRole("button", { name: "Add Comp" }).click()
  ]);

  await page.getByPlaceholder("Task title").fill("Call seller after comp review");
  await page.locator('input[name="dueDate"]').fill("2026-06-06T11:00");
  await Promise.all([
    page.waitForResponse((response) => response.url().includes(`/leads/${lead.id}/tasks`) && response.status() < 400),
    page.getByRole("button", { name: "Add Task" }).click()
  ]);

  await Promise.all([
    page.waitForResponse((response) => response.url().includes(`/leads/${lead.id}/calls/start`) && response.status() < 400),
    page.getByRole("button", { name: "Start Call" }).click()
  ]);
  await expect(page.getByRole("button", { name: "Draft AI Summary" })).toBeEnabled();
  await page.getByPlaceholder("Notes or transcript").fill("Seller is interested and wants a quick close. Asking price is $88,000. Kitchen needs repair.");
  await Promise.all([
    page.waitForResponse((response) => response.url().includes(`/leads/${lead.id}/calls/`) && response.url().includes("/summary") && response.status() < 400),
    page.getByRole("button", { name: "Draft AI Summary" }).click()
  ]);

  await page.goto("/leads/import");
  const csv = [
    "ownerName,address,city,state,zip,phone,email,estimatedValue",
    `CSV Seller ${suffix},${suffix.toString().slice(-4)} CSV Ave,Cleveland,OH,44109,2165550456,csv-${suffix}@example.com,98000`
  ].join("\n");
  await page.setInputFiles('input[type="file"]', {
    name: "e2e-import.csv",
    mimeType: "text/csv",
    buffer: Buffer.from(csv)
  });
  await Promise.all([
    page.waitForResponse((response) => response.url().includes("/leads/import/csv") && response.status() < 400),
    page.getByRole("button", { name: "Import CSV" }).click()
  ]);
  await expect(page.getByText("Created")).toBeVisible();

  const [updatedLead, maoCount, compCount, taskCount, callCount, aiActivityCount, auditCount, analyticsCount] = await Promise.all([
    prisma.lead.findUniqueOrThrow({ where: { id: lead.id } }),
    prisma.maoCalculation.count({ where: { leadId: lead.id } }),
    prisma.comparableProperty.count({ where: { leadId: lead.id } }),
    prisma.followUpTask.count({ where: { leadId: lead.id } }),
    prisma.call.count({ where: { leadId: lead.id } }),
    prisma.leadActivity.count({ where: { leadId: lead.id, type: ActivityType.AI_SUMMARY } }),
    prisma.auditLog.count({ where: { organizationId: lead.organizationId, entityType: "Lead" } }),
    prisma.analyticsEvent.count({
      where: {
        organizationId: lead.organizationId,
        eventType: {
          in: [
            AnalyticsEventType.LEAD_CREATED,
            AnalyticsEventType.LEAD_STATUS_CHANGED,
            AnalyticsEventType.MAO_CALCULATED,
            AnalyticsEventType.COMP_ADDED,
            AnalyticsEventType.FOLLOW_UP_CREATED,
            AnalyticsEventType.LEAD_IMPORTED
          ]
        }
      }
    })
  ]);

  expect(updatedLead.status).toBe("SKIP_TRACED");
  expect(maoCount).toBeGreaterThan(0);
  expect(compCount).toBeGreaterThan(0);
  expect(taskCount).toBeGreaterThan(0);
  expect(callCount).toBeGreaterThan(0);
  expect(aiActivityCount).toBeGreaterThan(0);
  expect(auditCount).toBeGreaterThan(0);
  expect(analyticsCount).toBeGreaterThan(0);

  await prisma.$disconnect();
});

test("lead discovery, property workstation, and mocked media upload are demo-ready", async ({ page, request }) => {
  const prisma = new PrismaClient();
  const suffix = Date.now();
  const admin = await ensureE2EAdmin(prisma);
  const address = `${suffix.toString().slice(-4)} Discovery Vista Ave`;

  const property = await prisma.property.create({
    data: {
      organizationId: admin.organizationId,
      addressLine1: address,
      city: "Cleveland",
      state: "OH",
      zip: "44120",
      latitude: 41.4993,
      longitude: -81.6944,
      propertyType: "Single Family Residential",
      beds: 3,
      baths: 1,
      squareFeet: 1180,
      lotSize: 9140,
      yearBuilt: 1954,
      estimatedValue: 128000
    }
  });
  const owner = await prisma.owner.create({
    data: {
      organizationId: admin.organizationId,
      fullName: `Discovery Seller ${suffix}`,
      mailingAddress: address,
      mailingCity: "Cleveland",
      mailingState: "OH",
      mailingZip: "44120",
      isAbsenteeOwner: true,
      contacts: {
        create: [
          { type: ContactType.PHONE, value: "+12165551234", isPrimary: true, source: "e2e" },
          { type: ContactType.EMAIL, value: `seller-${suffix}@example.com`, source: "e2e" }
        ]
      }
    }
  });
  const lead = await prisma.lead.create({
    data: {
      organizationId: admin.organizationId,
      propertyId: property.id,
      ownerId: owner.id,
      assignedUserId: admin.id,
      source: "e2e_discovery",
      estimatedValue: 128000,
      activities: {
        create: {
          userId: admin.id,
          type: ActivityType.NOTE,
          title: "Discovery E2E fixture",
          description: "Created for discovery and workstation E2E coverage."
        }
      }
    }
  });
  await prisma.propertyValuationSnapshot.create({
    data: {
      organizationId: admin.organizationId,
      propertyId: property.id,
      estimatedValue: 128000,
      arv: 176000,
      lowValue: 118000,
      highValue: 136000,
      confidenceScore: 86,
      valuePerSqft: 108,
      source: "e2e_avm",
      createdById: admin.id,
      updatedById: admin.id
    }
  });
  await prisma.propertyMortgage.create({
    data: {
      organizationId: admin.organizationId,
      propertyId: property.id,
      lenderName: "E2E Bank",
      borrowerName: owner.fullName,
      loanAmount: 76000,
      estimatedBalance: 38000,
      isOpen: true,
      source: "e2e",
      createdById: admin.id,
      updatedById: admin.id
    }
  });
  await prisma.propertyDiscoverySnapshot.create({
    data: {
      organizationId: admin.organizationId,
      propertyId: property.id,
      provider: "e2e_provider",
      badges: ["High Equity", "Vacant", "Absentee"],
      metrics: { estimatedValue: 128000, mortgageBalance: 38000, equity: 90000 },
      ownerSummary: { name: owner.fullName, absentee: true },
      rawData: { provider: "e2e_provider" },
      createdById: admin.id,
      updatedById: admin.id
    }
  });
  await prisma.activityTimeline.create({
    data: {
      organizationId: admin.organizationId,
      leadId: lead.id,
      propertyId: property.id,
      ownerId: owner.id,
      userId: admin.id,
      type: "e2e.discovery_fixture",
      title: "Discovery fixture created",
      description: "Visible in the property workstation activity rail.",
      createdById: admin.id,
      updatedById: admin.id
    }
  });

  await page.goto(`/leads/discovery?q=${encodeURIComponent(address)}`);
  await expect(page.getByRole("heading", { name: "Property search" })).toBeVisible();
  await expect(page.getByText(address)).toBeVisible();
  await expect(page.getByRole("button", { name: "Bulk Select" })).toBeVisible();
  await expect(page.getByLabel(`Select ${address}`)).toBeVisible();

  await page.getByRole("link", { name: new RegExp(address) }).first().click();
  await expect(page).toHaveURL(new RegExp(`/leads/${lead.id}`));
  await expect(page.getByRole("heading", { name: property.addressLine1 })).toBeVisible();
  await expect(page.getByText("Research Tabs")).toBeVisible();
  await expect(page.getByText("Activity Rail")).toBeVisible();
  await expect(page.locator("div").getByText("Media", { exact: true }).and(page.locator("div"))).toBeVisible();

  const uploadSession = await request.post("http://127.0.0.1:4000/api/v1/media/upload-session", {
    headers: { "x-auth-provider-id": "dev-admin" },
    data: {
      propertyId: property.id,
      leadId: lead.id,
      fileName: `e2e-${suffix}.jpg`,
      contentType: "image/jpeg",
      fileSize: 111000,
      caption: "E2E mocked upload"
    }
  });
  expect(uploadSession.ok()).toBe(true);
  const uploadBody = await uploadSession.json();
  expect(uploadBody.data.uploadSession.uploadUrl).toContain("mock-storage://");

  const completed = await request.post(
    `http://127.0.0.1:4000/api/v1/media/upload-session/${uploadBody.data.uploadSession.id}/complete`,
    {
      headers: { "x-auth-provider-id": "dev-admin" },
      data: { checksum: `e2e-checksum-${suffix}` }
    }
  );
  expect(completed.ok()).toBe(true);
  const completedBody = await completed.json();
  expect(completedBody.data.uploadSession.status).toBe("COMPLETED");
  expect(completedBody.data.queuedJob.status).toBe("queued");

  await prisma.$disconnect();
});

async function ensureE2EAdmin(prisma: PrismaClient) {
  const existing = await prisma.user.findUnique({ where: { authProviderId: "dev-admin" } });
  if (existing) return existing;

  const organization = await prisma.organization.upsert({
    where: { authProviderOrgId: "org_e2e" },
    update: {},
    create: {
      name: "E2E Organization",
      authProviderOrgId: "org_e2e"
    }
  });

  return prisma.user.create({
    data: {
      organizationId: organization.id,
      authProviderId: "dev-admin",
      name: "E2E Admin",
      email: "e2e-admin@example.com",
      role: UserRole.ADMIN
    }
  });
}
