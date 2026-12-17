import { BadRequestException, ForbiddenException, Inject, Injectable, NotFoundException } from "@nestjs/common";
import {
  ActivityType,
  AnalyticsEventType,
  CallDirection,
  CallStatus,
  ContactType,
  ContractTemplateType,
  LeadQualification,
  Prisma,
  TaskStatus,
  TaskPriority,
  UserRole
} from "@prisma/client";
import { calculateLeadScore } from "../business/lead-scoring";
import { calculateMao } from "../business/mao";
import { assertAssignedLeadAccess } from "../business/permissions";
import { canTransitionLeadStatus, transitionErrorMessage } from "../business/status-transitions";
import { AuthenticatedUser } from "../common/guards/authenticated-user.type";
import { PrismaService } from "../prisma/prisma.service";
import { AiProvider } from "../providers/ai/ai-provider.interface";
import { MapsProvider } from "../providers/maps/maps-provider.interface";
import { AI_PROVIDER, MAPS_PROVIDER, VOICE_PROVIDER } from "../providers/provider-tokens";
import { VoiceProvider } from "../providers/voice/voice-provider.interface";
import { LeadQueryDto } from "./dto/lead-query.dto";
import {
  CreateActivityDto,
  CreateCallDto,
  CreateComparablePropertyDto,
  CreateContractDraftDto,
  CreateFollowUpTaskDto,
  CreateMaoCalculationDto,
  CreateScoreDto,
  StartCallDto,
  SummarizeCallDto,
  UpdateFollowUpTaskDto,
  UpdateLeadDto,
  UpdateLeadStatusDto
} from "./dto/lead-workflow.dto";

