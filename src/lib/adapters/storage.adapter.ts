import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { getEnv, isR2Configured } from "@/lib/env";

export interface PresignedUploadResult {
  uploadUrl: string;
  key: string;
  publicUrl: string;
  expiresInSeconds: number;
}

export interface StorageProvider {
  createPresignedUploadUrl(params: {
    key: string;
    contentType: string;
    expiresInSeconds?: number;
  }): Promise<PresignedUploadResult>;
  createPresignedDownloadUrl(params: {
    key: string;
    expiresInSeconds?: number;
    downloadFilename?: string;
  }): Promise<{ downloadUrl: string; expiresInSeconds: number }>;
  uploadBuffer(params: {
    key: string;
    body: Buffer | Uint8Array;
    contentType: string;
    cacheControl?: string;
  }): Promise<{ key: string; publicUrl: string }>;
  deleteObject(key: string): Promise<void>;
  getPublicUrl(key: string): string;
}

class CloudflareR2Provider implements StorageProvider {
  private client: S3Client;
  private bucket: string;
  private publicBaseUrl: string;

  constructor() {
    const env = getEnv();
    if (!isR2Configured()) {
      throw new Error(
        "Cloudflare R2 is not configured. Set R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, and R2_SECRET_ACCESS_KEY in .env.local."
      );
    }

    this.bucket = env.R2_BUCKET_NAME;
    this.publicBaseUrl = (
      env.R2_PUBLIC_URL || `https://${env.R2_BUCKET_NAME}.${env.R2_ACCOUNT_ID}.r2.dev`
    ).replace(/\/$/, "");

    this.client = new S3Client({
      region: "auto",
      endpoint: `https://${env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
      credentials: {
        accessKeyId: env.R2_ACCESS_KEY_ID,
        secretAccessKey: env.R2_SECRET_ACCESS_KEY,
      },
    });
  }

  getPublicUrl(key: string): string {
    const normalized = key.replace(/^\/+/, "");
    return `${this.publicBaseUrl}/${normalized}`;
  }

  async createPresignedUploadUrl(params: {
    key: string;
    contentType: string;
    expiresInSeconds?: number;
  }): Promise<PresignedUploadResult> {
    const expiresInSeconds = params.expiresInSeconds ?? 300;
    const key = params.key.replace(/^\/+/, "");

    const command = new PutObjectCommand({
      Bucket: this.bucket,
      Key: key,
      ContentType: params.contentType,
    });

    const uploadUrl = await getSignedUrl(this.client, command, {
      expiresIn: expiresInSeconds,
    });

    return {
      uploadUrl,
      key,
      publicUrl: this.getPublicUrl(key),
      expiresInSeconds,
    };
  }

  async createPresignedDownloadUrl(params: {
    key: string;
    expiresInSeconds?: number;
    downloadFilename?: string;
  }): Promise<{ downloadUrl: string; expiresInSeconds: number }> {
    const expiresInSeconds = params.expiresInSeconds ?? 300;
    const key = params.key.replace(/^\/+/, "");
    const safeFilename = params.downloadFilename
      ? params.downloadFilename.replace(/[^a-zA-Z0-9._-]/g, "_")
      : undefined;

    const command = new GetObjectCommand({
      Bucket: this.bucket,
      Key: key,
      ...(safeFilename
        ? { ResponseContentDisposition: `attachment; filename="${safeFilename}"` }
        : {}),
    });

    const downloadUrl = await getSignedUrl(this.client, command, {
      expiresIn: expiresInSeconds,
    });

    return { downloadUrl, expiresInSeconds };
  }

  async uploadBuffer(params: {
    key: string;
    body: Buffer | Uint8Array;
    contentType: string;
    cacheControl?: string;
  }): Promise<{ key: string; publicUrl: string }> {
    const key = params.key.replace(/^\/+/, "");

    await this.client.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: key,
        Body: params.body,
        ContentType: params.contentType,
        CacheControl: params.cacheControl ?? "public, max-age=31536000, immutable",
      })
    );

    return { key, publicUrl: this.getPublicUrl(key) };
  }

  async deleteObject(key: string): Promise<void> {
    await this.client.send(
      new DeleteObjectCommand({
        Bucket: this.bucket,
        Key: key.replace(/^\/+/, ""),
      })
    );
  }
}

let cachedStorageProvider: StorageProvider | null = null;

/**
 * S3-compatible Media & Invoice Storage Adapter (default: Cloudflare R2, $0 egress).
 */
export function getStorageProvider(): StorageProvider {
  if (!cachedStorageProvider) {
    cachedStorageProvider = new CloudflareR2Provider();
  }
  return cachedStorageProvider;
}
