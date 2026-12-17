import { BadRequestException } from "@nestjs/common";
import { createHash } from "node:crypto";
import { SignedStorageUrl, StorageProvider } from "./storage-provider.interface";

const ALLOWED_CONTENT_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "video/mp4",
  "video/quicktime",
  "application/pdf"
]);

const MAX_FILE_SIZE_BYTES = 250_000_000;

export class MockStorageProvider implements StorageProvider {
  validateObject(input: { contentType?: string; fileSize?: number }): void {
    if (input.contentType && !ALLOWED_CONTENT_TYPES.has(input.contentType)) {
      throw new BadRequestException("Unsupported media content type.");
    }
    if (input.fileSize !== undefined && input.fileSize > MAX_FILE_SIZE_BYTES) {
      throw new BadRequestException("Media file is too large.");
    }
  }

  async createSignedUploadUrl(input: {
    organizationId: string;
    storageKey: string;
    contentType?: string;
    fileSize?: number;
    expiresInSeconds?: number;
  }): Promise<SignedStorageUrl> {
    this.validateObject(input);
    return this.signedUrl("PUT", input.organizationId, input.storageKey, input.expiresInSeconds);
  }

  async createSignedDownloadUrl(input: {
    organizationId: string;
    storageKey: string;
    expiresInSeconds?: number;
  }): Promise<SignedStorageUrl> {
    return this.signedUrl("GET", input.organizationId, input.storageKey, input.expiresInSeconds);
  }

  async completeUpload(input: {
    organizationId: string;
    storageKey: string;
    checksum?: string;
  }): Promise<{ storageKey: string; checksum?: string; completedAt: Date }> {
    return {
      storageKey: input.storageKey,
      checksum: input.checksum ?? createHash("sha256").update(`${input.organizationId}:${input.storageKey}`).digest("hex"),
      completedAt: new Date()
    };
  }

  private signedUrl(method: "PUT" | "GET", organizationId: string, storageKey: string, expiresInSeconds = 1800) {
    const expiresAt = new Date(Date.now() + expiresInSeconds * 1000);
    const token = createHash("sha256").update(`${method}:${organizationId}:${storageKey}:${expiresAt.toISOString()}`).digest("hex");
    return {
      url: `mock-storage://totalrei/${encodeURIComponent(storageKey)}?method=${method}&token=${token}`,
      method,
      expiresAt
    };
  }
}