@Injectable()
export class LeadsService {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(MAPS_PROVIDER) private readonly mapsProvider: MapsProvider,
    @Inject(VOICE_PROVIDER) private readonly voiceProvider: VoiceProvider,
    @Inject(AI_PROVIDER) private readonly aiProvider: AiProvider
  ) {}

  async findAll(query: LeadQueryDto, user: AuthenticatedUser) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 25;
    const where = this.buildLeadWhere(query, user);

    const [leads, total] = await this.prisma.$transaction([
      this.prisma.lead.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: [{ updatedAt: "desc" }, { createdAt: "desc" }],
        include: {
          property: true,
          owner: true,
          assignedUser: true,
          scores: { orderBy: { createdAt: "desc" }, take: 1 },
          _count: {
            select: {
              activities: true,
              calls: true,
              followUpTasks: true
            }
          }
        }
      }),
      this.prisma.lead.count({ where })
    ]);

    return {
      data: leads,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit))
      }
    };
  }

  async findOne(id: string, user: AuthenticatedUser) {
    const lead = await this.loadLead(id, user);
    return this.maskForViewer(lead, user);
  }

  async update(id: string, dto: UpdateLeadDto, user: AuthenticatedUser) {
    const before = await this.loadLead(id, user);

    const updated = await this.prisma.lead.update({
      where: { id },
      data: {
        assignedUserId: dto.assignedUserId,
        status: dto.status,
        qualification: dto.qualification,
        priority: dto.priority,
        estimatedValue: dto.estimatedValue,
        notes: dto.notes,
        source: dto.source
      },
      include: this.fullLeadInclude()
    });

    await this.prisma.$transaction([
      this.prisma.leadActivity.create({
        data: {
          leadId: id,
          userId: user.id,
          type: ActivityType.NOTE,
          title: "Lead updated",
          description: "Lead CRM fields were updated.",
          metadata: this.snapshot(dto)
        }
      }),
      this.prisma.auditLog.create({
        data: {
          organizationId: user.organizationId,
          userId: user.id,
          entityType: "Lead",
          entityId: id,
          action: "update",
          before: this.snapshot(before),
          after: this.snapshot(updated)
        }
      })
    ]);

    return this.findOne(id, user);
  }

  async updateStatus(id: string, dto: UpdateLeadStatusDto, user: AuthenticatedUser) {
    const before = await this.loadLead(id, user);
    if (!canTransitionLeadStatus(before.status, dto.status)) {
      throw new BadRequestException(transitionErrorMessage(before.status, dto.status));
    }

    await this.prisma.$transaction(async (tx) => {
      const updated = await tx.lead.update({
        where: { id },
        data: { status: dto.status }
      });

      await tx.leadActivity.create({
        data: {
          leadId: id,
          userId: user.id,
          type: ActivityType.STATUS_CHANGE,
          title: `Status changed to ${dto.status}`,
          description: `Previous status: ${before.status}`,
          metadata: { before: before.status, after: dto.status }
        }
      });

      await tx.analyticsEvent.create({
        data: {
          organizationId: user.organizationId,
          leadId: id,
          userId: user.id,
          eventType: AnalyticsEventType.LEAD_STATUS_CHANGED,
          metadata: { before: before.status, after: dto.status }
        }
      });

      await tx.auditLog.create({
        data: {
          organizationId: user.organizationId,
          userId: user.id,
          entityType: "Lead",
          entityId: id,
          action: "status_update",
          before: this.snapshot(before),
          after: this.snapshot(updated)
        }
      });

      await tx.leadStatusHistory.create({
        data: {
          organizationId: user.organizationId,
          leadId: id,
          fromStatus: before.status,
          toStatus: dto.status,
          changedById: user.id,
          metadata: { followUpTitle: dto.followUpTitle },
          createdById: user.id,
          updatedById: user.id
        }
      });

      await tx.activityTimeline.create({
        data: {
          organizationId: user.organizationId,
          leadId: id,
          propertyId: before.propertyId,
          ownerId: before.ownerId,
          userId: user.id,
          type: "lead.status_changed",
          title: `Status changed to ${dto.status}`,
          description: `Previous status: ${before.status}`,
          metadata: { before: before.status, after: dto.status },
          createdById: user.id,
          updatedById: user.id
        }
      });

      if (dto.followUpTitle && dto.followUpDueDate) {
        await tx.followUpTask.create({
          data: {
            leadId: id,
            assignedUserId: before.assignedUserId ?? user.id,
            title: dto.followUpTitle,
            dueDate: new Date(dto.followUpDueDate),
            priority: dto.followUpPriority ?? before.priority
          }
        });

        await tx.leadActivity.create({
          data: {
            leadId: id,
            userId: user.id,
            type: ActivityType.FOLLOW_UP_CREATED,
            title: "Follow-up task created",
            description: dto.followUpTitle
          }
        });
      }
    });

    return this.findOne(id, user);
  }

  async remove(id: string, user: AuthenticatedUser) {
    const before = await this.loadLead(id, user);

    await this.prisma.$transaction([
      this.prisma.auditLog.create({
        data: {
          organizationId: user.organizationId,
          userId: user.id,
          entityType: "Lead",
          entityId: id,
          action: "hard_delete",
          before: this.snapshot(before)
        }
      }),
      this.prisma.lead.delete({ where: { id } })
    ]);

    return { id, deleted: true };
  }

  async listActivities(id: string, user: AuthenticatedUser) {
    await this.loadLead(id, user);
    return this.prisma.leadActivity.findMany({
      where: { leadId: id },
      orderBy: { createdAt: "desc" },
      take: 100,
      include: { user: true }
    });
  }

  async createActivity(id: string, dto: CreateActivityDto, user: AuthenticatedUser) {
    await this.loadLead(id, user);
    return this.prisma.leadActivity.create({
      data: {
        leadId: id,
        userId: user.id,
        type: dto.type,
        title: dto.title,
        description: dto.description,
        metadata: dto.metadata ? this.snapshot(dto.metadata) : undefined
      }
    });
  }

  async recalculateScore(id: string, dto: CreateScoreDto, user: AuthenticatedUser) {
    const lead = await this.loadLead(id, user);
    const contactCount = lead.owner.contacts.length;
    const callCount = lead.calls.length;

    const score = calculateLeadScore({
      ...dto,
      contactCount,
      callCount,
      isAbsenteeOwner: lead.owner.isAbsenteeOwner,
      hasEstimatedValue: Boolean(lead.estimatedValue ?? lead.property.estimatedValue),
      notes: lead.notes
    });

    const created = await this.prisma.$transaction(async (tx) => {
      const scoreRecord = await tx.leadScore.create({
        data: {
          leadId: id,
          ...score
        }
      });

      await tx.lead.update({
        where: { id },
        data: { qualification: score.classification }
      });

      await tx.leadActivity.create({
        data: {
          leadId: id,
          userId: user.id,
          type: ActivityType.SCORE_UPDATED,
          title: "Lead score recalculated",
          description: `New score: ${score.totalScore}`,
          metadata: score
        }
      });

      await tx.analyticsEvent.create({
        data: {
          organizationId: user.organizationId,
          leadId: id,
          userId: user.id,
          eventType: AnalyticsEventType.LEAD_SCORE_UPDATED,
          metadata: score
        }
      });

      return scoreRecord;
    });

    return created;
  }

  async listMao(id: string, user: AuthenticatedUser) {
    await this.loadLead(id, user);
    return this.prisma.maoCalculation.findMany({
      where: { leadId: id },
      orderBy: { createdAt: "desc" }
    });
  }

  async createMao(id: string, dto: CreateMaoCalculationDto, user: AuthenticatedUser) {
    await this.loadLead(id, user);
    const maoResult = calculateMao(dto);

    return this.prisma.$transaction(async (tx) => {
      const mao = await tx.maoCalculation.create({
        data: {
          leadId: id,
          arv: dto.arv,
          repairEstimate: dto.repairEstimate,
          investorRulePercent: maoResult.investorRulePercent,
          assignmentFee: dto.assignmentFee,
          closingCosts: dto.closingCosts,
          maxAllowableOffer: maoResult.maxAllowableOffer,
          spread: maoResult.spread,
          notes: dto.notes,
          createdById: user.id
        }
      });

      await tx.leadActivity.create({
        data: {
          leadId: id,
          userId: user.id,
          type: ActivityType.MAO_CALCULATED,
          title: "MAO calculated",
          description: `Maximum allowable offer: ${maoResult.maxAllowableOffer.toFixed(2)}`,
          metadata: { ...dto, ...maoResult }
        }
      });

      await tx.analyticsEvent.create({
        data: {
          organizationId: user.organizationId,
          leadId: id,
          userId: user.id,
          eventType: AnalyticsEventType.MAO_CALCULATED,
          metadata: maoResult
        }
      });

      return mao;
    });
  }

  async listComps(id: string, user: AuthenticatedUser) {
    await this.loadLead(id, user);
    return this.prisma.comparableProperty.findMany({
      where: { leadId: id },
      orderBy: [{ saleDate: "desc" }, { createdAt: "desc" }]
    });
  }

  async createComp(id: string, dto: CreateComparablePropertyDto, user: AuthenticatedUser) {
    const lead = await this.loadLead(id, user);
    const normalized = await this.mapsProvider.normalizeAddress({
      addressLine1: dto.address,
      city: dto.city,
      state: dto.state,
      zip: dto.zip,
      latitude: dto.latitude,
      longitude: dto.longitude
    });
    const pricePerSqft =
      dto.pricePerSqft ?? (dto.salePrice && dto.squareFeet ? dto.salePrice / dto.squareFeet : undefined);
    const leadCoordinates = this.coordinatesFrom(lead.property);
    const compCoordinates = this.coordinatesFrom({
      latitude: normalized.latitude,
      longitude: normalized.longitude
    });
    const distanceMiles =
      dto.distanceMiles ??
      (leadCoordinates && compCoordinates
        ? this.mapsProvider.distanceMiles(leadCoordinates, compCoordinates)
        : undefined);

    return this.prisma.$transaction(async (tx) => {
      const comp = await tx.comparableProperty.create({
        data: {
          leadId: id,
          address: normalized.displayAddressLine1,
          city: normalized.city,
          state: normalized.state,
          zip: normalized.zip,
          formattedAddress: normalized.formattedAddress,
          normalizedAddressLine1: normalized.addressLine1,
          normalizedCity: normalized.city.toUpperCase(),
          normalizedState: normalized.state,
          normalizedZip: normalized.zip,
          googlePlaceId: normalized.placeId,
          latitude: normalized.latitude,
          longitude: normalized.longitude,
          geocodedAt: new Date(),
          distanceMiles,
          beds: dto.beds,
          baths: dto.baths,
          squareFeet: dto.squareFeet,
          salePrice: dto.salePrice,
          saleDate: dto.saleDate ? new Date(dto.saleDate) : undefined,
          pricePerSqft,
          source: dto.source ?? "manual"
        }
      });

      await tx.analyticsEvent.create({
        data: {
          organizationId: user.organizationId,
          leadId: id,
          userId: user.id,
          eventType: AnalyticsEventType.COMP_ADDED,
          metadata: { comparablePropertyId: comp.id }
        }
      });

      return comp;
    });
  }

  async listCalls(id: string, user: AuthenticatedUser) {
    await this.loadLead(id, user);
    const calls = await this.prisma.call.findMany({
      where: { leadId: id },
      orderBy: { createdAt: "desc" },
      include: { contact: true, user: true }
    });
    return user.role === UserRole.VIEWER ? calls.map((call) => ({ ...call, transcript: null, recordingUrl: null })) : calls;
  }

  async createCall(id: string, dto: CreateCallDto, user: AuthenticatedUser) {
    const lead = await this.loadLead(id, user);
    if (dto.contactId) {
      const contact = await this.prisma.contact.findUnique({ where: { id: dto.contactId } });
      if (!contact || contact.ownerId !== lead.ownerId) {
        throw new ForbiddenException("Contact does not belong to this lead.");
      }
      if (contact?.isDoNotCall) {
        throw new ForbiddenException("Contact is marked do-not-call.");
      }
    }

    return this.prisma.$transaction(async (tx) => {
      const call = await tx.call.create({
        data: {
          leadId: id,
          userId: user.id,
          contactId: dto.contactId,
          direction: dto.direction,
          status: dto.status ?? CallStatus.COMPLETED,
          durationSeconds: dto.durationSeconds,
          recordingUrl: dto.recordingUrl,
          transcript: dto.transcript,
          aiSummary: dto.aiSummary,
          disposition: dto.disposition
        }
      });

      await tx.leadActivity.create({
        data: {
          leadId: id,
          userId: user.id,
          type: ActivityType.CALL,
          title: "Call logged",
          description: dto.disposition ? `Disposition: ${dto.disposition}` : undefined,
          metadata: { callId: call.id, status: call.status }
        }
      });

      await tx.analyticsEvent.create({
        data: {
          organizationId: user.organizationId,
          leadId: id,
          userId: user.id,
          eventType:
            call.status === CallStatus.COMPLETED
              ? AnalyticsEventType.CALL_COMPLETED
              : AnalyticsEventType.CALL_LOGGED,
          metadata: { callId: call.id, disposition: call.disposition }
        }
      });

      return call;
    });
  }

  async startCall(id: string, dto: StartCallDto, user: AuthenticatedUser) {
    const lead = await this.loadLead(id, user);
    const contact = await this.resolveCallableContact(lead, dto.contactId);
    const providerCall = await this.voiceProvider.startCall({
      leadId: id,
      to: contact.value,
      from: dto.from,
      statusCallbackUrl: this.twilioStatusCallbackUrl()
    });

    return this.prisma.$transaction(async (tx) => {
      const call = await tx.call.create({
        data: {
          leadId: id,
          userId: user.id,
          contactId: contact.id,
          provider: providerCall.provider,
          providerCallId: providerCall.providerCallId,
          direction: CallDirection.OUTBOUND,
          status: providerCall.status
        },
        include: { contact: true, user: true }
      });

      await tx.leadActivity.create({
        data: {
          leadId: id,
          userId: user.id,
          type: ActivityType.CALL,
          title: "Outbound call started",
          description: `Provider status: ${providerCall.status}`,
          metadata: { callId: call.id, provider: providerCall.provider, status: providerCall.status }
        }
      });

      await tx.analyticsEvent.create({
        data: {
          organizationId: user.organizationId,
          leadId: id,
          userId: user.id,
          eventType: AnalyticsEventType.CALL_LOGGED,
          source: providerCall.provider,
          metadata: { callId: call.id, providerCallId: providerCall.providerCallId, status: providerCall.status }
        }
      });

      return call;
    });
  }

  async summarizeCall(id: string, callId: string, dto: SummarizeCallDto, user: AuthenticatedUser) {
    const lead = await this.loadLead(id, user);
    const call = await this.prisma.call.findFirst({ where: { id: callId, leadId: id } });
    if (!call) throw new NotFoundException("Call not found.");

    const summary = await this.aiProvider.summarizeCall({
      notes: dto.notes ?? lead.notes,
      transcript: dto.transcript ?? call.transcript,
      currentLeadStatus: lead.status
    });

    const updated = await this.prisma.$transaction(async (tx) => {
      const updatedCall = await tx.call.update({
        where: { id: callId },
        data: {
          transcript: dto.transcript ?? undefined,
          aiSummary: summary.summary,
          aiExtractedFields: this.snapshot({
            motivation: summary.motivation,
            timeline: summary.timeline,
            askingPrice: summary.askingPrice,
            propertyCondition: summary.propertyCondition,
            recommendedStatus: summary.recommendedStatus,
            confidence: summary.confidence
          })
        }
      });

      await tx.leadActivity.create({
        data: {
          leadId: id,
          userId: user.id,
          type: ActivityType.AI_SUMMARY,
          title: "AI call summary drafted",
          description: summary.summary,
          metadata: this.snapshot({
            callId,
            motivation: summary.motivation,
            timeline: summary.timeline,
            askingPrice: summary.askingPrice,
            propertyCondition: summary.propertyCondition,
            recommendedStatus: summary.recommendedStatus,
            requiresHumanApproval: Boolean(summary.recommendedStatus)
          })
        }
      });

      await tx.analyticsEvent.create({
        data: {
          organizationId: user.organizationId,
          leadId: id,
          userId: user.id,
          eventType: AnalyticsEventType.CALL_LOGGED,
          source: "ai_summary",
          metadata: { callId, recommendedStatus: summary.recommendedStatus }
        }
      });

      return updatedCall;
    });

    return {
      call: updated,
      summary,
      leadStatusChanged: false,
      requiresHumanApproval: Boolean(summary.recommendedStatus)
    };
  }

  async syncCallStatusFromProvider(input: {
    providerCallId: string;
    status: CallStatus;
    durationSeconds?: number;
    recordingUrl?: string;
    source?: string;
  }) {
    const existing = await this.prisma.call.findUnique({
      where: { providerCallId: input.providerCallId },
      include: { lead: true }
    });
    if (!existing) throw new NotFoundException("Provider call was not found.");

    return this.prisma.$transaction(async (tx) => {
      const call = await tx.call.update({
        where: { id: existing.id },
        data: {
          status: input.status,
          durationSeconds: input.durationSeconds,
          recordingUrl: input.recordingUrl
        }
      });

      await tx.leadActivity.create({
        data: {
          leadId: existing.leadId,
          type: ActivityType.CALL,
          title: `Call status synced: ${input.status}`,
          description: input.recordingUrl ? "Recording URL was persisted." : undefined,
          metadata: {
            callId: existing.id,
            providerCallId: input.providerCallId,
            status: input.status,
            recordingUrlPersisted: Boolean(input.recordingUrl)
          }
        }
      });

      await tx.analyticsEvent.create({
        data: {
          organizationId: existing.lead.organizationId,
          leadId: existing.leadId,
          userId: existing.userId,
          eventType:
            input.status === CallStatus.COMPLETED
              ? AnalyticsEventType.CALL_COMPLETED
              : AnalyticsEventType.CALL_LOGGED,
          source: input.source ?? existing.provider,
          metadata: {
            callId: existing.id,
            providerCallId: input.providerCallId,
            status: input.status,
            recordingUrlPersisted: Boolean(input.recordingUrl)
          }
        }
      });

      return call;
    });
  }

  private async resolveCallableContact(
    lead: {
      ownerId: string;
      owner: {
        contacts: Array<{
          id: string;
          ownerId: string;
          type: ContactType;
          value: string;
          isDoNotCall: boolean;
        }>;
      };
    },
    contactId?: string
  ) {
    const contact = contactId
      ? lead.owner.contacts.find((candidate) => candidate.id === contactId)
      : lead.owner.contacts.find((candidate) => candidate.type === ContactType.PHONE && !candidate.isDoNotCall);

    if (!contact || contact.ownerId !== lead.ownerId) {
      throw new ForbiddenException("Contact does not belong to this lead.");
    }
    if (contact.type !== ContactType.PHONE) {
      throw new BadRequestException("Click-to-call requires a phone contact.");
    }
    if (contact.isDoNotCall) {
      throw new ForbiddenException("Contact is marked do-not-call.");
    }

    return contact;
  }

  private twilioStatusCallbackUrl() {
    if (process.env.TWILIO_STATUS_CALLBACK_URL) return process.env.TWILIO_STATUS_CALLBACK_URL;

    const publicApiUrl = process.env.PUBLIC_API_URL ?? process.env.NEXT_PUBLIC_API_URL?.replace(/\/api\/v1\/?$/, "");
    if (!publicApiUrl) return undefined;
    return `${publicApiUrl.replace(/\/$/, "")}/api/v1/webhooks/twilio/calls`;
  }

  private coordinatesFrom(input: {
    latitude?: Prisma.Decimal | number | string | null;
    longitude?: Prisma.Decimal | number | string | null;
  }) {
    const latitude = this.toFiniteNumber(input.latitude);
    const longitude = this.toFiniteNumber(input.longitude);
    return latitude === undefined || longitude === undefined ? null : { latitude, longitude };
  }

  private toFiniteNumber(value: Prisma.Decimal | number | string | null | undefined) {
    const parsed =
      typeof value === "number"
        ? value
        : typeof value === "string"
          ? Number(value)
          : value?.toNumber();

    return typeof parsed === "number" && Number.isFinite(parsed) ? parsed : undefined;
  }

  async listContracts(id: string, user: AuthenticatedUser) {
    await this.loadLead(id, user);
    if (user.role === UserRole.VIEWER) {
      throw new ForbiddenException("Viewer users cannot access contract drafts.");
    }

    return this.prisma.contractDraft.findMany({
      where: { leadId: id },
      orderBy: { createdAt: "desc" },
      include: { template: true, generatedFile: true, createdBy: true }
    });
  }

  async createContractDraft(id: string, dto: CreateContractDraftDto, user: AuthenticatedUser) {
    const lead = await this.loadLead(id, user);
    const template = dto.templateId
      ? await this.prisma.contractTemplate.findFirst({
          where: { id: dto.templateId, organizationId: user.organizationId, isActive: true }
        })
      : await this.prisma.contractTemplate.findFirst({
          where: {
            organizationId: user.organizationId,
            type: ContractTemplateType.PURCHASE_AGREEMENT,
            isActive: true
          },
          orderBy: { createdAt: "asc" }
        });

    if (!template) throw new NotFoundException("Active contract template not found.");

    const propertyAddress = `${lead.property.addressLine1}, ${lead.property.city}, ${lead.property.state} ${lead.property.zip}`;

    return this.prisma.$transaction(async (tx) => {
      const draft = await tx.contractDraft.create({
        data: {
          leadId: id,
          templateId: template.id,
          status: dto.status,
          purchasePrice: dto.purchasePrice,
          buyerName: dto.buyerName,
          sellerName: dto.sellerName ?? lead.owner.fullName,
          propertyAddress: dto.propertyAddress ?? propertyAddress,
          createdById: user.id
        },
        include: { template: true }
      });

      await tx.leadActivity.create({
        data: {
          leadId: id,
          userId: user.id,
          type: ActivityType.CONTRACT_CREATED,
          title: "Contract draft created",
          description: "Draft generated for human approval before sending.",
          metadata: { contractDraftId: draft.id, templateId: template.id }
        }
      });

      await tx.analyticsEvent.create({
        data: {
          organizationId: user.organizationId,
          leadId: id,
          userId: user.id,
          eventType: AnalyticsEventType.CONTRACT_DRAFTED,
          metadata: { contractDraftId: draft.id }
        }
      });

      return draft;
    });
  }

  async listTasks(id: string, user: AuthenticatedUser) {
    await this.loadLead(id, user);
    return this.prisma.followUpTask.findMany({
      where: { leadId: id },
      orderBy: [{ status: "asc" }, { dueDate: "asc" }],
      include: { assignedUser: true }
    });
  }

  async createTask(id: string, dto: CreateFollowUpTaskDto, user: AuthenticatedUser) {
    const lead = await this.loadLead(id, user);
    const assignedUserId = dto.assignedUserId ?? lead.assignedUserId ?? user.id;

    return this.prisma.$transaction(async (tx) => {
      const task = await tx.followUpTask.create({
        data: {
          leadId: id,
          assignedUserId,
          title: dto.title,
          dueDate: new Date(dto.dueDate),
          priority: dto.priority ?? TaskPriority.MEDIUM
        },
        include: { assignedUser: true }
      });

      await tx.leadActivity.create({
        data: {
          leadId: id,
          userId: user.id,
          type: ActivityType.FOLLOW_UP_CREATED,
          title: "Follow-up task created",
          description: task.title,
          metadata: { taskId: task.id, dueDate: task.dueDate }
        }
      });

      await tx.analyticsEvent.create({
        data: {
          organizationId: user.organizationId,
          leadId: id,
          userId: user.id,
          eventType: AnalyticsEventType.FOLLOW_UP_CREATED,
          metadata: { taskId: task.id, dueDate: task.dueDate }
        }
      });

      return task;
    });
  }

  async updateTask(id: string, taskId: string, dto: UpdateFollowUpTaskDto, user: AuthenticatedUser) {
    await this.loadLead(id, user);
    const existing = await this.prisma.followUpTask.findFirst({
      where: { id: taskId, leadId: id }
    });
    if (!existing) throw new NotFoundException("Follow-up task not found.");

    return this.prisma.$transaction(async (tx) => {
      const task = await tx.followUpTask.update({
        where: { id: taskId },
        data: {
          title: dto.title,
          dueDate: dto.dueDate ? new Date(dto.dueDate) : undefined,
          status: dto.status,
          priority: dto.priority,
          completedAt: dto.status === TaskStatus.COMPLETED ? new Date() : undefined
        },
        include: { assignedUser: true }
      });

      if (dto.status === TaskStatus.COMPLETED && existing.status !== TaskStatus.COMPLETED) {
        await tx.analyticsEvent.create({
          data: {
            organizationId: user.organizationId,
            leadId: id,
            userId: user.id,
            eventType: AnalyticsEventType.FOLLOW_UP_COMPLETED,
            metadata: { taskId }
          }
        });
      }

      return task;
    });
  }

  private buildLeadWhere(query: LeadQueryDto, user: AuthenticatedUser): Prisma.LeadWhereInput {
    const and: Prisma.LeadWhereInput[] = [{ organizationId: user.organizationId }];

    if (user.role === UserRole.ACQUISITION_REP) {
      and.push({ OR: [{ assignedUserId: user.id }, { assignedUserId: null }] });
    }

    if (query.status) and.push({ status: query.status });
    if (query.qualification) and.push({ qualification: query.qualification });
    if (query.priority) and.push({ priority: query.priority });
    if (query.assignedUserId) and.push({ assignedUserId: query.assignedUserId });
    if (query.source) and.push({ source: query.source });

    if (query.search) {
      and.push({
        OR: [
          { owner: { fullName: { contains: query.search, mode: "insensitive" } } },
          { property: { addressLine1: { contains: query.search, mode: "insensitive" } } },
          { property: { city: { contains: query.search, mode: "insensitive" } } },
          { property: { zip: { contains: query.search } } }
        ]
      });
    }

    return { AND: and };
  }

  private async loadLead(id: string, user: AuthenticatedUser) {
    const lead = await this.prisma.lead.findFirst({
      where: { id, organizationId: user.organizationId },
      include: this.fullLeadInclude()
    });

    if (!lead) throw new NotFoundException("Lead not found.");
    this.assertLeadAccess(lead, user);
    return lead;
  }

  private assertLeadAccess(lead: { assignedUserId: string | null }, user: AuthenticatedUser) {
    if (!assertAssignedLeadAccess({ role: user.role, userId: user.id, assignedUserId: lead.assignedUserId })) {
      throw new ForbiddenException("Acquisition reps can only access their assigned leads.");
    }
  }

  private fullLeadInclude() {
    return {
      property: true,
      owner: { include: { contacts: true } },
      assignedUser: true,
      scores: { orderBy: { createdAt: "desc" as const }, take: 5 },
      activities: { orderBy: { createdAt: "desc" as const }, take: 25, include: { user: true } },
      followUpTasks: { orderBy: { dueDate: "asc" as const }, take: 25, include: { assignedUser: true } },
      maoCalculations: { orderBy: { createdAt: "desc" as const }, take: 10 },
      comparableProperties: { orderBy: { createdAt: "desc" as const }, take: 10 },
      calls: { orderBy: { createdAt: "desc" as const }, take: 10, include: { contact: true, user: true } },
      contractDrafts: { orderBy: { createdAt: "desc" as const }, take: 10, include: { template: true } },
      files: { orderBy: { createdAt: "desc" as const }, take: 10 }
    };
  }

  private maskForViewer<T extends { owner?: { contacts?: Array<{ type: string; value: string }> } }>(
    lead: T,
    user: AuthenticatedUser
  ): T {
    if (user.role !== UserRole.VIEWER) return lead;

    const cloned = this.snapshot(lead) as T;
    cloned.owner?.contacts?.forEach((contact) => {
      contact.value = this.maskContact(contact.value);
    });
    return cloned;
  }

  private maskContact(value: string) {
    if (value.includes("@")) {
      const [name, domain] = value.split("@");
      return `${name.slice(0, 1)}***@${domain}`;
    }

    const last4 = value.replace(/\D/g, "").slice(-4);
    return `+1******${last4}`;
  }

  private snapshot(value: unknown): Prisma.InputJsonValue {
    return JSON.parse(JSON.stringify(value)) as Prisma.InputJsonValue;
  }
}
