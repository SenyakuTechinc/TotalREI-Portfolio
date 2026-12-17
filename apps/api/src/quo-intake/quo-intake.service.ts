import { BadRequestException, Inject, Injectable, UnauthorizedException } from "@nestjs/common";
import {
  ActivityType,
  AnalyticsEventType,
  CallDirection,
  ContactType,
  IntegrationEventStatus,
  LeadStatus,
  Prisma,
  TaskPriority,
  UserRole,
  VoiceIntakeStatus
} from "@prisma/client";
import { calculateLeadScore } from "../business/lead-scoring";
import { normalizeContactValue } from "../business/duplicates";
import { NotificationService } from "../providers/notifications/notification.service";
import { normalizeStreetLine, normalizeZip } from "../providers/maps/address-utils";
import { MapsProvider, NormalizedAddress } from "../providers/maps/maps-provider.interface";
import { MAPS_PROVIDER } from "../providers/provider-tokens";
import {
  mapStructuredContacts,
  NormalizedQuoEvent,
  normalizeQuoEvent,
  QUO_INTAKE_EVENTS,
  QuoStructuredFields,
  QuoWebhookPayload
} from "../providers/quo/quo-event-normalizer";
import { verifyQuoSignature } from "../providers/quo/quo-signature";
import { PrismaService } from "../prisma/prisma.service";

type RawRequestHeaders = Record<string, string | string[] | undefined>;

type OrganizationContext = {
  organizationId: string;
  externalPhoneNumberId?: string;
};

