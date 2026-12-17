import { BadRequestException, Inject, Injectable, NotFoundException } from "@nestjs/common";
import { MediaAnalysisStatus, MediaAssetKind, Prisma, UploadSessionStatus, UserRole } from "@prisma/client";
import { randomUUID } from "node:crypto";
import { AuthenticatedUser } from "../common/guards/authenticated-user.type";
import { PrismaService } from "../prisma/prisma.service";
import { StorageProvider } from "../providers/object-storage/storage-provider.interface";
import { QUEUE_PROVIDER, STORAGE_PROVIDER } from "../providers/provider-tokens";
import { QueueJob, QueueProvider } from "../providers/queue/queue-provider.interface";
import { AnalyzeMediaDto, CompleteUploadSessionDto, CreateUploadSessionDto } from "./dto/media.dto";

@Injectable()
export class MediaService {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(STORAGE_PROVIDER) private readonly storageProvider: StorageProvider,
    @Inject(QUEUE_PROVIDER) private readonly queueProvider: QueueProvider
  ) {}

  async createUploadSession(dto: CreateUploadSessionDto, user: AuthenticatedUser) {
    this.storageProvider.validateObject({ contentType: dto.contentType, fileSize: dto.fileSize });
    await this.assertEntityScope(dto, user);

    const uploadId = randomUUID();
    const safeFileName = dto.fileName.replace(/[^a-zA-Z0-9._-]/g, "_");
    const storageKey = `organizations/${user.organizationId}/media/${uploadId}/${safeFileName}`;
    const signedUpload = await this.storageProvider.createSignedUploadUrl({
      organizationId: user.organizationId,
      storageKey,
      contentType: dto.contentType,
      fileSize: dto.fileSize,
      expiresInSeconds: 30 * 60
    });

    return this.prisma.$transaction(async (tx) => {
      const asset = await tx.mediaAsset.create({
        data: {
          organizationId: user.organizationId,
          propertyId: dto.propertyId,
          leadId: dto.leadId,
          dealId: dto.dealId,
          uploadedById: user.id,
          kind: dto.kind ?? this.kindFromContentType(dto.contentType),
          fileName: dto.fileName,
          contentType: dto.contentType,
          fileSize: dto.fileSize,
          storageKey,
          caption: dto.caption,
          source: "signed_upload",
          createdById: user.id,
          updatedById: user.id
        }
      });

      const session = await tx.mediaUploadSession.create({
        data: {
          organizationId: user.organizationId,
          propertyId: dto.propertyId,
          leadId: dto.leadId,
          dealId: dto.dealId,
          tokenHash: randomUUID(),
          uploadUrl: signedUpload.url,
          expiresAt: signedUpload.expiresAt,
          metadata: {
            mediaAssetId: asset.id,
            storageKey,
            contentType: dto.contentType,
            fileSize: dto.fileSize
          },
          createdById: user.id,
          updatedById: user.id
        }
      });

      await tx.auditLog.create({
        data: {
          organizationId: user.organizationId,
          userId: user.id,
          entityType: "MediaAsset",
          entityId: asset.id,
          action: "media_upload_session_created",
          after: this.snapshot({
            propertyId: dto.propertyId,
            leadId: dto.leadId,
            dealId: dto.dealId,
            contentType: dto.contentType,
            fileSize: dto.fileSize,
            uploadSessionId: session.id
          })
        }
      });

      return {
        mediaAsset: asset,
        uploadSession: {
          id: session.id,
          uploadUrl: session.uploadUrl,
          expiresAt: session.expiresAt,
          method: signedUpload.method,
          headers: signedUpload.headers ?? {}
        }
      };
    });
  }

  async completeUploadSession(id: string, dto: CompleteUploadSessionDto, user: AuthenticatedUser) {
    const session = await this.prisma.mediaUploadSession.findFirst({
      where: { id, organizationId: user.organizationId, deletedAt: null },
      include: { property: true, lead: true, deal: true }
    });
    if (!session) throw new NotFoundException("Media upload session not found.");
    if (session.status !== UploadSessionStatus.PENDING) {
      throw new BadRequestException("Media upload session is not pending.");
    }
    if (session.expiresAt < new Date()) throw new BadRequestException("Media upload session has expired.");

    await this.assertEntityScope(
      { propertyId: session.propertyId ?? undefined, leadId: session.leadId ?? undefined, dealId: session.dealId ?? undefined, fileName: "completed-upload" },
      user
    );

    const metadata = this.record(session.metadata);
    const mediaAssetId = this.optionalString(metadata.mediaAssetId);
    const storageKey = this.optionalString(metadata.storageKey);
    if (!mediaAssetId || !storageKey) throw new BadRequestException("Media upload session is missing asset metadata.");

    const completion = await this.storageProvider.completeUpload({
      organizationId: user.organizationId,
      storageKey,
      checksum: dto.checksum,
      metadata: dto.metadata
    });

    return this.prisma.$transaction(async (tx) => {
      const asset = await tx.mediaAsset.update({
        where: { id: mediaAssetId },
        data: {
          checksum: completion.checksum,
          metadata: this.snapshot({
            ...metadata,
            ...(dto.metadata ?? {}),
            uploadCompletedAt: completion.completedAt.toISOString()
          }),
          updatedById: user.id
        }
      });

      const uploadSession = await tx.mediaUploadSession.update({
        where: { id: session.id },
        data: {
          status: UploadSessionStatus.COMPLETED,
          completedAt: completion.completedAt,
          metadata: this.snapshot({
            ...metadata,
            ...(dto.metadata ?? {}),
            checksum: completion.checksum
          }),
          updatedById: user.id
        }
      });

      await tx.activityTimeline.create({
        data: {
          organizationId: user.organizationId,
          propertyId: session.propertyId,
          leadId: session.leadId,
          dealId: session.dealId,
          mediaAssetId: asset.id,
          userId: user.id,
          type: "media.upload_completed",
          title: "Media upload completed",
          description: asset.fileName,
          metadata: this.snapshot({ uploadSessionId: session.id }),
          createdById: user.id,
          updatedById: user.id
        }
      });

      await tx.auditLog.create({
        data: {
          organizationId: user.organizationId,
          userId: user.id,
          entityType: "MediaAsset",
          entityId: asset.id,
          action: "media_upload_completed",
          after: this.snapshot({ uploadSessionId: session.id, storageKey: asset.storageKey })
        }
      });

      const job = await this.queueProvider.enqueue({
        queue: "media",
        name: "media.analyze",
        payload: {
          organizationId: user.organizationId,
          mediaAssetId: asset.id,
          requestedById: user.id
        },
        maxAttempts: 3,
        backoffMs: 500
      });

      return { mediaAsset: asset, uploadSession, queuedJob: job };
    });
  }

  async analyze(id: string, dto: AnalyzeMediaDto, user: AuthenticatedUser) {
    const asset = await this.prisma.mediaAsset.findFirst({
      where: { id, organizationId: user.organizationId, deletedAt: null }
    });
    if (!asset) throw new NotFoundException("Media asset not found.");
    await this.assertEntityScope(
      { propertyId: asset.propertyId ?? undefined, leadId: asset.leadId ?? undefined, dealId: asset.dealId ?? undefined, fileName: asset.fileName },
      user
    );

    return this.saveAnalysisResult(asset, dto, user.id);
  }

  async processQueuedMediaJobs(now = new Date()) {
    return this.queueProvider.processDueJobs({
      queue: "media",
      now,
      handlers: {
        "media.analyze": (job) => this.processMediaAnalyzeJob(job)
      }
    });
  }

  private async processMediaAnalyzeJob(job: QueueJob) {
    if (job.payload.failureMode === "permanent") throw new Error("Forced permanent media analysis failure.");
    if (job.payload.failureMode === "transient" && job.attempts === 0) {
      throw new Error("Forced transient media analysis failure.");
    }
    const organizationId = this.optionalString(job.payload.organizationId);
    const mediaAssetId = this.optionalString(job.payload.mediaAssetId);
    if (!organizationId || !mediaAssetId) throw new Error("Media analysis job payload is missing required IDs.");

    const asset = await this.prisma.mediaAsset.findFirst({
      where: { id: mediaAssetId, organizationId, deletedAt: null }
    });
    if (!asset) throw new Error("Media asset was not found for queued analysis.");

    await this.saveAnalysisResult(
      asset,
      {
        provider: "mock_media_analyzer",
        conditionScore: 72,
        repairEstimate: 18500,
        labels: { exterior: "deferred maintenance", occupancy: "unknown" },
        summary: "Mock media analysis completed from queued upload."
      },
      this.optionalString(job.payload.requestedById)
    );
  }

  private async saveAnalysisResult(
    asset: {
      id: string;
      organizationId: string;
      propertyId: string | null;
      leadId: string | null;
      dealId: string | null;
    },
    dto: AnalyzeMediaDto,
    userId?: string
  ) {
    return this.prisma.$transaction(async (tx) => {
      const result = await tx.mediaAnalysisResult.create({
        data: {
          organizationId: asset.organizationId,
          mediaAssetId: asset.id,
          provider: dto.provider ?? "manual",
          status: MediaAnalysisStatus.COMPLETED,
          conditionScore: dto.conditionScore,
          repairEstimate: dto.repairEstimate,
          labels: dto.labels ? this.snapshot(dto.labels) : undefined,
          summary: dto.summary,
          rawResult: this.snapshot({
            conditionScore: dto.conditionScore,
            repairEstimate: dto.repairEstimate,
            labels: dto.labels,
            summary: dto.summary
          }),
          createdById: userId,
          updatedById: userId
        }
      });

      await tx.activityTimeline.create({
        data: {
          organizationId: asset.organizationId,
          propertyId: asset.propertyId,
          leadId: asset.leadId,
          dealId: asset.dealId,
          mediaAssetId: asset.id,
          userId,
          type: "media.analyzed",
          title: "Media analysis saved",
          description: dto.summary,
          metadata: this.snapshot({ mediaAnalysisResultId: result.id }),
          createdById: userId,
          updatedById: userId
        }
      });

      return result;
    });
  }

  private async assertEntityScope(dto: CreateUploadSessionDto, user: AuthenticatedUser) {
    const checks: Array<Promise<number>> = [];
    if (dto.propertyId) {
      checks.push(this.prisma.property.count({ where: this.propertyAccessWhere(dto.propertyId, user) }));
    }
    if (dto.leadId) {
      checks.push(this.prisma.lead.count({ where: this.leadAccessWhere(dto.leadId, user) }));
    }
    if (dto.dealId) {
      checks.push(this.prisma.deal.count({ where: this.dealAccessWhere(dto.dealId, user) }));
    }
    const results = await Promise.all(checks);
    if (results.some((count) => count === 0)) throw new BadRequestException("Media target is outside this organization.");
  }

  private propertyAccessWhere(id: string, user: AuthenticatedUser): Prisma.PropertyWhereInput {
    const and: Prisma.PropertyWhereInput[] = [{ id, organizationId: user.organizationId }];
    if (this.isAssignedOnly(user.role)) {
      and.push({
        OR: [
          { leads: { some: { assignedUserId: user.id } } },
          { deals: { some: { assignedUserId: user.id, deletedAt: null } } },
          { mediaAssets: { some: { uploadedById: user.id, deletedAt: null } } }
        ]
      });
    }
    return { AND: and };
  }

  private leadAccessWhere(id: string, user: AuthenticatedUser): Prisma.LeadWhereInput {
    const and: Prisma.LeadWhereInput[] = [{ id, organizationId: user.organizationId }];
    if (this.isAssignedOnly(user.role)) and.push({ assignedUserId: user.id });
    return { AND: and };
  }

  private dealAccessWhere(id: string, user: AuthenticatedUser): Prisma.DealWhereInput {
    const and: Prisma.DealWhereInput[] = [{ id, organizationId: user.organizationId, deletedAt: null }];
    if (this.isAssignedOnly(user.role)) {
      and.push({ OR: [{ assignedUserId: user.id }, { lead: { assignedUserId: user.id } }] });
    }
    return { AND: and };
  }

  private isAssignedOnly(role: UserRole) {
    return role === UserRole.ACQUISITION_REP || role === UserRole.FIELD_REP;
  }

  private kindFromContentType(contentType?: string) {
    if (contentType?.startsWith("image/")) return MediaAssetKind.PHOTO;
    if (contentType?.startsWith("video/")) return MediaAssetKind.VIDEO;
    if (contentType === "application/pdf") return MediaAssetKind.DOCUMENT;
    return MediaAssetKind.OTHER;
  }

  private record(value: Prisma.JsonValue | null): Record<string, unknown> {
    return value && typeof value === "object" && !Array.isArray(value) ? value : {};
  }

  private optionalString(value: unknown) {
    return typeof value === "string" && value.trim() ? value : undefined;
  }

  private snapshot(value: unknown): Prisma.InputJsonValue {
    return JSON.parse(JSON.stringify(value ?? null)) as Prisma.InputJsonValue;
  }
}
