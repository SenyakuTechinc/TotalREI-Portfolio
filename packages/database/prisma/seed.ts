import {
  ActivityType,
  AnalyticsEventType,
  CallDirection,
  CallDisposition,
  CallStatus,
  ComplianceType,
  ContactType,
  ContractTemplateType,
  DealStatus,
  DispositionCampaignStatus,
  InvestorPacketEventType,
  InvestorPacketStatus,
  LeadQualification,
  LeadStatus,
  MediaAnalysisStatus,
  MediaAssetKind,
  MediaRequestStatus,
  OfferStatus,
  PrismaClient,
  TaskPriority,
  UploadSessionStatus,
  UserRole
} from "@prisma/client";

const prisma = new PrismaClient();

const orgId = "00000000-0000-4000-8000-000000000001";
const shadowOrgId = "00000000-0000-4000-8000-000000000002";

type PlatformSeedTarget = {
  propertyId: string;
  ownerId: string;
  leadId: string;
  addressLine1: string;
  city: string;
  state: string;
  zip: string;
  ownerName: string;
  estimatedValue: number;
  squareFeet: number;
  beds: number;
  baths: number;
  yearBuilt: number;
  latitude: number;
  longitude: number;
  maxAllowableOffer: number;
  arv: number;
  repairEstimate: number;
  isAbsenteeOwner: boolean;
};

