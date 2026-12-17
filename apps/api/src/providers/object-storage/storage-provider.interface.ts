export type SignedStorageUrl = {
  url: string;
  method: "PUT" | "GET";
  expiresAt: Date;
  headers?: Record<string, string>;
};

export interface StorageProvider {
  validateObject(input: { contentType?: string; fileSize?: number }): void;

  createSignedUploadUrl(input: {
    organizationId: string;
    storageKey: string;
    contentType?: string;
    fileSize?: number;
    expiresInSeconds?: number;
  }): Promise<SignedStorageUrl>;

  createSignedDownloadUrl(input: {
    organizationId: string;
    storageKey: string;
    expiresInSeconds?: number;
  }): Promise<SignedStorageUrl>;

  completeUpload(input: {
    organizationId: string;
    storageKey: string;
    checksum?: string;
    metadata?: Record<string, unknown>;
  }): Promise<{ storageKey: string; checksum?: string; completedAt: Date }>;
}