@Injectable()
export class QuoIntakeService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationService,
    @Inject(MAPS_PROVIDER) private readonly mapsProvider: MapsProvider
  ) {}

  async handleWebhook(input: { rawBody?: Buffer; headers: RawRequestHeaders; payload: QuoWebhookPayload }) {
    this.assertValidSignature(input.rawBody, input.headers);

    const eventType = input.payload.type ?? "unknown";
    const providerEventId = this.firstHeader(input.headers["webhook-id"]);
    if (!providerEventId) throw new UnauthorizedException("Quo webhook id is missing.");

    const event = await this.createIntegrationEvent(providerEventId, eventType, input.payload);
    if (!event) return;

    if (!QUO_INTAKE_EVENTS.has(eventType)) {
      await this.markEvent(event.id, IntegrationEventStatus.IGNORED);
      return;
    }

    const normalized = normalizeQuoEvent(input.payload);
    if (!normalized.callId) {
      await this.markEvent(event.id, IntegrationEventStatus.IGNORED, "No Quo call or activity id was present.");
      return;
    }
    if (this.shouldIgnoreEvent(normalized)) {
      await this.markEvent(event.id, IntegrationEventStatus.IGNORED, "Quo event is not an inbound intake trigger.");
      return;
    }

    try {
      const normalizedProperty = normalized.leadReady ? await this.normalizeProperty(normalized.structuredFields) : null;
      const alert = await this.prisma.$transaction(async (tx) => {
        const organization = await this.resolveOrganization(tx, normalized);
        await tx.integrationEvent.update({
          where: { id: event.id },
          data: { organizationId: organization.organizationId }
        });
        return this.applyNormalizedEvent(tx, normalized, organization, normalizedProperty);
      });
      await this.markEvent(event.id, IntegrationEventStatus.PROCESSED);
      if (alert) await this.notifications.sendIntakeAlerts(alert);
    } catch (error) {
      await this.markEvent(event.id, IntegrationEventStatus.FAILED, this.errorMessage(error));
      throw error;
    }
  }

  private assertValidSignature(rawBody: Buffer | undefined, headers: RawRequestHeaders) {
    const secret = process.env.QUO_WEBHOOK_SECRET || process.env.QUO_WEBHOOK_KEY;
    if (!secret) throw new UnauthorizedException("QUO_WEBHOOK_SECRET is not configured.");
    if (!rawBody) throw new UnauthorizedException("Raw webhook body is required for Quo signature validation.");

    const ok = verifyQuoSignature({
      rawBody,
      secret,
      headers: {
        webhookId: headers["webhook-id"],
        webhookTimestamp: headers["webhook-timestamp"],
        webhookSignature: headers["webhook-signature"]
      }
    });
    if (!ok) throw new UnauthorizedException("Quo webhook signature is invalid.");
  }

  private async createIntegrationEvent(providerEventId: string, eventType: string, payload: QuoWebhookPayload) {
    try {
      return await this.prisma.integrationEvent.create({
        data: {
          provider: "quo",
          providerEventId,
          eventType,
          payload: this.json(payload),
          status: IntegrationEventStatus.PENDING
        }
      });
    } catch (error) {
      if (this.isUniqueConstraint(error)) return null;
      throw error;
    }
  }

  private async applyNormalizedEvent(
    tx: Prisma.TransactionClient,
    event: NormalizedQuoEvent,
    organization: OrganizationContext,
    normalizedProperty: NormalizedAddress | null
  ) {
    const existing = await tx.voiceIntake.findUnique({ where: { providerCallId: event.callId! } });
    const reviewReason = this.reviewReasonForEvent(event);
    const voiceIntake = await tx.voiceIntake.upsert({
      where: { providerCallId: event.callId! },
      create: {
        organizationId: organization.organizationId,
        externalPhoneNumberId: organization.externalPhoneNumberId,
        provider: "quo",
        providerCallId: event.callId!,
        providerConversationId: event.conversationId,
        callerPhone: event.callerPhone,
        businessPhone: event.businessPhone,
        eventType: event.eventType,
        status: reviewReason ? VoiceIntakeStatus.REVIEW_REQUIRED : VoiceIntakeStatus.RECEIVED,
        summary: event.summary,
        transcript: event.transcript,
        recordingUrl: event.recordingUrl,
        structuredFields: this.json(event.structuredFields),
        reviewReason,
        metadata: this.json(this.eventMetadata(event))
      },
      update: {
        externalPhoneNumberId: organization.externalPhoneNumberId ?? existing?.externalPhoneNumberId,
        providerConversationId: event.conversationId ?? existing?.providerConversationId,
        callerPhone: event.callerPhone ?? existing?.callerPhone,
        businessPhone: event.businessPhone ?? existing?.businessPhone,
        eventType: event.eventType,
        status: existing?.status === VoiceIntakeStatus.LEAD_CREATED ? VoiceIntakeStatus.LEAD_CREATED : reviewReason ? VoiceIntakeStatus.REVIEW_REQUIRED : existing?.status,
        summary: event.summary ?? existing?.summary,
        transcript: event.transcript ?? existing?.transcript,
        recordingUrl: event.recordingUrl ?? existing?.recordingUrl,
        structuredFields: this.json({ ...(this.objectFromJson(existing?.structuredFields) ?? {}), ...event.structuredFields }),
        reviewReason: reviewReason ?? existing?.reviewReason,
        metadata: this.json(this.eventMetadata(event))
      }
    });

    if (this.shouldCreateLead(event) && normalizedProperty) {
      const { lead, assignedUser } = await this.createLeadFromIntake(tx, organization.organizationId, event, normalizedProperty);
      const call = await tx.call.upsert({
        where: { providerCallId: event.callId! },
        create: {
          leadId: lead.id,
          contactId: this.primaryPhoneContactId(lead.owner.contacts),
          provider: "quo",
          providerCallId: event.callId,
          direction: CallDirection.INBOUND,
          status: event.callStatus,
          durationSeconds: event.durationSeconds,
          recordingUrl: event.recordingUrl,
          transcript: event.transcript,
          aiSummary: event.summary,
          aiExtractedFields: this.json(event.structuredFields)
        },
        update: {
          leadId: lead.id,
          status: event.callStatus,
          durationSeconds: event.durationSeconds,
          recordingUrl: event.recordingUrl,
          transcript: event.transcript,
          aiSummary: event.summary,
          aiExtractedFields: this.json(event.structuredFields)
        }
      });

      await tx.voiceIntake.update({
        where: { id: voiceIntake.id },
        data: {
          leadId: lead.id,
          status: VoiceIntakeStatus.LEAD_CREATED,
          reviewReason: assignedUser ? null : "No configured round-robin rep resolved."
        }
      });

      await tx.leadActivity.create({
        data: {
          leadId: lead.id,
          type: ActivityType.AI_SUMMARY,
          title: "Quo AI intake completed",
          description: event.summary,
          metadata: this.json({
            callId: call.id,
            quoCallId: event.callId,
            conversationId: event.conversationId,
            structuredFields: event.structuredFields
          })
        }
      });

      await tx.analyticsEvent.create({
        data: {
          organizationId: organization.organizationId,
          leadId: lead.id,
          userId: assignedUser?.id,
          eventType: AnalyticsEventType.CALL_COMPLETED,
          source: "quo_ai_intake",
          metadata: this.json({ callId: call.id, quoCallId: event.callId, handledByAiAgent: event.handledByAiAgent })
        }
      });

      return this.alertFor(event, organization.organizationId, voiceIntake.id, lead.id, assignedUser?.name);
    }

    if (this.shouldAlertReview(event, reviewReason)) {
      return this.alertFor(event, organization.organizationId, voiceIntake.id, voiceIntake.leadId, null, reviewReason);
    }

    return null;
  }

  private async createLeadFromIntake(
    tx: Prisma.TransactionClient,
    organizationId: string,
    event: NormalizedQuoEvent,
    normalizedProperty: NormalizedAddress
  ) {
    const fields = event.structuredFields;
    const property = await this.createOrReuseProperty(tx, organizationId, fields, normalizedProperty);
    const owner = await this.createOrReuseOwner(tx, organizationId, fields, event.callerPhone);
    const contacts = [];
    for (const contact of mapStructuredContacts(fields)) {
      contacts.push(await this.createOrReuseContact(tx, owner.id, contact));
    }

    const existingLead = await tx.lead.findUnique({
      where: {
        organizationId_propertyId_ownerId: {
          organizationId,
          propertyId: property.id,
          ownerId: owner.id
        }
      },
      include: { owner: { include: { contacts: true } }, assignedUser: true }
    });
    if (existingLead) return { lead: existingLead, assignedUser: existingLead.assignedUser };

    const assignedUser = await this.nextRoundRobinUser(tx, organizationId);
    const notes = this.notesFromEvent(event);
    const score = calculateLeadScore({
      contactCount: contacts.length,
      hasEstimatedValue: false,
      isAbsenteeOwner: false,
      notes
    });

    const lead = await tx.lead.create({
      data: {
        organizationId,
        propertyId: property.id,
        ownerId: owner.id,
        assignedUserId: assignedUser?.id,
        source: "quo_ai_intake",
        status: LeadStatus.CONTACTED,
        priority: TaskPriority.MEDIUM,
        qualification: score.classification,
        notes,
        scores: { create: score },
        activities: {
          create: {
            type: ActivityType.NOTE,
            title: "Quo AI intake lead created",
            description: "Structured Sona call fields created this lead."
          }
        },
        analyticsEvents: {
          create: {
            organizationId,
            userId: assignedUser?.id,
            eventType: AnalyticsEventType.LEAD_CREATED,
            source: "quo_ai_intake",
            metadata: this.json({ classification: score.classification, totalScore: score.totalScore })
          }
        }
      },
      include: { owner: { include: { contacts: true } }, assignedUser: true }
    });

    await tx.auditLog.create({
      data: {
        organizationId,
        userId: assignedUser?.id,
        entityType: "Lead",
        entityId: lead.id,
        action: "quo_ai_intake_create",
        after: this.json({
          propertyId: property.id,
          ownerId: owner.id,
          contactCount: contacts.length,
          quoCallId: event.callId
        })
      }
    });

    return { lead, assignedUser };
  }

  private async createOrReuseProperty(
    tx: Prisma.TransactionClient,
    organizationId: string,
    fields: QuoStructuredFields,
    normalized: NormalizedAddress
  ) {
    const candidates = await tx.property.findMany({
      where: {
        organizationId,
        OR: [
          { normalizedAddressLine1: normalized.addressLine1, normalizedZip: normalized.zip },
          { normalizedZip: normalized.zip },
          { zip: fields.zip! }
        ]
      }
    });
    const existing = candidates.find((candidate) => {
      const candidateLine = candidate.normalizedAddressLine1 ?? normalizeStreetLine(candidate.addressLine1);
      const candidateZip = candidate.normalizedZip ?? normalizeZip(candidate.zip);
      return candidateLine === normalized.addressLine1 && candidateZip === normalized.zip;
    });
    if (existing) return existing;

    return tx.property.create({
      data: {
        organizationId,
        addressLine1: normalized.displayAddressLine1,
        city: normalized.city,
        state: normalized.state,
        zip: normalized.zip,
        formattedAddress: normalized.formattedAddress,
        normalizedAddressLine1: normalized.addressLine1,
        normalizedCity: normalized.city.toUpperCase(),
        normalizedState: normalized.state,
        normalizedZip: normalized.zip,
        googlePlaceId: normalized.placeId,
        geocodedAt: new Date()
      }
    });
  }

  private async createOrReuseOwner(
    tx: Prisma.TransactionClient,
    organizationId: string,
    fields: QuoStructuredFields,
    callerPhone?: string
  ) {
    const fullName = fields.sellerName ?? callerPhone ?? "Quo Caller";
    const existing = await tx.owner.findFirst({
      where: {
        organizationId,
        fullName: { equals: fullName, mode: "insensitive" }
      }
    });
    if (existing) return existing;
    return tx.owner.create({ data: { organizationId, fullName } });
  }

  private createOrReuseContact(
    tx: Prisma.TransactionClient,
    ownerId: string,
    contact: { type: ContactType; value: string; label?: string; isPrimary?: boolean; source?: string }
  ) {
    const normalized = normalizeContactValue(contact.type, contact.value);
    return tx.contact.upsert({
      where: { ownerId_type_value: { ownerId, type: contact.type, value: normalized } },
      create: {
        ownerId,
        type: contact.type,
        value: normalized,
        label: contact.label,
        isPrimary: contact.isPrimary ?? false,
        source: contact.source
      },
      update: {
        label: contact.label,
        isPrimary: contact.isPrimary ?? false,
        source: contact.source
      }
    });
  }

  private async nextRoundRobinUser(tx: Prisma.TransactionClient, organizationId: string) {
    const authProviderIds = (process.env.AI_INTAKE_ROUND_ROBIN_AUTH_PROVIDER_IDS ?? "")
      .split(",")
      .map((id) => id.trim())
      .filter(Boolean);
    if (!authProviderIds.length) return null;

    const users = await tx.user.findMany({
      where: {
        organizationId,
        authProviderId: { in: authProviderIds },
        role: { in: [UserRole.ACQUISITION_REP, UserRole.MANAGER, UserRole.ADMIN] }
      }
    });
    const orderedUsers = authProviderIds
      .map((id) => users.find((user) => user.authProviderId === id))
      .filter((user): user is NonNullable<typeof user> => Boolean(user));
    if (!orderedUsers.length) return null;

    const cursor = await tx.assignmentCursor.upsert({
      where: { organizationId_name: { organizationId, name: "quo_ai_intake" } },
      create: { organizationId, name: "quo_ai_intake", position: 0 },
      update: {}
    });
    const selected = orderedUsers[cursor.position % orderedUsers.length];
    await tx.assignmentCursor.update({
      where: { id: cursor.id },
      data: {
        position: cursor.position + 1,
        lastAssignedUserId: selected.id
      }
    });
    return selected;
  }

  private async resolveOrganization(tx: Prisma.TransactionClient, event: NormalizedQuoEvent): Promise<OrganizationContext> {
    const phoneMatch = await tx.externalPhoneNumber.findFirst({
      where: {
        provider: "quo",
        isActive: true,
        OR: [
          event.phoneNumberId ? { providerPhoneNumberId: event.phoneNumberId } : undefined,
          event.businessPhone ? { phoneNumber: event.businessPhone } : undefined
        ].filter((where): where is NonNullable<typeof where> => Boolean(where))
      }
    });
    if (phoneMatch) return { organizationId: phoneMatch.organizationId, externalPhoneNumberId: phoneMatch.id };

    const organization = await this.defaultOrganization(tx);
    if (!organization) throw new BadRequestException("No organization is configured for Quo AI intake.");

    const phoneNumberId = event.phoneNumberId ?? process.env.QUO_PHONE_NUMBER_ID;
    const phoneNumber = event.businessPhone ?? process.env.QUO_PHONE_NUMBER;
    if (!phoneNumberId && !phoneNumber) return { organizationId: organization.id };

    const externalPhoneNumber = phoneNumberId
      ? await tx.externalPhoneNumber.upsert({
          where: { provider_providerPhoneNumberId: { provider: "quo", providerPhoneNumberId: phoneNumberId } },
          create: {
            organizationId: organization.id,
            provider: "quo",
            providerPhoneNumberId: phoneNumberId,
            phoneNumber: phoneNumber ?? phoneNumberId,
            label: "Quo AI intake"
          },
          update: {
            organizationId: organization.id,
            phoneNumber: phoneNumber ?? phoneNumberId,
            isActive: true
          }
        })
      : await tx.externalPhoneNumber.upsert({
          where: { provider_phoneNumber: { provider: "quo", phoneNumber: phoneNumber! } },
          create: {
            organizationId: organization.id,
            provider: "quo",
            phoneNumber: phoneNumber!,
            label: "Quo AI intake"
          },
          update: {
            organizationId: organization.id,
            isActive: true
          }
        });

    return { organizationId: organization.id, externalPhoneNumberId: externalPhoneNumber.id };
  }

  private async defaultOrganization(tx: Prisma.TransactionClient) {
    const authProviderOrgId = process.env.AI_INTAKE_ORG_AUTH_PROVIDER_ID || process.env.DEMO_ORG_AUTH_PROVIDER_ID;
    if (authProviderOrgId) {
      const organization = await tx.organization.findUnique({ where: { authProviderOrgId } });
      if (organization) return organization;
    }
    return tx.organization.findFirst({ orderBy: { createdAt: "asc" } });
  }

  private async normalizeProperty(fields: QuoStructuredFields) {
    if (!fields.addressLine1 || !fields.city || !fields.state || !fields.zip) return null;
    return this.mapsProvider.normalizeAddress({
      addressLine1: fields.addressLine1,
      city: fields.city,
      state: fields.state,
      zip: fields.zip
    });
  }

  private shouldCreateLead(event: NormalizedQuoEvent) {
    return (
      event.eventType === "call.summary.completed" &&
      event.handledByAiAgent &&
      event.processingStatus === "completed" &&
      event.leadReady
    );
  }

  private shouldIgnoreEvent(event: NormalizedQuoEvent) {
    if (event.eventType.startsWith("message.") && event.eventType !== "message.received") return true;
    if (event.eventType.startsWith("call.") && event.direction === "outgoing") return true;
    return false;
  }

  private shouldAlertReview(event: NormalizedQuoEvent, reviewReason?: string) {
    return Boolean(
      reviewReason &&
        (event.eventType === "call.summary.completed" ||
          event.eventType === "call.missed" ||
          event.eventType === "call.voicemail.completed" ||
          event.eventType === "message.received")
    );
  }

  private reviewReasonForEvent(event: NormalizedQuoEvent) {
    if (event.eventType === "call.summary.completed" && event.handledByAiAgent && event.processingStatus === "completed") {
      return event.reviewReason;
    }
    if (event.eventType === "call.missed") return "Incoming call was missed before AI intake completed.";
    if (event.eventType === "call.voicemail.completed") return event.reviewReason ?? "Voicemail needs review.";
    if (event.eventType === "message.received") return event.reviewReason ?? "Inbound message needs review.";
    return undefined;
  }

  private alertFor(
    event: NormalizedQuoEvent,
    organizationId: string,
    voiceIntakeId: string,
    leadId?: string | null,
    assignedRepName?: string | null,
    reviewReason?: string
  ) {
    return {
      organizationId,
      voiceIntakeId,
      leadId,
      businessPhone: event.businessPhone,
      callerPhone: event.callerPhone,
      sellerName: event.structuredFields.sellerName,
      propertyAddress: this.propertyAddress(event.structuredFields),
      motivation: event.structuredFields.motivation,
      timeline: event.structuredFields.timeline,
      askingPrice: event.structuredFields.askingPrice,
      assignedRepName,
      leadUrl: leadId ? this.leadUrl(leadId) : null,
      quoLink: event.quoLink,
      reviewReason,
      eventType: event.eventType
    };
  }

  private notesFromEvent(event: NormalizedQuoEvent) {
    return [
      event.summary,
      event.structuredFields.motivation ? `Motivation: ${event.structuredFields.motivation}` : undefined,
      event.structuredFields.timeline ? `Timeline: ${event.structuredFields.timeline}` : undefined,
      event.structuredFields.askingPrice ? `Asking price: ${event.structuredFields.askingPrice}` : undefined,
      event.structuredFields.propertyCondition ? `Condition: ${event.structuredFields.propertyCondition}` : undefined,
      event.structuredFields.bestCallbackTime ? `Best callback time: ${event.structuredFields.bestCallbackTime}` : undefined
    ]
      .filter(Boolean)
      .join("\n");
  }

  private propertyAddress(fields: QuoStructuredFields) {
    return [fields.addressLine1, fields.city, fields.state, fields.zip].filter(Boolean).join(", ");
  }

  private leadUrl(leadId: string) {
    const webUrl = process.env.STAGING_WEB_URL || process.env.WEB_ORIGIN?.split(",")[0];
    return webUrl ? `${webUrl.replace(/\/$/, "")}/leads/${leadId}` : null;
  }

  private primaryPhoneContactId(contacts: Array<{ id: string; type: ContactType; isPrimary: boolean }>) {
    return contacts.find((contact) => contact.type === ContactType.PHONE && contact.isPrimary)?.id ?? contacts.find((contact) => contact.type === ContactType.PHONE)?.id;
  }

  private eventMetadata(event: NormalizedQuoEvent) {
    return {
      phoneNumberId: event.phoneNumberId,
      conversationId: event.conversationId,
      quoLink: event.quoLink,
      handledByAiAgent: event.handledByAiAgent,
      processingStatus: event.processingStatus,
      callStatus: event.callStatus
    };
  }

  private markEvent(id: string, status: IntegrationEventStatus, error?: string) {
    return this.prisma.integrationEvent.update({
      where: { id },
      data: {
        status,
        error,
        processedAt: new Date()
      }
    });
  }

  private objectFromJson(value: Prisma.JsonValue | null | undefined) {
    return value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : undefined;
  }

  private json(value: unknown) {
    return JSON.parse(JSON.stringify(value ?? null)) as Prisma.InputJsonValue;
  }

  private firstHeader(value: string | string[] | undefined) {
    return Array.isArray(value) ? value[0] : value;
  }

  private isUniqueConstraint(error: unknown) {
    return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
  }

  private errorMessage(error: unknown) {
    return error instanceof Error ? error.message : String(error);
  }
}