async function main() {
  const demoOrgAuthProviderId = process.env.DEMO_ORG_AUTH_PROVIDER_ID ?? "org_dev_totalrei";
  const shadowOrgAuthProviderId = process.env.DEMO_SHADOW_ORG_AUTH_PROVIDER_ID ?? "org_dev_totalrei_shadow";
  const demoAdminAuthProviderId = process.env.DEMO_ADMIN_AUTH_PROVIDER_ID ?? "dev-admin";
  const demoRepAuthProviderId = process.env.DEMO_REP_AUTH_PROVIDER_ID ?? "dev-rep";

  await prisma.organization.deleteMany({
    where: {
      OR: [
        { id: orgId },
        { id: shadowOrgId },
        { authProviderOrgId: { in: [demoOrgAuthProviderId, shadowOrgAuthProviderId] } }
      ]
    }
  });

  const organization = await prisma.organization.create({
    data: {
      id: orgId,
      name: "Demo Wholesale Acquisitions",
      authProviderOrgId: demoOrgAuthProviderId
    }
  });

  const admin = await prisma.user.create({
    data: {
      organizationId: organization.id,
      authProviderId: demoAdminAuthProviderId,
      name: "Avery Morgan",
      email: process.env.DEMO_ADMIN_EMAIL ?? "avery@totalrei.local",
      role: UserRole.ADMIN
    }
  });

  const rep = await prisma.user.create({
    data: {
      organizationId: organization.id,
      authProviderId: demoRepAuthProviderId,
      name: "Jordan Lee",
      email: process.env.DEMO_REP_EMAIL ?? "jordan@totalrei.local",
      role: UserRole.ACQUISITION_REP
    }
  });

  const manager = await prisma.user.create({
    data: {
      organizationId: organization.id,
      authProviderId: process.env.DEMO_MANAGER_AUTH_PROVIDER_ID ?? "dev-manager",
      name: "Morgan Ellis",
      email: process.env.DEMO_MANAGER_EMAIL ?? "morgan@totalrei.local",
      role: UserRole.ACQUISITIONS_MANAGER
    }
  });

  const fieldRep = await prisma.user.create({
    data: {
      organizationId: organization.id,
      authProviderId: process.env.DEMO_FIELD_REP_AUTH_PROVIDER_ID ?? "dev-field",
      name: "Casey Rivera",
      email: process.env.DEMO_FIELD_REP_EMAIL ?? "casey@totalrei.local",
      role: UserRole.FIELD_REP
    }
  });

  const dispositionManager = await prisma.user.create({
    data: {
      organizationId: organization.id,
      authProviderId: process.env.DEMO_DISPO_AUTH_PROVIDER_ID ?? "dev-dispo",
      name: "Taylor Brooks",
      email: process.env.DEMO_DISPO_EMAIL ?? "taylor@totalrei.local",
      role: UserRole.DISPOSITION_MANAGER
    }
  });

  await prisma.user.create({
    data: {
      organizationId: organization.id,
      authProviderId: process.env.DEMO_VIEWER_AUTH_PROVIDER_ID ?? "dev-viewer",
      name: "Riley Viewer",
      email: process.env.DEMO_VIEWER_EMAIL ?? "viewer@totalrei.local",
      role: UserRole.VIEWER
    }
  });

  const purchaseTemplate = await prisma.contractTemplate.create({
    data: {
      organizationId: organization.id,
      name: "Ohio Purchase Agreement - Draft",
      type: ContractTemplateType.PURCHASE_AGREEMENT,
      templateBody:
        "Draft purchase agreement for {{sellerName}} and {{propertyAddress}} at {{purchasePrice}}. Human approval required before sending."
    }
  });

  const disclosureTemplate = await prisma.contractTemplate.create({
    data: {
      organizationId: organization.id,
      name: "Wholesale Disclosure",
      type: ContractTemplateType.DISCLOSURE,
      templateBody:
        "Disclosure that buyer may assign equitable interest. Human approval required before seller delivery."
    }
  });

  const statuses = [
    LeadStatus.NEW,
    LeadStatus.SKIP_TRACED,
    LeadStatus.CONTACTED,
    LeadStatus.INTERESTED,
    LeadStatus.APPOINTMENT_SET,
    LeadStatus.OFFER_MADE,
    LeadStatus.CONTRACT_SENT,
    LeadStatus.UNDER_CONTRACT,
    LeadStatus.CLOSED,
    LeadStatus.DEAD
  ];
  const qualifications = [
    LeadQualification.COLD,
    LeadQualification.WARM,
    LeadQualification.HIGH_POTENTIAL,
    LeadQualification.HOT
  ];
  const priorities = [TaskPriority.LOW, TaskPriority.MEDIUM, TaskPriority.HIGH, TaskPriority.URGENT];
  const sources = ["manual", "csv_import", "property_api", "driving_for_dollars", "skip_trace"];
  const owners = [
    "Denise Carter",
    "Malik Robinson",
    "Rosa Alvarez",
    "Victor Stein",
    "Alicia Bennett",
    "George Wallace",
    "Patricia Novak",
    "Leon Harris",
    "Kimberly Price",
    "Nina Patel",
    "Darryl Coleman",
    "Janice Reed",
    "Andre Simmons",
    "Olivia Turner",
    "Mark Kowalski",
    "Tasha Green",
    "Evelyn Brooks",
    "Samir Haddad",
    "Lydia Freeman",
    "Chris Miller",
    "Monica Chen",
    "Howard Jenkins",
    "Brianna Scott",
    "Peter Walsh",
    "Angela Moore",
    "Terrell Young",
    "Sofia Martinez",
    "Elaine Foster",
    "Calvin Hughes",
    "Priya Desai",
    "Bethany Lewis",
    "Omar Jackson",
    "Hannah Russell",
    "Miles Cooper",
    "Yvette Daniels",
    "Raymond Ortiz",
    "Camille Wright",
    "Derek Foster",
    "Imani Clark",
    "Nathan Brooks"
  ];
  const addresses = [
    ["11805 Buckeye Rd", "44120"],
    ["3278 W 44th St", "44109"],
    ["14502 Kinsman Rd", "44120"],
    ["7206 Colgate Ave", "44102"],
    ["9911 Aetna Rd", "44105"],
    ["4102 Memphis Ave", "44109"],
    ["13316 Union Ave", "44120"],
    ["2047 W 48th St", "44102"],
    ["9718 Denison Ave", "44102"],
    ["3845 E 123rd St", "44105"],
    ["5510 Fleet Ave", "44105"],
    ["11810 Dove Ave", "44105"],
    ["14707 Harvard Ave", "44128"],
    ["3569 W 58th St", "44102"],
    ["9409 Sophia Ave", "44104"],
    ["12601 Forest Ave", "44120"],
    ["6415 Gertrude Ave", "44105"],
    ["3329 W 95th St", "44102"],
    ["10916 Lee Ave", "44106"],
    ["4518 Archmere Ave", "44144"],
    ["13708 Saywell Ave", "44120"],
    ["7602 Elton Ave", "44102"],
    ["11521 Continental Ave", "44104"],
    ["15812 Glendale Ave", "44128"],
    ["3211 Trowbridge Ave", "44109"],
    ["12405 Benham Ave", "44105"],
    ["8905 Gooding Ave", "44102"],
    ["14018 Caine Ave", "44110"],
    ["12700 Corlett Ave", "44105"],
    ["3906 Mapledale Ave", "44109"],
    ["11209 Parkview Ave", "44104"],
    ["7809 Bessemer Ave", "44127"],
    ["12815 Griffing Ave", "44120"],
    ["10401 Elk Ave", "44108"],
    ["3506 W 50th St", "44102"],
    ["11712 Dove Ave", "44105"],
    ["15603 Invermere Ave", "44128"],
    ["3420 W 90th St", "44102"],
    ["9412 Way Ave", "44105"],
    ["13520 Shaker Blvd", "44120"]
  ];

  const examples = addresses.map(([addressLine1, zip], index) => {
    const qualification = qualifications[index % qualifications.length];
    const status = statuses[index % statuses.length];
    const squareFeet = 980 + ((index * 137) % 1180);
    const estimatedValue = 72000 + ((index * 11300) % 168000);
    const arv = estimatedValue + 42000 + ((index % 6) * 9000);
    const repairEstimate = 18000 + ((index * 5300) % 62000);
    const assignmentFee = 7000 + ((index % 5) * 1500);
    const closingCosts = 3500 + ((index % 4) * 1000);
    const score =
      qualification === LeadQualification.HOT
        ? 88 + (index % 8)
        : qualification === LeadQualification.HIGH_POTENTIAL
          ? 72 + (index % 10)
          : qualification === LeadQualification.WARM
            ? 56 + (index % 11)
            : 34 + (index % 18);

    return {
      owner: owners[index],
      phone: `+1216555${String(1000 + index).slice(-4)}`,
      email: `${owners[index].toLowerCase().replace(/[^a-z]+/g, ".")}@example.com`,
      addressLine1,
      city: "Cleveland",
      state: "OH",
      zip,
      latitude: 41.4993 + ((index % 10) - 5) * 0.004,
      longitude: -81.6944 + ((index % 8) - 4) * 0.005,
      county: "Cuyahoga",
      parcelNumber: `CLE-${zip}-${String(index + 1).padStart(3, "0")}`,
      beds: 2 + (index % 4),
      baths: 1 + (index % 3) * 0.5,
      squareFeet,
      yearBuilt: 1915 + (index % 70),
      estimatedValue,
      status,
      qualification,
      priority: priorities[index % priorities.length],
      source: sources[index % sources.length],
      score,
      motivation: Math.min(99, score + (index % 7)),
      equity: Math.min(99, score + 8 + (index % 5)),
      dueDays: (index % 9) - 2,
      mao: {
        arv,
        repairEstimate,
        investorRulePercent: 0.7,
        assignmentFee,
        closingCosts
      }
    };
  });

  const platformTargets: PlatformSeedTarget[] = [];

  for (const example of examples) {
    const property = await prisma.property.create({
      data: {
        organizationId: organization.id,
        addressLine1: example.addressLine1,
        city: example.city,
        state: example.state,
        zip: example.zip,
        ...normalizedAddressFields(example.addressLine1, example.city, example.state, example.zip),
        latitude: example.latitude,
        longitude: example.longitude,
        county: example.county,
        parcelNumber: example.parcelNumber,
        beds: example.beds,
        baths: example.baths,
        squareFeet: example.squareFeet,
        yearBuilt: example.yearBuilt,
        estimatedValue: example.estimatedValue
      }
    });

    const owner = await prisma.owner.create({
      data: {
        organizationId: organization.id,
        fullName: example.owner,
        mailingAddress: example.addressLine1,
        mailingCity: example.city,
        mailingState: example.state,
        mailingZip: example.zip,
        isAbsenteeOwner: owners.indexOf(example.owner) % 3 !== 0,
        ownershipLengthYears: 9,
        contacts: {
          create: [
            {
              type: ContactType.PHONE,
              value: example.phone,
              label: "Mobile",
              confidenceScore: 92,
              isPrimary: true,
              source: "seed"
            },
            {
              type: ContactType.EMAIL,
              value: example.email,
              label: "Personal",
              confidenceScore: 78,
              source: "seed"
            }
          ]
        }
      },
      include: { contacts: true }
    });

    const maxAllowableOffer =
      example.mao.arv * example.mao.investorRulePercent -
      example.mao.repairEstimate -
      example.mao.assignmentFee -
      example.mao.closingCosts;
    const spread = example.mao.arv - example.mao.repairEstimate - maxAllowableOffer;

    const lead = await prisma.lead.create({
      data: {
        organizationId: organization.id,
        propertyId: property.id,
        ownerId: owner.id,
        assignedUserId: example.priority === TaskPriority.URGENT ? admin.id : rep.id,
        source: example.source,
        status: example.status,
        qualification: example.qualification,
        priority: example.priority,
        estimatedValue: example.estimatedValue,
        notes: "Seed lead generated from the MVP design documents.",
        scores: {
          create: {
            motivationScore: example.motivation,
            equityScore: example.equity,
            distressScore: Math.max(20, example.score - 18),
            contactabilityScore: 82,
            dealPotentialScore: example.score,
            totalScore: example.score,
            classification: example.qualification,
            reasons: {
              highlights: ["Equity signal", "Owner contact found", "Follow-up required"]
            }
          }
        },
        activities: {
          create: [
            {
              userId: admin.id,
              type: ActivityType.NOTE,
              title: "Lead imported",
              description: "Initial lead created from seed data."
            },
            {
              userId: rep.id,
              type: ActivityType.SCORE_UPDATED,
              title: "Initial score generated",
              description: `Lead classified as ${example.qualification}.`
            }
          ]
        },
        followUpTasks: {
          create: {
            assignedUserId: rep.id,
            title: "Seller follow-up",
            dueDate: new Date(Date.now() + example.dueDays * 24 * 60 * 60 * 1000),
            priority: example.priority
          }
        },
        maoCalculations: {
          create: {
            arv: example.mao.arv,
            repairEstimate: example.mao.repairEstimate,
            investorRulePercent: example.mao.investorRulePercent,
            assignmentFee: example.mao.assignmentFee,
            closingCosts: example.mao.closingCosts,
            maxAllowableOffer,
            spread,
            notes: "Seed MAO calculation.",
            createdById: admin.id
          }
        },
        comparableProperties: {
          create: [
            {
              address: "Comparable Sale 1",
              city: example.city,
              state: example.state,
              zip: example.zip,
              ...normalizedAddressFields("Comparable Sale 1", example.city, example.state, example.zip),
              latitude: example.latitude + 0.003,
              longitude: example.longitude + 0.003,
              distanceMiles: 0.4,
              beds: example.beds,
              baths: example.baths,
              squareFeet: example.squareFeet,
              salePrice: example.mao.arv * 0.96,
              saleDate: new Date("2026-04-15"),
              pricePerSqft: (example.mao.arv * 0.96) / example.squareFeet,
              source: "manual"
            }
          ]
        },
        calls: {
          create: {
            userId: rep.id,
            contactId: owner.contacts[0]?.id,
            direction: CallDirection.OUTBOUND,
            status: CallStatus.COMPLETED,
            durationSeconds: 410,
            disposition:
              example.status === LeadStatus.INTERESTED
                ? CallDisposition.INTERESTED
                : CallDisposition.CALL_BACK,
            aiSummary: "Seller has early motivation signals. Confirm timeline and repair scope.",
            aiExtractedFields: {
              motivation: "Repair fatigue and interest in a predictable close.",
              timeline: "Needs follow-up this week.",
              askingPrice: `$${Math.round(maxAllowableOffer + 18000).toLocaleString("en-US")}`,
              propertyCondition: "Deferred maintenance noted by seller.",
              recommendedStatus:
                example.status === LeadStatus.NEW ? LeadStatus.CONTACTED : example.status,
              confidence: 0.78
            },
            transcript:
              "Seller mentioned deferred repairs and is open to discussing a cash offer after reviewing timeline."
          }
        },
        analyticsEvents: {
          create: [
            {
              organizationId: organization.id,
              userId: admin.id,
              eventType: AnalyticsEventType.LEAD_CREATED,
              source: example.source,
              metadata: { status: example.status }
            },
            {
              organizationId: organization.id,
              userId: rep.id,
              eventType: AnalyticsEventType.LEAD_SCORE_UPDATED,
              source: "seed",
              metadata: { classification: example.qualification, totalScore: example.score }
            },
            {
              organizationId: organization.id,
              userId: rep.id,
              eventType: AnalyticsEventType.CALL_COMPLETED,
              source: "seed",
              metadata: { durationSeconds: 410 }
            },
            {
              organizationId: organization.id,
              userId: admin.id,
              eventType: AnalyticsEventType.MAO_CALCULATED,
              source: "seed",
              metadata: { maxAllowableOffer }
            },
            {
              organizationId: organization.id,
              userId: admin.id,
              eventType: AnalyticsEventType.COMP_ADDED,
              source: "seed",
              metadata: { distanceMiles: 0.4 }
            },
            {
              organizationId: organization.id,
              userId: rep.id,
              eventType: AnalyticsEventType.FOLLOW_UP_CREATED,
              source: "seed",
              metadata: { priority: example.priority }
            },
            {
              organizationId: organization.id,
              userId: admin.id,
              eventType: AnalyticsEventType.CONTRACT_DRAFTED,
              source: "seed",
              metadata: { status: "DRAFT" }
            }
          ]
        }
      }
    });

    await prisma.contractDraft.create({
      data: {
        leadId: lead.id,
        templateId:
          example.status === LeadStatus.INTERESTED ? purchaseTemplate.id : disclosureTemplate.id,
        purchasePrice: maxAllowableOffer,
        sellerName: example.owner,
        propertyAddress: `${example.addressLine1}, ${example.city}, ${example.state} ${example.zip}`,
        buyerName: "Demo Wholesale Acquisitions",
        createdById: admin.id
      }
    });

    await prisma.complianceRecord.create({
      data: {
        organizationId: organization.id,
        leadId: lead.id,
        contactId: owner.contacts[0]?.id,
        type: ComplianceType.DNC_CHECK,
        status: "clear",
        source: "seed",
        checkedAt: new Date(),
        createdById: admin.id
      }
    });

    platformTargets.push({
      propertyId: property.id,
      ownerId: owner.id,
      leadId: lead.id,
      addressLine1: example.addressLine1,
      city: example.city,
      state: example.state,
      zip: example.zip,
      ownerName: example.owner,
      estimatedValue: example.estimatedValue,
      squareFeet: example.squareFeet,
      beds: example.beds,
      baths: example.baths,
      yearBuilt: example.yearBuilt,
      latitude: example.latitude,
      longitude: example.longitude,
      maxAllowableOffer,
      arv: example.mao.arv,
      repairEstimate: example.mao.repairEstimate,
      isAbsenteeOwner: owner.isAbsenteeOwner
    });
  }

  await seedPlatformData({
    organizationId: organization.id,
    adminId: admin.id,
    repId: rep.id,
    managerId: manager.id,
    fieldRepId: fieldRep.id,
    dispositionManagerId: dispositionManager.id,
    targets: platformTargets
  });

  await seedShadowOrganization(shadowOrgAuthProviderId);

  await prisma.auditLog.create({
    data: {
      organizationId: organization.id,
      userId: admin.id,
      entityType: "Organization",
      entityId: organization.id,
      action: "seeded",
      after: {
        leads: examples.length,
        demoOrgAuthProviderId,
        demoAdminAuthProviderId,
        demoRepAuthProviderId
      }
    }
  });

  console.log(`Seeded TotalREI demo organization with ${examples.length} Cleveland leads.`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

async function seedPlatformData(input: {
  organizationId: string;
  adminId: string;
  repId: string;
  managerId: string;
  fieldRepId: string;
  dispositionManagerId: string;
  targets: PlatformSeedTarget[];
}) {
  const featured = input.targets.slice(0, 8);
  const packetTargets = input.targets.slice(0, 3);
  const now = new Date();

  const [highEquityTag, vacantTag, repairTag] = await Promise.all([
    prisma.leadTag.create({
      data: {
        organizationId: input.organizationId,
        name: "High Equity",
        color: "#0f8b8d",
        createdById: input.adminId,
        updatedById: input.adminId
      }
    }),
    prisma.leadTag.create({
      data: {
        organizationId: input.organizationId,
        name: "Vacant",
        color: "#f97316",
        createdById: input.adminId,
        updatedById: input.adminId
      }
    }),
    prisma.leadTag.create({
      data: {
        organizationId: input.organizationId,
        name: "Repair Heavy",
        color: "#6d5bd0",
        createdById: input.adminId,
        updatedById: input.adminId
      }
    })
  ]);

  const deals: Array<{ id: string; propertyId: string; leadId: string | null }> = [];

  for (const [index, target] of featured.entries()) {
    const mortgageBalance = Math.round(target.estimatedValue * (index % 4 === 0 ? 0 : 0.42));
    const badges = [
      "High Equity",
      index % 2 === 0 ? "Vacant" : "Absentee",
      mortgageBalance === 0 ? "Free & Clear" : "Mortgage",
      index % 3 === 0 ? "Tax Delinquent" : "Owner Data"
    ];

    await prisma.propertyCharacteristic.create({
      data: {
        organizationId: input.organizationId,
        propertyId: target.propertyId,
        propertyClass: "RESIDENTIAL",
        propertyType: "Single Family Residential",
        landUseCode: "5100",
        zoning: "1F",
        totalRooms: target.beds + 3,
        bedrooms: target.beds,
        bathrooms: target.baths,
        livingArea: target.squareFeet,
        buildingArea: target.squareFeet + 220,
        taxableArea: target.squareFeet,
        garageArea: index % 2 === 0 ? 264 : 0,
        lotSize: 8500 + index * 420,
        yearBuilt: target.yearBuilt,
        stories: 1,
        conditionGrade: index % 2 === 0 ? "Average" : "Poor",
        heatingType: "Forced Air",
        coolingType: index % 3 === 0 ? "None" : "Central",
        roofType: "Gable",
        basementType: "Full",
        waterSource: "Municipal",
        sewerType: "Storm",
        legalDescription: `SEED LEGAL DESCRIPTION ${index + 1}`,
        source: "seed_property_cache",
        rawData: { provider: "seed", confidence: 0.86 },
        createdById: input.adminId,
        updatedById: input.adminId
      }
    });

    await prisma.propertyTaxRecord.create({
      data: {
        organizationId: input.organizationId,
        propertyId: target.propertyId,
        taxYear: 2025,
        assessmentYear: 2025,
        assessedTotalValue: Math.round(target.estimatedValue * 0.35),
        assessedLandValue: 6200 + index * 350,
        assessedImprovementValue: Math.round(target.estimatedValue * 0.25),
        marketTotalValue: target.estimatedValue,
        marketLandValue: 18000 + index * 1000,
        marketImprovementValue: target.estimatedValue - 18000,
        annualTaxAmount: 1900 + index * 145,
        jurisdiction: "CLEVELAND",
        delinquentAmount: index % 3 === 0 ? 1600 + index * 80 : 0,
        isTaxDelinquent: index % 3 === 0,
        source: "seed_tax_cache",
        rawData: { county: "Cuyahoga", taxYear: 2025 },
        createdById: input.adminId,
        updatedById: input.adminId
      }
    });

    await prisma.propertyValuationSnapshot.create({
      data: {
        organizationId: input.organizationId,
        propertyId: target.propertyId,
        estimatedValue: target.estimatedValue,
        arv: target.arv,
        lowValue: Math.round(target.estimatedValue * 0.9),
        highValue: Math.round(target.estimatedValue * 1.08),
        confidenceScore: 82 - (index % 5),
        valuePerSqft: Math.round(target.estimatedValue / target.squareFeet),
        source: "seed_avm",
        providerRunId: `seed-avm-${index + 1}`,
        rawData: { model: "seed-avm-v1" },
        effectiveAt: new Date(now.getTime() - index * 7 * 24 * 60 * 60 * 1000),
        createdById: input.adminId,
        updatedById: input.adminId
      }
    });

    await prisma.propertyMortgage.create({
      data: {
        organizationId: input.organizationId,
        propertyId: target.propertyId,
        lenderName: mortgageBalance === 0 ? "Released Mortgage" : "Seed Community Bank",
        borrowerName: target.ownerName,
        loanAmount: mortgageBalance === 0 ? target.estimatedValue - 30000 : Math.round(target.estimatedValue * 0.65),
        estimatedBalance: mortgageBalance,
        recordingDate: new Date("2019-06-12"),
        maturityDate: new Date("2049-06-12"),
        documentNumber: `MORT-SEED-${index + 1}`,
        loanType: "Conventional",
        position: 1,
        isOpen: mortgageBalance > 0,
        source: "seed_debt_cache",
        rawData: { provider: "seed" },
        createdById: input.adminId,
        updatedById: input.adminId
      }
    });

    if (index % 3 === 0) {
      await prisma.propertyLien.create({
        data: {
          organizationId: input.organizationId,
          propertyId: target.propertyId,
          lienType: "Municipal",
          creditorName: "City of Cleveland",
          amount: 2100 + index * 225,
          recordingDate: new Date("2024-10-08"),
          documentNumber: `LIEN-SEED-${index + 1}`,
          isOpen: true,
          source: "seed_lien_cache",
          rawData: { reason: "code violation and tax delinquency" },
          createdById: input.adminId,
          updatedById: input.adminId
        }
      });
    }

    await prisma.propertyTransfer.create({
      data: {
        organizationId: input.organizationId,
        propertyId: target.propertyId,
        saleDate: new Date("2021-11-04"),
        recordingDate: new Date("2021-11-09"),
        salePrice: Math.round(target.estimatedValue * 0.72),
        buyerName: target.ownerName,
        sellerName: "Prior Owner",
        deedType: "Warranty Deed",
        documentNumber: `DEED-SEED-${index + 1}`,
        isArmsLength: index % 2 === 0,
        source: "seed_transfer_cache",
        rawData: { provider: "seed" },
        createdById: input.adminId,
        updatedById: input.adminId
      }
    });

    await prisma.propertyComp.create({
      data: {
        organizationId: input.organizationId,
        subjectPropertyId: target.propertyId,
        addressLine1: `${2100 + index} Belvoir Comp Ave`,
        city: target.city,
        state: target.state,
        zip: target.zip,
        latitude: target.latitude + 0.004,
        longitude: target.longitude - 0.004,
        distanceMiles: 0.36 + index * 0.08,
        beds: target.beds,
        baths: target.baths,
        squareFeet: target.squareFeet + 80,
        salePrice: Math.round(target.arv * 0.96),
        saleDate: new Date("2026-04-15"),
        pricePerSqft: Math.round((target.arv * 0.96) / (target.squareFeet + 80)),
        source: "seed_comp_cache",
        rawData: { adjusted: true },
        createdById: input.adminId,
        updatedById: input.adminId
      }
    });

    await prisma.providerPayloadSnapshot.create({
      data: {
        organizationId: input.organizationId,
        provider: "seed_property_provider",
        entityType: "Property",
        entityId: target.propertyId,
        externalId: `seed-${target.zip}-${index + 1}`,
        payload: {
          address: target.addressLine1,
          badges,
          value: target.estimatedValue,
          mortgageBalance
        },
        payloadHash: `seed-hash-${index + 1}`,
        expiresAt: new Date(now.getTime() + 24 * 60 * 60 * 1000)
      }
    });

    await prisma.propertyDiscoverySnapshot.create({
      data: {
        organizationId: input.organizationId,
        propertyId: target.propertyId,
        provider: "seed_property_provider",
        badges,
        metrics: {
          estimatedValue: target.estimatedValue,
          mortgageBalance,
          equity: target.estimatedValue - mortgageBalance,
          score: 78 + index
        },
        ownerSummary: {
          name: target.ownerName,
          absentee: target.isAbsenteeOwner
        },
        rawData: {
          provider: "seed_property_provider",
          cacheOnly: true
        },
        expiresAt: new Date(now.getTime() + 12 * 60 * 60 * 1000),
        createdById: input.adminId,
        updatedById: input.adminId
      }
    });

    await prisma.sellerProfile.create({
      data: {
        organizationId: input.organizationId,
        ownerId: target.ownerId,
        leadId: target.leadId,
        motivation: index % 2 === 0 ? "Vacant property and repair fatigue" : "Considering a predictable cash close",
        timeline: index % 2 === 0 ? "30 days" : "60-90 days",
        askingPrice: Math.round(target.maxAllowableOffer * 1.12),
        conditionNotes: "Deferred exterior and kitchen repairs noted in seed profile.",
        preferredContactMethod: "phone",
        lastContactedAt: new Date(now.getTime() - index * 24 * 60 * 60 * 1000),
        source: "seed",
        createdById: input.adminId,
        updatedById: input.adminId
      }
    });

    await prisma.leadTagAssignment.createMany({
      data: [
        {
          organizationId: input.organizationId,
          leadId: target.leadId,
          tagId: highEquityTag.id,
          createdById: input.adminId,
          updatedById: input.adminId
        },
        {
          organizationId: input.organizationId,
          leadId: target.leadId,
          tagId: index % 2 === 0 ? vacantTag.id : repairTag.id,
          createdById: input.adminId,
          updatedById: input.adminId
        }
      ]
    });

    await prisma.leadAssignment.create({
      data: {
        organizationId: input.organizationId,
        leadId: target.leadId,
        assignedUserId: index % 2 === 0 ? input.repId : input.managerId,
        assignedById: input.adminId,
        reason: "Seed platform assignment",
        isActive: true,
        createdById: input.adminId,
        updatedById: input.adminId
      }
    });

    await prisma.leadStatusHistory.create({
      data: {
        organizationId: input.organizationId,
        leadId: target.leadId,
        fromStatus: index % 2 === 0 ? LeadStatus.NEW : LeadStatus.CONTACTED,
        toStatus: index % 2 === 0 ? LeadStatus.CONTACTED : LeadStatus.INTERESTED,
        changedById: input.repId,
        reason: "Seeded status history for workstation rail",
        metadata: { source: "seed" },
        createdById: input.repId,
        updatedById: input.repId
      }
    });

    await prisma.activityTimeline.create({
      data: {
        organizationId: input.organizationId,
        leadId: target.leadId,
        propertyId: target.propertyId,
        ownerId: target.ownerId,
        userId: input.repId,
        type: "discovery.seeded",
        title: "Discovery intelligence seeded",
        description: `${target.addressLine1} is ready for the property workstation demo.`,
        metadata: { badges },
        createdById: input.adminId,
        updatedById: input.adminId
      }
    });
  }

  for (const [index, target] of packetTargets.entries()) {
    const deal = await prisma.deal.create({
      data: {
        organizationId: input.organizationId,
        propertyId: target.propertyId,
        leadId: target.leadId,
        ownerId: target.ownerId,
        title: `${target.addressLine1} Wholesale`,
        status: DealStatus.OFFER_READY,
        stage: "analysis",
        exitStrategy: "Wholesale Assignment",
        assignedUserId: input.managerId,
        targetCloseDate: new Date("2026-08-15"),
        notes: "Seed deal for platform hardening sprint.",
        createdById: input.managerId,
        updatedById: input.managerId
      }
    });
    deals.push({ id: deal.id, propertyId: deal.propertyId, leadId: deal.leadId });

    await prisma.dealAnalysis.create({
      data: {
        organizationId: input.organizationId,
        dealId: deal.id,
        arv: target.arv,
        mao: target.maxAllowableOffer,
        repairEstimate: target.repairEstimate,
        equity: Math.round(target.estimatedValue * 0.58),
        mortgageBalance: Math.round(target.estimatedValue * 0.42),
        offerLow: Math.round(target.maxAllowableOffer * 0.94),
        offerHigh: target.maxAllowableOffer,
        exitStrategy: "Wholesale Assignment",
        confidenceScore: 82 - index,
        inputs: { source: "seed", rule: "70pct-minus-repairs-fee" },
        createdById: input.managerId,
        updatedById: input.managerId
      }
    });

    await prisma.repairEstimate.create({
      data: {
        organizationId: input.organizationId,
        dealId: deal.id,
        propertyId: target.propertyId,
        leadId: target.leadId,
        scope: "Light-to-medium rehab",
        lowEstimate: Math.round(target.repairEstimate * 0.85),
        highEstimate: Math.round(target.repairEstimate * 1.18),
        totalEstimate: target.repairEstimate,
        lineItems: {
          roof: 6500,
          kitchen: 8500,
          bath: 4200,
          exterior: 3500
        },
        source: "seed_media_analysis",
        notes: "Seed repair scope for deal analysis.",
        createdById: input.fieldRepId,
        updatedById: input.fieldRepId
      }
    });

    const offer = await prisma.offer.create({
      data: {
        organizationId: input.organizationId,
        dealId: deal.id,
        leadId: target.leadId,
        amount: Math.round(target.maxAllowableOffer * 0.97),
        status: index === 0 ? OfferStatus.SENT : OfferStatus.DRAFT,
        sellerName: target.ownerName,
        buyerName: "Demo Wholesale Acquisitions",
        terms: { closeDays: 21, inspectionDays: 7, assignmentAllowed: true },
        sentAt: index === 0 ? new Date("2026-06-18") : undefined,
        createdById: input.managerId,
        updatedById: input.managerId
      }
    });

    await prisma.activityTimeline.create({
      data: {
        organizationId: input.organizationId,
        leadId: target.leadId,
        propertyId: target.propertyId,
        ownerId: target.ownerId,
        dealId: deal.id,
        offerId: offer.id,
        userId: input.managerId,
        type: "offer.seeded",
        title: "Seed offer ready",
        description: `Offer amount ${offer.amount}`,
        createdById: input.managerId,
        updatedById: input.managerId
      }
    });
  }

  const savedSearch = await prisma.savedSearch.create({
    data: {
      organizationId: input.organizationId,
      name: "South Euclid High Equity Vacants",
      description: "Seeded PropStream-style search for discovery demos.",
      location: { query: "South Euclid, OH" },
      filters: { highEquity: true, vacant: true, taxDelinquent: true },
      sort: "equity_desc",
      isShared: true,
      createdById: input.adminId,
      updatedById: input.adminId,
      filterRows: {
        create: [
          {
            organizationId: input.organizationId,
            filterKey: "highEquity",
            value: true,
            createdById: input.adminId,
            updatedById: input.adminId
          },
          {
            organizationId: input.organizationId,
            filterKey: "vacant",
            value: true,
            createdById: input.adminId,
            updatedById: input.adminId
          }
        ]
      }
    }
  });

  await prisma.searchResultCache.create({
    data: {
      organizationId: input.organizationId,
      cacheKey: "seed-south-euclid-high-equity",
      request: { location: "South Euclid, OH", filters: { highEquity: true }, page: 1, limit: 25 },
      response: {
        data: featured.slice(0, 5).map((target) => ({
          propertyId: target.propertyId,
          address: target.addressLine1,
          city: target.city,
          state: target.state,
          zip: target.zip
        }))
      },
      resultCount: 5,
      provider: "seed_property_provider",
      expiresAt: new Date(now.getTime() + 15 * 60 * 1000),
      createdById: input.adminId,
      updatedById: input.adminId
    }
  });

  const [buyerOne, buyerTwo] = await Promise.all([
    prisma.buyer.create({
      data: {
        organizationId: input.organizationId,
        name: "North Coast Capital",
        companyName: "North Coast Capital",
        email: "deals@northcoast.example",
        phone: "+12165550177",
        markets: ["Cleveland", "South Euclid", "Lakewood"],
        buyBox: { maxPrice: 180000, minBeds: 2, strategies: ["rental", "light rehab"] },
        notes: "Buys light rehab single-family rentals.",
        createdById: input.dispositionManagerId,
        updatedById: input.dispositionManagerId
      }
    }),
    prisma.buyer.create({
      data: {
        organizationId: input.organizationId,
        name: "Bridgeview Homes",
        companyName: "Bridgeview Homes",
        email: "acq@bridgeview.example",
        phone: "+12165550188",
        markets: ["Cuyahoga County"],
        buyBox: { maxRehab: 65000, packetRequired: true },
        notes: "Prefers packets with repair photos and rent support.",
        createdById: input.dispositionManagerId,
        updatedById: input.dispositionManagerId
      }
    })
  ]);

  const buyerList = await prisma.buyerList.create({
    data: {
      organizationId: input.organizationId,
      name: "Cleveland Rental Buyers",
      description: "Seeded buyer list for disposition packet demos.",
      criteria: { market: "Cleveland", assetClass: "SFR", maxPrice: 200000 },
      createdById: input.dispositionManagerId,
      updatedById: input.dispositionManagerId,
      members: {
        create: [
          {
            organizationId: input.organizationId,
            buyerId: buyerOne.id,
            createdById: input.dispositionManagerId,
            updatedById: input.dispositionManagerId
          },
          {
            organizationId: input.organizationId,
            buyerId: buyerTwo.id,
            createdById: input.dispositionManagerId,
            updatedById: input.dispositionManagerId
          }
        ]
      }
    }
  });

  if (deals[0]) {
    const campaign = await prisma.dispositionCampaign.create({
      data: {
        organizationId: input.organizationId,
        dealId: deals[0].id,
        buyerListId: buyerList.id,
        name: "Belvoir Buyer Blast",
        status: DispositionCampaignStatus.DRAFT,
        subject: "New Cleveland rental packet",
        message: "Seed packet with ARV, repairs, comps, photos, and rent support.",
        metadata: { channel: "email", provider: "seed" },
        createdById: input.dispositionManagerId,
        updatedById: input.dispositionManagerId
      }
    });

    const packet = await prisma.investorPacket.create({
      data: {
        organizationId: input.organizationId,
        dealId: deals[0].id,
        campaignId: campaign.id,
        publicSlug: "seed-belvoir-packet",
        title: "Belvoir Blvd Investment Packet",
        summary: "Demo investor packet with mocked media analysis and comps.",
        content: { sections: ["overview", "photos", "repairs", "comps", "offer"] },
        status: InvestorPacketStatus.GENERATED,
        createdById: input.dispositionManagerId,
        updatedById: input.dispositionManagerId
      }
    });

    await prisma.investorPacketEvent.createMany({
      data: [
        {
          organizationId: input.organizationId,
          investorPacketId: packet.id,
          campaignId: campaign.id,
          eventType: InvestorPacketEventType.CREATED,
          metadata: { source: "seed" },
          createdById: input.dispositionManagerId,
          updatedById: input.dispositionManagerId
        },
        {
          organizationId: input.organizationId,
          investorPacketId: packet.id,
          campaignId: campaign.id,
          buyerId: buyerOne.id,
          eventType: InvestorPacketEventType.SENT,
          metadata: { channel: "email" },
          createdById: input.dispositionManagerId,
          updatedById: input.dispositionManagerId
        }
      ]
    });
  }

  const mediaTarget = featured[0];
  if (mediaTarget) {
    const request = await prisma.mediaRequest.create({
      data: {
        organizationId: input.organizationId,
        propertyId: mediaTarget.propertyId,
        leadId: mediaTarget.leadId,
        requestedById: input.fieldRepId,
        recipientName: mediaTarget.ownerName,
        recipientPhone: "+12165550123",
        status: MediaRequestStatus.COMPLETED,
        message: "Please upload exterior, kitchen, bath, and mechanical photos.",
        expiresAt: new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000),
        completedAt: now,
        metadata: { source: "seed" },
        createdById: input.fieldRepId,
        updatedById: input.fieldRepId
      }
    });

    const asset = await prisma.mediaAsset.create({
      data: {
        organizationId: input.organizationId,
        propertyId: mediaTarget.propertyId,
        leadId: mediaTarget.leadId,
        dealId: deals[0]?.id,
        uploadedById: input.fieldRepId,
        kind: MediaAssetKind.PHOTO,
        fileName: "front-exterior-seed.jpg",
        contentType: "image/jpeg",
        fileSize: 244000,
        storageKey: `organizations/${input.organizationId}/media/seed/front-exterior-seed.jpg`,
        checksum: "seed-media-checksum",
        caption: "Front exterior with deferred maintenance.",
        source: "seed_mock_storage",
        metadata: { uploadCompletedAt: now.toISOString() },
        createdById: input.fieldRepId,
        updatedById: input.fieldRepId
      }
    });

    await prisma.mediaUploadSession.create({
      data: {
        organizationId: input.organizationId,
        mediaRequestId: request.id,
        propertyId: mediaTarget.propertyId,
        leadId: mediaTarget.leadId,
        dealId: deals[0]?.id,
        tokenHash: "seed-upload-token",
        status: UploadSessionStatus.COMPLETED,
        uploadUrl: "mock-storage://totalrei/seed/front-exterior-seed.jpg",
        expiresAt: new Date(now.getTime() + 30 * 60 * 1000),
        completedAt: now,
        metadata: {
          mediaAssetId: asset.id,
          storageKey: asset.storageKey,
          checksum: asset.checksum
        },
        createdById: input.fieldRepId,
        updatedById: input.fieldRepId
      }
    });

    await prisma.mediaAnalysisResult.create({
      data: {
        organizationId: input.organizationId,
        mediaAssetId: asset.id,
        provider: "seed_mock_analyzer",
        status: MediaAnalysisStatus.COMPLETED,
        conditionScore: 68,
        repairEstimate: 18500,
        labels: { exterior: "deferred maintenance", roof: "inspect", occupancy: "vacant" },
        summary: "Seeded media analysis indicates visible deferred exterior maintenance.",
        rawResult: { provider: "seed_mock_analyzer", confidence: 0.79 },
        createdById: input.fieldRepId,
        updatedById: input.fieldRepId
      }
    });

    await prisma.activityTimeline.create({
      data: {
        organizationId: input.organizationId,
        leadId: mediaTarget.leadId,
        propertyId: mediaTarget.propertyId,
        ownerId: mediaTarget.ownerId,
        dealId: deals[0]?.id,
        mediaAssetId: asset.id,
        userId: input.fieldRepId,
        type: "media.seeded",
        title: "Seed media uploaded",
        description: "Mock storage upload and analysis are ready for demo.",
        createdById: input.fieldRepId,
        updatedById: input.fieldRepId
      }
    });
  }

  await prisma.auditLog.create({
    data: {
      organizationId: input.organizationId,
      userId: input.adminId,
      entityType: "SavedSearch",
      entityId: savedSearch.id,
      action: "seed_platform_data",
      after: {
        propertyIntelligence: featured.length,
        deals: deals.length,
        mediaAssets: mediaTarget ? 1 : 0
      }
    }
  });
}

async function seedShadowOrganization(authProviderOrgId: string) {
  const organization = await prisma.organization.create({
    data: {
      id: shadowOrgId,
      name: "Shadow Tenant Test Org",
      authProviderOrgId
    }
  });
  const admin = await prisma.user.create({
    data: {
      organizationId: organization.id,
      authProviderId: "dev-shadow-admin",
      name: "Shadow Admin",
      email: "shadow-admin@totalrei.local",
      role: UserRole.ADMIN
    }
  });
  const property = await prisma.property.create({
    data: {
      organizationId: organization.id,
      addressLine1: "11805 Buckeye Rd",
      city: "Cleveland",
      state: "OH",
      zip: "44120",
      ...normalizedAddressFields("11805 Buckeye Rd", "Cleveland", "OH", "44120"),
      latitude: 41.4993,
      longitude: -81.6944,
      county: "Cuyahoga",
      parcelNumber: "SHADOW-CLE-001",
      beds: 3,
      baths: 1,
      squareFeet: 1120,
      lotSize: 9200,
      yearBuilt: 1952,
      estimatedValue: 92000
    }
  });
  const owner = await prisma.owner.create({
    data: {
      organizationId: organization.id,
      fullName: "Shadow Tenant Seller",
      mailingAddress: "11805 Buckeye Rd",
      mailingCity: "Cleveland",
      mailingState: "OH",
      mailingZip: "44120",
      isAbsenteeOwner: true,
      contacts: {
        create: {
          type: ContactType.PHONE,
          value: "+12165550998",
          isPrimary: true,
          source: "seed_shadow"
        }
      }
    }
  });
  const lead = await prisma.lead.create({
    data: {
      organizationId: organization.id,
      propertyId: property.id,
      ownerId: owner.id,
      assignedUserId: admin.id,
      source: "seed_shadow",
      estimatedValue: 92000
    }
  });
  await prisma.propertyDiscoverySnapshot.create({
    data: {
      organizationId: organization.id,
      propertyId: property.id,
      provider: "seed_property_provider",
      badges: ["High Equity", "Shadow Tenant"],
      metrics: { estimatedValue: 92000, equity: 68000 },
      ownerSummary: { name: owner.fullName, absentee: true },
      rawData: { provider: "seed_property_provider", tenant: "shadow" },
      createdById: admin.id,
      updatedById: admin.id
    }
  });
  await prisma.activityTimeline.create({
    data: {
      organizationId: organization.id,
      propertyId: property.id,
      ownerId: owner.id,
      leadId: lead.id,
      userId: admin.id,
      type: "tenant.shadow_seeded",
      title: "Shadow tenant record seeded",
      description: "Overlapping-looking property used to prove org isolation.",
      createdById: admin.id,
      updatedById: admin.id
    }
  });
}

function normalizedAddressFields(addressLine1: string, city: string, state: string, zip: string) {
  const normalizedAddressLine1 = normalizeStreetLine(addressLine1);
  const normalizedCity = city.trim().toUpperCase();
  const normalizedState = state.trim().toUpperCase();
  const normalizedZip = zip.trim().slice(0, 5);

  return {
    formattedAddress: `${addressLine1}, ${city}, ${normalizedState} ${normalizedZip}`,
    normalizedAddressLine1,
    normalizedCity,
    normalizedState,
    normalizedZip,
    geocodedAt: new Date()
  };
}

function normalizeStreetLine(value: string) {
  return value
    .trim()
    .replace(/\s+/g, " ")
    .replace(/[.,#]/g, "")
    .toUpperCase()
    .replace(/\bSTREET\b/g, "ST")
    .replace(/\bAVENUE\b/g, "AVE")
    .replace(/\bROAD\b/g, "RD")
    .replace(/\bDRIVE\b/g, "DR")
    .replace(/\bBOULEVARD\b/g, "BLVD")
    .replace(/\bPLACE\b/g, "PL");
}
